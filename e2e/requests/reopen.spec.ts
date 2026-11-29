// Lab 7 browser tests (L7-09 and L7-11). Contract: docs/labs/lab-07-maintenance-contract.md.
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { ACCOUNTS, loginAs, logout } from "../helpers/accounts";
import { ORIGIN, createDraftViaUi, submitViaUi, uniqueName } from "../helpers/requests";

// The owner (Ploy) creates and submits a request, and an approver rejects it. Ends logged out.
async function rejectedRequest(page: Page, name: string, reason = "Over the budget this month") {
  await loginAs(page, ACCOUNTS.requester);
  const id = await createDraftViaUi(page, uniqueName(name));
  await submitViaUi(page);
  await logout(page);
  await loginAs(page, ACCOUNTS.approver);
  const response = await page.request.post(`/api/requests/${id}/reject`, { headers: { Origin: ORIGIN }, data: { reason } });
  expect(response.status()).toBe(200);
  await logout(page);
  return id;
}

const reopenSection = (page: Page) => page.getByRole("region", { name: "Reopen request" });

test("L7-TEST-09 / L7-09: only the owner of a rejected request sees the reopen action", async ({ page }) => {
  const id = await rejectedRequest(page, "Reopen visibility");

  for (const account of [ACCOUNTS.approver, ACCOUNTS.admin]) {
    await loginAs(page, account);
    await page.goto(`/requests/${id}`);
    await expect(page.getByTestId("status-badge")).toHaveText("Rejected");
    await expect(page.getByTestId("history")).toContainText("Rejected");
    await expect(reopenSection(page)).toHaveCount(0);
    await logout(page);
  }

  await loginAs(page, ACCOUNTS.requester);
  await page.goto(`/requests/${id}`);
  await expect(reopenSection(page).getByRole("button", { name: "Reopen request" })).toBeVisible();

  const other = await createDraftViaUi(page, uniqueName("Reopen not offered"));
  await expect(reopenSection(page)).toHaveCount(0);
  await submitViaUi(page);
  await page.goto(`/requests/${other}`);
  await expect(page.getByTestId("status-badge")).toHaveText("Submitted");
  await expect(reopenSection(page)).toHaveCount(0);
});

test("L7-TEST-09 / L7-09: loading, error, success announcement and focus, by keyboard", async ({ page }) => {
  const id = await rejectedRequest(page, "Reopen states");
  await loginAs(page, ACCOUNTS.requester);
  await page.goto(`/requests/${id}`);
  const button = reopenSection(page).getByRole("button", { name: /Reopen/ });

  // The first call is held and then fails.
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/requests/*/reopen", async (route) => {
    await gate;
    await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Something went wrong." }) });
  });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toBeDisabled();
  await expect(button).toHaveText("Reopening...");
  release();
  await expect(reopenSection(page).getByRole("alert")).toContainText("Something went wrong.");
  await expect(button).toBeEnabled();
  await expect(button).toHaveText("Reopen request");
  await expect(button).toBeFocused();
  await expect(page.getByTestId("status-badge")).toHaveText("Rejected");

  await page.unroute("**/api/requests/*/reopen");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("status-badge")).toHaveText("Draft");
  await expect(page.getByRole("status").filter({ hasText: "The request was reopened as a draft." })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Edit draft" })).toBeFocused();
  await expect(reopenSection(page)).toHaveCount(0);
  await expect(page.getByTestId("rejection-reason")).toHaveCount(0);
  await expect(page.getByTestId("history")).toContainText("Reopened by Ploy");
  await expect(page.getByTestId("history")).toContainText("Over the budget this month");

  await page.getByLabel(/^Reason/).fill("Found a cheaper supplier");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByLabel(/^Reason/)).toHaveValue("Found a cheaper supplier");
  await submitViaUi(page);
});

test("L7-TEST-09 / L7-09: a request that is no longer rejected shows the server message", async ({ page, context }) => {
  const id = await rejectedRequest(page, "Reopen stale");
  await loginAs(page, ACCOUNTS.requester);
  await page.goto(`/requests/${id}`);
  await expect(reopenSection(page).getByRole("button", { name: "Reopen request" })).toBeVisible();
  // A second tab reopens first.
  const response = await context.request.post(`/api/requests/${id}/reopen`, { headers: { Origin: ORIGIN }, data: {} });
  expect(response.status()).toBe(200);
  await reopenSection(page).getByRole("button", { name: "Reopen request" }).click();
  await expect(reopenSection(page).getByRole("alert")).toContainText("Only a rejected request can be reopened.");
});

test("L7-TEST-11 / L7-11: rejected and reopened pages fit 375, 768 and 1280 px and pass axe", async ({ page }) => {
  const id = await rejectedRequest(page, "Reopen responsive");
  await loginAs(page, ACCOUNTS.requester);
  await page.goto(`/requests/${id}`);

  async function check() {
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no horizontal scroll at ${width}`).toBe(true);
      const result = await new AxeBuilder({ page }).analyze();
      expect(result.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    }
  }

  await expect(reopenSection(page)).toBeVisible();
  await check();
  await reopenSection(page).getByRole("button", { name: "Reopen request" }).click();
  await expect(page.getByTestId("status-badge")).toHaveText("Draft");
  await check();
});
