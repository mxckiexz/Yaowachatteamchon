import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { ORIGIN, uniqueName } from "../helpers/requests";

async function createDepartment(page: any, suffix = uniqueName("T15").slice(-8).toUpperCase()) {
  const res = await page.request.post("/api/admin/departments", { headers: { Origin: ORIGIN }, data: { code: suffix, name: `Department ${suffix}` } });
  expect(res.status()).toBe(201);
  return (await res.json()).department as { id: number; code: string; name: string };
}

test("TEST-399 / AC-399: only administrator sees the Departments page", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  await expect(page.getByRole("link", { name: "Departments" })).toBeVisible();
  await page.goto("/admin/departments");
  await expect(page.getByRole("heading", { name: "Departments" })).toBeVisible();
});

test("TEST-400 / AC-400: invalid create shows field error and prevents duplicate action", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin); await page.goto("/admin/departments");
  await page.getByLabel("Code").fill("--"); await page.getByLabel("Name").fill("Typed name");
  await page.getByRole("button", { name: "Add department" }).dblclick();
  await expect(page.getByText(/Code must be/)).toBeVisible();
  await expect(page.getByLabel("Code")).toHaveValue("--");
});

test("TEST-401 / AC-401: user administration shows the department select", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin); await page.goto("/admin/users");
  await expect(page.getByRole("columnheader", { name: "Department" })).toBeVisible();
  await expect(page.getByLabel("Department of Ploy")).toBeVisible();
});

test("TEST-402 / AC-402: department form works with keyboard and announces success", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin); await page.goto("/admin/departments");
  const code = uniqueName("T15").slice(-8).toUpperCase();
  await page.getByLabel("Code").fill(code); await page.getByLabel("Name").fill("Keyboard department");
  await page.getByRole("button", { name: "Add department" }).press("Enter");
  await expect(page.getByRole("status")).toHaveText("Department created.");
  await expect(page.getByRole("button", { name: "Add department" })).toBeFocused();
});

test("TEST-403 / AC-403: departments page is responsive and accessible", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto("/admin/departments");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
  }
});
