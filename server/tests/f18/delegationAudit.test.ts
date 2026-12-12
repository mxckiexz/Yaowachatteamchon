import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, createDraft, submit } from "../helpers/requests.js";

const DELEGATOR = "f18-delegator@test.local";
const DELEGATE = "f18-delegate@test.local";
const OWNER = "f18-delegate-owner@test.local";
const ADMIN = "f18-delegate-admin@test.local";
const USERS = [DELEGATOR, DELEGATE, OWNER, ADMIN];
type Agent = ReturnType<typeof request.agent>;
let delegator: Agent, delegate: Agent, owner: Agent, admin: Agent;
let delegatorId: number, delegateId: number;
function bangkokDatePlus(days: number) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date(Date.now() + days * 86400000)); }

beforeAll(async () => {
  delegatorId = (await createUser(DELEGATOR, { role: "APPROVER", name: "F18 delegator" })).id;
  delegateId = (await createUser(DELEGATE, { role: "APPROVER", name: "F18 delegate" })).id;
  await createUser(OWNER, { name: "F18 request owner" });
  await createUser(ADMIN, { role: "ADMIN", name: "F18 audit administrator" });
  delegator = await loginAgent(DELEGATOR); delegate = await loginAgent(DELEGATE); owner = await loginAgent(OWNER); admin = await loginAgent(ADMIN);
});
afterAll(async () => { await cleanupUsers(USERS); await getPrisma().$disconnect(); });

describe("F-18 audit events for F-16 delegation", () => {
  it("records exactly one safe DELEGATION_CREATED and DELEGATION_CANCELLED event per action", async () => {
    const created = await delegator.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId, startDate: bangkokDatePlus(0), endDate: bangkokDatePlus(4) });
    expect(created.status).toBe(201);
    const delegationId = created.body.delegation.id;
    const made = await getPrisma().auditEvent.findMany({ where: { targetType: "delegation", targetId: delegationId }, orderBy: { id: "asc" } });
    expect(made).toHaveLength(1);
    expect(made[0].action).toBe("DELEGATION_CREATED");
    expect(made[0].actorId).toBe(delegatorId);
    expect(made[0].contextJson).toEqual({ delegateId, startDate: bangkokDatePlus(0), endDate: bangkokDatePlus(4) });

    expect((await delegator.post(`/api/delegations/${delegationId}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(200);
    const afterCancel = await getPrisma().auditEvent.findMany({ where: { targetType: "delegation", targetId: delegationId }, orderBy: { id: "asc" } });
    expect(afterCancel.map((event) => event.action)).toEqual(["DELEGATION_CREATED", "DELEGATION_CANCELLED"]);
    expect(afterCancel[1].actorId).toBe(delegatorId);
    expect(afterCancel[1].contextJson).toEqual({ cancelled: true });
  });

  it("records delegate as the audit actor and onBehalfOfId as the delegator", async () => {
    const created = await delegator.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId, startDate: bangkokDatePlus(0), endDate: bangkokDatePlus(4) });
    expect(created.status).toBe(201);
    const draft = await createDraft(owner, { itemName: "F18 delegate audit" });
    expect((await admin.put(`/api/requests/${draft.id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: [delegatorId] })).status).toBe(200);
    expect((await submit(owner, draft.id)).status).toBe(200);
    expect((await approve(delegate, draft.id, "comment excluded from audit")).status).toBe(200);

    const event = await getPrisma().auditEvent.findFirst({ where: { targetType: "request", targetId: draft.id, action: "REQUEST_APPROVED" } });
    expect(event?.actorId).toBe(delegateId);
    expect(event?.contextJson).toEqual({ fromStatus: "SUBMITTED", toStatus: "APPROVED", onBehalfOfId: delegatorId });
    expect(JSON.stringify(event?.contextJson)).not.toContain("comment excluded from audit");
    const history = await getPrisma().requestHistory.findFirst({ where: { requestId: draft.id, action: "APPROVED" } });
    expect(history?.actorId).toBe(delegateId);
    expect(history?.onBehalfOfId).toBe(delegatorId);
    expect((await delegator.post(`/api/delegations/${created.body.delegation.id}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(200);
  });

  it("records onBehalfOfId when a delegate returns a request", async () => {
    const created = await delegator.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId, startDate: bangkokDatePlus(0), endDate: bangkokDatePlus(4) });
    expect(created.status).toBe(201);
    const draft = await createDraft(owner, { itemName: "F18 delegated return audit" });
    expect((await admin.put(`/api/requests/${draft.id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: [delegatorId] })).status).toBe(200);
    expect((await submit(owner, draft.id)).status).toBe(200);
    const returned = await delegate.post(`/api/requests/${draft.id}/return`).set("Origin", ORIGIN).send({ reason: "Please correct this request" });
    expect(returned.status).toBe(200);

    const event = await getPrisma().auditEvent.findFirst({ where: { targetType: "request", targetId: draft.id, action: "REQUEST_RETURNED" } });
    expect(event?.actorId).toBe(delegateId);
    expect(event?.contextJson).toEqual({ fromStatus: "SUBMITTED", toStatus: "DRAFT", onBehalfOfId: delegatorId });
    const history = await getPrisma().requestHistory.findFirst({ where: { requestId: draft.id, action: "RETURNED" } });
    expect(history?.actorId).toBe(delegateId);
    expect(history?.onBehalfOfId).toBe(delegatorId);
    expect((await delegator.post(`/api/delegations/${created.body.delegation.id}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(200);
  });
});
