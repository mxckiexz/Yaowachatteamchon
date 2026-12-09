import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ACCOUNTS, loginAs } from "../helpers/accounts";

const WIDTHS = [375, 768, 1280];

test("TEST-404 / AC-404 / F19-TEST-01: the administrator users screen is usable at the supported widths", async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin);

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(dimensions.scrollWidth, `Users page overflows at ${width}px`).toBeLessThanOrEqual(dimensions.innerWidth);

    const axe = await new AxeBuilder({ page }).analyze();
    const blocking = axe.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? ""));
    expect(blocking, `blocking accessibility findings at ${width}px`).toEqual([]);
  }
});

