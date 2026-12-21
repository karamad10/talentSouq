import type { Locale } from "@/lib/i18n";

/** The part of `get_app_status()` the website reads (set on the admin site's App status page). */
export type AppStatus = { maintenance?: { enabled?: boolean; message_en?: string; message_ar?: string } | null } | null;

const FALLBACK = {
  en: "TalentSouq is down for a short maintenance. We'll be right back.",
  ar: "تالنت سوق متوقف لصيانة قصيرة. سنعود قريباً."
} as const;

/**
 * The banner text while maintenance is switched on, or null when it is off or
 * the status can't be read. Uses the admin's message for this language, then
 * the other language's, then a plain default.
 */
export function maintenanceNotice(status: AppStatus, locale: Locale): string | null {
  const m = status?.maintenance;
  if (!m || m.enabled !== true) return null;
  const own = (locale === "ar" ? m.message_ar : m.message_en)?.trim();
  const other = (locale === "ar" ? m.message_en : m.message_ar)?.trim();
  return own || other || FALLBACK[locale];
}
