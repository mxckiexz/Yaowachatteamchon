import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import path from "node:path";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { uniqueName } from "../helpers/requests";

const WIDTHS = [375, 768, 1280];

test("TEST-405 / AC-405: Departments is responsive and accessible at supported widths", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin/departments");
    await expect(page.getByRole("heading", { name: "Departments" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    const dimensions = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(dimensions.scrollWidth, `Departments page overflows at ${width}px`).toBeLessThanOrEqual(dimensions.innerWidth);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""))).toEqual([]);
  }
});

test("TEST-406 / AC-406 and TEST-407 / AC-407: keyboard actions restore focus and announce results", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);

  await page.goto("/admin/departments");
  const code = uniqueName("F19").slice(-8).toUpperCase();
  await page.getByLabel("Code").fill(code);
  await page.getByLabel("Name").fill("F19 keyboard department");
  await page.getByRole("button", { name: "Add department" }).press("Enter");
  await expect(page.getByRole("status")).toHaveText("Department created.");
  await expect(page.getByRole("button", { name: "Add department" })).toBeFocused();

  const row = page.getByRole("row", { name: new RegExp(code) });
  await row.getByRole("button", { name: `Edit ${code}` }).click();
  await row.getByLabel(`Name for ${code}`).fill("F19 keyboard department updated");
  await row.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Department updated.");
  await expect(row.getByRole("button", { name: `Edit ${code}` })).toBeFocused();

  await page.goto("/admin/users");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  const target = page.getByRole("row", { name: /Nattapong/ });
  const role = target.getByLabel("Role of Nattapong");
  const originalRole = await role.inputValue();
  const nextRole = originalRole === "REQUESTER" ? "APPROVER" : "REQUESTER";
  await role.selectOption(nextRole);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  await expect(role).toBeFocused();
  await role.selectOption(originalRole);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  await expect(role).toBeFocused();
});

test("TEST-408 / AC-408: representative Users and Departments screenshots are captured", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  const evidenceDir = path.join(process.cwd(), "docs", "sprints", "sprint-3", "evidence", "f19");

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/admin/users");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "users-375.png"), fullPage: true });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/admin/departments");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "departments-1280.png"), fullPage: true });
});

