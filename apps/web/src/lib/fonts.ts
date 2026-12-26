import type { Locale } from "@/lib/i18n";

/**
 * The font files worth preloading for a page in this language: only the ones
 * its first screen uses. Preloading both languages' fonts (next/font's way)
 * made every page download ~60 KB it never used, ahead of the hero photo.
 * Everything else in src/app/fonts.css still loads when a page needs it.
 */
export const PRELOAD_FONTS: Record<Locale, readonly string[]> = {
  en: ["/fonts/instrument-sans-400-700-latin-4cf231d2.woff2", "/fonts/bricolage-500-latin-821f0b3f.woff2"],
  ar: ["/fonts/plex-arabic-400-arabic-941d061a.woff2", "/fonts/plex-arabic-500-arabic-8a0c322f.woff2"]
};

export function fontsToPreload(locale: Locale): readonly string[] {
  return PRELOAD_FONTS[locale];
}
