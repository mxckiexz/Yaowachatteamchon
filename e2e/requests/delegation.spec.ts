import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { bangkokDay, clearGiven, createDelegationApi, listGiven, signedIn, submittedRequest, userIdByEmail } from "../helpers/delegations";

const EVIDENCE = path.join(process.cwd(), "docs", "sprints", "sprint-3", "evidence", "f16");
const capture = async (page: Page, name: string) => {
  if (process.env.F16_CAPTURE_SCREENSHOTS !== "1") return;
  fs.mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: path.join(EVIDENCE, name), fullPage: true });
};
const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
// Cancelled delegations stay in the list (they are never deleted), so rows of earlier runs are matched out by status.
const LIVE_MALEE = /Malee.*(Active|Scheduled)/;
const LIVE_SOMCHAI = /Somchai.*(Active|Scheduled)/;
const DELEGATIONS_API = /\/api\/delegations(\?.*)?$/;

async function fillForm(page: Page, delegateId: number, start: string, end: string) {
  await page.getByLabel("Delegate", { exact: true }).selectOption(String(delegateId));
  await page.getByLabel("Start date").fill(start);
  await page.getByLabel("End date").fill(end);
}

// Somchai (approver) is the delegator and Malee (approver2) the delegate throughout.
async function setup(browser: Browser) {
  const maleeId = await userIdByEmail(browser, ACCOUNTS.approver2.email);
  const somchaiId = await userIdByEmail(browser, ACCOUNTS.approver.email);
  const somchai = await signedIn(browser, ACCOUNTS.approver);
  await clearGiven(somchai.page);
  return { maleeId, somchaiId, somchai };
}

test("TEST-384 / AC-353: an approver creates, sees and cancels a delegation; the delegate sees it; other roles have no page", async ({ browser }) => {
  const { maleeId, somchai } = await setup(browser);
  const { page } = somchai;
  const start = bangkokDay(0);
  const end = bangkokDay(3);
  try {
    // Navigation link and page for approvers
    await page.goto("/requests");
    await page.getByRole("link", { name: "Delegations" }).click();
    await page.waitForURL("**/delegations");
    await expect(page.getByRole("heading", { name: "Delegations", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Delegated by you" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Delegated to you" })).toBeVisible();

    // Delegate list names the other active approvers only, without e-mail addresses
    const options = await page.getByLabel("Delegate", { exact: true }).locator("option").allTextContents();
    expect(options.some((t) => t.includes("Malee"))).toBe(true);
    expect(options.some((t) => t.includes("Somchai"))).toBe(false);
    expect(options.some((t) => t.includes("@"))).toBe(false);

    // Create
    await fillForm(page, maleeId, start, end);
    await page.getByRole("button", { name: "Delegate", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Delegation created.");
    const given = page.getByRole("row", { name: LIVE_MALEE });
    await expect(given).toHaveCount(1);
    await expect(given).toContainText(start);
    await expect(given).toContainText(end);
    await expect(given).toContainText("Active");
    await capture(page, "delegations-created-1280.png");

    // The delegate sees it under "Delegated to you", without an action
    const delegate = await signedIn(browser, ACCOUNTS.approver2);
    try {
      await delegate.page.goto("/delegations");
      await expect(delegate.page.getByRole("heading", { name: "Delegated to you" })).toBeVisible();
      const received = delegate.page.getByRole("row", { name: new RegExp(`Somchai.*${start}.*Active`) });
      await expect(received).toHaveCount(1);
      await expect(received).toContainText("Active");
      await expect(received.getByRole("button")).toHaveCount(0);
    } finally {
      await delegate.context.close();
    }

    // Requester and administrator have no link and are sent to their start page
    for (const account of [ACCOUNTS.requester, ACCOUNTS.admin]) {
      const other = await signedIn(browser, account);
      try {
        await expect(other.page.getByRole("link", { name: "Delegations" })).toHaveCount(0);
        await other.page.goto("/delegations");
        await other.page.waitForURL(account.landing);
        await expect(other.page.getByRole("heading", { name: "Delegations" })).toHaveCount(0);
      } finally {
        await other.context.close();
      }
    }

    // Cancel: confirm
    await given.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Confirm cancel" }).click();
    await expect(page.getByRole("status")).toHaveText("Delegation cancelled.");
    await expect(page.getByRole("row", { name: /Malee/ }).first()).toContainText("Cancelled");
    await expect(page.getByRole("row", { name: /Malee/ }).first().getByRole("button", { name: "Cancel" })).toHaveCount(0);
    expect((await listGiven(page)).filter((d) => d.status === "ACTIVE" || d.status === "SCHEDULED")).toHaveLength(0);
  } finally {
    await clearGiven(page);
    await somchai.context.close();
  }
});

test("TEST-385 / AC-354: loading, empty, load error with Retry, field errors, action errors and disabled button", async ({ browser }) => {
  const { maleeId, somchai } = await setup(browser);
  const { page } = somchai;
  try {
    // Loading: delay the list
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route(DELEGATIONS_API, async (route) => { await gate; await route.continue(); });
    await page.goto("/delegations");
    await expect(page.getByText("Loading...")).toBeVisible();
    release();
    await expect(page.getByRole("heading", { name: "Delegations", level: 1 })).toBeVisible();
    await page.unroute(DELEGATIONS_API);

    // Empty tables
    await page.route(DELEGATIONS_API, (route) => route.fulfill(json({ given: [], received: [] })));
    await page.reload();
    await expect(page.getByText("You have not delegated to anyone.")).toBeVisible();
    await expect(page.getByText("Nobody has delegated to you.")).toBeVisible();
    await page.unroute(DELEGATIONS_API);

    // Load error with Retry
    await page.route(DELEGATIONS_API, (route) => route.fulfill(json({ error: "Could not load delegations." }, 500)));
    await page.reload();
    await expect(page.getByRole("alert")).toContainText("Could not load delegations.");
    await page.unroute(DELEGATIONS_API);
    await page.getByRole("alert").getByRole("button", { name: "Retry" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Delegated by you" })).toBeVisible();

    // Field error: end before start. The message is beside the field and the typed values stay.
    await fillForm(page, maleeId, bangkokDay(2), bangkokDay(1));
    await page.getByRole("button", { name: "Delegate", exact: true }).click();
    await expect(page.getByLabel("End date")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText(/End date cannot be before start date/)).toBeVisible();
    await expect(page.getByLabel("Start date")).toHaveValue(bangkokDay(2));
    await expect(page.getByLabel("End date")).toHaveValue(bangkokDay(1));
    await expect(page.getByLabel("Delegate", { exact: true })).toHaveValue(String(maleeId));

    // Start in the past is a field error of Start date
    await fillForm(page, maleeId, bangkokDay(-1), bangkokDay(1));
    await page.getByRole("button", { name: "Delegate", exact: true }).click();
    await expect(page.getByLabel("Start date")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("row", { name: LIVE_MALEE })).toHaveCount(0);

    // Double click: one request only, and the button is disabled while it is sent
    let posts = 0;
    await page.route(DELEGATIONS_API, async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      posts += 1;
      await new Promise((resolve) => setTimeout(resolve, 800));
      return route.continue();
    });
    await fillForm(page, maleeId, bangkokDay(0), bangkokDay(2));
    const create = page.getByRole("button", { name: "Delegate", exact: true });
    await create.dblclick();
    await expect(create).toBeDisabled();
    await expect(page.getByRole("status")).toHaveText("Delegation created.");
    expect(posts).toBe(1);
    await page.unroute(DELEGATIONS_API);
    await expect(page.getByRole("row", { name: LIVE_MALEE })).toHaveCount(1);

    // Overlap: 409 shown in an alert, nothing typed is lost
    await fillForm(page, maleeId, bangkokDay(1), bangkokDay(4));
    await page.getByRole("button", { name: "Delegate", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(/overlap/i);
    await expect(page.getByLabel("Start date")).toHaveValue(bangkokDay(1));
    await expect(page.getByLabel("End date")).toHaveValue(bangkokDay(4));
    await expect(page.getByRole("row", { name: LIVE_MALEE })).toHaveCount(1);

    // Action error on cancel: an alert, the row is kept
    await page.route(/\/api\/delegations\/\d+\/cancel$/, (route) => route.fulfill(json({ error: "Could not cancel the delegation." }, 500)));
    await page.getByRole("row", { name: LIVE_MALEE }).getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Confirm cancel" }).click();
    await expect(page.getByRole("alert")).toHaveText(/Could not cancel the delegation\./);
    await expect(page.getByRole("row", { name: LIVE_MALEE })).toContainText("Active");
    await capture(page, "delegations-action-error.png");
  } finally {
    await clearGiven(page);
    await somchai.context.close();
  }
});

test("TEST-386 / AC-355: an allowed delegate sees the acting-for text and controls and approves; an excluded delegate sees none", async ({ browser }) => {
  const { maleeId, somchaiId, somchai } = await setup(browser);
  const allowed = await submittedRequest(browser, [somchaiId]);
  // Malee is assigned to step 2, so BR-44 excludes her as a delegate of Somchai on this request
  const excluded = await submittedRequest(browser, [somchaiId, maleeId]);
  const delegate = await signedIn(browser, ACCOUNTS.approver2);
  try {
    await createDelegationApi(somchai.page, maleeId, bangkokDay(0), bangkokDay(1));

    // Excluded: no text and no controls
    await delegate.page.goto(`/requests/${excluded.id}`);
    await expect(delegate.page.getByRole("heading", { name: new RegExp(excluded.itemName) })).toBeVisible();
    await expect(delegate.page.getByText(/You are acting for/)).toHaveCount(0);
    await expect(delegate.page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
    await expect(delegate.page.getByRole("button", { name: "Reject", exact: true })).toHaveCount(0);
    await expect(delegate.page.getByRole("button", { name: "Return for editing" })).toHaveCount(0);

    // Allowed: text before the controls, then approve
    await delegate.page.goto(`/requests/${allowed.id}`);
    await expect(delegate.page.getByText("You are acting for Somchai.")).toBeVisible();
    await expect(delegate.page.getByRole("button", { name: "Reject", exact: true })).toBeVisible();
    await expect(delegate.page.getByRole("button", { name: "Return for editing" })).toBeVisible();
    // "before the decision and return controls"
    const textBox = await delegate.page.getByText("You are acting for Somchai.").boundingBox();
    const approveBox = await delegate.page.getByRole("button", { name: "Approve", exact: true }).boundingBox();
    expect(textBox!.y).toBeLessThan(approveBox!.y);
    await capture(delegate.page, "delegate-acting-for.png");

    await delegate.page.getByRole("button", { name: "Approve", exact: true }).click();
    await delegate.page.getByRole("button", { name: "Confirm approval" }).click();
    await expect(delegate.page.getByTestId("status-badge")).toHaveText("Approved");

    // Step and history say who acted for whom
    await expect(delegate.page.getByRole("region", { name: "Approval steps" })).toContainText("Decided by Malee for Somchai.");
    await expect(delegate.page.getByTestId("history")).toContainText("Malee for Somchai");
    await expect(delegate.page.getByText(/You are acting for/)).toHaveCount(0);
    await capture(delegate.page, "delegate-decided.png");
  } finally {
    await clearGiven(somchai.page);
    await allowed.cancel();
    await excluded.cancel();
    await delegate.context.close();
    await somchai.context.close();
  }
});

test("TEST-387 / AC-356: create, cancel, keep and a delegate's approval work with the keyboard only", async ({ browser }) => {
  const { maleeId, somchaiId, somchai } = await setup(browser);
  const request = await submittedRequest(browser, [somchaiId]);
  const { page } = somchai;
  try {
    await page.goto("/delegations");
    await expect(page.getByRole("heading", { name: "Delegations", level: 1 })).toBeVisible();

    // Fields in reading order, all with visible labels
    const delegateSelect = page.getByLabel("Delegate", { exact: true });
    await delegateSelect.focus();
    await delegateSelect.selectOption(String(maleeId));
    await page.getByLabel("Start date").focus();
    await page.getByLabel("Start date").fill(bangkokDay(0));
    await page.getByLabel("End date").focus();
    await page.getByLabel("End date").fill(bangkokDay(2));
    const create = page.getByRole("button", { name: "Delegate", exact: true });
    await create.focus();
    await page.keyboard.press("Enter");
    const status = page.getByRole("status");
    await expect(status).toHaveCount(1);
    await expect(status).toHaveText("Delegation created.");

    // Cancel, then Keep delegation: focus returns to Cancel
    const row = page.getByRole("row", { name: LIVE_MALEE });
    const cancel = row.getByRole("button", { name: "Cancel" });
    await cancel.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Confirm cancel" })).toBeVisible();
    const keep = page.getByRole("button", { name: "Keep delegation" });
    await keep.focus();
    await page.keyboard.press("Enter");
    await expect(row).toContainText("Active");
    await expect(row.getByRole("button", { name: "Cancel" })).toBeFocused();

    // The delegate approves with the keyboard only
    const delegate = await signedIn(browser, ACCOUNTS.approver2);
    try {
      await delegate.page.goto(`/requests/${request.id}`);
      await expect(delegate.page.getByText("You are acting for Somchai.")).toBeVisible();
      const approve = delegate.page.getByRole("button", { name: "Approve", exact: true });
      await approve.focus();
      await delegate.page.keyboard.press("Enter");
      await delegate.page.getByLabel("Comment (optional)").focus();
      await delegate.page.keyboard.type("Approved for Somchai");
      const confirm = delegate.page.getByRole("button", { name: "Confirm approval" });
      await confirm.focus();
      await delegate.page.keyboard.press("Enter");
      await expect(delegate.page.getByTestId("status-badge")).toHaveText("Approved");
    } finally {
      await delegate.context.close();
    }

    // Cancel and confirm: status announced, focus on the "Delegated by you" heading
    await page.goto("/delegations");
    const cancelAgain = page.getByRole("row", { name: LIVE_MALEE }).getByRole("button", { name: "Cancel" });
    await cancelAgain.focus();
    await page.keyboard.press("Enter");
    const confirmCancel = page.getByRole("button", { name: "Confirm cancel" });
    await confirmCancel.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toHaveText("Delegation cancelled.");
    await expect(page.getByRole("heading", { name: "Delegated by you" })).toBeFocused();
  } finally {
    await clearGiven(page);
    await request.cancel();
    await somchai.context.close();
  }
});

test("TEST-388 / AC-357: the delegation pages have no horizontal overflow and no serious or critical axe findings at 375, 768 and 1280 px", async ({ browser }) => {
  const { maleeId, somchaiId, somchai } = await setup(browser);
  const request = await submittedRequest(browser, [somchaiId]);
  const delegate = await signedIn(browser, ACCOUNTS.approver2);
  const blocking = (violations: { impact?: string | null }[]) => violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
  const overflow = (page: Page) => page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
  try {
    await createDelegationApi(somchai.page, maleeId, bangkokDay(0), bangkokDay(2));
    for (const width of [375, 768, 1280]) {
      // Delegator: rows plus an action error (overlap) on screen
      await somchai.page.setViewportSize({ width, height: 800 });
      await somchai.page.goto("/delegations");
      await expect(somchai.page.getByRole("row", { name: LIVE_MALEE })).toHaveCount(1);
      await fillForm(somchai.page, maleeId, bangkokDay(1), bangkokDay(3));
      await somchai.page.getByRole("button", { name: "Delegate", exact: true }).click();
      await expect(somchai.page.getByRole("alert")).toBeVisible();
      await capture(somchai.page, `delegations-error-${width}.png`);
      let size = await overflow(somchai.page);
      expect(size.scrollWidth, `Delegations overflows at ${width}px`).toBeLessThanOrEqual(size.innerWidth);
      expect(blocking((await new AxeBuilder({ page: somchai.page }).analyze()).violations), `axe, delegator at ${width}px`).toEqual([]);

      // Delegate: "Delegated to you" row and the acting-for text on the request
      await delegate.page.setViewportSize({ width, height: 800 });
      await delegate.page.goto("/delegations");
      await expect(delegate.page.getByRole("row", { name: LIVE_SOMCHAI })).toHaveCount(1);
      size = await overflow(delegate.page);
      expect(size.scrollWidth, `Delegations (received) overflows at ${width}px`).toBeLessThanOrEqual(size.innerWidth);
      expect(blocking((await new AxeBuilder({ page: delegate.page }).analyze()).violations), `axe, delegate at ${width}px`).toEqual([]);

      await delegate.page.goto(`/requests/${request.id}`);
      await expect(delegate.page.getByText("You are acting for Somchai.")).toBeVisible();
      await capture(delegate.page, `acting-for-${width}.png`);
      size = await overflow(delegate.page);
      expect(size.scrollWidth, `Request detail overflows at ${width}px`).toBeLessThanOrEqual(size.innerWidth);
      expect(blocking((await new AxeBuilder({ page: delegate.page }).analyze()).violations), `axe, acting-for at ${width}px`).toEqual([]);
    }
  } finally {
    await clearGiven(somchai.page);
    await request.cancel();
    await delegate.context.close();
    await somchai.context.close();
  }
});

