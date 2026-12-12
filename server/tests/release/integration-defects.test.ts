// Release integration checks: the Lab 6 UAT fixes made on main (DEF-02 and DEF-03) did not cover the
// write paths that Sprint 2 added on staging. Found while the two branches were merged for the release.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "../../src/prisma.js";
import { ORIGIN, cleanupUsers, createUser, loginAgent } from "../helpers/fixtures.js";
import { createDraft, createSubmitted } from "../helpers/requests.js";

const OWNER = "int-owner@test.local";
const APPROVER = "int-approver@test.local";
const PROMOTED = "int-promoted@test.local";
const USERS = [OWNER, APPROVER, PROMOTED];
let owner: Awaited<ReturnType<typeof loginAgent>>;
let approver: Awaited<ReturnType<typeof loginAgent>>;

beforeAll(async () => {
  await createUser(OWNER, { name: "INT owner" });
  await createUser(APPROVER, { role: "APPROVER", name: "INT approver" });
  [owner, approver] = await Promise.all([loginAgent(OWNER), loginAgent(APPROVER)]);
});

afterAll(async () => {
  await cleanupUsers(USERS);
  await getPrisma().$disconnect();
});

// A requester who made requests and was promoted afterwards: still their owner, but now read only (BR-12).
async function promotedOwner() {
  const user = await createUser(PROMOTED, { name: "INT promoted" });
  const before = await loginAgent(PROMOTED);
  return {
    before,
    async promote() {
      await getPrisma().user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
      return loginAgent(PROMOTED);
    },
  };
}

const stored = (id: number) =>
  getPrisma().purchaseRequest.findUniqueOrThrow({
    where: { id },
    include: { history: { orderBy: { id: "asc" } }, attachments: { select: { id: true, fileName: true }, orderBy: { id: "asc" } }, comments: true },
  });

const INVISIBLE = "​‌‍⁠﻿​";
const comment = (id: number, text: string) => approver.post(`/api/requests/${id}/comments`).set("Origin", ORIGIN).send({ text });
const sendBack = (id: number, reason: string) => approver.post(`/api/requests/${id}/return`).set("Origin", ORIGIN).send({ reason });

describe("Release integration: UAT fixes on the Sprint 2 write paths", () => {
  it("TEST-INT-01 / BR-12, DEF-03: a promoted administrator cannot cancel their own earlier requests", async () => {
    const person = await promotedOwner();
    const draft = await createDraft(person.before);
    const submitted = await createSubmitted(person.before);
    const admin = await person.promote();
    for (const row of [draft, submitted]) {
      const before = await stored(row.id);
      const res = await admin.post(`/api/requests/${row.id}/cancel`).set("Origin", ORIGIN).send({});
      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NOT_FOUND");
      expect(await stored(row.id)).toEqual(before);
    }
    // Reading is still allowed.
    expect((await admin.get(`/api/requests/${draft.id}`)).status).toBe(200);
  });

  it("TEST-INT-02 / BR-12, BR-23, DEF-03: a promoted administrator cannot add or remove attachments of their own draft", async () => {
    const person = await promotedOwner(); // createUser resets the role to requester
    const draft = await createDraft(person.before);
    const upload = (agent: typeof owner, name: string) =>
      agent.post(`/api/requests/${draft.id}/attachments`).set("Origin", ORIGIN).set("Content-Type", "application/octet-stream").set("X-File-Name", name).send(Buffer.from("%PDF-1.4 test"));
    const first = await upload(person.before, "quote.pdf");
    expect(first.status).toBe(201); // control: the owner could do this before the promotion
    const admin = await person.promote();
    const before = await stored(draft.id);
    expect((await upload(admin, "second.pdf")).status).toBe(404);
    expect((await admin.delete(`/api/requests/${draft.id}/attachments/${first.body.attachment.id}`).set("Origin", ORIGIN)).status).toBe(404);
    expect(await stored(draft.id)).toEqual(before);
    expect((await admin.get(`/api/requests/${draft.id}/attachments`)).status).toBe(200);
  });

  it("TEST-INT-03 / BR-24, DEF-02: a comment of invisible characters is refused; edges are cleaned", async () => {
    const row = await createSubmitted(owner);
    for (const text of [INVISIBLE, ` ${INVISIBLE} \n`]) {
      const res = await comment(row.id, text);
      expect(res.status).toBe(422);
      expect(res.body.fields.text).toBe("Enter a comment of 1 to 1000 characters.");
    }
    expect((await stored(row.id)).comments).toEqual([]);
    const ok = await comment(row.id, `${INVISIBLE}ขอใบเสนอราคา 👩‍💻${INVISIBLE}`);
    expect(ok.status).toBe(201);
    // The joiner inside the emoji stays.
    expect((await stored(row.id)).comments.map((c) => c.text)).toEqual(["ขอใบเสนอราคา 👩‍💻"]);
  });

  it("TEST-INT-04 / BR-26, DEF-02: a return reason needs five visible characters", async () => {
    const row = await createSubmitted(owner);
    const before = await stored(row.id);
    for (const reason of [INVISIBLE, `abcd${INVISIBLE}`, `a${"​".repeat(8)}bcd`]) {
      const res = await sendBack(row.id, reason);
      expect(res.status, JSON.stringify(reason)).toBe(422);
      expect(res.body.fields.reason).toBeTruthy();
    }
    expect(await stored(row.id)).toEqual(before);
    expect((await sendBack(row.id, `${INVISIBLE}abcde${INVISIBLE}`)).status).toBe(200);
    const last = (await stored(row.id)).history.at(-1)!;
    expect([last.action, last.comment]).toEqual(["RETURNED", "abcde"]);
  });
});
