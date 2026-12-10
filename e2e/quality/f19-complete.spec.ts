import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import path from "node:path";
import { ACCOUNTS, loginAs } from "../helpers/accounts";
import { ORIGIN } from "../helpers/requests";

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

test("TEST-406 / AC-406: keyboard-only create, edit, cancel and user role/department changes restore focus", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);

  await page.goto("/admin/departments");
  const code = "F19TEST";
  const listed = await page.request.get("/api/admin/departments", { headers: { Origin: ORIGIN } });
  const existing = ((await listed.json()).departments as { id: number; code: string; name: string }[]).find((d) => d.code === code);
  const created = existing ?? (await (async () => {
    const response = await page.request.post("/api/admin/departments", { headers: { Origin: ORIGIN }, data: { code, name: "F19 keyboard department" } });
    expect(response.status()).toBe(201);
    return (await response.json()).department as { id: number; code: string; name: string };
  })());
  const originalName = created.name;
  try {
    await page.reload();
    const row = page.getByRole("row", { name: new RegExp(code) });
    const edit = row.getByRole("button", { name: `Edit ${code}` });
    await edit.focus(); await edit.press("Enter");
    await row.getByLabel(`Name for ${code}`).fill("F19 keyboard department updated");
    const save = row.getByRole("button", { name: "Save changes" });
    await save.focus(); await save.press("Enter");
    await expect(page.getByRole("status")).toHaveText("Department updated.");
    await expect(row.getByRole("button", { name: `Edit ${code}` })).toBeFocused();

    const editAgain = row.getByRole("button", { name: `Edit ${code}` });
    await editAgain.focus(); await editAgain.press("Enter");
    const cancel = row.getByRole("button", { name: "Cancel" });
    await cancel.focus(); await cancel.press("Enter");
    await expect(row.getByRole("button", { name: `Edit ${code}` })).toBeFocused();
  } finally {
    await page.request.patch(`/api/admin/departments/${created.id}`, { headers: { Origin: ORIGIN }, data: { name: originalName } });
  }

  await page.goto("/admin/users");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  const target = page.getByRole("row", { name: /Nattapong/ });
  const role = target.getByLabel("Role of Nattapong");
  const originalRole = await role.inputValue();
  const nextRole = originalRole === "REQUESTER" ? "APPROVER" : "REQUESTER";
  await role.focus(); await role.selectOption(nextRole);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  await expect(role).toBeFocused();
  await role.focus(); await role.selectOption(originalRole);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  await expect(role).toBeFocused();

  const department = target.getByLabel("Department of Nattapong");
  const originalDepartment = await department.inputValue();
  const otherDepartment = (await department.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value))).find((value) => value !== originalDepartment);
  expect(otherDepartment).toBeDefined();
  await department.focus(); await department.selectOption(otherDepartment!);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  await expect(department).toBeFocused();
  await department.selectOption(originalDepartment);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
});

test("TEST-407 / AC-407: validation and action failures are exposed as alerts", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  await page.goto("/admin/departments");
  await page.getByLabel("Code").fill("--");
  await page.getByLabel("Name").fill("Invalid department");
  await page.getByRole("button", { name: "Add department" }).press("Enter");
  await expect(page.getByRole("alert")).toContainText("Please correct the highlighted fields.");
  await expect(page.getByText(/Code must be/)).toBeVisible();
  await expect(page.getByLabel("Code")).toHaveAttribute("aria-invalid", "true");

  await page.route("**/api/admin/users/*", async (route) => {
    await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "Could not update the user." }) });
  });
  await page.goto("/admin/users");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  const role = page.getByRole("row", { name: /Nattapong/ }).getByLabel("Role of Nattapong");
  const originalRole = await role.inputValue();
  await role.selectOption(originalRole === "REQUESTER" ? "APPROVER" : "REQUESTER");
  await expect(page.getByRole("alert")).toHaveText("Could not update the user.");
});

test("TEST-408 / AC-408: representative Users and Departments screenshots are captured", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);
  const evidenceDir = path.join(process.cwd(), "docs", "sprints", "sprint-3", "evidence", "f19");

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/admin/users");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  if (process.env.F19_CAPTURE_SCREENSHOTS === "1") {
    await page.screenshot({ path: path.join(evidenceDir, "users-375.png"), fullPage: true });
    await page.locator(".table-responsive").evaluate((element) => { element.scrollLeft = element.scrollWidth; });
    await page.screenshot({ path: path.join(evidenceDir, "users-375-actions.png"), fullPage: true });
  }

  const role = page.getByRole("row", { name: /Nattapong/ }).getByLabel("Role of Nattapong");
  const originalRole = await role.inputValue();
  await role.selectOption(originalRole === "REQUESTER" ? "APPROVER" : "REQUESTER");
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);
  if (process.env.F19_CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: path.join(evidenceDir, "users-success.png"), fullPage: true });
  await role.selectOption(originalRole);
  await expect(page.getByRole("status")).toHaveText(/Nattapong updated\./);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/admin/departments");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  if (process.env.F19_CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: path.join(evidenceDir, "departments-1280.png"), fullPage: true });
  await page.getByLabel("Code").fill("--");
  await page.getByLabel("Name").fill("Invalid screenshot state");
  await page.getByRole("button", { name: "Add department" }).press("Enter");
  await expect(page.getByRole("alert")).toContainText("Please correct the highlighted fields.");
  if (process.env.F19_CAPTURE_SCREENSHOTS === "1") await page.screenshot({ path: path.join(evidenceDir, "departments-error.png"), fullPage: true });
});

