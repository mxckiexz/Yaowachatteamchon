import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, cancel, createDraft, reject, submit } from "../helpers/requests.js";

// Test setup of the F-16 contract: temporary accounts only. The demo accounts are never changed.
const OWNER = "f16-owner@test.local";
const ADMIN = "f16-admin@test.local";
const APPROVERS = [0, 1, 2, 3, 4].map((n) => `f16-approver${n}@test.local`);
const USERS = [OWNER, ADMIN, ...APPROVERS];

type Agent = ReturnType<typeof request.agent>;
let owner: Agent;
let admin: Agent;
let a: Agent[] = []; // approver agents
let id: number[] = []; // approver ids
let ownerId = 0;
let adminId = 0;
const db = () => getPrisma() as any;

// A calendar day in Thailand, counted from today.
const day = (offset: number) => new Date(Date.now() + 7 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);
const asDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function removeDelegations() {
  const ids = [...id, ownerId, adminId];
  await db().delegation?.deleteMany({ where: { OR: [{ delegatorId: { in: ids } }, { delegateId: { in: ids } }] } });
}
async function resetAccounts() {
  await getPrisma().user.updateMany({ where: { id: { in: id } }, data: { role: "APPROVER", isActive: true } });
}

beforeAll(async () => {
  ownerId = (await createUser(OWNER, { name: "F16 owner" })).id;
  adminId = (await createUser(ADMIN, { role: "ADMIN", name: "F16 administrator" })).id;
  id = [];
  for (const [i, email] of APPROVERS.entries()) id.push((await createUser(email, { role: "APPROVER", name: `F16 approver ${i}` })).id);
  [owner, admin] = await Promise.all([OWNER, ADMIN].map((e) => loginAgent(e)));
  a = await Promise.all(APPROVERS.map((e) => loginAgent(e)));
});
beforeEach(async () => {
  // Each test starts without requests: an open step of an earlier test would protect its approver (F-13).
  await getPrisma().purchaseRequest.deleteMany({ where: { requesterId: { in: [...id, ownerId] } } });
  await removeDelegations();
  await resetAccounts();
});
afterAll(async () => {
  await removeDelegations();
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

const create = (agent: Agent, body: Record<string, unknown>) => agent.post("/api/delegations").set("Origin", ORIGIN).send(body);
const delegate = async (from: number, to: number, start = day(0), end = day(2)) => {
  const res = await create(a[from], { delegateId: id[to], startDate: start, endDate: end });
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.delegation;
};
const stored = (from: number, to: number, start: string, end: string) =>
  db().delegation.create({ data: { delegatorId: id[from], delegateId: id[to], startDate: asDate(start), endDate: asDate(end) } });
const cancelDelegation = (agent: Agent, delegationId: number | string) => agent.post(`/api/delegations/${delegationId}/cancel`).set("Origin", ORIGIN).send({});
const sendBack = (agent: Agent, requestId: number) => agent.post(`/api/requests/${requestId}/return`).set("Origin", ORIGIN).send({ reason: "Please correct it" });
const detail = (agent: Agent, requestId: number) => agent.get(`/api/requests/${requestId}`);
const reopen = (agent: Agent, requestId: number) => agent.post(`/api/requests/${requestId}/reopen`).set("Origin", ORIGIN).send({});

// A submitted request whose chain is the given approvers (by index).
async function chain(...steps: number[]) {
  const draft = await createDraft(owner);
  if (steps.length) {
    const put = await admin.put(`/api/requests/${draft.id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: steps.map((s) => id[s]) });
    expect(put.status).toBe(200);
  }
  const res = await submit(owner, draft.id);
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return draft.id;
}

async function state(requestId: number) {
  const p = db();
  return {
    request: await p.purchaseRequest.findUniqueOrThrow({ where: { id: requestId } }),
    history: await p.requestHistory.findMany({ where: { requestId }, orderBy: { id: "asc" } }),
    steps: await p.approvalStep.findMany({ where: { requestId }, orderBy: { stepNumber: "asc" } }),
    notifications: await p.notification.findMany({ where: { requestId }, orderBy: { id: "asc" } }),
  };
}
const shape = async (requestId: number) => {
  const s = await state(requestId);
  return { status: s.request.status, steps: s.steps.map((x: any) => x.status) };
};
const notes = async (requestId: number) =>
  (await state(requestId)).notifications.map((n: any) => `${n.type} to ${id.includes(n.recipientId) ? "a" + id.indexOf(n.recipientId) : "owner"} by ${id.includes(n.actorId) ? "a" + id.indexOf(n.actorId) : "owner"}`);

async function refused(requestId: number, call: () => PromiseLike<any>, status: number, code?: string) {
  const before = await state(requestId);
  const res = await call();
  expect(res.status, JSON.stringify(res.body)).toBe(status);
  if (code) expect(res.body.code).toBe(code);
  expect(await state(requestId)).toEqual(before);
}

// Holds a row lock in a separate transaction while `during` runs, so the order of two actions is fixed.
async function whileLocked(sql: string, during: (tx: any) => Promise<PromiseLike<any>[]>) {
  let pending: PromiseLike<any>[] = [];
  await getPrisma().$transaction(
    async (tx) => {
      await tx.$queryRawUnsafe(sql);
      pending = await during(tx);
    },
    { timeout: 15_000, maxWait: 15_000 }
  );
  return Promise.all(pending);
}
// supertest sends a request only when it is awaited or "then"-ed.
const start = (call: PromiseLike<any>) => Promise.resolve(call.then((r) => r));

describe("F-16 delegation", () => {
  it("TEST-368 / AC-337: creates delegations for today and later; the caller is the delegator", async () => {
    const now = await create(a[0], { delegateId: id[1], startDate: day(0), endDate: day(1), delegatorId: id[2] });
    expect(now.status).toBe(201);
    expect(Object.keys(now.body.delegation)).toEqual(["id", "delegator", "delegate", "startDate", "endDate", "status", "createdAt", "cancelledAt"]);
    expect(now.body.delegation).toMatchObject({ delegator: { id: id[0], name: "F16 approver 0" }, delegate: { id: id[1], name: "F16 approver 1" }, startDate: day(0), endDate: day(1), status: "ACTIVE", cancelledAt: null });
    const later = await delegate(0, 1, day(5), day(6));
    expect(later.status).toBe("SCHEDULED");
    expect(await db().delegation.count({ where: { delegatorId: id[2] } })).toBe(0);
  });

  it("TEST-369 / AC-338: a bad delegate or date is 422 on its field and stores nothing; 30 days pass, 31 do not", async () => {
    const good = { delegateId: id[1], startDate: day(0), endDate: day(1) };
    await getPrisma().user.update({ where: { id: id[4] }, data: { isActive: false } });
    const cases: [Record<string, unknown>, string][] = [
      [{ delegateId: id[0] }, "delegateId"], [{ delegateId: ownerId }, "delegateId"], [{ delegateId: adminId }, "delegateId"],
      [{ delegateId: id[4] }, "delegateId"], [{ delegateId: 999_999_999 }, "delegateId"], [{ delegateId: "1" }, "delegateId"], [{ delegateId: undefined }, "delegateId"],
      [{ startDate: undefined }, "startDate"], [{ startDate: "01-12-2026" }, "startDate"], [{ endDate: "2027-02-30" }, "endDate"], [{ endDate: 20270101 }, "endDate"],
      [{ startDate: day(-1) }, "startDate"], [{ startDate: day(3), endDate: day(2) }, "endDate"], [{ startDate: day(0), endDate: day(30) }, "endDate"],
    ];
    for (const [change, field] of cases) {
      const res = await create(a[0], { ...good, ...change });
      expect(res.status, JSON.stringify(change)).toBe(422);
      expect(res.body.code).toBe("VALIDATION_ERROR");
      expect(Object.keys(res.body.fields), JSON.stringify(change)).toContain(field);
    }
    expect(await db().delegation.count({ where: { delegatorId: id[0] } })).toBe(0);
    await delegate(0, 1, day(0), day(29)); // 30 days, both ends included
  });

  it("TEST-370 / AC-339: periods of one delegator never overlap, also when created at the same time; mutual delegations both succeed", async () => {
    const first = await delegate(0, 1, day(3), day(5));
    for (const [s, e] of [[day(5), day(7)], [day(1), day(3)], [day(4), day(4)], [day(2), day(8)]]) {
      const res = await create(a[0], { delegateId: id[2], startDate: s, endDate: e });
      expect(res.status).toBe(409);
      expect(res.body.code).toBe("DELEGATION_OVERLAP");
    }
    await delegate(0, 2, day(6), day(7));
    await delegate(0, 2, day(1), day(2));
    expect((await cancelDelegation(a[0], first.id)).status).toBe(200);
    await delegate(0, 3, day(3), day(5));
    for (let round = 0; round < 20; round++) {
      await removeDelegations();
      const [x, y] = await Promise.all([1, 2].map((to) => create(a[0], { delegateId: id[to], startDate: day(1), endDate: day(2) })));
      expect([x.status, y.status].sort(), `same delegator, round ${round}`).toEqual([201, 409]);
      expect(await db().delegation.count({ where: { delegatorId: id[0] } })).toBe(1);
      const [m, n] = await Promise.all([
        create(a[3], { delegateId: id[4], startDate: day(1), endDate: day(2) }),
        create(a[4], { delegateId: id[3], startDate: day(1), endDate: day(2) }),
      ]);
      expect([m.status, n.status], `each other, round ${round}`).toEqual([201, 201]);
    }
  });

  it("TEST-371 / AC-340: session, role, origin and ownership; a user sees only their own delegations and no e-mail address", async () => {
    const mine = await delegate(0, 1);
    await delegate(2, 0, day(4), day(5));
    await delegate(3, 4);
    const routes = [["get", "/api/delegations"], ["get", "/api/delegations/candidates"], ["post", "/api/delegations"], ["post", `/api/delegations/${mine.id}/cancel`]] as const;
    for (const [method, path] of routes) {
      expect((await (request(app) as any)[method](path).set("Origin", ORIGIN)).status, path).toBe(401);
      for (const agent of [owner, admin]) expect((await (agent as any)[method](path).set("Origin", ORIGIN)).status, path).toBe(403);
    }
    expect((await a[0].post("/api/delegations").set("Origin", "http://evil.example.test").send({ delegateId: id[1], startDate: day(9), endDate: day(9) })).status).toBe(403);
    expect((await a[0].post(`/api/delegations/${mine.id}/cancel`).set("Origin", "http://evil.example.test")).status).toBe(403);
    const list = await a[0].get("/api/delegations");
    expect(list.body.given.map((d: any) => d.delegate.id)).toEqual([id[1]]);
    expect(list.body.received.map((d: any) => d.delegator.id)).toEqual([id[2]]);
    for (const agent of [a[1], a[3]]) {
      const res = await cancelDelegation(agent, mine.id);
      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NOT_FOUND");
    }
    const candidates = await a[0].get("/api/delegations/candidates");
    const names = candidates.body.approvers.map((x: any) => x.name);
    expect(names).toEqual([...names].sort());
    expect(candidates.body.approvers.some((x: any) => x.id === id[0])).toBe(false);
    for (const x of candidates.body.approvers) expect(Object.keys(x)).toEqual(["id", "name"]);
    expect(JSON.stringify([list.body, candidates.body, mine])).not.toContain("@");
  });

  it("TEST-372 / AC-341: scheduled and active ones are cancelled and kept; cancelled, ended and unknown ones are refused", async () => {
    const active = await delegate(0, 1);
    const scheduled = await delegate(0, 1, day(5), day(6));
    for (const row of [active, scheduled]) {
      const res = await cancelDelegation(a[0], row.id);
      expect(res.status).toBe(200);
      expect(res.body.delegation.status).toBe("CANCELLED");
      expect(res.body.delegation.cancelledAt).toEqual(expect.any(String));
      const again = await cancelDelegation(a[0], row.id);
      expect(again.status).toBe(409);
      expect(again.body.code).toBe("DELEGATION_NOT_ACTIVE");
    }
    const ended = await stored(0, 1, day(-5), day(-1));
    expect((await cancelDelegation(a[0], ended.id)).body.code).toBe("DELEGATION_NOT_ACTIVE");
    for (const bad of ["abc", 999_999_999]) {
      const res = await cancelDelegation(a[0], bad);
      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NOT_FOUND");
    }
    expect(await db().delegation.count({ where: { delegatorId: id[0] } })).toBe(3);
  });

  it("TEST-373 / AC-342: effective from the first to the last moment in Thailand, whatever the server time zone", async () => {
    await removeDelegations();
    const row = await stored(0, 2, "2026-12-01", "2026-12-03");
    const statusAt = async (iso: string) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(iso));
      try {
        const list = (await a[0].get("/api/delegations")).body.given.find((d: any) => d.id === row.id);
        return list.status;
      } finally {
        vi.useRealTimers();
      }
    };
    const zone = process.env.TZ;
    try {
      for (const tz of ["UTC", "America/Los_Angeles", "Asia/Tokyo"]) {
        process.env.TZ = tz;
        expect(await statusAt("2026-11-30T16:59:59.999Z"), tz).toBe("SCHEDULED");
        expect(await statusAt("2026-11-30T17:00:00.000Z"), tz).toBe("ACTIVE");
        expect(await statusAt("2026-12-03T16:59:59.999Z"), tz).toBe("ACTIVE");
        expect(await statusAt("2026-12-03T17:00:00.000Z"), tz).toBe("ENDED");
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
    // And through the API: a stored delegation that ended yesterday gives no right.
    await stored(0, 3, day(-3), day(-1));
    const r = await chain(0);
    await refused(r, () => approve(a[3], r), 403, "NOT_CURRENT_APPROVER");
    await stored(0, 2, day(0), day(0));
    expect((await approve(a[2], r)).status).toBe(200);
  });

  it("TEST-374 / AC-343: a delegate approves an intermediate step, a final step, rejects and returns, with the same lifecycle results; the delegator also acts", async () => {
    await delegate(0, 2);
    // What happened, without who did it. The extra notification to the delegate is the one stated difference.
    const effects = async (requestId: number) => {
      const s = await state(requestId);
      return {
        status: s.request.status,
        steps: s.steps.map((x: any) => x.status),
        history: s.history.map((h: any) => [h.action, h.fromStatus, h.toStatus, h.comment]),
        notifications: s.notifications.filter((n: any) => !(n.type === "SUBMITTED" && n.recipientId === id[2])).map((n: any) => `${n.type} to ${n.recipientId}`).sort(),
      };
    };
    const cases = [
      { name: "intermediate approval", steps: [0, 1], before: [] as number[], act: (agent: Agent, r: number) => approve(agent, r, "Fine"), expected: { status: "SUBMITTED", steps: ["APPROVED", "CURRENT"] } },
      { name: "final approval", steps: [4, 0], before: [4], act: (agent: Agent, r: number) => approve(agent, r, "Fine"), expected: { status: "APPROVED", steps: ["APPROVED", "APPROVED"] } },
      { name: "rejection", steps: [0, 1], before: [], act: (agent: Agent, r: number) => reject(agent, r, "Over the budget"), expected: { status: "REJECTED", steps: ["REJECTED", "WAITING"] } },
      { name: "return", steps: [0, 1], before: [], act: (agent: Agent, r: number) => sendBack(agent, r), expected: { status: "DRAFT", steps: ["PLANNED", "PLANNED"] } },
    ];
    for (const one of cases) {
      // Separate requests: one delegate never decides two steps of the same request.
      const results = [];
      for (const actor of [0, 2]) {
        const r = await chain(...one.steps);
        for (const earlier of one.before) expect((await approve(a[earlier], r)).status, one.name).toBe(200);
        const res = await one.act(a[actor], r);
        expect(res.status, `${one.name}: ${JSON.stringify(res.body)}`).toBe(200);
        results.push(await effects(r));
        // The open step would otherwise protect its approver in the next case.
        await cancel(owner, r);
      }
      expect(results[0], one.name).toMatchObject(one.expected);
      expect(results[1], one.name).toEqual(results[0]);
    }
    // The delegator keeps the right.
    const own = await chain(0);
    expect((await approve(a[0], own)).status).toBe(200);
  });

  it("TEST-375 / AC-344: no right before, after or after a cancel, with an inactive or changed account, on another step, or through a second delegation", async () => {
    const r = await chain(0, 1);
    const none = () => refused(r, () => approve(a[2], r), 403, "NOT_CURRENT_APPROVER");
    await none();
    await delegate(0, 2, day(1), day(2)); // scheduled
    await none();
    await removeDelegations();
    await stored(0, 2, day(-4), day(-1)); // ended
    await none();
    await removeDelegations();
    const row = await delegate(0, 2);
    expect((await cancelDelegation(a[0], row.id)).status).toBe(200);
    await none();
    await delegate(0, 2);
    for (const change of [{ isActive: false }, { role: "REQUESTER" as const }]) {
      await getPrisma().user.update({ where: { id: id[2] }, data: change });
      const res = await approve(a[2], r);
      expect([401, 403]).toContain(res.status);
      expect((await shape(r)).steps).toEqual(["CURRENT", "WAITING"]);
      await resetAccounts();
    }
    for (const change of [{ isActive: false }, { role: "REQUESTER" as const }]) {
      await getPrisma().user.update({ where: { id: id[0] }, data: change }); // the delegator
      await none();
      await resetAccounts();
    }
    await removeDelegations();
    await delegate(1, 2); // another approver's step is current
    await none();
    await removeDelegations();
    await delegate(0, 3); // A to B, B to C: C gets nothing from A
    await delegate(3, 2);
    await none();
    await refused(r, () => reject(a[2], r, "Not allowed here"), 403, "NOT_CURRENT_APPROVER");
    await refused(r, () => sendBack(a[2], r), 403, "NOT_CURRENT_APPROVER");
  });

  it("TEST-376 / AC-345: a delegate in the chain, one who already decided, and the requester cannot act; allowed again after a new submit", async () => {
    await delegate(0, 1);
    const later = await chain(0, 1);
    await refused(later, () => approve(a[1], later), 403, "DELEGATE_NOT_ALLOWED");
    await refused(later, () => sendBack(a[1], later), 403, "DELEGATE_NOT_ALLOWED");
    const earlier = await chain(1, 0);
    expect((await approve(a[1], earlier)).status).toBe(200);
    await refused(earlier, () => approve(a[1], earlier), 403, "DELEGATE_NOT_ALLOWED");
    await removeDelegations();
    await delegate(0, 2);
    await delegate(1, 2);
    const twice = await chain(0, 1);
    expect((await approve(a[2], twice)).status).toBe(200);
    await refused(twice, () => approve(a[2], twice), 403, "DELEGATE_NOT_ALLOWED");
    expect((await sendBack(a[1], twice)).status).toBe(200);
    expect((await submit(owner, twice)).status).toBe(200);
    expect((await approve(a[2], twice)).status).toBe(200);
    expect((await approve(a[1], twice)).status).toBe(200);
    // The requester is also a delegate: the existing answers for their own request.
    await removeDelegations();
    await delegate(0, 3);
    const draft = await createDraft(a[3]);
    expect((await admin.put(`/api/requests/${draft.id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: [id[0]] })).status).toBe(200);
    expect((await submit(a[3], draft.id)).status).toBe(200);
    await refused(draft.id, () => approve(a[3], draft.id), 403, "SELF_APPROVAL");
    await refused(draft.id, () => sendBack(a[3], draft.id), 404, "NOT_FOUND");
  });

  it("TEST-377 / AC-346: the extra fields appear only for a delegate's action; a return clears the step field and keeps the history", async () => {
    await delegate(0, 2);
    const r = await chain(0, 1);
    expect((await approve(a[2], r, "For approver 0")).status).toBe(200);
    let body = (await detail(owner, r)).body.request;
    const by = { id: id[2], name: "F16 approver 2" };
    const behalf = { id: id[0], name: "F16 approver 0" };
    expect(body.approvalSteps[0].decidedByDelegate).toEqual(by);
    expect(body.approvalSteps[0].approver).toEqual(behalf);
    expect("decidedByDelegate" in body.approvalSteps[1]).toBe(false);
    const entry = body.history.at(-1);
    expect(entry.actor).toEqual(by);
    expect(entry.onBehalfOf).toEqual(behalf);
    expect(body.history.filter((h: any) => "onBehalfOf" in h)).toHaveLength(1);
    expect((await a[2].get(`/api/requests/${r}/approval-steps`)).body.steps[0].decidedByDelegate).toEqual(by);
    expect((await sendBack(a[1], r)).status).toBe(200);
    body = (await detail(owner, r)).body.request;
    expect(body.approvalSteps.every((s: any) => !("decidedByDelegate" in s))).toBe(true);
    expect(body.history.filter((h: any) => h.onBehalfOf?.id === id[0])).toHaveLength(1);
    expect("onBehalfOf" in body.history.at(-1)).toBe(false);
    expect((await submit(owner, r)).status).toBe(200);
    const back = await sendBack(a[2], r);
    expect(back.body.request.history.at(-1)).toMatchObject({ action: "RETURNED", actor: by, onBehalfOf: behalf });
    const rejected = await chain(0);
    expect((await reject(a[2], rejected, "Over the budget")).body.request.approvalSteps[0].decidedByDelegate).toEqual(by);
    // Lab 7: a reopen of a request that the delegate rejected resets the steps, including the delegate field; the history keeps both names.
    expect((await reopen(owner, rejected)).status).toBe(200);
    const reopened = (await detail(owner, rejected)).body.request;
    expect(reopened.status).toBe("DRAFT");
    expect(reopened.approvalSteps.every((s: any) => !("decidedByDelegate" in s))).toBe(true);
    expect(reopened.history.filter((h: any) => h.onBehalfOf?.id === id[0])).toHaveLength(1);
    expect(reopened.history.at(-1)).toMatchObject({ action: "REOPENED" });
    expect("onBehalfOf" in reopened.history.at(-1)).toBe(false);
    expect((await db().approvalStep.findMany({ where: { requestId: rejected } })).every((s: any) => s.decidedByDelegateId === null)).toBe(true);
    const plain = await chain(0);
    const own = (await approve(a[0], plain)).body.request;
    expect("decidedByDelegate" in own.approvalSteps[0]).toBe(false);
    expect((await detail(owner, plain)).body.request.history.some((h: any) => "onBehalfOf" in h)).toBe(false);
  });

  it("TEST-378 / AC-347: the assigned approver and an allowed effective delegate are each notified once; nobody else", async () => {
    await delegate(0, 2);
    await delegate(1, 3);
    const r = await chain(0, 1);
    expect((await notes(r)).sort()).toEqual(["SUBMITTED to a0 by owner", "SUBMITTED to a2 by owner"]);
    await refused(r, () => approve(a[3], r), 403, "NOT_CURRENT_APPROVER");
    expect((await approve(a[2], r)).status).toBe(200);
    expect((await notes(r)).slice(2).sort()).toEqual(["SUBMITTED to a1 by owner", "SUBMITTED to a3 by owner"]);
    expect((await approve(a[3], r)).status).toBe(200);
    expect((await notes(r)).slice(4)).toEqual(["APPROVED to owner by a3"]);
    await removeDelegations();
    await delegate(0, 2, day(1), day(2)); // not effective yet
    expect(await notes(await chain(0))).toEqual(["SUBMITTED to a0 by owner"]);
    await removeDelegations();
    await delegate(0, 1); // in the chain, so not allowed
    expect(await notes(await chain(0, 1))).toEqual(["SUBMITTED to a0 by owner"]);
    await removeDelegations();
    await delegate(0, 2);
    const unconfigured = await chain();
    const all = await notes(unconfigured);
    expect(all.filter((n: string) => n.startsWith("SUBMITTED to a2 "))).toHaveLength(1);
  });

  it("TEST-379 / AC-348: assigned approver against delegate, a cancel against a decision, and a chain that moves during a call", async () => {
    const offsets = [0, 1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40];
    const delayed = async (ms: number, call: () => PromiseLike<any>) => { await sleep(ms); return call(); };
    // Either action may start first: the even rounds delay the second one, the odd rounds the first one.
    const gap = (round: number): [number, number] => (round % 2 === 0 ? [0, offsets[round]] : [offsets[round], 0]);
    for (let round = 0; round < offsets.length; round++) {
      await removeDelegations();
      await delegate(0, 2);
      const r = await chain(0, 1);
      const [first, second] = gap(round);
      const [x, y] = await Promise.all([delayed(first, () => approve(a[0], r)), delayed(second, () => approve(a[2], r))]);
      expect([x.status, y.status].filter((s) => s === 200), `two approvers, round ${round}`).toHaveLength(1);
      expect((await shape(r)).steps).toEqual(["APPROVED", "CURRENT"]);
      expect((await state(r)).history.filter((h: any) => h.action === "STEP_APPROVED")).toHaveLength(1);
    }
    for (let round = 0; round < offsets.length; round++) {
      await removeDelegations();
      const row = await delegate(0, 2);
      const r = await chain(0);
      const [first, second] = gap(round);
      const [decision, cancelled] = await Promise.all([
        delayed(first, () => approve(a[2], r)),
        delayed(second, () => cancelDelegation(a[0], row.id)),
      ]);
      expect(cancelled.status).toBe(200);
      const status = (await shape(r)).status;
      expect(status, `cancel against decision, round ${round}`).toBe(decision.status === 200 ? "APPROVED" : "SUBMITTED");
      if (decision.status !== 200) expect([403, 409]).toContain(decision.status);
      await cancel(owner, r);
    }
    for (let round = 0; round < offsets.length; round++) {
      await removeDelegations();
      await delegate(0, 2);
      await delegate(1, 2);
      const r = await chain(0, 1);
      const [first, second] = gap(round);
      const [assigned, viaDelegate] = await Promise.all([
        delayed(first, () => approve(a[0], r)),
        delayed(second, () => approve(a[2], r)),
      ]);
      // Two outcomes are right. Either one call decides step 1 and the other one changes nothing, or the delegate's call
      // was first checked after step 1 was committed, so it was made for step 2, which that delegate may decide.
      // A call that was running while the chain moved is the fixed case below.
      const label = `step 1 against both delegations, round ${round}`;
      const decisions = (await state(r)).history.filter((h: any) => h.action === "STEP_APPROVED" || h.action === "APPROVED").map((h: any) => [h.actorId, h.onBehalfOfId]);
      const codes = [assigned.status, viaDelegate.status];
      if (codes.every((c) => c === 200)) {
        expect(await shape(r), label).toEqual({ status: "APPROVED", steps: ["APPROVED", "APPROVED"] });
        expect(decisions, label).toEqual([[id[0], null], [id[2], id[1]]]);
      } else {
        expect(codes.filter((c) => c === 200), label).toHaveLength(1);
        expect(codes.every((c) => [200, 403, 409].includes(c)), label).toBe(true);
        expect(await shape(r), label).toEqual({ status: "SUBMITTED", steps: ["APPROVED", "CURRENT"] });
        expect(decisions, label).toEqual([viaDelegate.status === 200 ? [id[2], id[0]] : [id[0], null]]);
      }
      await cancel(owner, r);
    }
    // A cancel that commits while the decision waits for the request row: the check inside the transaction refuses it.
    await removeDelegations();
    const row = await delegate(0, 2);
    const held = await chain(0);
    const [waited] = await whileLocked(`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${held} FOR UPDATE`, async () => {
      const call = start(approve(a[2], held));
      await sleep(400);
      expect((await cancelDelegation(a[0], row.id)).status).toBe(200);
      return [call];
    });
    expect([403, 409]).toContain(waited.status);
    expect((await shape(held)).status).toBe("SUBMITTED");
    // A cancel that holds the delegation row: the decision waits for it and then sees the cancel.
    await removeDelegations();
    const second = await delegate(0, 2);
    const locked = await chain(0);
    const [afterCancel] = await whileLocked(`SELECT "id" FROM "Delegation" WHERE "id" = ${second.id} FOR UPDATE`, async (tx) => {
      const call = start(approve(a[2], locked));
      await sleep(500);
      await tx.$executeRawUnsafe(`UPDATE "Delegation" SET "cancelledAt" = now() WHERE "id" = ${second.id}`);
      return [call];
    });
    expect([403, 409]).toContain(afterCancel.status);
    expect((await shape(locked)).status).toBe("SUBMITTED");
    // The same two orders for a return by the delegate.
    await removeDelegations();
    const third = await delegate(0, 2);
    const heldReturn = await chain(0);
    const [waitedReturn] = await whileLocked(`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${heldReturn} FOR UPDATE`, async () => {
      const call = start(sendBack(a[2], heldReturn));
      await sleep(400);
      expect((await cancelDelegation(a[0], third.id)).status).toBe(200);
      return [call];
    });
    expect([403, 409]).toContain(waitedReturn.status);
    expect((await shape(heldReturn)).status).toBe("SUBMITTED");
    await removeDelegations();
    const fourth = await delegate(0, 2);
    const lockedReturn = await chain(0);
    const [returnAfterCancel] = await whileLocked(`SELECT "id" FROM "Delegation" WHERE "id" = ${fourth.id} FOR UPDATE`, async (tx) => {
      const call = start(sendBack(a[2], lockedReturn));
      await sleep(500);
      await tx.$executeRawUnsafe(`UPDATE "Delegation" SET "cancelledAt" = now() WHERE "id" = ${fourth.id}`);
      return [call];
    });
    expect([403, 409]).toContain(returnAfterCancel.status);
    expect((await shape(lockedReturn)).status).toBe("SUBMITTED");
    // The delegate of both approvers calls for step 1; step 1 is approved first. The call must not decide step 2.
    await removeDelegations();
    await delegate(0, 2);
    await delegate(1, 2);
    const moving = await chain(0, 1);
    const [first, late] = await whileLocked(`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${moving} FOR UPDATE`, async () => {
      const one = start(approve(a[0], moving));
      await sleep(400);
      const two = start(approve(a[2], moving));
      await sleep(400);
      return [one, two];
    });
    expect(first.status).toBe(200);
    expect([403, 409]).toContain(late.status);
    expect(await shape(moving)).toEqual({ status: "SUBMITTED", steps: ["APPROVED", "CURRENT"] });
  });

  it("TEST-380 / AC-349: a failed history or notification insert during a delegate's decision changes nothing", async () => {
    await delegate(0, 2);
    for (const table of ["RequestHistory", "Notification"]) {
      const r = await chain(0, 1);
      await getPrisma().$executeRawUnsafe(`CREATE OR REPLACE FUNCTION f16_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced by F-16 test'; END $$`);
      await getPrisma().$executeRawUnsafe(`CREATE TRIGGER f16_fail_trigger BEFORE INSERT ON "${table}" FOR EACH ROW WHEN (NEW."requestId" = ${r}) EXECUTE FUNCTION f16_fail()`);
      try {
        await refused(r, () => approve(a[2], r), 500);
      } finally {
        await getPrisma().$executeRawUnsafe(`DROP TRIGGER f16_fail_trigger ON "${table}"`);
        await getPrisma().$executeRawUnsafe(`DROP FUNCTION f16_fail()`);
      }
    }
  });

  it("TEST-381 / AC-350: a delegation changes nothing anyone can see; actingFor only on a request the caller may decide now", async () => {
    const mine = await chain(0);
    const draft = (await createDraft(owner)).id;
    const views = async () => {
      const out: unknown[] = [];
      for (const agent of [owner, a[0], a[2], admin]) {
        out.push((await agent.get("/api/reports/export.csv")).text);
        for (const path of ["/api/requests?scope=mine", "/api/dashboard", "/api/reports/summary"]) out.push((await agent.get(path)).body);
        for (const r of [mine, draft]) {
          const res = await detail(agent, r);
          const { actingFor: _ignored, ...rest } = res.body.request ?? {};
          out.push([res.status, rest]);
        }
      }
      for (const agent of [a[0], a[2]]) out.push((await agent.get("/api/requests?scope=review")).body);
      return out;
    };
    const before = await views();
    await delegate(0, 2);
    expect(await views()).toEqual(before);
    expect((await detail(a[2], mine)).body.request.actingFor).toEqual({ id: id[0], name: "F16 approver 0" });
    for (const agent of [owner, a[0], a[3], admin]) expect("actingFor" in (await detail(agent, mine)).body.request).toBe(false);
    const blocked = await chain(0, 2);
    expect("actingFor" in (await detail(a[2], blocked)).body.request).toBe(false);
    await approve(a[2], mine);
    expect("actingFor" in (await detail(a[2], mine)).body.request).toBe(false);
  });

  it("TEST-382 / AC-351: a request with an empty chain behaves as before", async () => {
    await delegate(0, 2);
    const r = await chain();
    expect("actingFor" in (await detail(a[2], r)).body.request).toBe(false);
    const res = await approve(a[3], r);
    expect(res.status).toBe(200);
    expect(res.body.request.status).toBe("APPROVED");
    const history = (await detail(owner, r)).body.request.history;
    expect(history.some((h: any) => "onBehalfOf" in h)).toBe(false);
    const other = await chain();
    expect((await sendBack(a[2], other)).status).toBe(200);
    expect((await detail(owner, other)).body.request.history.at(-1).onBehalfOf).toBeUndefined();
  });

  it("TEST-383 / AC-352: a delegate's role and state can change; an assigned approver stays protected", async () => {
    await delegate(0, 2);
    const r = await chain(0);
    const change = (target: number, body: object) => admin.patch(`/api/admin/users/${target}`).set("Origin", ORIGIN).send(body);
    expect((await change(id[2], { role: "REQUESTER" })).status).toBe(200);
    expect((await approve(a[2], r)).status).toBe(403);
    expect((await change(id[2], { role: "APPROVER" })).status).toBe(200);
    expect((await change(id[2], { isActive: false })).status).toBe(200);
    expect((await approve(a[2], r)).status).toBe(401);
    expect((await change(id[2], { isActive: true })).status).toBe(200);
    const guarded = await change(id[0], { isActive: false });
    expect(guarded.status).toBe(409);
    expect(guarded.body.code).toBe("APPROVER_IN_USE");
    const agent = await loginAgent(APPROVERS[2]);
    expect((await approve(agent, r)).status).toBe(200);
    await cancel(owner, r);
  });
});
