// Lab 7: the owner of a REJECTED request may reopen it as a draft, correct it and submit it again.
// Contract: docs/labs/lab-07-maintenance-contract.md (L7-01 to L7-08 and L7-10).
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, cancel, createDraft, createSubmitted, reject, submit } from "../helpers/requests.js";

const OWNER = "lab7-owner@test.local";
const OTHER = "lab7-other@test.local";
const APPROVER1 = "lab7-approver1@test.local";
const APPROVER2 = "lab7-approver2@test.local";
const ADMIN = "lab7-admin@test.local";
const PROMOTED = "lab7-promoted@test.local";
const USERS = [OWNER, OTHER, APPROVER1, APPROVER2, ADMIN, PROMOTED];

type Agent = ReturnType<typeof request.agent>;
let owner: Agent;
let other: Agent;
let approver1: Agent;
let approver2: Agent;
let admin: Agent;
const ids: Record<string, number> = {};

beforeAll(async () => {
  ids.owner = (await createUser(OWNER, { name: "L7 owner" })).id;
  ids.other = (await createUser(OTHER, { name: "L7 other" })).id;
  ids.approver1 = (await createUser(APPROVER1, { role: "APPROVER", name: "L7 approver one" })).id;
  ids.approver2 = (await createUser(APPROVER2, { role: "APPROVER", name: "L7 approver two" })).id;
  ids.admin = (await createUser(ADMIN, { role: "ADMIN", name: "L7 admin" })).id;
  ids.promoted = (await createUser(PROMOTED, { name: "L7 promoted" })).id;
  [owner, other, approver1, approver2, admin] = await Promise.all([OWNER, OTHER, APPROVER1, APPROVER2, ADMIN].map((email) => loginAgent(email)));
});

beforeEach(async () => {
  await getPrisma().user.updateMany({ where: { id: { in: [ids.approver1, ids.approver2] } }, data: { role: "APPROVER", isActive: true } });
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

const reopen = (agent: Agent, id: number | string) => agent.post(`/api/requests/${id}/reopen`).set("Origin", ORIGIN).send({});
const detail = (agent: Agent, id: number) => agent.get(`/api/requests/${id}`);
const putSteps = (id: number, approverIds: number[]) => admin.put(`/api/requests/${id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds });

// Everything the database holds about one request, to prove that a refused call changed nothing.
async function snapshot(id: number) {
  const prisma = getPrisma();
  return {
    request: await prisma.purchaseRequest.findUniqueOrThrow({ where: { id } }),
    history: await prisma.requestHistory.findMany({ where: { requestId: id }, orderBy: { id: "asc" } }),
    steps: await prisma.approvalStep.findMany({ where: { requestId: id }, orderBy: { stepNumber: "asc" } }),
    notifications: await prisma.notification.findMany({ where: { requestId: id }, orderBy: { id: "asc" } }),
  };
}

async function createRejected(agent: Agent = owner, reason = "Over the budget this month") {
  const row = await createSubmitted(agent);
  expect((await reject(approver1, row.id, reason)).status).toBe(200);
  return row;
}

// Two saved steps; step 1 approves with a comment, step 2 rejects.
async function createRejectedAfterTwoSteps() {
  const draft = await createDraft(owner);
  expect((await putSteps(draft.id, [ids.approver1, ids.approver2])).status).toBe(200);
  expect((await submit(owner, draft.id)).status).toBe(200);
  expect((await approve(approver1, draft.id, "First check passed")).status).toBe(200);
  expect((await reject(approver2, draft.id, "Wrong cost centre")).status).toBe(200);
  return draft;
}

describe("Lab 7: reopen a rejected request", () => {
  it("L7-TEST-01 / L7-01: the owner reopens a rejected request and receives 200 with DRAFT", async () => {
    const row = await createRejected();
    const response = await reopen(owner, row.id);
    expect(response.status).toBe(200);
    expect(response.body.request).toMatchObject({ id: row.id, requestNumber: row.requestNumber, status: "DRAFT" });
    expect((await snapshot(row.id)).request.status).toBe("DRAFT");
    expect((await detail(owner, row.id)).body.request.status).toBe("DRAFT");
  });

  it("L7-TEST-01 / L7-01: an approver reopens their own rejected request", async () => {
    const draft = await createDraft(approver2);
    expect((await submit(approver2, draft.id)).status).toBe(200);
    expect((await reject(approver1, draft.id, "Not this quarter")).status).toBe(200);
    expect((await reopen(approver2, draft.id)).body.request?.status).toBe("DRAFT");
  });

  it("L7-TEST-02 / L7-02: only the owner may reopen; every refusal changes nothing", async () => {
    const row = await createRejected();
    const before = await snapshot(row.id);

    const anonymous = await request(app).post(`/api/requests/${row.id}/reopen`).set("Origin", ORIGIN).send({});
    expect(anonymous.status).toBe(401);
    const foreign = await owner.post(`/api/requests/${row.id}/reopen`).set("Origin", "https://evil.example").send({});
    expect(foreign.status).toBe(403);
    // approver1 rejected it and can still read it; approver2 can read it too.
    expect((await detail(approver1, row.id)).status).toBe(200);
    for (const agent of [other, approver1, approver2, admin]) {
      const refused = await reopen(agent, row.id);
      expect(refused.status).toBe(404);
      expect(refused.body).toEqual({ error: "Request not found.", code: "NOT_FOUND" });
    }
    expect(await snapshot(row.id)).toEqual(before);

    expect((await reopen(owner, row.id)).status).toBe(200);
  });

  it("L7-TEST-02 / L7-02: an owner who is now an administrator cannot reopen (BR-18)", async () => {
    const promoted = await loginAgent(PROMOTED);
    const row = await createRejected(promoted);
    await getPrisma().user.update({ where: { id: ids.promoted }, data: { role: "ADMIN" } });
    try {
      const before = await snapshot(row.id);
      expect((await reopen(promoted, row.id)).status).toBe(404);
      expect(await snapshot(row.id)).toEqual(before);
    } finally {
      await getPrisma().user.update({ where: { id: ids.promoted }, data: { role: "REQUESTER" } });
    }
    expect((await reopen(promoted, row.id)).status).toBe(200);
  });

  it("L7-TEST-03 / L7-03: unknown and hidden requests are 404 and other statuses are 409 NOT_REOPENABLE", async () => {
    const hidden = await createDraft(other);
    for (const id of [999999999, "abc", hidden.id]) {
      const response = await reopen(owner, id);
      expect(response.status).toBe(404);
      expect(response.body.code).toBe("NOT_FOUND");
    }

    const draft = await createDraft(owner);
    const submitted = await createSubmitted(owner);
    const approved = await createSubmitted(owner);
    expect((await approve(approver1, approved.id)).status).toBe(200);
    const cancelled = await createDraft(owner);
    expect((await cancel(owner, cancelled.id)).status).toBe(200);
    for (const row of [draft, submitted, approved, cancelled]) {
      const before = await snapshot(row.id);
      const response = await reopen(owner, row.id);
      expect(response.status).toBe(409);
      expect(response.body.code).toBe("NOT_REOPENABLE");
      expect(await snapshot(row.id)).toEqual(before);
    }
    // A non-owner learns nothing about the status.
    expect((await reopen(approver1, submitted.id)).status).toBe(404);
  });

  it("L7-TEST-03 / L7-03: after a reopen an approver loses every view of the request until it is submitted again", async () => {
    const row = await createRejected();
    const paths = ["", "/history", "/comments", "/attachments", "/approval-steps"];
    for (const path of paths) expect((await approver1.get(`/api/requests/${row.id}${path}`)).status).toBe(200);

    expect((await reopen(owner, row.id)).status).toBe(200);
    for (const path of paths) expect((await approver1.get(`/api/requests/${row.id}${path}`)).status).toBe(404);
    for (const path of paths) expect((await owner.get(`/api/requests/${row.id}${path}`)).status).toBe(200);
    const queue = async () => (await approver1.get("/api/requests?scope=review")).body.requests.map((r: { id: number }) => r.id);
    expect(await queue()).not.toContain(row.id);

    expect((await submit(owner, row.id)).status).toBe(200);
    for (const path of paths) expect((await approver1.get(`/api/requests/${row.id}${path}`)).status).toBe(200);
    expect(await queue()).toContain(row.id);
  });

  it("L7-TEST-04 / L7-04: a reopen clears the active decision fields and resets every approval step", async () => {
    const row = await createRejectedAfterTwoSteps();
    const before = await snapshot(row.id);
    expect(before.request.rejectionReason).toBe("Wrong cost centre");
    expect(before.request.submittedAt).not.toBeNull();
    expect(before.request.decidedAt).not.toBeNull();
    expect(before.steps.map((s) => [s.status, s.decisionComment])).toEqual([["APPROVED", "First check passed"], ["REJECTED", "Wrong cost centre"]]);

    const response = await reopen(owner, row.id);
    expect(response.status).toBe(200);
    expect(response.body.request).toMatchObject({ status: "DRAFT", rejectionReason: null, submittedAt: null, decidedAt: null });
    const after = await snapshot(row.id);
    expect(after.request).toMatchObject({ status: "DRAFT", rejectionReason: null, submittedAt: null, decidedAt: null });
    expect(after.steps.map((s) => ({ id: s.id, approverId: s.approverId, status: s.status, decidedAt: s.decidedAt, decisionComment: s.decisionComment }))).toEqual(
      before.steps.map((s) => ({ id: s.id, approverId: s.approverId, status: "PLANNED", decidedAt: null, decisionComment: null }))
    );
    // The reopen keeps what the owner wrote.
    for (const key of ["itemName", "description", "quantity", "unitPriceSatang", "totalSatang", "reason", "category"] as const) {
      expect(after.request[key]).toEqual(before.request[key]);
    }
  });

  it("L7-TEST-05 / L7-05: the rejection history stays and exactly one REOPENED row is added, without a notification", async () => {
    const row = await createRejectedAfterTwoSteps();
    const before = await snapshot(row.id);
    expect((await reopen(owner, row.id)).status).toBe(200);
    const after = await snapshot(row.id);
    expect(after.history.slice(0, before.history.length)).toEqual(before.history);
    expect(after.history).toHaveLength(before.history.length + 1);
    expect(after.history.at(-1)).toMatchObject({ actorId: ids.owner, action: "REOPENED", fromStatus: "REJECTED", toStatus: "DRAFT", comment: null });
    expect(after.notifications).toEqual(before.notifications);
    const shown = (await owner.get(`/api/requests/${row.id}/history`)).body.history;
    expect(shown.map((h: { action: string }) => h.action)).toEqual(["CREATED", "SUBMITTED", "STEP_APPROVED", "REJECTED", "REOPENED"]);
    expect(shown[3].comment).toBe("Wrong cost centre");
  });

  it("L7-TEST-05 / L7-05: when the history row cannot be written, the whole reopen is rolled back", async () => {
    const row = await createRejectedAfterTwoSteps();
    const before = await snapshot(row.id);
    const prisma = getPrisma();
    const transaction = prisma.$transaction.bind(prisma);
    const failure = vi.spyOn(prisma, "$transaction").mockImplementationOnce(async (callback: any) =>
      transaction(async (tx: any) => {
        const failingTx = Object.create(tx);
        const history = Object.create(tx.requestHistory);
        history.create = async () => {
          throw new Error("forced history failure");
        };
        failingTx.requestHistory = history;
        return callback(failingTx);
      }) as any
    );
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await reopen(owner, row.id)).status).toBe(500);
    } finally {
      failure.mockRestore();
      log.mockRestore();
    }
    expect(await snapshot(row.id)).toEqual(before);
  });

  it("L7-TEST-06 / L7-06: the owner edits the reopened draft, changes attachments, submits and gets it approved", async () => {
    const row = await createRejected();
    const upload = () =>
      owner.post(`/api/requests/${row.id}/attachments`).set("Origin", ORIGIN).set("Content-Type", "application/octet-stream").set("X-File-Name", "quote.pdf").send(Buffer.from("%PDF-1.4 lab7 quote"));
    expect((await upload()).status).toBe(409);
    expect((await owner.patch(`/api/requests/${row.id}`).set("Origin", ORIGIN).send({ reason: "Changed" })).status).toBe(409);
    expect((await submit(owner, row.id)).status).toBe(409);

    expect((await reopen(owner, row.id)).status).toBe(200);
    const added = await upload();
    expect(added.status).toBe(201);
    expect((await owner.delete(`/api/requests/${row.id}/attachments/${added.body.attachment.id}`).set("Origin", ORIGIN)).status).toBe(204);
    const edited = await owner.patch(`/api/requests/${row.id}`).set("Origin", ORIGIN).send({ reason: "Cheaper supplier found", unitPrice: 80 });
    expect(edited.status).toBe(200);
    const resubmitted = await submit(owner, row.id);
    expect(resubmitted.status).toBe(200);
    expect(resubmitted.body.request).toMatchObject({ status: "SUBMITTED", reason: "Cheaper supplier found", total: 160, rejectionReason: null, decidedAt: null });
    expect(resubmitted.body.request.submittedAt).not.toBeNull();
    expect((await approve(approver2, row.id, "Fine now")).body.request.status).toBe("APPROVED");
    expect((await snapshot(row.id)).history.map((h) => h.action)).toEqual(["CREATED", "SUBMITTED", "REJECTED", "REOPENED", "SUBMITTED", "APPROVED"]);
  });

  it("L7-TEST-06 / L7-06: a saved chain starts again at step 1, and a request can be rejected and reopened again", async () => {
    const row = await createRejectedAfterTwoSteps();
    expect((await reopen(owner, row.id)).status).toBe(200);
    expect((await submit(owner, row.id)).status).toBe(200);
    expect((await snapshot(row.id)).steps.map((s) => s.status)).toEqual(["CURRENT", "WAITING"]);
    expect((await approve(approver2, row.id)).status).toBe(403);
    expect((await reject(approver1, row.id, "Still too expensive")).status).toBe(200);
    expect((await reopen(owner, row.id)).status).toBe(200);
    expect((await snapshot(row.id)).history.filter((h) => ["REJECTED", "REOPENED"].includes(h.action)).map((h) => h.action)).toEqual(["REJECTED", "REOPENED", "REJECTED", "REOPENED"]);
  });

  it("L7-TEST-07 / L7-07: a new submit checks the required fields again", async () => {
    const row = await createRejected();
    expect((await reopen(owner, row.id)).status).toBe(200);
    expect((await owner.patch(`/api/requests/${row.id}`).set("Origin", ORIGIN).send({ reason: "", category: "" })).status).toBe(200);
    const response = await submit(owner, row.id);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe("INCOMPLETE");
    expect(Object.keys(response.body.fields).sort()).toEqual(["category", "reason"]);
  });

  it("L7-TEST-07 / L7-07: a new submit applies the current amount rule (BR-42 boundary)", async () => {
    const row = await createRejected();
    expect((await reopen(owner, row.id)).status).toBe(200);
    const price = (unitPrice: number) => owner.patch(`/api/requests/${row.id}`).set("Origin", ORIGIN).send({ quantity: 1, unitPrice });
    expect((await price(10000.01)).status).toBe(200);
    const refused = await submit(owner, row.id);
    expect(refused.status).toBe(422);
    expect(refused.body).toMatchObject({ code: "APPROVAL_STEPS_REQUIRED", requiredSteps: 2, configuredSteps: 0 });
    expect((await price(10000)).status).toBe(200);
    expect((await submit(owner, row.id)).status).toBe(200);
  });

  it("L7-TEST-07 / L7-07: a new submit checks the saved approvers again", async () => {
    const row = await createRejectedAfterTwoSteps();
    expect((await reopen(owner, row.id)).status).toBe(200);
    await getPrisma().user.update({ where: { id: ids.approver2 }, data: { isActive: false } });
    const response = await submit(owner, row.id);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe("APPROVER_IN_USE");
    expect((await snapshot(row.id)).request.status).toBe("DRAFT");
  });

  it("L7-TEST-08 / L7-08: two reopens that both passed the first check give one 200 and one 409", async () => {
    const row = await createRejected();
    const prisma = getPrisma();
    let release!: () => void;
    let locked!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const isLocked = new Promise<void>((resolve) => (locked = resolve));
    // Hold the request row, so both calls read REJECTED and then wait for the lock.
    const holder = prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "PurchaseRequest" WHERE "id" = ${row.id} FOR UPDATE`;
        locked();
        await gate;
      },
      { timeout: 20_000 }
    );
    await isLocked;
    const first = reopen(owner, row.id).then((r) => r);
    const second = reopen(owner, row.id).then((r) => r);
    let waiting = 0;
    for (let i = 0; i < 100 && waiting < 2; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      const [{ n }] = await prisma.$queryRaw<{ n: number }[]>`SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      waiting = n;
    }
    release();
    await holder;
    const results = await Promise.all([first, second]);
    expect(waiting).toBe(2);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)!.body.code).toBe("NOT_REOPENABLE");
    expect((await snapshot(row.id)).history.filter((h) => h.action === "REOPENED")).toHaveLength(1);
  });

  it("L7-TEST-08 / L7-08: five rounds of simultaneous reopens each make one transition", async () => {
    for (let round = 0; round < 5; round++) {
      const row = await createRejected();
      const results = await Promise.all([reopen(owner, row.id), reopen(owner, row.id)]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(results.find((r) => r.status === 409)!.body.code).toBe("NOT_REOPENABLE");
      const after = await snapshot(row.id);
      expect(after.request.status).toBe("DRAFT");
      expect(after.history.filter((h) => h.action === "REOPENED")).toHaveLength(1);
    }
  });

  it("L7-TEST-10 / L7-10: dashboard and report counts move to Draft and leave the approver's scope until resubmit", async () => {
    const row = await createRejected();
    const dashboard = async (agent: Agent) => (await agent.get("/api/dashboard")).body;
    const report = async (agent: Agent) => {
      const summary = (await agent.get("/api/reports/summary")).body.summary;
      const by = Object.fromEntries(summary.byStatus.map((s: { status: string; count: number }) => [s.status, s.count]));
      const csv: string = (await agent.get("/api/reports/export.csv")).text;
      return { count: summary.count as number, by, listed: csv.includes(row.requestNumber) };
    };
    const noticed = async () => (await approver1.get("/api/notifications")).body.notifications.some((n: { request: { id: number } }) => n.request.id === row.id);

    const ownerBefore = await dashboard(owner);
    const ownerReportBefore = await report(owner);
    const approverReportBefore = await report(approver1);
    const waitingBefore = (await dashboard(approver1)).reviewWaiting;
    expect(approverReportBefore.listed).toBe(true);
    expect(await noticed()).toBe(true);

    expect((await reopen(owner, row.id)).status).toBe(200);
    const ownerAfter = await dashboard(owner);
    expect(ownerAfter.counts.REJECTED).toBe(ownerBefore.counts.REJECTED - 1);
    expect(ownerAfter.counts.DRAFT).toBe(ownerBefore.counts.DRAFT + 1);
    const ownerReportAfter = await report(owner);
    expect(ownerReportAfter.count).toBe(ownerReportBefore.count);
    expect(ownerReportAfter.by.REJECTED).toBe(ownerReportBefore.by.REJECTED - 1);
    expect(ownerReportAfter.by.DRAFT).toBe(ownerReportBefore.by.DRAFT + 1);
    const approverReportAfter = await report(approver1);
    expect(approverReportAfter.count).toBe(approverReportBefore.count - 1);
    expect(approverReportAfter.by.REJECTED).toBe(approverReportBefore.by.REJECTED - 1);
    expect(approverReportAfter.listed).toBe(false);
    expect((await dashboard(approver1)).reviewWaiting).toBe(waitingBefore);
    // BR-28: the earlier notification is hidden while the request is a hidden draft.
    expect(await noticed()).toBe(false);

    expect((await submit(owner, row.id)).status).toBe(200);
    const approverReportAgain = await report(approver1);
    expect(approverReportAgain.count).toBe(approverReportBefore.count);
    expect(approverReportAgain.listed).toBe(true);
    expect((await dashboard(approver1)).reviewWaiting).toBe(waitingBefore + 1);
    expect(await noticed()).toBe(true);
  });
});
