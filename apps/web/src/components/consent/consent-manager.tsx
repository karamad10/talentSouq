"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { applyConsent, clearTrackerCookies, track, trackPageView } from "@/lib/analytics/client";
import type { TrackingIds } from "@/lib/analytics/config";
import { ACCEPTED, CONSENT_COOKIE, CONSENT_MAX_AGE, REFUSED, serializeConsent, type Consent } from "@/lib/analytics/consent";
import { SIGN_UP_COOKIE, signUpEvent } from "@/lib/analytics/events";
import { isTrackedPath } from "@/lib/analytics/privacy";
import { rememberCookies } from "@/lib/remember-cookies";
import type { Locale } from "@/lib/i18n";
import { COOKIE_SETTINGS_EVENT } from "./cookie-settings-button";

const COPY = {
  en: {
    label: "Cookies",
    title: "Your choice on cookies",
    body: "We use necessary cookies to run the site. With your permission we also use cookies to see how the site is used and to measure our ads.",
    policy: "Privacy Policy",
    accept: "Accept all",
    reject: "Reject all",
    choose: "Choose",
    settings: "Cookie settings",
    settingsBody: "Change this at any time from “Cookie settings” at the bottom of the page.",
    save: "Save my choice",
    close: "Close",
    necessary: ["Necessary", "Sign-in, language, theme and this choice. Always on."],
    analytics: ["Analytics", "Google Analytics: which pages are visited and what works."],
    marketing: ["Marketing", "Meta and LinkedIn: measuring our ads and showing them to the right people."]
  },
  ar: {
    label: "ملفات تعريف الارتباط",
    title: "اختيارك بشأن ملفات تعريف الارتباط",
    body: "نستخدم ملفات ضرورية لتشغيل الموقع. وبموافقتك نستخدم أيضاً ملفات لمعرفة كيفية استخدام الموقع وقياس إعلاناتنا.",
    policy: "سياسة الخصوصية",
    accept: "قبول الكل",
    reject: "رفض الكل",
    choose: "اختيار",
    settings: "إعدادات ملفات تعريف الارتباط",
    settingsBody: "يمكنك تغيير اختيارك في أي وقت من «إعدادات ملفات تعريف الارتباط» أسفل الصفحة.",
    save: "حفظ اختياري",
    close: "إغلاق",
    necessary: ["ضرورية", "تسجيل الدخول واللغة والمظهر وهذا الاختيار. مفعّلة دائماً."],
    analytics: ["التحليلات", "Google Analytics: الصفحات التي تتم زيارتها وما ينجح منها."],
    marketing: ["التسويق", "Meta وLinkedIn: قياس إعلاناتنا وعرضها على الأشخاص المناسبين."]
  }
} as const;

/** The app opens this page for a moment after a payment: no banner in the way. */
const showsBanner = (pathname: string) => isTrackedPath(pathname) && !pathname.startsWith("/billing/return");

/**
 * The cookie banner, its settings window and the page-view tracking behind
 * them. Rendered only when a tracking ID is configured.
 */
export function ConsentManager({ ids: initialIds, initial, locale }: { ids: TrackingIds; initial: Consent | null; locale: Locale }) {
  const pathname = usePathname();
  const copy = COPY[locale];
  // Kept from the first render: every server refresh (a language switch) sends an equal but
  // new object, which would count the same page again.
  const [ids] = useState(initialIds);
  const [consent, setConsent] = useState(initial);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Consent>(initial ?? REFUSED);

  function openSettings() {
    setDraft(consent ?? REFUSED);
    setOpen(true);
  }

  useEffect(() => {
    const show = () => {
      setDraft(consent ?? REFUSED);
      setOpen(true);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, show);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, show);
  }, [consent]);

  async function save(next: Consent) {
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${CONSENT_COOKIE}=${serializeConsent(next)}; path=/; max-age=${CONSENT_MAX_AGE}; samesite=lax${secure}`;
    const remembered = rememberCookies();
    const withdrew = (consent?.analytics && !next.analytics) || (consent?.marketing && !next.marketing);
    setOpen(false);
    setConsent(next);
    if (withdrew) {
      applyConsent(ids, next);
      if (!next.analytics) clearTrackerCookies();
      await remembered;
      // A script that is already running can only be removed by a fresh page.
      window.location.reload();
    }
  }

  return (
    <>
      <Suspense fallback={null}>
        <Tracker ids={ids} consent={consent} />
      </Suspense>
      {!consent && !open && showsBanner(pathname) ? (
        <section
          aria-label={copy.label}
          data-testid="consent-banner"
          className="fixed inset-x-0 bottom-0 z-[55] border-t border-ts-line bg-ts-surface pb-[env(safe-area-inset-bottom)] shadow-ts-lift"
        >
          <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-4 min-[900px]:flex-row min-[900px]:items-center min-[900px]:justify-between min-[900px]:gap-8 min-[900px]:px-8">
            <p className="m-0 max-w-2xl text-sm leading-relaxed text-ts-muted">
              <strong className="block text-ts-ink">{copy.title}</strong>
              {copy.body}{" "}
              <Link href="/privacy" className="font-medium text-ts-primary underline underline-offset-4">
                {copy.policy}
              </Link>
            </p>
            {/* Refusing is as easy, and looks the same, as accepting. */}
            <div className="grid shrink-0 grid-cols-2 gap-2 min-[560px]:flex">
              <Button size="sm" onClick={() => save(REFUSED)}>{copy.reject}</Button>
              <Button size="sm" onClick={() => save(ACCEPTED)}>{copy.accept}</Button>
              <Button size="sm" tone="secondary" className="col-span-2" onClick={openSettings}>{copy.choose}</Button>
            </div>
          </div>
        </section>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen} title={copy.settings} description={copy.settingsBody} closeLabel={copy.close}>
        <div className="flex flex-col divide-y divide-ts-line-soft">
          <Choice text={copy.necessary} checked disabled />
          <Choice text={copy.analytics} checked={draft.analytics} onChange={(analytics) => setDraft({ ...draft, analytics })} />
          <Choice text={copy.marketing} checked={draft.marketing} onChange={(marketing) => setDraft({ ...draft, marketing })} />
        </div>
        <div className="mt-5 flex justify-end">
          <Button size="sm" onClick={() => save(draft)}>{copy.save}</Button>
        </div>
      </Dialog>
    </>
  );
}

function Choice({
  text: [name, detail],
  checked,
  disabled,
  onChange
}: {
  text: readonly [string, string];
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 py-3">
      <input
        type="checkbox"
        className="mt-1 size-5 shrink-0 accent-[var(--ts-primary)]"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.checked)}
      />
      <span className="text-sm leading-relaxed text-ts-muted">
        <span className="block font-medium text-ts-ink">{name}</span>
        {detail}
      </span>
    </label>
  );
}

/** Sends page views, and the sign-up the server left a marker for. */
function Tracker({ ids, consent }: { ids: TrackingIds; consent: Consent | null }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    applyConsent(ids, consent);
    trackPageView();
  }, [ids, consent, pathname]);

  // A finished sign-up can return to the same path with a new query, so watch both.
  useEffect(() => {
    const marker = new RegExp(`(?:^|; )${SIGN_UP_COOKIE}=([^;]*)`).exec(document.cookie)?.[1];
    const event = signUpEvent(marker);
    if (!marker) return;
    if (!isTrackedPath(pathname)) return;
    document.cookie = `${SIGN_UP_COOKIE}=; path=/; max-age=0`;
    if (event) track(event);
  }, [pathname, query]);

  return null;
}
