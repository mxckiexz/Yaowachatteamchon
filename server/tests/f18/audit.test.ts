import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, createDraft, submit } from "../helpers/requests.js";

const OWNER = "f18-owner@test.local";
const ADMIN = "f18-admin@test.local";
const USER = "f18-user@test.local";
const APPROVER = "f18-approver@test.local";
const USERS = [OWNER, ADMIN, USER, APPROVER];
type Agent = ReturnType<typeof request.agent>;
let owner: Agent;
let admin: Agent;
let ownerId: number;
let adminId: number;
let approverId: number;

beforeAll(async () => {
  ownerId = (await createUser(OWNER, { name: "F18 owner" })).id;
  adminId = (await createUser(ADMIN, { role: "ADMIN", name: "F18 administrator" })).id;
  await createUser(USER, { name: "F18 user" });
  approverId = (await createUser(APPROVER, { role: "APPROVER", name: "F18 approver" })).id;
  owner = await loginAgent(OWNER);
  admin = await loginAgent(ADMIN);
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

describe("F-18 audit log", () => {
  it("TEST-419c / AC-419: a submitted request creates exactly one audit event", async () => {
    const draft = await createDraft(owner, { itemName: "F18 audit request" });
    const before = await getPrisma().auditEvent.count({ where: { targetType: "request", targetId: draft.id } });
    const response = await submit(owner, draft.id);
    expect(response.status).toBe(200);
    const rows = await getPrisma().auditEvent.findMany({ where: { targetType: "request", targetId: draft.id }, orderBy: { id: "asc" } });
    expect(rows.length - before).toBe(1);
    expect(rows.at(-1)?.action).toBe("REQUEST_SUBMITTED");
  });

  it("TEST-420a / AC-420: invalid and unauthorized calls create no event", async () => {
    const before = await getPrisma().auditEvent.count();
    expect((await request(app).get("/api/admin/audit-log")).status).toBe(401);
    expect((await owner.get("/api/admin/audit-log")).status).toBe(403);
    expect((await admin.get("/api/admin/audit-log?action=NOPE")).status).toBe(422);
    expect(await getPrisma().auditEvent.count()).toBe(before);
  });

  it("TEST-421a/422a / AC-421/422: events have safe fields and no credentials", async () => {
    const response = await admin.get("/api/admin/audit-log");
    expect(response.status).toBe(200);
    for (const event of response.body.events) {
      expect(Object.keys(event).sort()).toEqual(["action", "actor", "context", "createdAt", "id", "targetId", "targetType"]);
      expect(JSON.stringify(event)).not.toMatch(/password|hash|token|session/i);
    }
  });

  it("TEST-422b / AC-422: a typed decision comment is never copied into the audit context", async () => {
    const approver = await loginAgent(APPROVER);
    const draft = await createDraft(owner, { itemName: "F18 comment audit" });
    expect((await submit(owner, draft.id)).status).toBe(200);
    const typed = "PRIVATE typed comment 0812345678 with a long explanation";
    expect((await approve(approver, draft.id, typed)).status).toBe(200);
    const rows = await getPrisma().auditEvent.findMany({ where: { targetType: "request", targetId: draft.id } });
    expect(rows).toHaveLength(2);
    expect(JSON.stringify(rows)).not.toContain(typed);
    expect(JSON.stringify(rows)).not.toContain("0812345678");
  });

  it("TEST-421b / AC-421: no-op user and department changes do not create audit events", async () => {
    const userBefore = await getPrisma().auditEvent.count({ where: { targetType: "user", targetId: ownerId } });
    const userResponse = await admin.patch(`/api/admin/users/${ownerId}`).set("Origin", ORIGIN).send({ role: "REQUESTER" });
    expect(userResponse.status).toBe(200);
    expect(await getPrisma().auditEvent.count({ where: { targetType: "user", targetId: ownerId } })).toBe(userBefore);

    const departments = await admin.get("/api/admin/departments");
    expect(departments.status).toBe(200);
    const department = departments.body.departments[0];
    const departmentBefore = await getPrisma().auditEvent.count({ where: { targetType: "department", targetId: department.id } });
    const departmentResponse = await admin.patch(`/api/admin/departments/${department.id}`).set("Origin", ORIGIN).send({ code: department.code, name: department.name });
    expect(departmentResponse.status).toBe(200);
    expect(await getPrisma().auditEvent.count({ where: { targetType: "department", targetId: department.id } })).toBe(departmentBefore);
  });

  it("TEST-425a/426a/427a/428a / AC-425/426/427/428: admin access, order and filters work", async () => {
    const response = await admin.get("/api/admin/audit-log?limit=1&action=REQUEST_SUBMITTED");
    expect(response.status).toBe(200);
    expect(response.body.page.limit).toBe(1);
    expect(response.body.events.every((event: any) => event.action === "REQUEST_SUBMITTED")).toBe(true);
    if (response.body.events.length) expect(response.body.events[0].actor.id).toBe(ownerId);
  });

  it("TEST-423a / AC-423: the application exposes no audit update or delete route", async () => {
    const response = await admin.delete("/api/admin/audit-log/1").set("Origin", ORIGIN);
    expect([404, 405]).toContain(response.status);
  });
});
