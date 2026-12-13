import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ACCOUNTS, loginAs } from "../helpers/accounts";

const WIDTHS = [375, 768, 1280];

type Finding = { page: string; width: number; rule: string; impact: string; help: string; nodes: number; firstTarget: string };

test("TEST-409 / AC-409: moderate and minor axe findings on Users and Departments are recorded", async ({ page }, testInfo) => {
  await loginAs(page, ACCOUNTS.admin);
  const findings: Finding[] = [];
  const scans: string[] = [];

  async function scan(label: string, width: number) {
    const axe = await new AxeBuilder({ page }).analyze();
    scans.push(`${label}@${width}`);
    expect(axe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")), `blocking findings on ${label} at ${width}px`).toEqual([]);
    for (const v of axe.violations.filter((x) => ["moderate", "minor"].includes(x.impact ?? ""))) {
      findings.push({ page: label, width, rule: v.id, impact: v.impact ?? "", help: v.help, nodes: v.nodes.length, firstTarget: v.nodes[0]?.target.join(" ") ?? "" });
    }
  }

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await scan("Users", width);

    await page.goto("/admin/departments");
    await expect(page.getByRole("heading", { name: "Departments" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await scan("Departments", width);

    // Error state reached the same way as TEST-407/408: an invalid code is rejected with an alert.
    await page.getByLabel("Code").fill("--");
    await page.getByLabel("Name").fill("Invalid department");
    await page.getByRole("button", { name: "Add department" }).press("Enter");
    await expect(page.getByRole("alert")).toContainText("Please correct the highlighted fields.");
    await scan("Departments (validation error)", width);
  }

  // Normal runs write only to Playwright's per-test output folder (git-ignored test-results/).
  // The committed evidence file is replaced only when F19_UPDATE_EVIDENCE=1 is set explicitly.
  const body = JSON.stringify({ scans, findings }, null, 2) + "\n";
  fs.writeFileSync(testInfo.outputPath("axe-moderate-minor.json"), body);
  if (process.env.F19_UPDATE_EVIDENCE === "1") {
    const dir = path.join(process.cwd(), "docs", "sprints", "sprint-3", "evidence", "f19");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "axe-moderate-minor.json"), body);
  }
});
