import type { Locale } from "@/lib/i18n";

/**
 * The company packages as the website shows them. The authority is elsewhere:
 * Stripe holds the prices and the database holds the limits
 * (`plan_features`, `credit_plan_allowances` in the karehan repo). Change them
 * there first, then here and in packages/shared/src/pricing.ts.
 */
export const PACKAGES = ["starter", "professional", "business"] as const;
export type PackageId = (typeof PACKAGES)[number];
export type Pay = "yearly" | "monthly";

export const PRICES: Record<PackageId, Record<Pay, number>> = {
  starter: { monthly: 149, yearly: 1490 },
  professional: { monthly: 499, yearly: 4990 },
  business: { monthly: 1299, yearly: 12990 }
};

export function isPackage(value: unknown): value is PackageId {
  return typeof value === "string" && (PACKAGES as readonly string[]).includes(value);
}

export function payFrom(value: unknown): Pay {
  return value === "monthly" ? "monthly" : "yearly";
}

const NAMES: Record<string, Record<Locale, string>> = {
  free: { en: "Free", ar: "المجانية" },
  starter: { en: "Starter", ar: "المبتدئة" },
  professional: { en: "Professional", ar: "الاحترافية" },
  business: { en: "Business", ar: "الأعمال" },
  // No longer sold, still shown to the companies that have them.
  basic: { en: "Basic", ar: "الأساسية" },
  premium: { en: "Premium", ar: "المميزة" }
};

export function planName(plan: string, locale: Locale): string {
  return NAMES[plan]?.[locale] ?? plan;
}

export const FEATURES: Record<PackageId | "free", Record<Locale, string[]>> = {
  free: {
    en: ["2 active jobs", "10 candidate unlocks a month", "5 AI credits a month", "50 CV searches a month", "1 user login"],
    ar: ["وظيفتان نشطتان", "فتح 10 ملفات مرشحين شهريًا", "5 أرصدة ذكاء اصطناعي شهريًا", "50 عملية بحث في السير الذاتية شهريًا", "حساب مستخدم واحد"]
  },
  starter: {
    en: ["3 active jobs", "30 candidate unlocks a month", "25 AI credits a month", "200 CV searches a month", "1 user login"],
    ar: ["3 وظائف نشطة", "فتح 30 ملف مرشح شهريًا", "25 رصيد ذكاء اصطناعي شهريًا", "200 عملية بحث في السير الذاتية شهريًا", "حساب مستخدم واحد"]
  },
  professional: {
    en: ["10 active jobs", "100 candidate unlocks a month", "75 AI credits a month", "1,000 CV searches a month", "3 user logins"],
    ar: ["10 وظائف نشطة", "فتح 100 ملف مرشح شهريًا", "75 رصيد ذكاء اصطناعي شهريًا", "1,000 عملية بحث في السير الذاتية شهريًا", "3 حسابات مستخدمين"]
  },
  business: {
    en: ["25 active jobs", "300 candidate unlocks a month", "150 AI credits a month", "Unlimited CV search", "5 user logins"],
    ar: ["25 وظيفة نشطة", "فتح 300 ملف مرشح شهريًا", "150 رصيد ذكاء اصطناعي شهريًا", "بحث غير محدود في السير الذاتية", "5 حسابات مستخدمين"]
  }
};

export function price(amount: number, locale: Locale): string {
  const text = amount.toLocaleString("en-US");
  return locale === "ar" ? `${text} درهم` : `AED ${text}`;
}
