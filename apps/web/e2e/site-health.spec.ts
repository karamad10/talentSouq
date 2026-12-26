import { expect, test, type Page } from "@playwright/test";
import { APP_STORE_URL, PLAY_STORE_URL } from "../src/lib/app-links";

/**
 * Site-wide health, data-agnostic so it holds against the live database:
 * every public page loads in English and Arabic without errors, every link
 * on them goes somewhere, store badges point at the real listings, security
 * headers are on, and an unknown address gets the 404 page.
 */
const PUBLIC_PAGES = [
  "/",
  "/jobs",
  "/companies",
  "/download",
  "/android",
  "/support",
  "/privacy",
  "/terms",
  "/delete-account",
  "/auth/login",
  "/auth/forgot-password",
  "/billing",
  "/billing?pay=monthly",
  "/billing/return?status=success",
  "/billing/return?status=cancel"
];

/** Collects uncaught errors and console errors while a page is open. */
function watchErrors(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // Firefox reports a Cloudflare cookie it refuses on images from our storage. Harmless.
    if (m.text().includes("__cf_bm")) return;
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  return problems;
}

const base = () => test.info().project.use.baseURL ?? "http://localhost:3011";

for (const locale of ["en", "ar"] as const) {
  for (const path of PUBLIC_PAGES) {
    test(`${path} loads cleanly in ${locale === "en" ? "English" : "Arabic"}`, async ({ page }) => {
      if (locale === "ar") await page.context().addCookies([{ name: "ts-locale", value: "ar", url: base() }]);
      const problems = watchErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      // Phones hide the sign-in pages' brand panel (and its h1), so any visible heading counts.
      await expect(page.locator("h1, h2").filter({ visible: true }).first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(problems).toEqual([]);
    });
  }
}

test("every internal link on the public pages goes somewhere", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
      links.add(href.split("#")[0] || "/");
    }
  }
  expect(links.size).toBeGreaterThan(5);
  const broken: string[] = [];
  for (const href of links) {
    const res = await request.get(href, { maxRedirects: 5 });
    if (res.status() >= 400) broken.push(`${href} → ${res.status()}`);
  }
  expect(broken).toEqual([]);
});

// Outside links aren't fetched (third-party sites rate-limit CI); they must be
// https and point at a site we expect, and e-mail links at our own domain.
const EXPECTED_HOSTS = /(^|\.)(talentsouq\.it\.com|apple\.com|google\.com|linkedin\.com|instagram\.com|x\.com|twitter\.com|facebook\.com|youtube\.com|tiktok\.com|whatsapp\.com|wa\.me|supabase\.co|resend\.com|anthropic\.com|voyageai\.com|stripe\.com|expo\.dev|vercel\.com|triovate\.[a-z.]+)$/;

test("outside links are https and go to expected sites; e-mail links are ours", async ({ page }) => {
  const odd: string[] = [];
  for (const path of PUBLIC_PAGES) {
    await page.goto(path);
    const hrefs = await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of hrefs) {
      if (href.startsWith("mailto:")) {
        if (!/^mailto:[a-z.]+@talentsouq\.it\.com(\?.*)?$/i.test(href)) odd.push(`${path}: ${href}`);
      } else if (/^https?:/.test(href)) {
        const url = new URL(href);
        if (url.hostname === "localhost" || url.hostname === "127.0.0.1") continue;
        if (url.protocol !== "https:" || !EXPECTED_HOSTS.test(url.hostname)) odd.push(`${path}: ${href}`);
      }
    }
  }
  expect(odd).toEqual([]);
});

test("store badges point at the real App Store and Google Play listings", async ({ page }) => {
  for (const locale of ["en", "ar"] as const) {
    if (locale === "ar") await page.context().addCookies([{ name: "ts-locale", value: "ar", url: base() }]);
    await page.goto("/download");
    const ios = page.locator(`a[href="${APP_STORE_URL}"]`);
    const play = page.locator(`a[href="${PLAY_STORE_URL}"]`);
    // Until both listings are public the badges show without a link.
    if ((await ios.count()) + (await play.count()) > 0) {
      await expect(ios.first()).toBeVisible();
      await expect(play.first()).toBeVisible();
    }
    for (const src of await page.locator('img[src*="/badges/"]').evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).currentSrc || i.getAttribute("src")))) {
      expect((await page.request.get(src!)).status(), src!).toBe(200);
    }
    expect(await page.locator('img[src*="/badges/"]').count()).toBeGreaterThanOrEqual(2);
  }
});

test("security headers are on every response", async ({ request }) => {
  for (const path of ["/", "/jobs", "/no-such-page"]) {
    const h = (await request.get(path)).headers();
    expect(h["x-content-type-options"], path).toBe("nosniff");
    expect(h["x-frame-options"], path).toBe("DENY");
    expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(h["permissions-policy"], path).toContain("camera=()");
    expect(h["content-security-policy"], path).toMatch(/script-src 'self' [^;]*; object-src 'none'; base-uri 'self'; frame-ancestors 'none'/);
    expect(h["content-security-policy"], path).not.toContain("unsafe-eval");
    expect(h["x-powered-by"], path).toBeUndefined();
  }
});

test("an unknown address shows the 404 page with a way home", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href="/"]').first()).toBeVisible();
});

test("no maintenance banner while maintenance is off", async ({ page }) => {
  await page.goto("/");
  // Production has maintenance off; if this fails while it is on, that's the banner working.
  await expect(page.getByTestId("maintenance-banner")).toHaveCount(0);
});

test("each language preloads only its own fonts, and fonts are cached for a year", async ({ page, request }) => {
  const preloads = async () =>
    page.locator('link[rel="preload"][as="font"]').evaluateAll((links) => links.map((l) => l.getAttribute("href") ?? ""));
  await page.context().addCookies([{ name: "ts-locale", value: "en", url: base() }]);
  await page.goto("/");
  const en = await preloads();
  expect(en.some((href) => href.includes("instrument-sans"))).toBe(true);
  expect(en.some((href) => href.includes("plex-arabic"))).toBe(false);

  await page.context().addCookies([{ name: "ts-locale", value: "ar", url: base() }]);
  await page.goto("/");
  const ar = await preloads();
  expect(ar.some((href) => href.includes("plex-arabic"))).toBe(true);
  expect(ar.some((href) => href.includes("instrument-sans") || href.includes("bricolage"))).toBe(false);

  const font = await request.get(en.find((href) => href.includes("instrument-sans"))!);
  expect(font.status()).toBe(200);
  expect(font.headers()["cache-control"]).toContain("immutable");
});
