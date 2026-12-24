import { Check } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { BillingForm } from "./billing-form";
import { changePackage, endSubscription, openPaymentDetails, startCheckout } from "./actions";
import { PublicHeader } from "@/components/public-header";
import { Container, PublicFooter } from "@/components/public/public-shell";
import { buttonVariants } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth/session";
import { cardAction, loadBillingAccount, type BillingAccount, type CompanyAccount } from "@/lib/billing/account";
import { FEATURES, isPackage, PACKAGES, payFrom, planName, price, PRICES, type PackageId, type Pay } from "@/lib/billing/packages";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/labels";
import { getPreferences } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Packages and prices",
  description: "What TalentSouq costs for companies: Starter, Professional and Business, monthly or yearly."
};

const COPY = {
  en: {
    eyebrow: "For employers",
    title: "Packages and prices",
    intro: "Pay monthly and cancel any month, or pay for the year and save two months.",
    pay: "How to pay",
    yearly: "Yearly",
    monthly: "Monthly",
    perYear: "per year",
    perMonth: "per month",
    onePayment: "One payment, covers 12 months",
    anyMonth: "Billed monthly, cancel any month",
    saves: (amount: string) => `Saves ${amount} a year`,
    trial: "First 14 days free",
    free: "Every company starts on the Free plan:",
    signIn: "Log in to choose",
    buy: (plan: string) => `Choose ${plan}`,
    move: (plan: string) => `Move to ${plan}`,
    current: "Your package",
    working: "Opening…",
    yourPlan: "Your plan",
    onTrial: "free trial",
    renews: (date: string) => `Renews on ${date}`,
    ends: (date: string) => `Ends on ${date} and will not renew`,
    details: "Payment method and invoices",
    end: "End subscription",
    keep: "Keep my package",
    confirmUp: "Your new limits apply straight away. We charge your card now for the price difference over the time that is left.",
    confirmDown: "Your limits drop to the smaller package straight away. What you already paid too much is taken off your next invoice.",
    confirmEnd: (date: string) => `Your package stays active until ${date} and will not renew. After that you are on the Free plan.`,
    periodEnd: "the end of the period you paid for",
    yearDown: "You paid for the whole year, so you can move to a smaller package when it renews.",
    changed: "Your package is changed. It can take a few seconds to show here.",
    ended: "Your subscription will not renew. It can take a few seconds to show here.",
    noCompany: "Packages are for company accounts. Set up your company in the TalentSouq app first, then come back here with the same login.",
    individual: "These packages are for companies. Plans for individual recruiters are not on sale yet.",
    unavailable: "We can't load your plan right now. Please try again in a few minutes.",
    noRights: "Only an owner or admin of your company can change the package.",
    problem: "Your last payment didn't go through. Update your payment method to keep your package.",
    askUs: "Your current plan can't be changed here. Email us and we will help:"
  },
  ar: {
    eyebrow: "لأصحاب العمل",
    title: "الباقات والأسعار",
    intro: "ادفع شهريًا مع إمكانية الإلغاء في أي شهر، أو ادفع عن السنة ووفّر قيمة شهرين.",
    pay: "طريقة الدفع",
    yearly: "سنوي",
    monthly: "شهري",
    perYear: "سنويًا",
    perMonth: "شهريًا",
    onePayment: "دفعة واحدة تغطي 12 شهرًا",
    anyMonth: "فوترة شهرية، ويمكن الإلغاء في أي شهر",
    saves: (amount: string) => `توفّر ${amount} سنويًا`,
    trial: "أول 14 يومًا مجانًا",
    free: "تبدأ كل شركة بالباقة المجانية:",
    signIn: "سجّل الدخول للاختيار",
    buy: (plan: string) => `اختيار الباقة: ${plan}`,
    move: (plan: string) => `الانتقال إلى: ${plan}`,
    current: "باقتك الحالية",
    working: "جارٍ الفتح…",
    yourPlan: "باقتك",
    onTrial: "تجربة مجانية",
    renews: (date: string) => `تتجدد في ${date}`,
    ends: (date: string) => `تنتهي في ${date} ولن تتجدد`,
    details: "وسيلة الدفع والفواتير",
    end: "إنهاء الاشتراك",
    keep: "الإبقاء على الباقة",
    confirmUp: "تُطبَّق حدود الباقة الجديدة فورًا، ونخصم الآن من بطاقتك فرق السعر عن المدة المتبقية.",
    confirmDown: "تنخفض الحدود إلى الباقة الأصغر فورًا، ويُخصم المبلغ الزائد الذي دفعته من فاتورتك القادمة.",
    confirmEnd: (date: string) => `تبقى باقتك فعّالة حتى ${date} ولن تتجدد. بعد ذلك تنتقل إلى الباقة المجانية.`,
    periodEnd: "نهاية المدة المدفوعة",
    yearDown: "دفعت عن السنة كاملة، لذا يمكنك الانتقال إلى باقة أصغر عند التجديد.",
    changed: "تم تغيير باقتك. قد يستغرق ظهور التغيير هنا بضع ثوانٍ.",
    ended: "لن يتجدد اشتراكك. قد يستغرق ظهور ذلك هنا بضع ثوانٍ.",
    noCompany: "الباقات مخصصة لحسابات الشركات. أنشئ ملف شركتك في تطبيق TalentSouq أولًا، ثم عُد إلى هنا بالحساب نفسه.",
    individual: "هذه الباقات مخصصة للشركات. باقات مسؤولي التوظيف المستقلين غير متاحة بعد.",
    unavailable: "لا يمكننا عرض باقتك الآن. يرجى المحاولة مرة أخرى بعد بضع دقائق.",
    noRights: "يمكن لمالك حساب الشركة أو المشرف فقط تغيير الباقة.",
    problem: "لم تنجح عملية الدفع الأخيرة. حدّث وسيلة الدفع للحفاظ على باقتك.",
    askUs: "لا يمكن تغيير باقتك الحالية من هنا. راسلنا وسنساعدك:"
  }
} as const;

type Copy = (typeof COPY)[Locale];

function Notice({ tone = "info", children }: { tone?: "info" | "success" | "danger"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "m-0 rounded-ts-md px-5 py-4 text-[15px] leading-relaxed text-ts-ink",
        tone === "success" ? "bg-ts-success-tint" : tone === "danger" ? "bg-ts-danger-tint" : "bg-ts-surface-2"
      )}
    >
      {children}
    </p>
  );
}

function CurrentPlan({ account, copy, locale }: { account: CompanyAccount; copy: Copy; locale: Locale }) {
  const date = formatDate(account.until, locale);
  const paid = account.plan !== "free";
  return (
    <section aria-labelledby="your-plan" className="rounded-ts-lg border border-ts-line bg-ts-surface p-6">
      <h2 id="your-plan" className="m-0 text-[13px] font-medium text-ts-muted">{copy.yourPlan}</h2>
      <p className="m-0 mt-1 text-xl font-semibold text-ts-ink">
        {planName(account.plan, locale)}
        {account.trial ? ` · ${copy.onTrial}` : ""}
      </p>
      {paid && date ? <p className="m-0 mt-1 text-[15px] text-ts-muted">{account.ending ? copy.ends(date) : copy.renews(date)}</p> : null}
      {account.canManage && (account.inStripe || account.paymentProblem) ? (
        <div className="mt-5 flex flex-wrap items-start gap-3">
          <BillingForm action={openPaymentDetails} tone="secondary" working={copy.working} fullWidth={false}>
            {copy.details}
          </BillingForm>
          {account.inStripe && !account.ending ? (
            <Link href={"/billing?confirm=end" as Route} className="inline-flex min-h-12 items-center px-3 text-[15px] font-medium text-ts-danger underline">
              {copy.end}
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** Changing or ending a plan costs money or access, so it is asked twice. */
function Confirm({ what, account, copy, locale }: { what: PackageId | "end"; account: CompanyAccount; copy: Copy; locale: Locale }) {
  const end = what === "end";
  const name = end ? copy.end : copy.move(planName(what, locale));
  const text = end
    ? copy.confirmEnd(formatDate(account.until, locale) || copy.periodEnd)
    : cardAction(account, what) === "down" ? copy.confirmDown : copy.confirmUp;
  return (
    <section aria-labelledby="confirm" className="rounded-ts-lg border-2 border-ts-primary bg-ts-surface p-6">
      <h2 id="confirm" className="m-0 text-xl font-semibold text-ts-ink">{name}</h2>
      {end ? null : (
        <p className="m-0 mt-2 text-[15px] font-medium text-ts-ink">
          {price(PRICES[what][account.pay], locale)} {account.pay === "yearly" ? copy.perYear : copy.perMonth}
        </p>
      )}
      <p className="m-0 mt-2 max-w-2xl text-[15px] leading-relaxed text-ts-muted">{text}</p>
      <div className="mt-5 flex flex-wrap items-start gap-3">
        <BillingForm
          action={end ? endSubscription : changePackage}
          fields={end ? undefined : { package: what }}
          tone={end ? "danger" : "primary"}
          working={copy.working}
          fullWidth={false}
        >
          {name}
        </BillingForm>
        <Link href={"/billing" as Route} className={buttonVariants({ tone: "secondary" })}>
          {copy.keep}
        </Link>
      </div>
    </section>
  );
}

function PackageCard({ id, pay, account, copy, locale }: { id: PackageId; pay: Pay; account: BillingAccount; copy: Copy; locale: Locale }) {
  const name = planName(id, locale);
  const action = cardAction(account, id);
  const saving = PRICES[id].monthly * 12 - PRICES[id].yearly;
  const trial = action === "sign-in" || (action === "buy" && account.kind === "company" && !account.hadSubscription);
  return (
    <li className={cn("flex flex-col rounded-ts-lg border bg-ts-surface p-6", action === "current" ? "border-2 border-ts-primary" : "border-ts-line")}>
      <h2 className="m-0 text-xl font-semibold text-ts-ink">{name}</h2>
      <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[2rem] leading-none font-semibold tracking-[-0.03em] text-ts-ink">{price(PRICES[id][pay], locale)}</span>
        <span className="text-[15px] text-ts-muted">{pay === "yearly" ? copy.perYear : copy.perMonth}</span>
      </p>
      <p className="m-0 mt-2 text-sm text-ts-muted">{pay === "yearly" ? copy.onePayment : copy.anyMonth}</p>
      {pay === "yearly" ? <p className="m-0 mt-1 text-sm font-medium text-ts-ink">{copy.saves(price(saving, locale))}</p> : null}
      <ul className="m-0 mt-5 mb-6 flex list-none flex-col gap-3 border-t border-ts-line-soft p-0 pt-5">
        {FEATURES[id][locale].map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-[15px] text-ts-ink">
            <Check size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-ts-primary" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        {trial ? <p className="m-0 mb-3 text-sm font-medium text-ts-ink">{copy.trial}</p> : null}
        {action === "current" ? <p className="m-0 flex min-h-12 items-center text-[15px] font-semibold text-ts-primary">{copy.current}</p> : null}
        {action === "sign-in" ? (
          <Link href={`/auth/login?next=${encodeURIComponent(`/billing?pay=${pay}`)}` as Route} aria-label={`${copy.signIn}: ${name}`} className={buttonVariants({ fullWidth: true })}>
            {copy.signIn}
          </Link>
        ) : null}
        {action === "buy" ? (
          <BillingForm action={startCheckout} fields={{ package: id, pay }} working={copy.working}>
            {copy.buy(name)}
          </BillingForm>
        ) : null}
        {action === "up" || action === "down" ? (
          <Link href={`/billing?confirm=${id}` as Route} className={buttonVariants({ tone: action === "up" ? "primary" : "secondary", fullWidth: true })}>
            {copy.move(name)}
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function AccountNotice({ account, copy }: { account: BillingAccount; copy: Copy }) {
  if (account.kind === "no-company") return <Notice>{copy.noCompany}</Notice>;
  if (account.kind === "individual") return <Notice>{copy.individual}</Notice>;
  if (account.kind === "unavailable") return <Notice tone="danger">{copy.unavailable}</Notice>;
  if (account.kind !== "company") return null;
  if (account.paymentProblem) return <Notice tone="danger">{copy.problem}</Notice>;
  if (!account.canManage) return <Notice>{copy.noRights}</Notice>;
  if (account.plan !== "free" && (!account.inStripe || !isPackage(account.plan))) {
    return (
      <Notice>
        {copy.askUs} <a href={`mailto:${BRAND.email.support}`} className="font-semibold text-ts-primary underline">{BRAND.email.support}</a>
      </Notice>
    );
  }
  if (isPackage(account.plan) && account.pay === "yearly" && account.plan !== PACKAGES[0]) return <Notice>{copy.yearDown}</Notice>;
  return null;
}

export default async function BillingPage({
  searchParams
}: {
  searchParams: Promise<{ pay?: string; confirm?: string; done?: string }>;
}) {
  const [params, { locale, theme }, user, account] = await Promise.all([searchParams, getPreferences(), getSessionUser(), loadBillingAccount()]);
  const copy = COPY[locale];
  const company = account.kind === "company" ? account : null;
  // A running package is changed the way it is paid now; only a new buyer chooses.
  const running = company !== null && company.plan !== "free";
  const pay = running && company.inStripe ? company.pay : payFrom(params.pay);

  let confirm: PackageId | "end" | null = null;
  if (company?.canManage) {
    if (params.confirm === "end" && company.inStripe && !company.ending) confirm = "end";
    else if (isPackage(params.confirm) && ["up", "down"].includes(cardAction(company, params.confirm) ?? "")) confirm = params.confirm;
  }

  return (
    <>
      <PublicHeader locale={locale} theme={theme} user={user} />
      <main className="py-16 max-[680px]:py-10">
        <Container className="flex flex-col gap-8">
          <div className="max-w-2xl">
            <p className="m-0 text-[13px] font-medium text-ts-muted">{copy.eyebrow}</p>
            <h1 className="m-0 mt-3 text-[clamp(1.8rem,4vw,2.75rem)] leading-tight font-semibold tracking-[-0.03em] text-ts-ink">{copy.title}</h1>
            <p className="m-0 mt-3 text-[16px] leading-relaxed text-ts-muted">{copy.intro}</p>
          </div>

          {params.done === "changed" ? <Notice tone="success">{copy.changed}</Notice> : null}
          {params.done === "ended" ? <Notice tone="success">{copy.ended}</Notice> : null}
          <AccountNotice account={account} copy={copy} />
          {company ? <CurrentPlan account={company} copy={copy} locale={locale} /> : null}
          {confirm && company ? <Confirm what={confirm} account={company} copy={copy} locale={locale} /> : null}

          {running ? null : (
            <nav aria-label={copy.pay} className="flex w-fit gap-1 rounded-ts-md bg-ts-surface-2 p-1">
              {(["yearly", "monthly"] as const).map((option) => (
                <Link
                  key={option}
                  href={`/billing?pay=${option}` as Route}
                  scroll={false}
                  aria-current={pay === option ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-ts-sm px-5 text-[15px] font-medium",
                    pay === option ? "bg-ts-surface text-ts-ink shadow-ts-card" : "text-ts-muted hover:text-ts-ink"
                  )}
                >
                  {copy[option]}
                </Link>
              ))}
            </nav>
          )}

          <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 min-[900px]:grid-cols-3">
            {PACKAGES.map((id) => (
              <PackageCard key={id} id={id} pay={pay} account={account} copy={copy} locale={locale} />
            ))}
          </ul>

          <p className="m-0 text-[15px] leading-relaxed text-ts-muted">
            {copy.free} {FEATURES.free[locale].join(locale === "ar" ? "، " : ", ")}.
          </p>
        </Container>
      </main>
      <PublicFooter locale={locale} />
    </>
  );
}
