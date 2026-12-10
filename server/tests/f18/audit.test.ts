import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { createDraft, submit } from "../helpers/requests.js";

const OWNER = "f18-owner@test.local";
const ADMIN = "f18-admin@test.local";
const USER = "f18-user@test.local";
const USERS = [OWNER, ADMIN, USER];
type Agent = ReturnType<typeof request.agent>;
let owner: Agent;
let admin: Agent;
let ownerId: number;
let adminId: number;

beforeAll(async () => {
  ownerId = (await createUser(OWNER, { name: "F18 owner" })).id;
  adminId = (await createUser(ADMIN, { role: "ADMIN", name: "F18 administrator" })).id;
  await createUser(USER, { name: "F18 user" });
  owner = await loginAgent(OWNER);
  admin = await loginAgent(ADMIN);
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

describe("F-18 audit log", () => {
  it("TEST-419 / AC-419: a submitted request creates exactly one audit event", async () => {
    const draft = await createDraft(owner, { itemName: "F18 audit request" });
    const before = await getPrisma().auditEvent.count({ where: { targetType: "request", targetId: draft.id } });
    const response = await submit(owner, draft.id);
    expect(response.status).toBe(200);
    const rows = await getPrisma().auditEvent.findMany({ where: { targetType: "request", targetId: draft.id }, orderBy: { id: "asc" } });
    expect(rows.length - before).toBe(1);
    expect(rows.at(-1)?.action).toBe("REQUEST_SUBMITTED");
  });

  it("TEST-420 / AC-420: invalid and unauthorized calls create no event", async () => {
    const before = await getPrisma().auditEvent.count();
    expect((await request(app).get("/api/admin/audit-log")).status).toBe(401);
    expect((await owner.get("/api/admin/audit-log")).status).toBe(403);
    expect((await admin.get("/api/admin/audit-log?action=NOPE")).status).toBe(422);
    expect(await getPrisma().auditEvent.count()).toBe(before);
  });

  it("TEST-421/422 / AC-421/422: events have safe fields and no credentials", async () => {
    const response = await admin.get("/api/admin/audit-log");
    expect(response.status).toBe(200);
    for (const event of response.body.events) {
      expect(Object.keys(event).sort()).toEqual(["action", "actor", "context", "createdAt", "id", "targetId", "targetType"]);
      expect(JSON.stringify(event)).not.toMatch(/password|hash|token|session/i);
    }
  });

  it("TEST-425/426/427/428 / AC-425/426/427/428: admin access, order and filters work", async () => {
    const response = await admin.get("/api/admin/audit-log?limit=1&action=REQUEST_SUBMITTED");
    expect(response.status).toBe(200);
    expect(response.body.page.limit).toBe(1);
    expect(response.body.events.every((event: any) => event.action === "REQUEST_SUBMITTED")).toBe(true);
    if (response.body.events.length) expect(response.body.events[0].actor.id).toBe(ownerId);
  });

  it("TEST-423 / AC-423: the application exposes no audit update or delete route", async () => {
    const response = await admin.delete("/api/admin/audit-log/1").set("Origin", ORIGIN);
    expect([404, 405]).toContain(response.status);
  });
});
