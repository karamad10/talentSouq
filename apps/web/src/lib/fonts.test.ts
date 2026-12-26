import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fontsToPreload, PRELOAD_FONTS } from "./fonts";

const root = join(__dirname, "..", "..");
const css = readFileSync(join(root, "src/app/fonts.css"), "utf8");

describe("per-language font preloads", () => {
  it("an English page preloads no Arabic font, and an Arabic page no Latin one", () => {
    expect(fontsToPreload("en").some((f) => f.includes("arabic"))).toBe(false);
    expect(fontsToPreload("ar").every((f) => f.includes("plex-arabic") && f.includes("-arabic-"))).toBe(true);
  });

  it("every preloaded file exists and is declared in fonts.css", () => {
    for (const file of Object.values(PRELOAD_FONTS).flat()) {
      expect(existsSync(join(root, "public", file))).toBe(true);
      expect(css).toContain(`url(${file})`);
    }
  });

  it("every file fonts.css points at exists, and none swaps in late", () => {
    const urls = [...css.matchAll(/url\((\/fonts\/[^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBe(13);
    for (const url of urls) expect(existsSync(join(root, "public", url))).toBe(true);
    expect(css.match(/font-display:optional/g)?.length).toBe(13);
  });
});
