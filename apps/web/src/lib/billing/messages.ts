import type { Locale } from "@/lib/i18n";
import { planName } from "./packages";

const FALLBACK: Record<Locale, string> = {
  en: "That didn't work. Nothing was changed. Please try again, or email support@talentsouq.it.com.",
  ar: "لم تنجح العملية ولم يتغيّر شيء. يرجى المحاولة مرة أخرى أو مراسلة support@talentsouq.it.com."
};

type Rule = [RegExp, (m: RegExpMatchArray) => string];
const AR: Rule[] = [
  [/sign in again/i, () => "يرجى تسجيل الدخول مرة أخرى."],
  [/already has an active subscription/i, () => "لدى شركتك اشتراك نشط بالفعل. حدّث الصفحة لرؤيته."],
  [/last payment didn't go through/i, () => "لم تنجح عملية الدفع الأخيرة. حدّث وسيلة الدفع بدلًا من الشراء مرة أخرى."],
  [/card could not be charged/i, () => "تعذّر الخصم من بطاقتك، لذا لم يتغيّر شيء. حدّث وسيلة الدفع ثم حاول مرة أخرى."],
  [/^You are already on/i, () => "أنت مشترك في هذه الباقة بالفعل."],
  [/paid for the whole year/i, () => "دفعت عن السنة كاملة، لذا يمكنك الانتقال إلى باقة أصغر عند التجديد."],
  [/no longer sold/i, () => "لم تعد هذه الباقة متاحة للبيع. تواصل معنا للانتقال إلى باقة جديدة."],
  [/^(\w+) includes (\d+) active vacancies and you have (\d+)/i, (m) => `عدد الوظائف النشطة في باقة ${planName(m[1].toLowerCase(), "ar")}: ${m[2]}، ولديك ${m[3]}. أغلق بعضها أولًا.`],
  [/^(\w+) includes (\d+) team login\(s\) and you have (\d+)/i, (m) => `عدد حسابات المستخدمين في باقة ${planName(m[1].toLowerCase(), "ar")}: ${m[2]}، ولديك ${m[3]}. أزل بعضها أولًا.`]
];

/** What to tell the buyer when a payment function refuses or fails. */
export function billingMessage(status: number, text: string | undefined, locale: Locale): string {
  if (status === 429) {
    return locale === "ar" ? "محاولات كثيرة. يرجى الانتظار قليلًا ثم المحاولة مرة أخرى." : "Too many tries. Please wait a while and try again.";
  }
  // Server faults carry developer text (a missing setting, a Stripe error): never show it.
  if (!text || status < 400 || status >= 500) return FALLBACK[locale];
  if (locale === "en") return text;
  for (const [pattern, say] of AR) {
    const match = text.match(pattern);
    if (match) return say(match);
  }
  return FALLBACK.ar;
}
