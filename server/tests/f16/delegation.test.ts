import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { approve, createDraft, submit } from "../helpers/requests.js";

const A = "f16-a@test.local", B = "f16-b@test.local", R = "f16-requester@test.local", ADMIN = "f16-admin@test.local";
let a: ReturnType<typeof request.agent>, b: ReturnType<typeof request.agent>, owner: ReturnType<typeof request.agent>, admin: ReturnType<typeof request.agent>;
let aId: number, bId: number;
function datePlus(days: number) { const d = new Date(Date.now() + days * 86400000); return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(d); }
beforeAll(async () => { aId = (await createUser(A, { role: "APPROVER", name: "F16 A" })).id; bId = (await createUser(B, { role: "APPROVER", name: "F16 B" })).id; await createUser(R); await createUser(ADMIN, { role: "ADMIN" }); a = await loginAgent(A); b = await loginAgent(B); owner = await loginAgent(R); admin = await loginAgent(ADMIN); });
afterAll(async () => { await cleanupUsers([A, B, R, ADMIN]); await getPrisma().$disconnect(); });

describe("F-16 delegation", () => {
  it("creates and lists a delegation, and only its owner can cancel", async () => {
    const created = await a.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: (await getPrisma().user.findUniqueOrThrow({ where: { email: B } })).id, startDate: "2099-01-01", endDate: "2099-01-10" });
    expect(created.status).toBe(201); expect(created.body.delegation.status).toBe("SCHEDULED");
    expect((await a.get("/api/delegations")).body.given).toHaveLength(1);
    expect((await b.get("/api/delegations")).body.received).toHaveLength(1);
    const id = created.body.delegation.id;
    expect((await b.post(`/api/delegations/${id}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(404);
    expect((await a.post(`/api/delegations/${id}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(200);
  });
  it("rejects invalid periods and overlaps", async () => {
    const bId = (await getPrisma().user.findUniqueOrThrow({ where: { email: B } })).id;
    expect((await a.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: bId, startDate: "2099-02-01", endDate: "2099-02-31" })).status).toBe(422);
    const first = await a.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: bId, startDate: "2099-03-01", endDate: "2099-03-10" }); expect(first.status).toBe(201);
    const overlap = await a.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: bId, startDate: "2099-03-05", endDate: "2099-03-12" }); expect(overlap.status).toBe(409);
  });
  it("does not allow requesters to create delegations", async () => { const requester = await loginAgent(R); expect((await requester.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: aId, startDate: "2099-04-01", endDate: "2099-04-02" })).status).toBe(403); });

  it("returns the actual delegate in the approval-step list after a delegated decision", async () => {
    const delegation = await a.post("/api/delegations").set("Origin", ORIGIN).send({ delegateId: bId, startDate: datePlus(0), endDate: datePlus(5) });
    expect(delegation.status).toBe(201);
    const draft = await createDraft(owner, { itemName: "F16 delegate response" });
    expect((await admin.put(`/api/requests/${draft.id}/approval-steps`).set("Origin", ORIGIN).send({ approverIds: [aId] })).status).toBe(200);
    expect((await submit(owner, draft.id)).status).toBe(200);
    expect((await approve(b, draft.id, "Delegated decision")).status).toBe(200);
    const response = await owner.get(`/api/requests/${draft.id}/approval-steps`);
    expect(response.status).toBe(200);
    expect(response.body.steps[0].decidedByDelegate).toEqual({ id: bId, name: "F16 B" });
    expect((await a.post(`/api/delegations/${delegation.body.delegation.id}/cancel`).set("Origin", ORIGIN).send({})).status).toBe(200);
  });
});
