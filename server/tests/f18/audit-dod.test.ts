import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, cancel, createDraft, reject, submit } from "../helpers/requests.js";

// F-18 Definition of Done: TEST-419 to TEST-428 (API level). TEST-419 of the contract is made of 419a (one event per action) and 419b (concurrent administrators, must fail with the old FOR UPDATE lock). The same ID with a letter suffix in audit.test.ts (419c, 420a, 421a/422a, 422b, 423a, 425a to 428a) is a smaller earlier check of the same AC. Temporary accounts only; the demo accounts are never changed.
const OWNER = "f18dod-owner@test.local";
const APPROVER_A = "f18dod-approver-a@test.local";
const APPROVER_B = "f18dod-approver-b@test.local";
const ADMIN_A = "f18dod-admin-a@test.local";
const ADMIN_B = "f18dod-admin-b@test.local";
const TARGET = "f18dod-target@test.local";
const USERS = [OWNER, APPROVER_A, APPROVER_B, ADMIN_A, ADMIN_B, TARGET];
const DEPARTMENT_CODE = `F18D${Date.now() % 1_000_000}`;

type Agent = ReturnType<typeof request.agent>;
let owner: Agent, approverA: Agent, approverB: Agent, adminA: Agent, adminB: Agent;
let ids: Record<string, number> = {};
const prisma = () => getPrisma();

beforeAll(async () => {
  ids.owner = (await createUser(OWNER, { name: "F18D owner" })).id;
  ids.approverA = (await createUser(APPROVER_A, { role: "APPROVER", name: "F18D approver A" })).id;
  ids.approverB = (await createUser(APPROVER_B, { role: "APPROVER", name: "F18D approver B" })).id;
  ids.adminA = (await createUser(ADMIN_A, { role: "ADMIN", name: "F18D admin A" })).id;
  ids.adminB = (await createUser(ADMIN_B, { role: "ADMIN", name: "F18D admin B" })).id;
  ids.target = (await createUser(TARGET, { name: "F18D target" })).id;
  [owner, approverA, approverB, adminA, adminB] = await Promise.all([OWNER, APPROVER_A, APPROVER_B, ADMIN_A, ADMIN_B].map((email) => loginAgent(email)));
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await prisma().department.deleteMany({ where: { code: DEPARTMENT_CODE } });
  await prisma().$disconnect();
});

const events = (targetType: string, targetId: number) => prisma().auditEvent.findMany({ where: { targetType, targetId }, orderBy: { id: "asc" } });

// Runs one action and checks that it wrote exactly one event with the stated action and actor.
async function exactlyOne(targetType: string, targetId: number, action: string, actorId: number, run: () => Promise<{ status: number }>) {
  const before = (await events(targetType, targetId)).length;
  const response = await run();
  expect(response.status, `${action} call`).toBeLessThan(300);
  const after = await events(targetType, targetId);
  expect(after.length - before, `${action} wrote exactly one event`).toBe(1);
  expect(after.at(-1)?.action).toBe(action);
  expect(after.at(-1)?.actorId).toBe(actorId);
  expect(after.at(-1)?.targetType).toBe(targetType);
  return after.at(-1)!;
}

const setChain = (requestId: number, approverIds: number[]) => adminA.put(`/api/requests/${requestId}/approval-steps`).set("Origin", ORIGIN).send({ approverIds });
const sendBack = (agent: Agent, requestId: number) => agent.post(`/api/requests/${requestId}/return`).set("Origin", ORIGIN).send({ reason: "Please correct it" });
const reopen = (agent: Agent, requestId: number) => agent.post(`/api/requests/${requestId}/reopen`).set("Origin", ORIGIN).send({});

describe("F-18 audit log: Definition of Done (API)", () => {
  it("TEST-419a / AC-419: every mandatory action writes exactly one event, with the actor and target", async () => {
    // Without a chain: submit, approve, reject, reopen, return, cancel.
    const one = await createDraft(owner, { itemName: "F18D approve" });
    await exactlyOne("request", one.id, "REQUEST_SUBMITTED", ids.owner, () => submit(owner, one.id));
    await exactlyOne("request", one.id, "REQUEST_APPROVED", ids.approverA, () => approve(approverA, one.id));

    const two = await createDraft(owner, { itemName: "F18D reject" });
    await submit(owner, two.id);
    await exactlyOne("request", two.id, "REQUEST_REJECTED", ids.approverA, () => reject(approverA, two.id, "Not needed now"));
    await exactlyOne("request", two.id, "REQUEST_REOPENED", ids.owner, () => reopen(owner, two.id));

    const three = await createDraft(owner, { itemName: "F18D return" });
    await submit(owner, three.id);
    await exactlyOne("request", three.id, "REQUEST_RETURNED", ids.approverA, () => sendBack(approverA, three.id));

    const four = await createDraft(owner, { itemName: "F18D cancel" });
    await submit(owner, four.id);
    await exactlyOne("request", four.id, "REQUEST_CANCELLED", ids.owner, () => cancel(owner, four.id));

    // With a two-step chain: the first approval is STEP_APPROVED, the last one REQUEST_APPROVED.
    const five = await createDraft(owner, { itemName: "F18D chain" });
    expect((await setChain(five.id, [ids.approverA, ids.approverB])).status).toBe(200);
    await submit(owner, five.id);
    await exactlyOne("request", five.id, "STEP_APPROVED", ids.approverA, () => approve(approverA, five.id));
    await exactlyOne("request", five.id, "REQUEST_APPROVED", ids.approverB, () => approve(approverB, five.id));

    // Administrator actions.
    const changed = await exactlyOne("user", ids.target, "USER_CHANGED", ids.adminA, () => adminA.patch(`/api/admin/users/${ids.target}`).set("Origin", ORIGIN).send({ isActive: false }));
    expect(changed.contextJson).toMatchObject({ changed: ["isActive"], before: { isActive: true }, after: { isActive: false } });
    expect((await adminA.patch(`/api/admin/users/${ids.target}`).set("Origin", ORIGIN).send({ isActive: true })).status).toBe(200);
    const created = await adminA.post("/api/admin/departments").set("Origin", ORIGIN).send({ code: DEPARTMENT_CODE, name: "F18D department" });
    expect(created.status).toBe(201);
    const departmentId = created.body.department.id;
    const made = await events("department", departmentId);
    expect(made.map((event) => event.action)).toEqual(["DEPARTMENT_CREATED"]);
    expect(made[0].actorId).toBe(ids.adminA);
    await exactlyOne("department", departmentId, "DEPARTMENT_CHANGED", ids.adminA, () => adminA.patch(`/api/admin/departments/${departmentId}`).set("Origin", ORIGIN).send({ name: "F18D department renamed" }));
  });

  it("TEST-419b / AC-419: two administrators who change each other's account at the same time never deadlock", async () => {
    const departments = await adminA.get("/api/admin/departments");
    const active = departments.body.departments.filter((d: any) => d.isActive);
    expect(active.length, "two active departments exist").toBeGreaterThanOrEqual(2);
    const statuses: number[] = [];
    for (let round = 0; round < 25; round++) {
      const departmentId = active[round % 2].id; // alternate, so that every call is a real change
      const calls = await Promise.all([
        adminA.patch(`/api/admin/users/${ids.adminB}`).set("Origin", ORIGIN).send({ departmentId }),
        adminB.patch(`/api/admin/users/${ids.adminA}`).set("Origin", ORIGIN).send({ departmentId }),
      ]);
      statuses.push(...calls.map((call) => call.status));
    }
    expect(statuses.filter((status) => status >= 500), "no server error and no deadlock").toEqual([]);
    expect(statuses.every((status) => status === 200)).toBe(true);
  });

  it("TEST-420 / AC-420: refused, invalid and anonymous calls write no event", async () => {
    const before = await prisma().auditEvent.count();
    const draft = await createDraft(owner, { itemName: "F18D refused" });
    await submit(owner, draft.id);
    expect((await approve(owner, draft.id)).status).toBe(403); // the requester cannot approve their own request
    expect((await request(app).post(`/api/requests/${draft.id}/approve`).set("Origin", ORIGIN).send({})).status).toBe(401);
    expect((await adminA.patch(`/api/admin/users/${ids.target}`).set("Origin", ORIGIN).send({ role: "NOT_A_ROLE" })).status).toBe(422);
    expect((await adminA.patch(`/api/admin/users/999999999`).set("Origin", ORIGIN).send({ isActive: false })).status).toBe(404);
    expect((await adminA.post("/api/admin/departments").set("Origin", ORIGIN).send({ code: "", name: "" })).status).toBe(422);
    // Only the submit above wrote an event.
    expect(await prisma().auditEvent.count()).toBe(before + 1);
  });

  it("TEST-421 / AC-421 and TEST-422 / AC-422: every event has the exact fields and no secret or typed text", async () => {
    const draft = await createDraft(owner, { itemName: "F18D secrets", description: "TYPED-DESCRIPTION-SECRET" });
    await submit(owner, draft.id);
    expect((await approve(approverA, draft.id, "TYPED-COMMENT-SECRET")).status).toBe(200);
    const response = await adminA.get("/api/admin/audit-log?limit=100");
    expect(response.status).toBe(200);
    expect(response.body.events.length).toBeGreaterThan(5);
    for (const event of response.body.events) {
      expect(Object.keys(event).sort()).toEqual(["action", "actor", "context", "createdAt", "id", "targetId", "targetType"]);
      expect(new Date(event.createdAt).toISOString()).toBe(event.createdAt);
      const text = JSON.stringify(event);
      expect(text).not.toMatch(/passwordHash|password|bcrypt|\$2[aby]\$|session|token|DATABASE_URL|postgresql:\/\/|@purchaseflow\.test|@test\.local/i);
      expect(text).not.toContain("TYPED-COMMENT-SECRET");
      expect(text).not.toContain("TYPED-DESCRIPTION-SECRET");
      expect(event.actor === null || Object.keys(event.actor).sort().join() === "id,name,role").toBe(true);
    }
  });

  it("TEST-423 / AC-423: no route changes or deletes an event, and the log is read only", async () => {
    const any = await prisma().auditEvent.findFirstOrThrow({ orderBy: { id: "desc" } });
    for (const path of ["/api/admin/audit-log", `/api/admin/audit-log/${any.id}`]) {
      for (const method of ["post", "put", "patch", "delete"] as const) {
        const response = await (adminA as any)[method](path).set("Origin", ORIGIN).send({});
        expect([404, 405], `${method.toUpperCase()} ${path}`).toContain(response.status);
      }
    }
    expect(await prisma().auditEvent.count({ where: { id: any.id } })).toBe(1);
  });

  it("TEST-424 / AC-424: a failed event insert undoes the action, and a failed action leaves no event", async () => {
    const db = prisma();
    const createFailure = async (table: string, condition: string) => {
      await db.$executeRawUnsafe(`CREATE OR REPLACE FUNCTION f18_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced by F-18 test'; END $$`);
      await db.$executeRawUnsafe(`CREATE TRIGGER f18_fail_trigger BEFORE INSERT ON "${table}" FOR EACH ROW WHEN (${condition}) EXECUTE FUNCTION f18_fail()`);
    };
    const dropFailure = async (table: string) => {
      await db.$executeRawUnsafe(`DROP TRIGGER IF EXISTS f18_fail_trigger ON "${table}"`);
      await db.$executeRawUnsafe(`DROP FUNCTION IF EXISTS f18_fail()`);
    };

    // 1. The event insert fails: the submit is undone.
    const draft = await createDraft(owner, { itemName: "F18D atomic submit" });
    await createFailure("AuditEvent", `NEW."targetType" = 'request' AND NEW."targetId" = ${draft.id}`);
    try {
      expect((await submit(owner, draft.id)).status).toBe(500);
    } finally {
      await dropFailure("AuditEvent");
    }
    const afterSubmit = await prisma().purchaseRequest.findUniqueOrThrow({ where: { id: draft.id }, include: { history: true } });
    expect(afterSubmit.status).toBe("DRAFT");
    expect(afterSubmit.submittedAt).toBeNull();
    expect(afterSubmit.history.filter((entry) => entry.action === "SUBMITTED")).toHaveLength(0);
    expect(await events("request", draft.id)).toHaveLength(0);

    // 2. The event insert fails: the administrator change is undone.
    await createFailure("AuditEvent", `NEW."targetType" = 'user' AND NEW."targetId" = ${ids.target}`);
    try {
      expect((await adminA.patch(`/api/admin/users/${ids.target}`).set("Origin", ORIGIN).send({ role: "APPROVER" })).status).toBe(500);
    } finally {
      await dropFailure("AuditEvent");
    }
    expect((await prisma().user.findUniqueOrThrow({ where: { id: ids.target } })).role).toBe("REQUESTER");

    // 3. The action itself fails (its history row cannot be written): no event and no change.
    const open = await createDraft(owner, { itemName: "F18D atomic approve" });
    expect((await submit(owner, open.id)).status).toBe(200);
    const eventsBefore = (await events("request", open.id)).length;
    await createFailure("RequestHistory", `NEW."requestId" = ${open.id}`);
    try {
      expect((await approve(approverA, open.id)).status).toBe(500);
    } finally {
      await dropFailure("RequestHistory");
    }
    expect((await prisma().purchaseRequest.findUniqueOrThrow({ where: { id: open.id } })).status).toBe("SUBMITTED");
    expect(await events("request", open.id)).toHaveLength(eventsBefore);
  });

  it("TEST-425 / AC-425: only an administrator reads the log, and a refusal carries no event data", async () => {
    const anonymous = await request(app).get("/api/admin/audit-log");
    expect(anonymous.status).toBe(401);
    for (const agent of [owner, approverA]) {
      const refused = await agent.get("/api/admin/audit-log");
      expect(refused.status).toBe(403);
      expect(refused.body.events).toBeUndefined();
      expect(JSON.stringify(refused.body)).not.toMatch(/REQUEST_|USER_CHANGED|targetType/);
    }
    expect((await adminA.get("/api/admin/audit-log")).status).toBe(200);
  });

  it("TEST-426 / AC-426: newest first with a stable cursor, with no gap and no repeat", async () => {
    const targetId = 987_654_321;
    const base = Date.parse("2026-03-01T10:00:00.000Z");
    const rows = [0, 1, 2, 3, 3, 3, 5].map((offset) => ({ action: "USER_CHANGED" as const, actorId: ids.adminA, targetType: "user", targetId, contextJson: { changed: ["role"] }, createdAt: new Date(base + offset * 1000) }));
    await prisma().auditEvent.createMany({ data: rows }); // three rows share one timestamp: the id breaks the tie
    const created = await prisma().auditEvent.findMany({ where: { targetId, targetType: "user" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
    expect(created).toHaveLength(7);

    const seen: number[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 10; page++) {
      const response: any = await adminA.get(`/api/admin/audit-log?targetType=user&targetId=${targetId}&limit=3${cursor ? `&cursor=${cursor}` : ""}`);
      expect(response.status).toBe(200);
      expect(response.body.page.limit).toBe(3);
      seen.push(...response.body.events.map((event: any) => event.id));
      if (page === 0) {
        // A newer event arrives between two pages: it must not move the next page.
        await prisma().auditEvent.create({ data: { action: "USER_CHANGED", actorId: ids.adminA, targetType: "user", targetId, contextJson: {}, createdAt: new Date(base + 60_000) } });
      }
      cursor = response.body.page.nextCursor;
      if (!cursor) break;
    }
    expect(seen).toEqual(created.map((row) => row.id));
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("TEST-427 / AC-427: filters narrow the result; invalid or repeated ones are 422 and never widen it", async () => {
    const draft = await createDraft(owner, { itemName: "F18D filters" });
    await submit(owner, draft.id);
    const byAction = await adminA.get(`/api/admin/audit-log?action=REQUEST_SUBMITTED&actorId=${ids.owner}&targetType=request&targetId=${draft.id}`);
    expect(byAction.status).toBe(200);
    expect(byAction.body.events).toHaveLength(1);
    expect(byAction.body.events[0]).toMatchObject({ action: "REQUEST_SUBMITTED", targetType: "request", targetId: draft.id, actor: { id: ids.owner } });
    const none = await adminA.get(`/api/admin/audit-log?action=REQUEST_SUBMITTED&actorId=${ids.approverA}&targetId=${draft.id}`);
    expect(none.body.events).toEqual([]);
    for (const query of ["action=NOPE", "actorId=abc", "actorId=0", "actorId=-1", "targetType=nope", "targetId=1.5", "limit=0", "limit=101", "limit=x", "cursor=%%%", "from=2026-02-30", "to=yesterday", "from=2026-12-05&to=2026-12-01", "action=REQUEST_SUBMITTED&action=REQUEST_APPROVED"]) {
      const response = await adminA.get(`/api/admin/audit-log?${query}`);
      expect(response.status, query).toBe(422);
      expect(response.body.code).toBe("VALIDATION_ERROR");
      expect(Object.keys(response.body.fields).length, query).toBeGreaterThan(0);
      expect(response.body.events, query).toBeUndefined();
    }
  });

  it("TEST-428 / AC-428: the date filters are whole calendar days in Bangkok", async () => {
    const targetId = 987_654_322;
    const instants = ["2026-02-01T16:59:59.999Z", "2026-02-01T17:00:00.000Z", "2026-02-02T16:59:59.999Z", "2026-02-02T17:00:00.000Z"];
    await prisma().auditEvent.createMany({ data: instants.map((at) => ({ action: "USER_CHANGED" as const, actorId: ids.adminA, targetType: "user", targetId, contextJson: {}, createdAt: new Date(at) })) });
    const at = async (query: string) => { const r = await adminA.get(`/api/admin/audit-log?targetType=user&targetId=${targetId}&${query}`); return r.body.events.map((event: any) => event.createdAt).reverse(); };
    // 1 February in Bangkok is 31 January 17:00Z to 1 February 16:59:59.999Z, 2 February is the next 24 hours.
    expect(await at("from=2026-02-01&to=2026-02-01")).toEqual(["2026-02-01T16:59:59.999Z"]);
    expect(await at("from=2026-02-02&to=2026-02-02")).toEqual(["2026-02-01T17:00:00.000Z", "2026-02-02T16:59:59.999Z"]);
    expect(await at("from=2026-02-03&to=2026-02-03")).toEqual(["2026-02-02T17:00:00.000Z"]);
    expect(await at("from=2026-02-02")).toEqual(["2026-02-01T17:00:00.000Z", "2026-02-02T16:59:59.999Z", "2026-02-02T17:00:00.000Z"]);
    expect(await at("to=2026-02-01")).toEqual(["2026-02-01T16:59:59.999Z"]);
  });
});
