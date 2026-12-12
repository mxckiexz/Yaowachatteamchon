import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { ACCOUNTS, loginAs } from "./accounts";
import { createDraftViaUi, ORIGIN, submitViaUi, uniqueName } from "./requests";

type Account = (typeof ACCOUNTS)[keyof typeof ACCOUNTS];

// A calendar day in Thailand (fixed +07:00), `offset` days from today, as YYYY-MM-DD.
export function bangkokDay(offset = 0): string {
  return new Date(Date.now() + 7 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10);
}

// Each user gets their own browser context, so sessions never overwrite each other.
export async function signedIn(browser: Browser, account: Account): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ baseURL: "http://localhost:5173" });
  const page = await context.newPage();
  await loginAs(page, account);
  return { context, page };
}

export async function myId(page: Page): Promise<number> {
  return (await (await page.request.get("/api/auth/me")).json()).user.id;
}

export interface DelegationRow { id: number; status: string; delegate: { id: number; name: string }; delegator: { id: number; name: string }; startDate: string; endDate: string }

export async function listGiven(page: Page): Promise<DelegationRow[]> {
  return (await (await page.request.get("/api/delegations")).json()).given;
}

export async function cancelDelegationApi(page: Page, id: number) {
  return page.request.post(`/api/delegations/${id}/cancel`, { headers: { Origin: ORIGIN }, data: {} });
}

// Removes delegations left by earlier runs, so a new one cannot overlap. Cancelled rows are kept by the application.
export async function clearGiven(page: Page) {
  for (const row of await listGiven(page)) {
    if (row.status === "SCHEDULED" || row.status === "ACTIVE") await cancelDelegationApi(page, row.id);
  }
}

export async function createDelegationApi(page: Page, delegateId: number, startDate: string, endDate: string): Promise<DelegationRow> {
  const response = await page.request.post("/api/delegations", { headers: { Origin: ORIGIN }, data: { delegateId, startDate, endDate } });
  expect(response.status()).toBe(201);
  return (await response.json()).delegation;
}

// Ploy submits a request whose approval chain (set by the administrator) is the given approvers, in order.
export async function submittedRequest(browser: Browser, approverIds: number[]) {
  const requester = await signedIn(browser, ACCOUNTS.requester);
  const admin = await signedIn(browser, ACCOUNTS.admin);
  const itemName = uniqueName("F16 browser");
  const id = await createDraftViaUi(requester.page, itemName);
  const steps = await admin.page.request.put(`/api/requests/${id}/approval-steps`, { headers: { Origin: ORIGIN }, data: { approverIds } });
  expect(steps.status()).toBe(200);
  await admin.context.close();
  await requester.page.reload();
  await submitViaUi(requester.page);
  return {
    id,
    itemName,
    async cancel() {
      await requester.page.request.post(`/api/requests/${id}/cancel`, { headers: { Origin: ORIGIN }, data: {} });
      await requester.context.close();
    },
  };
}

export async function userIdByEmail(browser: Browser, email: string): Promise<number> {
  const admin = await signedIn(browser, ACCOUNTS.admin);
  try {
    const users = (await (await admin.page.request.get("/api/admin/users")).json()).users as { id: number; email: string }[];
    const found = users.find((u) => u.email === email);
    expect(found, `user ${email}`).toBeDefined();
    return found!.id;
  } finally {
    await admin.context.close();
  }
}
