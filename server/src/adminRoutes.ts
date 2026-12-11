import { Router } from "express";
import { requireAuth, requireRole, type AuthedRequest } from "./auth.js";
import { asyncHandler, parseId } from "./http.js";
import { getPrisma } from "./prisma.js";
import { writeAudit } from "./audit.js";

export const adminRouter = Router();

const ROLES = ["REQUESTER", "APPROVER", "ADMIN"] as const;
const USER_SELECT = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true, department: { select: { id: true, code: true, name: true } } };

const departmentBody = (body: any, partial: boolean) => {
  const fields: Record<string, string> = {};
  const data: { code?: string; name?: string; isActive?: boolean } = {};
  if (!partial || Object.prototype.hasOwnProperty.call(body, "code")) {
    if (typeof body.code !== "string") fields.code = "Code is required.";
    else { const code = body.code.trim().toUpperCase(); if (!/^(?=.*[A-Z0-9])[A-Z0-9-]{2,12}$/.test(code)) fields.code = "Code must be 2 to 12 letters, digits or hyphens."; else data.code = code; }
  }
  if (!partial || Object.prototype.hasOwnProperty.call(body, "name")) {
    if (typeof body.name !== "string") fields.name = "Name is required.";
    else { const name = body.name.trim(); if (!name || name.length > 100 || /[\u0000-\u001f\u007f-\u009f\p{Cf}]/u.test(name)) fields.name = "Name must contain 1 to 100 visible characters."; else data.name = name; }
  }
  if (Object.prototype.hasOwnProperty.call(body, "isActive")) { if (typeof body.isActive !== "boolean") fields.isActive = "isActive must be true or false."; else data.isActive = body.isActive; }
  if (partial && Object.keys(data).length === 0 && Object.keys(fields).length === 0) fields.department = "Send a department field.";
  return { data, fields };
};

// F-05: list users (never the password hash). FR-15.
adminRouter.get(
  "/admin/users",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (_req: AuthedRequest, res) => {
    const users = await getPrisma().user.findMany({ select: USER_SELECT, orderBy: [{ name: "asc" }, { id: "asc" }] });
    res.json({ users });
  })
);

// F-05: activate or deactivate a user, or change the role. FR-15, BR-13, BR-16.
// Deactivation needs no session clean-up: every protected route refuses an inactive user.
adminRouter.patch(
  "/admin/users/:id",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(404).json({ error: "User not found.", code: "NOT_FOUND" });

    const body = req.body ?? {};
    const data: { isActive?: boolean; role?: (typeof ROLES)[number]; departmentId?: number } = {};
    const fields: Record<string, string> = {};
    if (Object.prototype.hasOwnProperty.call(body, "isActive")) {
      if (typeof body.isActive === "boolean") data.isActive = body.isActive;
      else fields.isActive = "isActive must be true or false.";
    }
    if (Object.prototype.hasOwnProperty.call(body, "role")) {
      if ((ROLES as readonly string[]).includes(body.role)) data.role = body.role;
      else fields.role = `Role must be one of ${ROLES.join(", ")}.`;
    }
    if (Object.prototype.hasOwnProperty.call(body, "departmentId")) {
      if (!Number.isInteger(body.departmentId) || body.departmentId <= 0) fields.departmentId = "departmentId must be a positive integer.";
      else data.departmentId = body.departmentId;
    }
    if (Object.keys(fields).length === 0 && Object.keys(data).length === 0) fields.body = "Send isActive or role.";
    if (Object.keys(fields).length > 0) {
      return res.status(422).json({ error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields });
    }

    const prisma = getPrisma();
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${id} FOR NO KEY UPDATE`;
      const existing = await tx.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, departmentId: true } });
      if (!existing) return { kind: "not_found" as const };
      if (id === req.user!.id) return { kind: "self_change" as const };
      if ((data.isActive === false && existing.isActive) || (data.role !== undefined && data.role !== existing.role)) {
        const inUse = await tx.approvalStep.findFirst({
          where: { approverId: id, status: { in: ["CURRENT", "WAITING"] }, request: { status: "SUBMITTED" } },
          select: { id: true },
        });
        if (inUse) return { kind: "in_use" as const };
      }
      if (data.departmentId !== undefined) {
        await tx.$queryRaw`SELECT "id" FROM "Department" WHERE "id" = ${data.departmentId} FOR UPDATE`;
        const department = await tx.department.findUnique({ where: { id: data.departmentId }, select: { id: true, code: true, name: true, isActive: true } });
        if (!department || !department.isActive) return { kind: "bad_department" as const };
      }
      const changedData: typeof data = {};
      if (data.isActive !== undefined && data.isActive !== existing.isActive) changedData.isActive = data.isActive;
      if (data.role !== undefined && data.role !== existing.role) changedData.role = data.role;
      if (data.departmentId !== undefined && data.departmentId !== existing.departmentId) changedData.departmentId = data.departmentId;
      if (Object.keys(changedData).length === 0) {
        const user = await tx.user.findUniqueOrThrow({ where: { id }, select: USER_SELECT });
        return { kind: "ok" as const, user };
      }
      const user = await tx.user.update({ where: { id }, data: changedData, select: USER_SELECT });
      await writeAudit(tx, {
        action: "USER_CHANGED",
        actorId: req.user!.id,
        targetType: "user",
        targetId: id,
        context: { changed: Object.keys(changedData), before: { role: existing.role, isActive: existing.isActive, departmentId: existing.departmentId }, after: { role: user.role, isActive: user.isActive, departmentId: user.department?.id ?? null } },
      });
      return { kind: "ok" as const, user };
    });
    if (result.kind === "not_found") return res.status(404).json({ error: "User not found.", code: "NOT_FOUND" });
    if (result.kind === "self_change") return res.status(409).json({ error: "You cannot change your own account.", code: "SELF_CHANGE" });
    if (result.kind === "in_use") return res.status(409).json({ error: "This approver is assigned to a submitted request.", code: "APPROVER_IN_USE" });
    if (result.kind === "bad_department") return res.status(422).json({ error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields: { departmentId: "Department is unknown or inactive." } });
    const user = result.user;
    res.json({ user });
  })
);

adminRouter.get("/departments", requireAuth, asyncHandler(async (_req, res) => {
  const departments = await getPrisma().department.findMany({ where: { isActive: true }, select: { id: true, code: true, name: true }, orderBy: { code: "asc" } });
  res.json({ departments });
}));

adminRouter.get("/admin/departments", requireAuth, requireRole("ADMIN"), asyncHandler(async (_req, res) => {
  const departments = await getPrisma().department.findMany({ include: { _count: { select: { users: true } } }, orderBy: { code: "asc" } });
  res.json({ departments: departments.map((d) => ({ id: d.id, code: d.code, name: d.name, isActive: d.isActive, userCount: d._count.users })) });
}));

adminRouter.post("/admin/departments", requireAuth, requireRole("ADMIN"), asyncHandler(async (req, res) => {
  const { data, fields } = departmentBody(req.body ?? {}, false);
  if (Object.keys(fields).length) return res.status(422).json({ error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields });
  try {
    const d = await getPrisma().$transaction(async (tx) => {
    const created = await tx.department.create({ data: { code: data.code!, name: data.name!, isActive: true }, include: { _count: { select: { users: true } } } });
    await writeAudit(tx, { action: "DEPARTMENT_CREATED", actorId: req.user!.id, targetType: "department", targetId: created.id, context: { code: created.code, name: created.name } });
    return created;
    });
    return res.status(201).json({ department: { id: d.id, code: d.code, name: d.name, isActive: d.isActive, userCount: d._count.users } });
  } catch (e: any) { if (e?.code === "P2002") return res.status(409).json({ error: "Department code already exists.", code: "DEPARTMENT_CODE_EXISTS" }); throw e; }
}));

adminRouter.patch("/admin/departments/:id", requireAuth, requireRole("ADMIN"), asyncHandler(async (req, res) => {
  const id = parseId(req.params.id); if (id === null) return res.status(404).json({ error: "Department not found.", code: "NOT_FOUND" });
  const { data, fields } = departmentBody(req.body ?? {}, true);
  if (Object.keys(fields).length) return res.status(422).json({ error: "Please correct the highlighted fields.", code: "VALIDATION_ERROR", fields });
  let result;
  try { result = await getPrisma().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Department" WHERE "id" = ${id} FOR UPDATE`;
    const existing = await tx.department.findUnique({ where: { id } }); if (!existing) return { kind: "not_found" as const };
    if (data.code && data.code !== existing.code && await tx.department.findUnique({ where: { code: data.code }, select: { id: true } })) return { kind: "duplicate" as const };
    if (data.isActive === false && existing.isActive && await tx.user.count({ where: { departmentId: id } })) return { kind: "in_use" as const };
    const changedData: typeof data = {};
    if (data.code !== undefined && data.code !== existing.code) changedData.code = data.code;
    if (data.name !== undefined && data.name !== existing.name) changedData.name = data.name;
    if (data.isActive !== undefined && data.isActive !== existing.isActive) changedData.isActive = data.isActive;
    if (Object.keys(changedData).length === 0) {
      return { kind: "ok" as const, department: { id: existing.id, code: existing.code, name: existing.name, isActive: existing.isActive, userCount: await tx.user.count({ where: { departmentId: id } }) } };
    }
    const d = await tx.department.update({ where: { id }, data: changedData, include: { _count: { select: { users: true } } } });
    await writeAudit(tx, { action: "DEPARTMENT_CHANGED", actorId: req.user!.id, targetType: "department", targetId: id, context: { changed: Object.keys(changedData), before: { code: existing.code, name: existing.name, isActive: existing.isActive }, after: { code: d.code, name: d.name, isActive: d.isActive } } });
    return { kind: "ok" as const, department: { id: d.id, code: d.code, name: d.name, isActive: d.isActive, userCount: d._count.users } };
  }); } catch (e: any) { if (e?.code === "P2002") return res.status(409).json({ error: "Department code already exists.", code: "DEPARTMENT_CODE_EXISTS" }); throw e; }
  if (result.kind === "not_found") return res.status(404).json({ error: "Department not found.", code: "NOT_FOUND" });
  if (result.kind === "duplicate") return res.status(409).json({ error: "Department code already exists.", code: "DEPARTMENT_CODE_EXISTS" });
  if (result.kind === "in_use") return res.status(409).json({ error: "Department has assigned users.", code: "DEPARTMENT_IN_USE" });
  res.json({ department: result.department });
}));
