import { Router } from "express";
import { requireAuth, requireRole, type AuthedRequest } from "./auth.js";
import { asyncHandler, parseId } from "./http.js";
import { getPrisma } from "./prisma.js";
import { writeAudit } from "./audit.js";

export const delegationRouter = Router();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const notFound = { error: "Delegation not found.", code: "NOT_FOUND" };
const validation = (fields: Record<string, string>) => ({ error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields });
const includeUsers = { delegator: { select: { id: true, name: true } }, delegate: { select: { id: true, name: true } } } as const;

function todayBangkok() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
}

function parseDate(value: unknown) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

function dateText(value: Date) {
  return value.toISOString().slice(0, 10);
}

function serialize(row: any) {
  const today = todayBangkok();
  const status = row.cancelledAt ? "CANCELLED" : today < dateText(row.startDate) ? "SCHEDULED" : today > dateText(row.endDate) ? "ENDED" : "ACTIVE";
  return { id: row.id, delegator: row.delegator, delegate: row.delegate, startDate: dateText(row.startDate), endDate: dateText(row.endDate), status, createdAt: row.createdAt, cancelledAt: row.cancelledAt };
}

delegationRouter.get("/delegations/candidates", requireAuth, requireRole("APPROVER"), asyncHandler(async (req: AuthedRequest, res) => {
  const approvers = await getPrisma().user.findMany({ where: { role: "APPROVER", isActive: true, id: { not: req.user!.id } }, select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }] });
  res.json({ approvers });
}));

delegationRouter.get("/delegations", requireAuth, requireRole("APPROVER"), asyncHandler(async (req: AuthedRequest, res) => {
  const [given, received] = await Promise.all([
    getPrisma().delegation.findMany({ where: { delegatorId: req.user!.id }, include: includeUsers, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    getPrisma().delegation.findMany({ where: { delegateId: req.user!.id }, include: includeUsers, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
  ]);
  res.json({ given: given.map(serialize), received: received.map(serialize) });
}));

delegationRouter.post("/delegations", requireAuth, requireRole("APPROVER"), asyncHandler(async (req: AuthedRequest, res) => {
  const body = req.body ?? {};
  const fields: Record<string, string> = {};
  const delegateId = Number.isInteger(body.delegateId) && body.delegateId > 0 ? body.delegateId : null;
  const start = parseDate(body.startDate);
  const end = parseDate(body.endDate);
  const today = todayBangkok();
  if (!delegateId) fields.delegateId = "Choose another active approver.";
  if (!start) fields.startDate = "Use a real date in YYYY-MM-DD format.";
  if (!end) fields.endDate = "Use a real date in YYYY-MM-DD format.";
  if (start && dateText(start) < today) fields.startDate = "Start date cannot be before today in Thailand.";
  if (start && end && dateText(end) < dateText(start)) fields.endDate = "End date cannot be before start date.";
  if (start && end && Math.floor((end.getTime() - start.getTime()) / 86400000) + 1 > 30) fields.endDate = "A delegation can last at most 30 days.";
  if (Object.keys(fields).length) return res.status(422).json(validation(fields));

  const result = await getPrisma().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${req.user!.id} FOR NO KEY UPDATE`;
    const delegate = await tx.user.findUnique({ where: { id: delegateId! }, select: { id: true, name: true, role: true, isActive: true } });
    if (!delegate || delegate.id === req.user!.id || delegate.role !== "APPROVER" || !delegate.isActive) return { kind: "bad_delegate" as const };
    const overlap = await tx.delegation.findFirst({ where: { delegatorId: req.user!.id, cancelledAt: null, startDate: { lte: end! }, endDate: { gte: start! } }, select: { id: true } });
    if (overlap) return { kind: "overlap" as const };
    const row = await tx.delegation.create({ data: { delegatorId: req.user!.id, delegateId: delegateId!, startDate: start!, endDate: end! }, include: includeUsers });
    await writeAudit(tx, { action: "DELEGATION_CREATED", actorId: req.user!.id, targetType: "delegation", targetId: row.id, context: { delegateId: row.delegateId, startDate: dateText(row.startDate), endDate: dateText(row.endDate) } });
    return { kind: "ok" as const, row };
  });
  if (result.kind === "bad_delegate") return res.status(422).json(validation({ delegateId: "Choose another active approver." }));
  if (result.kind === "overlap") return res.status(409).json({ error: "The delegation period overlaps another delegation.", code: "DELEGATION_OVERLAP" });
  res.status(201).json({ delegation: serialize(result.row) });
}));

delegationRouter.post("/delegations/:id/cancel", requireAuth, requireRole("APPROVER"), asyncHandler(async (req: AuthedRequest, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(404).json(notFound);
  const prisma = getPrisma();
  const existing = await prisma.delegation.findUnique({ where: { id }, select: { delegatorId: true, cancelledAt: true, endDate: true } });
  if (!existing || existing.delegatorId !== req.user!.id) return res.status(404).json(notFound);
  if (existing.cancelledAt || dateText(existing.endDate) < todayBangkok()) return res.status(409).json({ error: "This delegation is no longer active.", code: "DELEGATION_NOT_ACTIVE" });
  const changed = await prisma.$transaction(async (tx) => {
    const result = await tx.delegation.updateMany({ where: { id, delegatorId: req.user!.id, cancelledAt: null, endDate: { gte: new Date(`${todayBangkok()}T00:00:00.000Z`) } }, data: { cancelledAt: new Date() } });
    if (result.count === 1) await writeAudit(tx, { action: "DELEGATION_CANCELLED", actorId: req.user!.id, targetType: "delegation", targetId: id, context: { cancelled: true } });
    return result.count;
  });
  if (changed !== 1) return res.status(409).json({ error: "This delegation is no longer active.", code: "DELEGATION_NOT_ACTIVE" });
  const row = await prisma.delegation.findUniqueOrThrow({ where: { id }, include: includeUsers });
  res.json({ delegation: serialize(row) });
}));
