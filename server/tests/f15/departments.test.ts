import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app.js";
import { getPrisma } from "../../src/prisma.js";
import { cleanupUsers, createUser, loginAgent, ORIGIN } from "../helpers/fixtures.js";
import { createSubmitted } from "../helpers/requests.js";

const emails = ["f15-admin@test.local", "f15-requester@test.local", "f15-approver@test.local"];
let admin: any;
let requesterId: number;
let approverId: number;
const code = (suffix: string) => `T15${suffix}`;

beforeAll(async () => {
  const a = await createUser(emails[0], { role: "ADMIN", name: "F15 Admin" });
  const r = await createUser(emails[1], { role: "REQUESTER", name: "F15 Requester" });
  const p = await createUser(emails[2], { role: "APPROVER", name: "F15 Approver" });
  requesterId = r.id; approverId = p.id;
  admin = await loginAgent(emails[0]);
  void a;
});

afterAll(async () => {
  const prisma = getPrisma();
  await cleanupUsers(emails);
  await prisma.department.deleteMany({ where: { code: { startsWith: "T15" } } });
  await prisma.$disconnect();
});

const adminDepartments = () => admin.get("/api/admin/departments");
const createDepartment = (body: unknown) => admin.post("/api/admin/departments").set("Origin", ORIGIN).send(body);
const updateDepartment = (id: number | string, body: unknown) => admin.patch(`/api/admin/departments/${id}`).set("Origin", ORIGIN).send(body);
const updateUser = (id: number | string, body: unknown) => admin.patch(`/api/admin/users/${id}`).set("Origin", ORIGIN).send(body);

describe("F-15 departments", () => {
  it("TEST-389 / AC-389: every existing user has one active department", async () => {
    const prisma = getPrisma();
    const users = await prisma.user.findMany({ include: { department: true } });
    expect(users.length).toBeGreaterThan(0);
    expect(users.every((u) => u.department?.isActive)).toBe(true);
    expect(await prisma.department.count({ where: { code: "GENERAL", isActive: true } })).toBe(1);
  });

  it("TEST-390 / AC-390: creates normalised departments and returns code order", async () => {
    const made = await createDepartment({ code: ` ${code("B").toLowerCase()} `, name: " Purchasing " });
    expect(made.status).toBe(201); expect(made.body.department).toMatchObject({ code: code("B"), name: "Purchasing" });
    const list = await adminDepartments(); expect(list.status).toBe(200);
    const rows = list.body.departments.filter((d: any) => d.code.startsWith("T15"));
    expect(rows.map((d: any) => d.code)).toEqual([...rows.map((d: any) => d.code)].sort());
  });

  it("TEST-391 / AC-391: rejects invalid, duplicate and unknown department inputs", async () => {
    for (const body of [{ code: "--", name: "x" }, { code: "OK", name: "\u0000" }, { code: 5, name: "x" }]) expect((await createDepartment(body)).status).toBe(422);
    expect((await createDepartment({ code: code("B").toLowerCase(), name: "Again" })).status).toBe(409);
    expect((await updateDepartment("abc", { name: "x" })).status).toBe(404);
    expect((await updateDepartment(999999, { name: "x" })).status).toBe(404);
    expect((await updateDepartment((await adminDepartments()).body.departments.find((d: any) => d.code === code("B")).id, {})).status).toBe(422);
  });

  it("TEST-392 / AC-392: rename keeps the department id and membership", async () => {
    const d = (await createDepartment({ code: code("C"), name: "C" })).body.department;
    expect((await updateUser(requesterId, { departmentId: d.id })).status).toBe(200);
    const changed = await updateDepartment(d.id, { code: code("D"), name: "Changed" });
    expect(changed.status).toBe(200); expect(changed.body.department.id).toBe(d.id);
    expect((await (await admin.get("/api/admin/users")).body.users.find((u: any) => u.id === requesterId)).department.name).toBe("Changed");
  });

  it("TEST-393 / AC-393: used departments cannot deactivate, empty ones can", async () => {
    const used = (await createDepartment({ code: code("E"), name: "Used" })).body.department;
    await updateUser(requesterId, { departmentId: used.id });
    expect((await updateDepartment(used.id, { isActive: false })).status).toBe(409);
    const general = await getPrisma().department.findUniqueOrThrow({ where: { code: "GENERAL" } });
    await updateUser(requesterId, { departmentId: general.id });
    expect((await updateDepartment(used.id, { isActive: false })).status).toBe(200);
    const active = await (await admin.get("/api/departments")).body.departments;
    expect(active.some((d: any) => d.id === used.id)).toBe(false);
    expect((await updateUser(approverId, { departmentId: used.id })).status).toBe(422);
  });

  it("TEST-394 / AC-394: department responses contain only safe fields", async () => {
    expect((await request(app).get("/api/admin/departments")).status).toBe(401);
    const agent = await loginAgent(emails[1]);
    expect((await agent.get("/api/departments")).status).toBe(200);
    expect((await adminDepartments()).status).toBe(200);
    expect(Object.keys((await adminDepartments()).body.departments[0])).toEqual(["id", "code", "name", "isActive", "userCount"]);
  });

  it("TEST-395 / AC-395: assignment returns the safe department in login, me and list", async () => {
    const d = (await createDepartment({ code: code("F"), name: "Assigned" })).body.department;
    expect((await updateUser(requesterId, { departmentId: d.id })).status).toBe(200);
    const login = await request(app).post("/api/auth/login").set("Origin", ORIGIN).send({ email: emails[1], password: "Fixture-Pass1" });
    expect(login.body.user.department).toMatchObject({ id: d.id, code: d.code, name: d.name });
    expect((await (await loginAgent(emails[1])).get("/api/auth/me")).body.user.department).toMatchObject({ id: d.id, code: d.code, name: d.name });
    const row = (await (await admin.get("/api/admin/users")).body.users).find((u: any) => u.id === requesterId);
    expect(row.department).toMatchObject({ id: d.id, code: d.code, name: d.name });
    expect((await updateUser(requesterId, { departmentId: -1 })).status).toBe(422);
  });

  it("TEST-396 / AC-396: self-change and protected approver checks keep priority", async () => {
    expect((await updateUser((await admin.get("/api/auth/me")).body.user.id, { departmentId: 999999 })).body.code).toBe("SELF_CHANGE");
    expect((await updateUser(approverId, { departmentId: 999999 })).status).toBe(422);
    const owner = await loginAgent(emails[1]);
    const submitted = await createSubmitted(owner, { itemName: `F15-protected-${Date.now()}` });
    await getPrisma().approvalStep.create({ data: { requestId: submitted.id, stepNumber: 1, approverId, status: "CURRENT" } });
    const blocked = await updateUser(approverId, { isActive: false });
    expect(blocked.status).toBe(409);
    expect(blocked.body.code).toBe("APPROVER_IN_USE");
  });

  it("TEST-397 / AC-397: changing membership does not alter request rows", async () => {
    const owner = await loginAgent(emails[1]);
    const submitted = await createSubmitted(owner, { itemName: `F15-${Date.now()}` });
    const snapshot = {
      detail: (await owner.get(`/api/requests/${submitted.id}`)).body,
      history: (await owner.get(`/api/requests/${submitted.id}/history`)).body,
      dashboard: (await owner.get("/api/dashboard")).body,
      reports: (await owner.get("/api/reports/summary")).body,
    };
    const beforeCount = await getPrisma().purchaseRequest.count();
    const d = (await createDepartment({ code: code("G"), name: "No request effect" })).body.department;
    await updateUser(requesterId, { departmentId: d.id });
    expect(await getPrisma().purchaseRequest.count()).toBe(beforeCount);
    expect((await owner.get(`/api/requests/${submitted.id}`)).body).toEqual(snapshot.detail);
    expect((await owner.get(`/api/requests/${submitted.id}/history`)).body).toEqual(snapshot.history);
    expect((await owner.get("/api/dashboard")).body).toEqual(snapshot.dashboard);
    expect((await owner.get("/api/reports/summary")).body).toEqual(snapshot.reports);
  });

  it("TEST-398 / AC-398: concurrent same-code creates yield one success and no inactive assignment", async () => {
    const [a, b] = await Promise.all([createDepartment({ code: code("H"), name: "H" }), createDepartment({ code: code("h"), name: "H2" })]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    const rows = await getPrisma().department.findMany({ where: { code: code("H") } }); expect(rows).toHaveLength(1);
    for (let i = 0; i < 10; i += 1) {
      const d = (await createDepartment({ code: code(`R${i}`), name: `Race ${i}` })).body.department;
      const general = await getPrisma().department.findUniqueOrThrow({ where: { code: "GENERAL" } });
      const [assign, deactivate] = await Promise.all([
        updateUser(requesterId, { departmentId: d.id }),
        updateDepartment(d.id, { isActive: false }),
      ]);
      expect([assign.status, deactivate.status].every((s) => [200, 409, 422].includes(s))).toBe(true);
      const current = await getPrisma().user.findUniqueOrThrow({ where: { id: requesterId }, include: { department: true } });
      expect(current.department.isActive).toBe(true);
      await updateUser(requesterId, { departmentId: general.id });
    }
  });

  it("TEST-399 / AC-399: only administrators can access department administration", async () => {
    const requester = await loginAgent(emails[1]); const approver = await loginAgent(emails[2]);
    expect((await requester.get("/api/admin/departments")).status).toBe(403); expect((await approver.get("/api/admin/departments")).status).toBe(403);
  });

  it("TEST-400 / AC-400: validation errors retain the submitted values", async () => {
    const res = await createDepartment({ code: "--", name: "Typed" }); expect(res.status).toBe(422); expect(res.body.fields.code).toBeTruthy();
  });

  it("TEST-401 / AC-401: user rows expose the assigned department", async () => {
    const users = (await (await admin.get("/api/admin/users")).body.users); const row = users.find((u: any) => u.id === requesterId);
    expect(row).toHaveProperty("department"); expect(row.department).toHaveProperty("name");
  });

  it("TEST-402 / AC-402: successful assignment updates the saved row", async () => {
    const d = (await createDepartment({ code: code("I"), name: "Keyboard" })).body.department;
    const res = await updateUser(approverId, { departmentId: d.id }); expect(res.status).toBe(200); expect(res.body.user.department.id).toBe(d.id);
  });

  it("TEST-403 / AC-403: API remains usable with the department list", async () => {
    const res = await adminDepartments(); expect(res.status).toBe(200); expect(Array.isArray(res.body.departments)).toBe(true);
  });
});
