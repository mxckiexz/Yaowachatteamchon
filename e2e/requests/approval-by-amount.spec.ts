import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { ORIGIN, createDraftViaUi, uniqueName } from "../helpers/requests";

// F-14. The demo accounts have two approvers, so these tests use totals that need no step or 2 steps.
const NEEDS_TWO = { quantity: "2", unitPrice: "6000" }; // 12,000.00
const REFUSAL = "This amount needs at least 2 approval steps. Ask the administrator to set them.";
const ASK = "Ask the administrator to set them before you submit.";
const notice = (saved: number) => new RegExp(`This amount needs at least 2 approval steps\\. Saved steps: ${saved}\\.`);

const editor = (page: Page) => page.getByRole("region", { name: "Configure approval steps" });
const amountNotice = (page: Page) => page.getByTestId("amount-notice");
const submitButton = (page: Page) => page.getByRole("button", { name: "Submit request" });
const refusalAlert = (page: Page) => page.getByRole("region", { name: "Submit for approval" }).getByRole("alert");

async function adminOn(browser: Browser, id: number) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await loginAs(page, ACCOUNTS.admin);
  await page.goto(`/requests/${id}`);
  await expect(editor(page)).toBeVisible();
  return { context, page };
}

// Adds the two demo approvers through the F-13 editor and saves the chain.
async function saveTwoApprovers(page: Page) {
  const region = editor(page);
  for (const [index, account] of [ACCOUNTS.approver, ACCOUNTS.approver2].entries()) {
    await region.getByRole("button", { name: "Add approver" }).click();
    const select = region.getByLabel(`Step ${index + 1} approver`);
    const value = await select.locator("option", { hasText: account.email }).getAttribute("value");
    await select.selectOption(value!);
  }
  await region.getByRole("button", { name: "Save approval chain" }).click();
  await expect(region.getByRole("status")).toContainText("Approval chain saved");
}

// A submitted request with a chain would keep the demo approvers protected by F-05, so the owner cancels it.
async function cancelViaApi(page: Page, id: number) {
  expect((await page.request.post(`/api/requests/${id}/cancel`, { headers: { Origin: ORIGIN }, data: {} })).status()).toBe(200);
}

// Presses Tab until the element has the focus, so the test only works if it is reachable by keyboard.
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  await expect(target).toBeFocused();
}

test("TEST-364 / AC-333: the notice shows the numbers and follows a saved edit and a saved chain", async ({ page, browser }) => {
  await loginAs(page, ACCOUNTS.requester);
  const id = await createDraftViaUi(page, uniqueName("F14 notice"));
  await expect(submitButton(page)).toBeVisible();
  await expect(amountNotice(page)).toHaveCount(0);

  // A saved edit, without a reload of the page.
  await page.evaluate(() => ((window as unknown as { stayed: boolean }).stayed = true));
  await page.getByLabel("Quantity").fill(NEEDS_TWO.quantity);
  await page.getByLabel("Unit price (THB)").fill(NEEDS_TWO.unitPrice);
  await expect(amountNotice(page)).toHaveCount(0); // not saved yet
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(amountNotice(page)).toHaveText(new RegExp(`${notice(0).source} ${ASK}`));
  await expect(submitButton(page)).toBeEnabled();
  expect(await page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed)).toBe(true);

  // The administrator sees it inside the editor, without the sentence for the owner.
  const admin = await adminOn(browser, id);
  await expect(editor(admin.page).getByTestId("amount-notice")).toHaveText(notice(0));
  // A change that is not saved does not count.
  await editor(admin.page).getByRole("button", { name: "Add approver" }).click();
  await expect(amountNotice(admin.page)).toHaveText(notice(0));
  await editor(admin.page).getByRole("button", { name: "Clear" }).click();
  await saveTwoApprovers(admin.page);
  await expect(editor(admin.page).getByTestId("amount-notice")).toHaveText(notice(2));
  await expect(amountNotice(admin.page)).toHaveCount(1);
  await admin.context.close();

  await page.reload();
  await expect(amountNotice(page)).toHaveText(new RegExp(`^${notice(2).source}$`));
  await expect(page.getByText(ASK)).toHaveCount(0);

  // Back to an amount that needs no step.
  await page.getByLabel("Unit price (THB)").fill("100");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(amountNotice(page)).toHaveCount(0);
});

test("TEST-365 / AC-334: a refused submit is an alert that keeps the draft; with enough steps the owner can submit", async ({ page, browser }) => {
  await loginAs(page, ACCOUNTS.requester);
  const itemName = uniqueName("F14 refusal");
  const id = await createDraftViaUi(page, itemName, NEEDS_TWO);
  await page.getByLabel("Description").fill("Typed but not saved yet");

  await submitButton(page).click();
  await expect(refusalAlert(page)).toHaveText(REFUSAL);
  await expect(page.getByTestId("status-badge")).toHaveText("Draft");
  await expect(page.getByLabel("Description")).toHaveValue("Typed but not saved yet");
  await expect(page.getByLabel("Unit price (THB)")).toHaveValue(NEEDS_TWO.unitPrice);
  await expect(submitButton(page)).toBeEnabled();

  const admin = await adminOn(browser, id);
  await saveTwoApprovers(admin.page);
  await admin.context.close();

  await submitButton(page).click();
  await expect(page.getByTestId("status-badge")).toHaveText("Submitted");
  await expect(amountNotice(page)).toHaveCount(0);
  await cancelViaApi(page, id);
});

test("TEST-366 / AC-335: keyboard only, not by colour only, three widths and no serious axe finding", async ({ page }) => {
  await loginAs(page, ACCOUNTS.requester);
  const small = await createDraftViaUi(page, uniqueName("F14 small"));
  await expect(submitButton(page)).toBeVisible();
  const liveRegions = () => page.locator("[aria-live], [role=status]").count();
  const without = await liveRegions();

  const id = await createDraftViaUi(page, uniqueName("F14 keyboard"), NEEDS_TWO);
  expect(id).not.toBe(small);
  await expect(amountNotice(page)).toBeVisible();
  // The meaning is in the text, and the notice adds no live region.
  await expect(amountNotice(page)).toHaveText(new RegExp(`${notice(0).source} ${ASK}`));
  expect(await liveRegions()).toBe(without);

  // The notice comes before the submit button in reading order.
  const order = await amountNotice(page).evaluate((el) => {
    const button = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Submit request")!;
    return Boolean(el.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order).toBe(true);

  await page.getByRole("heading", { level: 1 }).click();
  await tabTo(page, submitButton(page));
  await page.keyboard.press("Enter");
  await expect(refusalAlert(page)).toHaveText(REFUSAL);

  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(amountNotice(page)).toBeVisible();
    await expect(refusalAlert(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `width ${width}`).toBeLessThanOrEqual(width);
  }
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});
