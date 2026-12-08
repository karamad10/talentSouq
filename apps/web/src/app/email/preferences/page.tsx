import type { Metadata } from "next";
import { MailCheck, MailX } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { Container, PublicFooter } from "@/components/public/public-shell";
import { getSessionUser } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n";
import { type Frequency, isToken, prefsByToken, setPrefsByToken } from "@/lib/job-match-email";
import { getPreferences } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Job match emails",
  robots: { index: false, follow: false }
};

type Query = { t?: string; saved?: string; lang?: string; invalid?: string; unsubscribe?: string };

const COPY = {
  en: {
    heading: "Job match emails",
    off: "You're unsubscribed from job match emails.",
    offBody: "We won't send you any more. You can turn them back on, or get one a week instead.",
    onDaily: "You get job match emails every day there are new jobs for you.",
    onWeekly: "You get job match emails once a week, on Mondays.",
    saved: "Saved.",
    weekly: "Switch to weekly instead",
    daily: "Switch to daily",
    backOn: "Turn back on",
    unsubscribe: "Unsubscribe",
    confirm: "Unsubscribe from job match emails?",
    confirmBody: "You'll stop getting emails about new jobs that fit you. Or get just one a week, on Mondays.",
    invalid: "This link doesn't work any more.",
    invalidBody: "Change your emails in the TalentSouq app: Profile → Notification settings.",
    app: "Get the app"
  },
  ar: {
    heading: "رسائل الوظائف المناسبة",
    off: "تم إلغاء اشتراكك في رسائل الوظائف المناسبة.",
    offBody: "لن نرسل إليك المزيد. يمكنك إعادة تفعيلها، أو استلام رسالة واحدة أسبوعياً بدلاً من ذلك.",
    onDaily: "تصلك رسائل الوظائف المناسبة كل يوم توجد فيه وظائف جديدة لك.",
    onWeekly: "تصلك رسائل الوظائف المناسبة مرة في الأسبوع، يوم الاثنين.",
    saved: "تم الحفظ.",
    weekly: "التحويل إلى رسالة أسبوعية",
    daily: "التحويل إلى رسالة يومية",
    backOn: "إعادة التفعيل",
    unsubscribe: "إلغاء الاشتراك",
    confirm: "إلغاء الاشتراك في رسائل الوظائف المناسبة؟",
    confirmBody: "لن تصلك رسائل عن الوظائف الجديدة المناسبة لك. أو استلم رسالة واحدة فقط أسبوعياً، يوم الاثنين.",
    invalid: "هذا الرابط لم يعد يعمل.",
    invalidBody: "غيّر إعدادات الرسائل من تطبيق TalentSouq: الملف الشخصي ← إعدادات الإشعارات.",
    app: "حمّل التطبيق"
  }
} satisfies Record<Locale, Record<string, string>>;

async function update(formData: FormData) {
  "use server";
  const token = String(formData.get("t") ?? "");
  const lang = formData.get("lang") === "ar" ? "ar" : "en";
  const action = String(formData.get("action") ?? "");
  if (!isToken(token)) redirect(`/email/preferences?invalid=1&lang=${lang}`);
  const plan: Record<string, [boolean, Frequency | undefined]> = {
    weekly: [true, "weekly"],
    daily: [true, "daily"],
    on: [true, undefined],
    off: [false, undefined]
  };
  const [on, frequency] = plan[action] ?? [true, undefined];
  const ok = await setPrefsByToken(token, on, frequency);
  redirect(ok ? `/email/preferences?t=${token}&saved=1&lang=${lang}` : `/email/preferences?invalid=1&lang=${lang}`);
}

export default async function EmailPreferencesPage({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, prefs, user] = await Promise.all([searchParams, getPreferences(), getSessionUser()]);
  const token = query.t ?? "";
  const current = isToken(token) && !query.invalid ? await prefsByToken(token) : null;
  // The link carries the language the email was sent in; otherwise the site's own setting.
  const locale: Locale = query.lang === "ar" || query.lang === "en" ? query.lang : current?.language ?? prefs.locale;
  const c = COPY[locale];

  const button =
    "inline-flex h-12 items-center justify-center rounded-ts-md px-6 text-[15px] font-bold transition-opacity hover:opacity-90";
  const primary = `${button} bg-ts-primary text-ts-on-primary`;
  const secondary = `${button} border border-ts-line bg-ts-surface text-ts-ink`;

  const choice = (action: string, label: string, style: string) => (
    <form action={update}>
      <input type="hidden" name="t" value={token} />
      <input type="hidden" name="lang" value={locale} />
      <input type="hidden" name="action" value={action} />
      <button type="submit" className={style}>
        {label}
      </button>
    </form>
  );

  return (
    <main className="bg-ts-paper" dir={locale === "ar" ? "rtl" : "ltr"} lang={locale}>
      <PublicHeader locale={locale} theme={prefs.theme} user={user} />
      <section className="py-16 max-[680px]:py-10">
        <Container className="max-w-xl">
          <div className="rounded-ts-lg border border-ts-line bg-ts-surface p-8 max-[680px]:p-6">
            <p className="m-0 text-[13px] font-bold text-ts-primary">{c.heading}</p>
            {!current ? (
              <>
                <h1 className="m-0 mt-3 text-2xl font-bold tracking-[-0.02em] text-ts-ink">{c.invalid}</h1>
                <p className="m-0 mt-3 text-[15px] text-ts-muted">{c.invalidBody}</p>
                <Link href="/download" className={`${primary} mt-6`}>
                  {c.app}
                </Link>
              </>
            ) : current.on && query.unsubscribe ? (
              // From the email's unsubscribe link. Opening a link never changes
              // anything (mail scanners open them all); one tap here does.
              <>
                <h1 className="m-0 mt-3 flex items-center gap-3 text-2xl font-bold tracking-[-0.02em] text-ts-ink">
                  <MailX size={26} aria-hidden="true" className="shrink-0 text-ts-muted" />
                  {c.confirm}
                </h1>
                <p className="m-0 mt-3 text-[15px] text-ts-muted">{c.confirmBody}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {choice("off", c.unsubscribe, primary)}
                  {current.frequency === "weekly" ? null : choice("weekly", c.weekly, secondary)}
                </div>
              </>
            ) : current.on ? (
              <>
                <h1 className="m-0 mt-3 flex items-center gap-3 text-2xl font-bold tracking-[-0.02em] text-ts-ink">
                  <MailCheck size={26} aria-hidden="true" className="shrink-0 text-ts-primary" />
                  {current.frequency === "weekly" ? c.onWeekly : c.onDaily}
                </h1>
                {query.saved ? <p className="m-0 mt-3 text-[15px] font-semibold text-ts-primary">{c.saved}</p> : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  {current.frequency === "weekly" ? choice("daily", c.daily, secondary) : choice("weekly", c.weekly, secondary)}
                  {choice("off", c.unsubscribe, secondary)}
                </div>
              </>
            ) : (
              <>
                <h1 className="m-0 mt-3 flex items-center gap-3 text-2xl font-bold tracking-[-0.02em] text-ts-ink">
                  <MailX size={26} aria-hidden="true" className="shrink-0 text-ts-muted" />
                  {c.off}
                </h1>
                <p className="m-0 mt-3 text-[15px] text-ts-muted">{c.offBody}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {choice("weekly", c.weekly, primary)}
                  {choice("on", c.backOn, secondary)}
                </div>
              </>
            )}
          </div>
        </Container>
      </section>
      <PublicFooter locale={locale} />
    </main>
  );
}
