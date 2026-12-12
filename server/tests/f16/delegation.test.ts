import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";

const A = "f16-a@test.local", B = "f16-b@test.local", R = "f16-requester@test.local";
let a: ReturnType<typeof request.agent>, b: ReturnType<typeof request.agent>;
let aId: number;
beforeAll(async () => { aId = (await createUser(A, { role: "APPROVER", name: "F16 A" })).id; await createUser(B, { role: "APPROVER", name: "F16 B" }); await createUser(R); a = await loginAgent(A); b = await loginAgent(B); });
afterAll(async () => { await cleanupUsers([A, B, R]); await getPrisma().$disconnect(); });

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
});
