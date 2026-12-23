import type { Locale } from "@/lib/i18n";
import { formatLocation } from "@/lib/text-format";

/** Cities and regions employers in our markets type. Countries come from Intl. */
const PLACE_AR: Record<string, string> = {
  // Areas and spellings Intl doesn't know
  uae: "الإمارات العربية المتحدة",
  gcc: "دول الخليج",
  gulf: "الخليج",
  remote: "عن بُعد",
  // United Arab Emirates
  dubai: "دبي",
  "abu dhabi": "أبوظبي",
  sharjah: "الشارقة",
  ajman: "عجمان",
  "ras al khaimah": "رأس الخيمة",
  fujairah: "الفجيرة",
  "umm al quwain": "أم القيوين",
  "al ain": "العين",
  // Saudi Arabia
  riyadh: "الرياض",
  jeddah: "جدة",
  mecca: "مكة المكرمة",
  makkah: "مكة المكرمة",
  medina: "المدينة المنورة",
  madinah: "المدينة المنورة",
  dammam: "الدمام",
  khobar: "الخبر",
  "al khobar": "الخبر",
  dhahran: "الظهران",
  jubail: "الجبيل",
  tabuk: "تبوك",
  abha: "أبها",
  neom: "نيوم",
  // Rest of the Gulf
  doha: "الدوحة",
  "kuwait city": "مدينة الكويت",
  manama: "المنامة",
  muscat: "مسقط",
  // Syria
  damascus: "دمشق",
  aleppo: "حلب",
  homs: "حمص",
  hama: "حماة",
  latakia: "اللاذقية",
  tartus: "طرطوس"
};

let countries: Map<string, string> | null = null;

/** English country name (lower case) → Arabic name, for every country Intl knows. */
function countryNames(): Map<string, string> {
  if (countries) return countries;
  const en = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
  const ar = new Intl.DisplayNames("ar", { type: "region", fallback: "none" });
  countries = new Map();
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const name = en.of(code)?.toLowerCase();
      const arabic = ar.of(code);
      if (name && arabic && !countries.has(name)) countries.set(name, arabic);
    }
  }
  return countries;
}

/**
 * Where a job is, in the visitor's language: "Dubai, UAE" / «دبي، الإمارات
 * العربية المتحدة». Employers type this freely, so a place we don't know stays
 * exactly as they wrote it, and then so does the whole line: half a translated
 * address reads worse than none.
 */
export function placeLabel(raw: string | null | undefined, locale: Locale): string {
  const text = formatLocation(raw);
  if (locale !== "ar" || !text) return text;
  const parts = text.split(/\s*,\s*|\s+[–—-]\s+/).filter(Boolean);
  const translated = parts.map((part) => {
    const key = part.toLowerCase();
    return /[؀-ۿ]/.test(part) ? part : (PLACE_AR[key] ?? countryNames().get(key));
  });
  return translated.every(Boolean) ? translated.join("، ") : text;
}
