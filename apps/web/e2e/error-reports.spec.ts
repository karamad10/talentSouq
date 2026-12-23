import { expect, test, type Page } from "@playwright/test";

/**
 * Browser errors reach Sentry, without personal data. The test build reports to
 * a made-up address (playwright.config.ts), caught here.
 */
test("a browser error is reported without who it was or what they did", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "needs the test build's made-up Sentry address");
  await page.route("**/api/1/envelope/**", (route) => route.fulfill({ status: 200, json: {} }));
  await page.goto("/privacy?q=Sara+Ahmed");
  const sent = page.waitForRequest((r) => r.url().includes("/api/1/envelope/") && (r.postData() ?? "").includes("e2e boom"));
  await throwInPage(page, "e2e boom for sara.ahmed@example.com");
  const body = (await sent).postData()!;
  expect(body).toContain("e2e boom for [email]");
  expect(body).toContain("/privacy");
  expect(body).not.toMatch(/sara/i);
  expect(body).not.toMatch(/"(user|cookies|headers)":/);
});

test("source maps are not on the public site", async ({ page, request }) => {
  await page.goto("/privacy");
  const scripts = await page.locator("script[src*='/_next/static/']").evaluateAll((els) => els.map((e) => (e as HTMLScriptElement).src));
  expect(scripts.length).toBeGreaterThan(0);
  for (const src of scripts) {
    const map = new URL(src);
    map.pathname += ".map";
    expect((await request.get(map.href)).status(), map.href).toBe(404);
  }
});

function throwInPage(page: Page, message: string) {
  return page.evaluate((text) => {
    setTimeout(() => {
      throw new Error(text);
    });
  }, message);
}
