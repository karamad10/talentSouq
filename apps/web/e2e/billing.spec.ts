import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "ts-locale", value: "en", url: baseURL ?? "http://localhost:3011" }]);
});

test("a visitor compares packages by month and year, then logs in and comes back", async ({ page }) => {
  await page.goto("/billing");
  await expect(page.getByRole("heading", { level: 1, name: "Packages and prices" })).toBeVisible();
  for (const price of ["AED 1,490", "AED 4,990", "AED 12,990"]) await expect(page.getByText(price, { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Monthly", exact: true }).click();
  await expect(page).toHaveURL(/pay=monthly/);
  for (const price of ["AED 149", "AED 499", "AED 1,299"]) await expect(page.getByText(price, { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Log in to choose: Professional" }).click();
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fbilling%3Fpay%3Dmonthly/);
  await expect(page.locator('input[name="next"]').first()).toHaveValue("/billing?pay=monthly");
});

test("a visitor can't open the change or end steps", async ({ page }) => {
  for (const step of ["end", "business"]) {
    await page.goto(`/billing?confirm=${step}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main").getByRole("button")).toHaveCount(0);
  }
});
