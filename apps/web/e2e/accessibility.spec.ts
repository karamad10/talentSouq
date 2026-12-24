import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Pre-launch register K142–K148: contrast, labels, headings and touch targets
 * (axe, WCAG 2.2 A and AA), no sideways scrolling at any common width, and a
 * visible keyboard focus. English and Arabic, on the public pages and one page
 * of each workspace.
 */
const PAGES = [
  "/", "/jobs", "/companies", "/billing", "/download", "/support", "/privacy", "/terms", "/delete-account",
  "/auth/login", "/auth/forgot-password", "/seeker", "/employer"
];
const WIDTHS = [320, 390, 768, 1024, 1440];

async function open(page: Page, path: string, locale: "en" | "ar") {
  const url = test.info().project.use.baseURL ?? "http://localhost:3011";
  if (locale === "ar") await page.context().addCookies([{ name: "ts-locale", value: "ar", url }]);
  // Fade-ins would be measured half transparent.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function violations(page: Page) {
  const found = await new AxeBuilder({ page })
    .exclude(".logo-word") // Contrast rules don't apply to logos (WCAG 1.4.3).
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return found.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} | ${n.any[0]?.message ?? v.help}`));
}

for (const path of PAGES) {
  test(`${path} meets WCAG AA in the dark theme`, async ({ page }) => {
    await open(page, path, "en");
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
    await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
    expect(await violations(page)).toEqual([]);
  });
}

for (const locale of ["en", "ar"] as const) {
  for (const path of PAGES) {
    test(`${path} meets WCAG AA in ${locale}`, async ({ page }) => {
      await open(page, path, locale);
      expect(await violations(page)).toEqual([]);
    });

    test(`${path} never scrolls sideways in ${locale}`, async ({ page }) => {
      await open(page, path, locale);
      const wide: string[] = [];
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) wide.push(`${width}px: ${over}px too wide`);
      }
      expect(wide).toEqual([]);
    });
  }
}

test("keyboard focus is always visible on the home page", async ({ page }) => {
  await open(page, "/", "en");
  const invisible: string[] = [];
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    const el = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      if (!a || a === document.body) return null;
      // A search field shows the focus on the box around it.
      const boxes = a.tagName === "INPUT" ? [a, a.parentElement!] : [a];
      const shown = boxes.some((box) => {
        const s = getComputedStyle(box);
        return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
      });
      return { shown, name: a.outerHTML.slice(0, 120) };
    });
    if (el && !el.shown) invisible.push(el.name);
  }
  expect(invisible).toEqual([]);
});
