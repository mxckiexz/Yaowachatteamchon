import { Router } from "express";
import { AuditAction, Prisma } from "@prisma/client";
import { requireAuth, requireRole } from "./auth.js";
import { asyncHandler } from "./http.js";
import { getPrisma } from "./prisma.js";

export const auditRouter = Router();
const actions = Object.values(AuditAction);
const targetTypes = ["request", "user", "department", "delegation"] as const;

function error(fields: Record<string, string>) {
  return { error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields };
}

function dateBoundary(value: string, end: boolean): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  // The day must be a real calendar day; this is checked on the day itself, not on the Bangkok boundary instant
  // (the start of a Bangkok day is the previous day in UTC).
  const day = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value) return null;
  return new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}+07:00`);
}

function decodeCursor(value: unknown): { createdAt: Date; id: number } | null {
  if (typeof value !== "string" || value.length > 200) return null;
  try {
    const raw = Buffer.from(value, "base64url").toString("utf8").split("|");
    if (raw.length !== 2 || !/^\d+$/.test(raw[1])) return null;
    const createdAt = new Date(raw[0]);
    const id = Number(raw[1]);
    return Number.isNaN(createdAt.getTime()) || !Number.isSafeInteger(id) ? null : { createdAt, id };
  } catch { return null; }
}

auditRouter.get("/admin/audit-log", requireAuth, requireRole("ADMIN"), asyncHandler(async (req, res) => {
  const fields: Record<string, string> = {};
  const query = req.query as Record<string, string | string[] | undefined>;
  for (const key of ["action", "actorId", "targetType", "targetId", "from", "to", "limit", "cursor"]) {
    if (Array.isArray(query[key])) fields[key] = "This parameter may be supplied only once.";
  }
  const one = (key: string) => Array.isArray(query[key]) ? undefined : query[key];
  const action = one("action");
  const actorId = one("actorId");
  const targetType = one("targetType");
  const targetId = one("targetId");
  const from = one("from");
  const to = one("to");
  const limitText = one("limit");
  const cursorText = one("cursor");
  if (action !== undefined && !actions.includes(action as AuditAction)) fields.action = "Unknown action.";
  if (actorId !== undefined && (!/^\d+$/.test(actorId) || Number(actorId) <= 0)) fields.actorId = "actorId must be a positive integer.";
  if (targetType !== undefined && !(targetTypes as readonly string[]).includes(targetType)) fields.targetType = "Unknown target type.";
  if (targetId !== undefined && (!/^\d+$/.test(targetId) || Number(targetId) <= 0)) fields.targetId = "targetId must be a positive integer.";
  const fromDate = from === undefined ? null : dateBoundary(from, false);
  const toDate = to === undefined ? null : dateBoundary(to, true);
  if (from !== undefined && !fromDate) fields.from = "Use a real date in YYYY-MM-DD format.";
  if (to !== undefined && !toDate) fields.to = "Use a real date in YYYY-MM-DD format.";
  if (fromDate && toDate && fromDate > toDate) fields.to = "to must not be earlier than from.";
  const limit = limitText === undefined ? 50 : Number(limitText);
  if (limitText !== undefined && (!/^\d+$/.test(limitText) || limit < 1 || limit > 100)) fields.limit = "limit must be between 1 and 100.";
  const cursor = cursorText === undefined ? null : decodeCursor(cursorText);
  if (cursorText !== undefined && !cursor) fields.cursor = "cursor is invalid.";
  if (Object.keys(fields).length) return res.status(422).json(error(fields));

  const where: Prisma.AuditEventWhereInput = {};
  if (action) where.action = action as AuditAction;
  if (actorId) where.actorId = Number(actorId);
  if (targetType) where.targetType = targetType;
  if (targetId) where.targetId = Number(targetId);
  if (fromDate || toDate) where.createdAt = { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) };
  if (cursor) where.OR = [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }];

  const rows = await getPrisma().auditEvent.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: { actor: { select: { id: true, name: true, role: true } } },
  });
  const hasNext = rows.length > limit;
  const pageRows = hasNext ? rows.slice(0, limit) : rows;
  const last = pageRows.at(-1);
  const nextCursor = hasNext && last ? Buffer.from(`${last.createdAt.toISOString()}|${last.id}`).toString("base64url") : null;
  res.json({
    events: pageRows.map((row) => ({ id: row.id, action: row.action, actor: row.actor, targetType: row.targetType, targetId: row.targetId, context: row.contextJson, createdAt: row.createdAt.toISOString() })),
    page: { limit, nextCursor },
  });
}));
