import { expect, test, type Page } from "@playwright/test";
import { CONSENT_BASE_URL } from "../playwright.config";

/**
 * Cookie consent (B7), against a second server that has made-up tracking IDs
 * (the main one has none, which is how the site ships until launch). Requests to
 * the trackers are caught here and never leave the machine.
 */
const TRACKERS = /google-analytics\.com|googletagmanager\.com|doubleclick\.net|facebook\.(com|net)|linkedin\.com|licdn\.com/;

test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "needs the local server with test tracking IDs");
test.use({ baseURL: CONSENT_BASE_URL });

async function catchTrackers(page: Page) {
  const sent: string[] = [];
  await page.route(TRACKERS, (route) => {
    sent.push(decodeURIComponent(route.request().url()));
    return route.fulfill({ status: 200, contentType: "text/javascript", body: "" });
  });
  return sent;
}

/** What Google's script would have read, as text. */
const dataLayer = (page: Page) =>
  page.evaluate(() => JSON.stringify(((window as unknown as { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).map((a) => Array.from(a))));

const banner = (page: Page) => page.getByTestId("consent-banner");

test("nothing is sent before a choice or after refusing, and the choice is kept", async ({ page }) => {
  const sent = await catchTrackers(page);
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(sent).toEqual([]);

  await banner(page).getByRole("button", { name: "Reject all" }).click();
  await expect(banner(page)).toHaveCount(0);
  for (const path of ["/", "/jobs", "/download"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(banner(page)).toHaveCount(0);
  }
  expect(sent).toEqual([]);
  expect(await dataLayer(page)).toBe("[]");

  const cookie = (await page.context().cookies()).find((c) => c.name === "ts-consent");
  const days = ((cookie?.expires ?? 0) - Date.now() / 1000) / 86400;
  expect(days).toBeGreaterThan(360);
  expect(days).toBeLessThan(367);
});

test("accepting starts all three, with Google's consent denied first", async ({ page }) => {
  const sent = await catchTrackers(page);
  await page.goto("/");
  await banner(page).getByRole("button", { name: "Accept all" }).click();
  await expect.poll(() => sent.join("\n")).toContain("googletagmanager.com/gtag/js?id=G-TEST123456");
  await expect.poll(() => sent.join("\n")).toContain("facebook.com/tr?id=123456789012345&ev=PageView");
  await expect.poll(() => sent.join("\n")).toContain("px.ads.linkedin.com/collect/?pid=1234567");
  const layer = await dataLayer(page);
  expect(layer.indexOf('"consent","default"')).toBeGreaterThan(-1);
  expect(layer.indexOf('"consent","default"')).toBeLessThan(layer.indexOf('"consent","update"'));
  expect(layer).toContain('"page_view"');
});

test("each choice only switches on its own tools, and can be withdrawn", async ({ page }) => {
  const sent = await catchTrackers(page);
  await page.goto("/");
  await banner(page).getByRole("button", { name: "Choose" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("checkbox", { name: /Necessary/ })).toBeDisabled();
  await expect(dialog.getByRole("checkbox", { name: /Analytics/ })).not.toBeChecked();
  await dialog.getByRole("checkbox", { name: /Analytics/ }).check();
  await dialog.getByRole("button", { name: "Save my choice" }).click();
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  expect(sent.every((url) => url.includes("googletagmanager.com"))).toBe(true);
  expect(await dataLayer(page)).toContain('"ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied","analytics_storage":"granted"');

  await page.evaluate(() => { document.cookie = "_ga=GA1.1.1; path=/"; });
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await dialog.getByRole("checkbox", { name: /Analytics/ }).uncheck();
  const reloaded = page.waitForEvent("load");
  await dialog.getByRole("button", { name: "Save my choice" }).click();
  await reloaded;
  sent.length = 0;
  await page.goto("/jobs");
  await page.waitForLoadState("networkidle");
  expect(sent).toEqual([]);
  expect((await page.context().cookies()).some((c) => c.name === "_ga")).toBe(false);
});

test("no e-mail, search term, phone, token or record id reaches a tracker", async ({ page }) => {
  await page.context().addCookies([{ name: "ts-consent", value: "v1.a1.m1", url: CONSENT_BASE_URL }]);
  const sent = await catchTrackers(page);
  const id = "3f1c2b4a-1111-4222-8333-444455556666";
  let layers = "";
  for (const path of [
    "/jobs?q=sara+haddad&utm_source=linkedin&utm_content=sara@example.com",
    `/auth/login?error=${encodeURIComponent('Email "sara@example.com" is invalid')}&next=/jobs/${id}`,
    `/jobs/${id}`,
    "/support?phone=%2B971501234567",
    "/invite/s3cr3tToken0123456789abcdefgh",
    `/email/preferences?token=${id}`
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    layers += await dataLayer(page);
  }
  const all = `${sent.join("\n")}\n${layers}`;
  expect(all).toContain("utm_source=linkedin");
  expect(all).toContain("PageView");
  for (const secret of ["sara", "example.com", "haddad", "971501234567", id, "s3cr3t", "/invite", "/email"]) {
    expect(all, secret).not.toContain(secret);
  }
});

test("a finished sign-up and a started subscription are each counted once", async ({ page }) => {
  await page.context().addCookies([
    { name: "ts-consent", value: "v1.a1.m1", url: CONSENT_BASE_URL },
    { name: "ts-signed-up", value: "employer", url: CONSENT_BASE_URL }
  ]);
  // The return page opens the app (talentsouq://) after 600 ms. There is no app
  // here, and WebKit then sometimes never finishes loading, so skip that one timer.
  await page.addInitScript(() => {
    const original = window.setTimeout;
    window.setTimeout = ((run: TimerHandler, ms?: number, ...rest: unknown[]) => (ms === 600 ? 0 : original(run, ms, ...rest))) as typeof window.setTimeout;
  });
  const sent = await catchTrackers(page);
  const count = (event: string) => sent.filter((url) => url.includes(`ev=${event}&`)).length;
  await page.goto("/auth/login");
  await expect.poll(() => count("CompleteRegistration")).toBe(1);
  expect(await dataLayer(page)).toContain('"sign_up",{"account":"employer"');
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(count("CompleteRegistration")).toBe(1);

  // A top-up comes back without the subscription mark.
  await page.goto("/billing/return?status=success");
  await page.waitForLoadState("networkidle");
  expect(count("Subscribe")).toBe(0);
  await page.goto("/billing/return?status=success&kind=subscription");
  await expect.poll(() => count("Subscribe")).toBe(1);
  // Firefox refuses a second goto to the same address while the first is still settling.
  await page.waitForLoadState("networkidle");
  await page.goto("/billing/return?status=success&kind=subscription");
  await page.goto("/billing/return?status=cancel");
  await page.waitForLoadState("networkidle");
  expect(count("Subscribe")).toBe(1);
});

test("the choice is saved by the server too, and a language switch isn't a second visit", async ({ page }) => {
  await page.context().addCookies([{ name: "ts-locale", value: "en", url: CONSENT_BASE_URL }]);
  const sent = await catchTrackers(page);
  const views = () => sent.filter((url) => url.includes("ev=PageView&")).length;
  await page.goto("/jobs");
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/remember"));
  await page.getByRole("button", { name: "Accept all" }).click();
  expect((await (await saved).allHeaders())["set-cookie"]).toContain("ts-consent=v1.a1.m1");
  await expect.poll(views).toBe(1);

  if ((page.viewportSize()?.width ?? 0) < 560) await page.locator('summary[aria-label="Open menu"]').click();
  await page.getByRole("button", { name: "العربية" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await page.waitForLoadState("networkidle");
  expect(views()).toBe(1);
});

test("the banner speaks Arabic, right to left, and stays off private pages", async ({ page }) => {
  await catchTrackers(page);
  await page.context().addCookies([{ name: "ts-locale", value: "ar", url: CONSENT_BASE_URL }]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(banner(page).getByRole("button", { name: "رفض الكل" })).toBeVisible();
  await expect(banner(page).getByRole("button", { name: "قبول الكل" })).toBeVisible();
  await page.goto("/delete-account");
  await expect(banner(page)).toHaveCount(0);
});

test("without tracking IDs there is no banner, no footer link and no request", async ({ page }) => {
  const sent = await catchTrackers(page);
  await page.goto("http://localhost:3011/");
  await page.waitForLoadState("networkidle");
  await expect(banner(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cookie settings" })).toHaveCount(0);
  expect(sent).toEqual([]);
});
