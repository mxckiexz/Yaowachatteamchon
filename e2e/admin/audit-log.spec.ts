import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { bangkokDay, cancelDelegationApi, clearGiven, createDelegationApi, myId, signedIn, userIdByEmail } from "../helpers/delegations";

const EVIDENCE = path.join(process.cwd(), "docs", "sprints", "sprint-3", "evidence", "f18");
const capture = async (page: Page, name: string) => {
  if (process.env.F18_CAPTURE_SCREENSHOTS !== "1") return;
  fs.mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: path.join(EVIDENCE, name), fullPage: true });
};
const AUDIT_API = /\/api\/admin\/audit-log(\?.*)?$/;
const isAuditGet = (r: { url(): string; request(): { method(): string } }) => AUDIT_API.test(r.url()) && r.request().method() === "GET";

// Writes two real audit events (DELEGATION_CREATED then DELEGATION_CANCELLED) by the approver Somchai.
// The delegation is created and cancelled at once, so nothing is left behind.
async function writeDelegationEvents(browser: Browser) {
  const delegateId = await userIdByEmail(browser, ACCOUNTS.approver2.email);
  const somchai = await signedIn(browser, ACCOUNTS.approver);
  try {
    await clearGiven(somchai.page);
    const actorId = await myId(somchai.page);
    const delegation = await createDelegationApi(somchai.page, delegateId, bangkokDay(0), bangkokDay(1));
    expect((await cancelDelegationApi(somchai.page, delegation.id)).status()).toBe(200);
    return { actorId, delegationId: delegation.id };
  } finally {
    await somchai.context.close();
  }
}

const targetOf = (id: number) => new RegExp(`delegation #${id}(?!\\d)`);
const fakeEvent = (id: number, over: Record<string, unknown> = {}) => ({
  id, action: "REQUEST_SUBMITTED", actor: { id: 2, name: "Ploy", role: "REQUESTER" }, targetType: "request", targetId: id,
  context: { requestNumber: `PR-${id}` }, createdAt: "2026-12-01T17:30:00.000Z", ...over,
});
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

test("TEST-429a / AC-429: the Audit log page has the specified filters and table, and the filters narrow the result", async ({ page, browser }) => {
  const { actorId, delegationId } = await writeDelegationEvents(browser);
  await loginAs(page, ACCOUNTS.admin);
  await page.getByRole("link", { name: "Audit log" }).click();
  await page.waitForURL("**/admin/audit-log");
  await expect(page.getByRole("heading", { name: "Audit log", level: 1 })).toBeVisible();

  for (const label of ["Action", "From", "To", "Target type"]) await expect(page.getByLabel(label, { exact: true })).toBeVisible();
  await expect(page.getByLabel(/^Actor/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Apply filters" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  for (const name of ["Action", "Actor", "Target", "Context", "Time"]) await expect(page.getByRole("columnheader", { name })).toBeVisible();

  const rows = page.locator("tbody tr");
  // Newest first: the cancel came after the create.
  await expect(rows.first()).toContainText(/delegation cancelled/i);
  await expect(rows.first()).toContainText("Somchai");
  await expect(rows.first()).toContainText(`delegation #${delegationId}`);
  await capture(page, "audit-log-1280.png");

  // Action filter
  await page.getByLabel("Action", { exact: true }).selectOption("DELEGATION_CREATED");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(rows.first()).toContainText(/delegation created/i);
  await expect(rows.filter({ hasNotText: /delegation created/i })).toHaveCount(0);
  await expect(rows.filter({ hasText: targetOf(delegationId) })).toHaveCount(1);

  // Target type + actor filters together only narrow the result
  await page.getByLabel("Action", { exact: true }).selectOption("");
  await page.getByLabel("Target type", { exact: true }).selectOption("delegation");
  await page.getByLabel(/^Actor/).fill(String(actorId));
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(rows.filter({ hasText: targetOf(delegationId) })).toHaveCount(2);
  await expect(rows.filter({ hasNotText: /delegation #\d+/ })).toHaveCount(0);
  await expect(rows.filter({ hasNotText: "Somchai" })).toHaveCount(0);

  // An actor with no events gives the empty state
  await page.getByLabel(/^Actor/).fill("999999999");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("No audit events match these filters.").first()).toBeVisible();
  await expect(rows).toHaveCount(0);

  // Clear filters resets every field and shows the list again
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByLabel("Action", { exact: true })).toHaveValue("");
  await expect(page.getByLabel(/^Actor/)).toHaveValue("");
  await expect(page.getByLabel("Target type", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("");
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("");
  await expect(rows.first()).toContainText(/delegation cancelled/i);
});

test("TEST-429b / AC-429 (From-date regression for AC-428): the From and To date filters return results and never a 422", async ({ page, browser }) => {
  const { delegationId } = await writeDelegationEvents(browser);
  await loginAs(page, ACCOUNTS.admin);
  await page.goto("/admin/audit-log");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();

  // The Bangkok day of the events written above (they were written moments ago)
  const today = bangkokDay(0);
  await page.getByLabel("From", { exact: true }).fill(today);
  const [fromResponse] = await Promise.all([page.waitForResponse(isAuditGet), page.getByRole("button", { name: "Apply filters" }).click()]);
  expect(fromResponse.url()).toContain(`from=${today}`);
  expect(fromResponse.status()).toBe(200);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(rows.filter({ hasText: targetOf(delegationId) }).first()).toBeVisible();

  // From and To the same day: the whole Bangkok day is included
  await page.getByLabel("To", { exact: true }).fill(today);
  const [bothResponse] = await Promise.all([page.waitForResponse(isAuditGet), page.getByRole("button", { name: "Apply filters" }).click()]);
  expect(bothResponse.status()).toBe(200);
  await expect(rows.filter({ hasText: targetOf(delegationId) }).first()).toBeVisible();

  // A day in the future has nothing
  const tomorrow = bangkokDay(1);
  await page.getByLabel("From", { exact: true }).fill(tomorrow);
  await page.getByLabel("To", { exact: true }).fill(tomorrow);
  const [futureResponse] = await Promise.all([page.waitForResponse(isAuditGet), page.getByRole("button", { name: "Apply filters" }).click()]);
  expect(futureResponse.status()).toBe(200);
  await expect(page.getByText("No audit events match these filters.").first()).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  // A To day before the From day is refused by the API and shown as an error, not as an empty list
  await page.getByLabel("From", { exact: true }).fill(bangkokDay(1));
  await page.getByLabel("To", { exact: true }).fill(bangkokDay(0));
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
});

test("TEST-429c / AC-429: loading, empty, error with Retry, next page, Bangkok time and text-only context", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);

  // Loading: the first answer is delayed
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(AUDIT_API, async (route) => {
    await gate;
    await route.fulfill(json({ events: [], page: { limit: 50, nextCursor: null } }));
  });
  await page.goto("/admin/audit-log");
  await expect(page.getByText(/Loading/)).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  release();

  // Empty
  await expect(page.getByText("No audit events match these filters.").first()).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Error with Retry; the table is not shown and typed filter values stay
  await page.unroute(AUDIT_API);
  await page.route(AUDIT_API, (route) => route.fulfill(json({ error: "The audit log is unavailable." }, 500)));
  await page.getByLabel(/^Actor/).fill("7");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("alert")).toContainText("The audit log is unavailable.");
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(page.getByLabel(/^Actor/)).toHaveValue("7");
  await capture(page, "audit-log-error.png");

  // Retry succeeds; first page has a next cursor, second page appends
  const cursors: (string | null)[] = [];
  await page.unroute(AUDIT_API);
  await page.route(AUDIT_API, (route) => {
    const cursor = new URL(route.request().url()).searchParams.get("cursor");
    cursors.push(cursor);
    if (!cursor) {
      return route.fulfill(json({
        events: [
          fakeEvent(2, { context: { note: "<img src=x onerror=window.__auditXss=1>" } }),
          fakeEvent(1, { action: "DEPARTMENT_CHANGED", targetType: "department", actor: { id: 1, name: "Admin", role: "ADMIN" } }),
        ],
        page: { limit: 2, nextCursor: "next-cursor-1" },
      }));
    }
    return route.fulfill(json({ events: [fakeEvent(0, { action: "USER_CHANGED", targetType: "user" })], page: { limit: 2, nextCursor: null } }));
  });
  await page.getByRole("button", { name: "Retry" }).click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole("alert")).toHaveCount(0);

  // Context is text, never HTML; the time is Bangkok time (17:30 UTC is 00:30 the next day)
  await expect(rows.first()).toContainText("<img src=x onerror=window.__auditXss=1>");
  await expect(page.locator("tbody img")).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __auditXss?: number }).__auditXss)).toBeUndefined();
  await expect(rows.first()).toContainText("02/12/2026");
  await expect(rows.first()).toContainText("00:30");
  await expect(rows.nth(1)).toContainText(/department changed/i);
  await expect(rows.nth(1)).toContainText("department #1");

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(rows).toHaveCount(3);
  expect(cursors).toContain("next-cursor-1");
  await expect(page.getByRole("button", { name: "Next page" })).toHaveCount(0);
});

test("TEST-430a / AC-430: the filters work with the keyboard only and focus stays on the button that was used", async ({ page, browser }) => {
  await writeDelegationEvents(browser);
  await loginAs(page, ACCOUNTS.admin);
  await page.goto("/admin/audit-log");
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toBeVisible();

  // Reading order of the controls
  const action = page.getByLabel("Action", { exact: true });
  await action.focus();
  await expect(action).toHaveValue("");
  // Typing the first letter of an option chooses it in a closed select on Linux and on macOS.
  // ArrowDown does so on Linux only: on macOS it opens the native menu.
  await page.keyboard.press("u");
  await expect(action).toHaveValue("USER_CHANGED");
  await expect(action).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel(/^Actor/)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Target type", { exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Apply filters" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Apply filters" })).toBeFocused();

  // Apply with Enter: the status region announces the result and focus stays on Apply
  await action.selectOption("DELEGATION_CREATED");
  const apply = page.getByRole("button", { name: "Apply filters" });
  await apply.focus();
  await page.keyboard.press("Enter");
  await expect(rows.first()).toContainText(/delegation created/i);
  await expect(apply).toBeFocused();
  const status = page.getByRole("status");
  await expect(status).toHaveCount(1);
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toContainText(/audit events/i);

  // Enter inside a text field also applies
  await page.getByLabel(/^Actor/).fill("999999999");
  await page.keyboard.press("Enter");
  await expect(status).toContainText("No audit events match these filters.");
  await expect(apply).toBeFocused();

  // Clear with the keyboard
  const clear = page.getByRole("button", { name: "Clear filters" });
  await clear.focus();
  await page.keyboard.press("Enter");
  await expect(rows.first()).toBeVisible();
  await expect(clear).toBeFocused();
  await expect(page.getByLabel(/^Actor/)).toHaveValue("");
});

test("TEST-430b / AC-430: loading is announced, errors are alerts and focus stays on Retry", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  await page.goto("/admin/audit-log");
  await expect(page.locator("tbody tr").first()).toBeVisible();

  // Loading is announced in the same polite status region
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(AUDIT_API, async (route) => { await gate; await route.fulfill(json({ events: [fakeEvent(1)], page: { limit: 50, nextCursor: null } })); });
  await page.getByRole("button", { name: "Apply filters" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText(/loading/i);
  release();
  await expect(page.getByRole("status")).toContainText(/audit event/i);
  await page.unroute(AUDIT_API);

  // An error is an alert with a Retry button; Retry that fails again keeps the focus on Retry
  await page.route(AUDIT_API, (route) => route.fulfill(json({ error: "The audit log is unavailable." }, 500)));
  await page.getByRole("button", { name: "Apply filters" }).focus();
  await page.keyboard.press("Enter");
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("The audit log is unavailable.");
  const retry = alert.getByRole("button", { name: "Retry" });
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(alert).toContainText("The audit log is unavailable.");
  await expect(alert.getByRole("button", { name: "Retry" })).toBeFocused();

  // A validation failure from the API (From after To) is also an alert
  await page.unroute(AUDIT_API);
  await page.getByLabel("From", { exact: true }).fill(bangkokDay(1));
  await page.getByLabel("To", { exact: true }).fill(bangkokDay(0));
  await page.getByRole("button", { name: "Apply filters" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
});

test("TEST-431 / AC-431: Audit log has no horizontal overflow and no serious or critical axe findings at 375, 768 and 1280 px", async ({ page, browser }) => {
  await writeDelegationEvents(browser);
  await loginAs(page, ACCOUNTS.admin);

  const longContext = "x".repeat(300);
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin/audit-log");
    await expect(page.getByRole("heading", { name: "Audit log", level: 1 })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await capture(page, `audit-log-${width}.png`);
    const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(dimensions.scrollWidth, `Audit log overflows at ${width}px`).toBeLessThanOrEqual(dimensions.innerWidth);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")), `axe at ${width}px`).toEqual([]);

    // Long unbroken context and an error state also stay inside the page
    await page.route(AUDIT_API, (route) => route.fulfill(json({ events: [fakeEvent(5, { context: { note: longContext } })], page: { limit: 50, nextCursor: "c" } })));
    await page.goto("/admin/audit-log");
    await expect(page.locator("tbody tr").first()).toContainText(longContext);
    await expect(page.getByRole("button", { name: "Next page" })).toBeVisible();
    const long = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(long.scrollWidth, `Audit log with long context overflows at ${width}px`).toBeLessThanOrEqual(long.innerWidth);
    await page.unroute(AUDIT_API);
    await page.route(AUDIT_API, (route) => route.fulfill(json({ error: "The audit log is unavailable." }, 500)));
    await page.goto("/admin/audit-log");
    await expect(page.getByRole("alert")).toBeVisible();
    const errored = await new AxeBuilder({ page }).analyze();
    expect(errored.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")), `axe (error state) at ${width}px`).toEqual([]);
    await page.unroute(AUDIT_API);
  }
});
