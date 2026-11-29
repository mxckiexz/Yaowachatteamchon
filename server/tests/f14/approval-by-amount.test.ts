import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { calculateTotalSatang } from "../../src/money.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, cancel, createBody, createDraft, reject, submit } from "../helpers/requests.js";

// Test setup of the F-14 contract: temporary accounts only. The demo accounts are never changed.
const OWNER = "f14-owner@test.local";
const OTHER = "f14-other@test.local";
const ADMIN = "f14-admin@test.local";
const APPROVERS = [1, 2, 3, 4, 5].map((n) => `f14-approver${n}@test.local`);
const USERS = [OWNER, OTHER, ADMIN, ...APPROVERS];

type Agent = ReturnType<typeof request.agent>;
let owner: Agent;
let other: Agent;
let admin: Agent;
let approvers: Agent[] = [];
let ownerId = 0;
let approverIds: number[] = [];

beforeAll(async () => {
  ownerId = (await createUser(OWNER, { name: "F14 owner" })).id;
  await createUser(OTHER, { name: "F14 other" });
  await createUser(ADMIN, { role: "ADMIN", name: "F14 administrator" });
  approverIds = [];
  for (const [i, email] of APPROVERS.entries()) approverIds.push((await createUser(email, { role: "APPROVER", name: `F14 approver ${i + 1}` })).id);
  [owner, other, admin] = await Promise.all([OWNER, OTHER, ADMIN].map((email) => loginAgent(email)));
  approvers = await Promise.all(APPROVERS.map((email) => loginAgent(email)));
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

const NO_STEPS_MAX = 10_000;
const TWO_STEPS_MIN = 10_000.01;
const TWO_STEPS_MAX = 100_000;
const THREE_STEPS_MIN = 100_000.01;

const draftOf = (baht: number, agent: Agent = owner) => createDraft(agent, { quantity: 1, unitPrice: baht });
const putSteps = (id: number, ids: number[]) => admin.put(`/api/requests/${id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: ids });
const detail = (agent: Agent, id: number) => agent.get(`/api/requests/${id}`);
const edit = (id: number, body: Record<string, unknown>) => owner.patch(`/api/requests/${id}`).set("Origin", ORIGIN).send(body);
const sendBack = (agent: Agent, id: number) => agent.post(`/api/requests/${id}/return`).set("Origin", ORIGIN).send({ reason: "Please correct it" });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function chain(id: number, count: number) {
  expect((await putSteps(id, approverIds.slice(0, count))).status).toBe(200);
}

const refusal = (required: number, configured: number) => ({
  error: `This amount needs at least ${required} approval steps. Ask the administrator to set them.`,
  code: "APPROVAL_STEPS_REQUIRED",
  requiredSteps: required,
  configuredSteps: configured,
});

// Everything a refused submit must leave alone.
async function stored(id: number) {
  const prisma = getPrisma();
  return {
    request: await prisma.purchaseRequest.findUniqueOrThrow({ where: { id } }),
    history: await prisma.requestHistory.findMany({ where: { requestId: id }, orderBy: { id: "asc" } }),
    steps: await prisma.approvalStep.findMany({ where: { requestId: id }, orderBy: { stepNumber: "asc" } }),
    notifications: await prisma.notification.findMany({ where: { requestId: id }, orderBy: { id: "asc" } }),
  };
}

const stepStatuses = async (id: number) => (await stored(id)).steps.map((s) => s.status);

// A submitted request must always have at least the steps its stored amount needs.
async function expectEnoughSteps(id: number, round: string) {
  const { request: row, steps } = await stored(id);
  if (row.status !== "SUBMITTED") return;
  const total = Number(row.totalSatang);
  const needed = total <= 1_000_000 ? 0 : total <= 10_000_000 ? 2 : 3;
  expect(steps.length, `${round}: submitted with ${steps.length} step(s) for ${total} satang`).toBeGreaterThanOrEqual(needed);
}

describe("F-14 approval by amount", () => {
  it("TEST-352 / AC-321: the needed number of steps at the four boundaries, in satang", async () => {
    const rulesModule = "../../src/approvalRules.js";
    const { requiredApprovalSteps } = await import(rulesModule);
    expect(requiredApprovalSteps(1)).toBe(0);
    expect(requiredApprovalSteps(1_000_000)).toBe(0);
    expect(requiredApprovalSteps(1_000_001)).toBe(2);
    expect(requiredApprovalSteps(10_000_000)).toBe(2);
    expect(requiredApprovalSteps(10_000_001)).toBe(3);
    // Several units: 3 x 3,333.34 = 10,000.02 and 3 x 3,333.33 = 9,999.99.
    expect(calculateTotalSatang(3, 333_334)).toBe(1_000_002);
    expect(requiredApprovalSteps(calculateTotalSatang(3, 333_334))).toBe(2);
    expect(requiredApprovalSteps(calculateTotalSatang(3, 333_333))).toBe(0);
    // The stored column is a bigint.
    expect(requiredApprovalSteps(BigInt(10_000_001))).toBe(3);
  });

  it("TEST-353 / AC-322: up to 10,000.00 an empty chain or a chain of any allowed length is accepted", async () => {
    const plain = await draftOf(NO_STEPS_MAX);
    expect((await submit(owner, plain.id)).status).toBe(200);
    expect((await approve(approvers[1], plain.id)).body.request.status).toBe("APPROVED");

    const one = await draftOf(100.5);
    await chain(one.id, 1);
    expect((await submit(owner, one.id)).status).toBe(200);
    expect((await approve(approvers[1], one.id)).status).toBe(403);
    expect((await approve(approvers[0], one.id)).body.request.status).toBe("APPROVED");

    const five = await draftOf(NO_STEPS_MAX);
    await chain(five.id, 5);
    expect((await submit(owner, five.id)).status).toBe(200);
    expect(await stepStatuses(five.id)).toEqual(["CURRENT", "WAITING", "WAITING", "WAITING", "WAITING"]);
  });

  it("TEST-354 / AC-323: 10,000.01 with fewer than 2 steps is refused with the exact body and nothing changes", async () => {
    for (const count of [0, 1]) {
      const draft = await draftOf(TWO_STEPS_MIN);
      await chain(draft.id, count);
      const before = await stored(draft.id);
      const res = await submit(owner, draft.id);
      expect(res.status).toBe(422);
      expect(res.body).toEqual(refusal(2, count));
      expect(await stored(draft.id)).toEqual(before);
      expect(before.request.status).toBe("DRAFT");
      expect(before.notifications).toEqual([]);
    }
  });

  it("TEST-355 / AC-324: above 100,000.00, 0 to 2 steps are refused and 3 to 5 accepted", async () => {
    for (const count of [0, 1, 2, 3, 4, 5]) {
      const draft = await draftOf(THREE_STEPS_MIN);
      await chain(draft.id, count);
      const res = await submit(owner, draft.id);
      if (count < 3) {
        expect(res.status, `${count} steps`).toBe(422);
        expect(res.body).toEqual(refusal(3, count));
      } else {
        expect(res.status, `${count} steps`).toBe(200);
        expect(res.body.request.status).toBe("SUBMITTED");
      }
    }
    // The top of the middle band still needs only 2.
    const edge = await draftOf(TWO_STEPS_MAX);
    await chain(edge.id, 2);
    expect((await submit(owner, edge.id)).status).toBe(200);
  });

  it("TEST-356 / AC-325: an accepted submit behaves as F-13 and only the first approver is told", async () => {
    const draft = await draftOf(TWO_STEPS_MIN);
    await chain(draft.id, 2);
    expect((await submit(owner, draft.id)).status).toBe(200);
    expect(await stepStatuses(draft.id)).toEqual(["CURRENT", "WAITING"]);
    const notes = (await stored(draft.id)).notifications;
    expect(notes.map((n) => [n.type, n.recipientId, n.actorId])).toEqual([["SUBMITTED", approverIds[0], ownerId]]);
  });

  it("TEST-357 / AC-326: the amount stored at submit counts and a total sent by the client is ignored", async () => {
    const raised = await draftOf(TWO_STEPS_MIN);
    await chain(raised.id, 2);
    expect((await edit(raised.id, { unitPrice: THREE_STEPS_MIN, total: 1 })).status).toBe(200);
    const res = await owner.post(`/api/requests/${raised.id}/submit`).set("Origin", ORIGIN).send({ total: 1 });
    expect(res.body).toEqual(refusal(3, 2));

    // Lowered again: the chain of 2 is enough.
    expect((await edit(raised.id, { unitPrice: TWO_STEPS_MIN })).status).toBe(200);
    expect((await submit(owner, raised.id)).status).toBe(200);

    const lowered = await draftOf(THREE_STEPS_MIN);
    expect((await edit(lowered.id, { unitPrice: 500, total: 999_999 })).status).toBe(200);
    const accepted = await owner.post(`/api/requests/${lowered.id}/submit`).set("Origin", ORIGIN).send({ total: 999_999 });
    expect(accepted.status).toBe(200);
  });

  it("TEST-358 / AC-327: after a return, a new submit applies the rule to the current amount", async () => {
    const draft = await draftOf(500);
    await chain(draft.id, 1);
    expect((await submit(owner, draft.id)).status).toBe(200);
    expect((await sendBack(approvers[0], draft.id)).status).toBe(200);
    expect((await edit(draft.id, { unitPrice: TWO_STEPS_MIN })).status).toBe(200);
    expect((await submit(owner, draft.id)).body).toEqual(refusal(2, 1));
    await chain(draft.id, 2);
    expect((await submit(owner, draft.id)).status).toBe(200);
    expect(await stepStatuses(draft.id)).toEqual(["CURRENT", "WAITING"]);
  });

  it("TEST-359 / AC-328: ownership, status and completeness come first; the amount comes before the approver check", async () => {
    const foreign = await draftOf(THREE_STEPS_MIN);
    expect((await submit(other, foreign.id)).status).toBe(404);

    const done = await draftOf(THREE_STEPS_MIN);
    await getPrisma().purchaseRequest.update({ where: { id: done.id }, data: { status: "SUBMITTED", submittedAt: new Date() } });
    const again = await submit(owner, done.id);
    expect([again.status, again.body.code]).toEqual([409, "ILLEGAL_TRANSITION"]);

    const incomplete = await createDraft(owner, { quantity: 1, unitPrice: THREE_STEPS_MIN, reason: "" });
    const missing = await submit(owner, incomplete.id);
    expect([missing.status, missing.body.code]).toEqual([422, "INCOMPLETE"]);

    const short = await draftOf(THREE_STEPS_MIN);
    await chain(short.id, 1);
    const setActive = (isActive: boolean) => getPrisma().user.update({ where: { id: approverIds[0] }, data: { isActive } });
    await setActive(false);
    try {
      expect((await submit(owner, short.id)).body).toEqual(refusal(3, 1));
      // With enough steps the F-13 check of the saved approvers is reached.
      await getPrisma().approvalStep.createMany({ data: [2, 3].map((n) => ({ requestId: short.id, approverId: approverIds[n - 1], stepNumber: n, status: "PLANNED" as const })) });
      const inactive = await submit(owner, short.id);
      expect([inactive.status, inactive.body.code]).toEqual([409, "APPROVER_IN_USE"]);
    } finally {
      await setActive(true);
    }
  });

  it("TEST-360 / AC-329: a submit that runs with a change never stores too few steps", async () => {
    // Many rounds: the change starts 0 to 40 ms after or before the submit.
    const delays = [-40, -20, -10, -6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6, 10, 20, 40];
    for (const [i, delay] of delays.entries()) {
      for (const kind of ["raise", "shorten"] as const) {
        const draft = await draftOf(kind === "raise" ? NO_STEPS_MAX : TWO_STEPS_MIN);
        if (kind === "shorten") await chain(draft.id, 2);
        const change = () => (kind === "raise" ? edit(draft.id, { unitPrice: THREE_STEPS_MIN }) : putSteps(draft.id, i % 2 ? [approverIds[0]] : []));
        const [submitted, changed] = await Promise.all([
          sleep(Math.max(0, -delay)).then(() => submit(owner, draft.id)),
          sleep(Math.max(0, delay)).then(() => change()),
        ]);
        const round = `${kind} ${delay} ms`;
        expect([200, 409, 422], `${round}: submit`).toContain(submitted.status);
        expect([200, 409], `${round}: change`).toContain(changed.status);
        await expectEnoughSteps(draft.id, round);
      }
    }
  });

  it("TEST-360 / AC-329: the check reads the amount and the steps after the request row is locked", async () => {
    // Deterministic: the test holds the row lock, starts the submit, makes the change and only then commits.
    // A check made before the lock would see the old values and let the request through.
    for (const kind of ["raise", "shorten"] as const) {
      const draft = await draftOf(kind === "raise" ? NO_STEPS_MAX : TWO_STEPS_MIN);
      if (kind === "shorten") await chain(draft.id, 2);
      let pending!: Promise<request.Response>;
      await getPrisma().$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${draft.id} FOR UPDATE`;
          pending = submit(owner, draft.id).then((res) => res);
          await sleep(500);
          if (kind === "raise") await tx.purchaseRequest.update({ where: { id: draft.id }, data: { unitPriceSatang: 10_000_001, totalSatang: BigInt(10_000_001) } });
          else await tx.approvalStep.deleteMany({ where: { requestId: draft.id } });
        },
        { timeout: 10_000 }
      );
      const res = await pending;
      expect(res.status, kind).toBe(422);
      expect(res.body).toEqual(kind === "raise" ? refusal(3, 0) : refusal(2, 0));
      expect((await stored(draft.id)).request.status).toBe("DRAFT");
    }
  });

  it("TEST-361 / AC-330: the administrator may save a chain that is shorter than needed", async () => {
    const draft = await draftOf(THREE_STEPS_MIN);
    expect((await putSteps(draft.id, [])).status).toBe(200);
    expect((await putSteps(draft.id, [approverIds[0]])).status).toBe(200);
    expect((await stored(draft.id)).steps).toHaveLength(1);
  });

  it("TEST-362 / AC-331: requests already submitted keep their route; the rule applies after a return", async () => {
    // Stored as submitted before the rule existed: a large amount with no step, or with only one.
    async function legacy(withStep: boolean) {
      const draft = await draftOf(THREE_STEPS_MIN);
      if (withStep) await getPrisma().approvalStep.create({ data: { requestId: draft.id, approverId: approverIds[0], stepNumber: 1, status: "CURRENT" } });
      await getPrisma().purchaseRequest.update({ where: { id: draft.id }, data: { status: "SUBMITTED", submittedAt: new Date() } });
      return draft.id;
    }
    expect((await approve(approvers[0], await legacy(false))).body.request.status).toBe("APPROVED");
    expect((await approve(approvers[0], await legacy(true))).body.request.status).toBe("APPROVED");
    expect((await reject(approvers[0], await legacy(true), "Too expensive")).body.request.status).toBe("REJECTED");
    for (const withStep of [false, true]) {
      const id = await legacy(withStep);
      expect((await sendBack(approvers[0], id)).status).toBe(200);
      expect((await submit(owner, id)).body).toEqual(refusal(3, withStep ? 1 : 0));
    }
  });

  it("TEST-363 / AC-332: only the detail of a draft has requiredApprovalSteps", async () => {
    const drafts = [await draftOf(NO_STEPS_MAX), await draftOf(TWO_STEPS_MIN), await draftOf(THREE_STEPS_MIN)];
    for (const [i, needed] of [0, 2, 3].entries()) {
      for (const agent of [owner, admin]) {
        const res = await detail(agent, drafts[i].id);
        expect(res.status).toBe(200);
        expect(res.body.request.requiredApprovalSteps).toBe(needed);
      }
    }

    // Other statuses.
    const submitted = await draftOf(100);
    await submit(owner, submitted.id);
    const approved = await draftOf(100);
    await submit(owner, approved.id);
    await approve(approvers[0], approved.id);
    const rejected = await draftOf(100);
    await submit(owner, rejected.id);
    await reject(approvers[0], rejected.id, "Not needed");
    const cancelled = await draftOf(THREE_STEPS_MIN);
    await cancel(owner, cancelled.id);
    for (const row of [submitted, approved, rejected, cancelled]) {
      const res = await detail(owner, row.id);
      expect(res.status).toBe(200);
      expect(res.body.request).not.toHaveProperty("requiredApprovalSteps");
    }

    // The draft detail has exactly one key more than the detail of a request that is not a draft.
    const draftKeys = Object.keys((await detail(owner, drafts[0].id)).body.request).sort();
    const otherKeys = Object.keys((await detail(owner, submitted.id)).body.request).sort();
    expect(draftKeys).toEqual([...otherKeys, "requiredApprovalSteps"].sort());

    // Lists, review queue, dashboard, report, history and the answers of other routes do not have it.
    const elsewhere = [
      await owner.get("/api/requests?scope=mine"),
      await approvers[0].get("/api/requests?scope=review"),
      await admin.get("/api/requests?scope=all"),
      await owner.get("/api/dashboard"),
      await owner.get("/api/reports/summary"),
      await owner.get("/api/reports/export.csv"),
      await owner.get(`/api/requests/${drafts[1].id}/history`),
      await owner.post("/api/requests").set("Origin", ORIGIN).send(createBody()),
      await edit(drafts[1].id, { itemName: "Edited" }),
    ];
    for (const res of elsewhere) {
      expect(res.status).toBeLessThan(300);
      expect(res.text).not.toContain("requiredApprovalSteps");
    }
  });

  it("TEST-367 / AC-336: a refused submit leaves editing, notifications, reports, dashboard and cancel unchanged", async () => {
    const draft = await draftOf(TWO_STEPS_MIN);
    const read = async () => ({
      dashboard: (await owner.get("/api/dashboard")).body,
      report: (await owner.get("/api/reports/summary")).body,
      drafts: (await owner.get("/api/reports/summary?status=DRAFT")).body,
    });
    const before = await read();
    expect((await submit(owner, draft.id)).status).toBe(422);
    expect(await read()).toEqual(before);
    expect((await owner.get("/api/reports/export.csv?status=DRAFT")).text).toContain(draft.requestNumber);
    expect(await getPrisma().notification.count({ where: { requestId: draft.id } })).toBe(0);
    expect((await edit(draft.id, { itemName: "Still editable" })).status).toBe(200);
    expect((await cancel(owner, draft.id)).body.request.status).toBe("CANCELLED");
  });
});
