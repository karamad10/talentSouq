import type { TrackingIds } from "./config";
import type { Consent } from "./consent";
import { META_EVENT, type AnalyticsEvent } from "./events";
import { cleanReferrer, cleanUrl, isTrackedPath } from "./privacy";

/**
 * The only code that talks to Google, Meta or LinkedIn. Nothing is loaded or
 * sent before consent.
 *
 * Meta and LinkedIn are called through their image pixels, not their scripts:
 * those scripts read the full page address and can pick up form fields (Meta's
 * "automatic advanced matching"), which we could not check or stop. The cost is
 * somewhat lower match rates, mostly in Safari. Tag Manager is left out for the
 * same reason: a tag added there would bypass the visitor's choice.
 */
type AnalyticsWindow = Window & { dataLayer?: unknown[] };

let ids: TrackingIds = { ga4: null, metaPixel: null, linkedin: null };
let consent: Consent | null = null;
let gaLoaded = false;
/** Parts of the page can wake up before the visitor's choice is read: their events wait for it. */
let ready = false;
const waiting: (() => void)[] = [];

// Google's snippet requires the `arguments` object itself on the data layer, not an array.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  const w = window as AnalyticsWindow;
  w.dataLayer = w.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

function pageFields() {
  const location = cleanUrl(window.location.href);
  return {
    page_location: location,
    page_referrer: cleanReferrer(document.referrer, window.location.origin),
    // Titles can hold a person's or company's name; the cleaned path is enough.
    page_title: location ? new URL(location).pathname : ""
  };
}

function loadGa(id: string) {
  if (gaLoaded) return;
  gaLoaded = true;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied"
  });
  updateGaConsent();
  gtag("js", new Date());
  gtag("set", pageFields());
  gtag("config", id, { send_page_view: false, cookie_expires: 60 * 60 * 24 * 365 });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

function updateGaConsent() {
  const ads = consent?.marketing ? "granted" : "denied";
  gtag("consent", "update", {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: consent?.analytics ? "granted" : "denied"
  });
}

function pixel(base: string, params: Record<string, string>) {
  const image = new Image(1, 1);
  image.referrerPolicy = "no-referrer";
  image.src = `${base}?${new URLSearchParams(params)}`;
}

function sendMeta(event: string) {
  if (!ids.metaPixel || !consent?.marketing) return;
  pixel("https://www.facebook.com/tr", { id: ids.metaPixel, ev: event, dl: cleanUrl(window.location.href), noscript: "1" });
}

/** Call with the visitor's current choice; safe to call again when it changes. */
export function applyConsent(nextIds: TrackingIds, next: Consent | null) {
  ids = nextIds;
  consent = next;
  if (gaLoaded) updateGaConsent();
  ready = true;
  for (const send of waiting.splice(0)) send();
}

export function trackPageView() {
  const tracked = isTrackedPath(window.location.pathname);
  // Google's own later events (engagement, scroll) reuse these fields, so refresh them on private pages too.
  if (gaLoaded) gtag("set", pageFields());
  if (!tracked || !consent) return;
  if (ids.ga4 && consent.analytics) {
    loadGa(ids.ga4);
    gtag("event", "page_view", pageFields());
  }
  sendMeta("PageView");
  if (ids.linkedin && consent.marketing) {
    pixel("https://px.ads.linkedin.com/collect/", { pid: ids.linkedin, fmt: "gif", url: cleanUrl(window.location.href) });
  }
}

/**
 * Sends an event if the visitor agreed. `oncePerSession` keeps a refresh from
 * counting twice; that note is stored only when the event is really sent.
 */
export function track(event: AnalyticsEvent, oncePerSession = false) {
  if (!ready) {
    waiting.push(() => track(event, oncePerSession));
    return;
  }
  if (!(consent?.analytics || consent?.marketing) || !isTrackedPath(window.location.pathname)) return;
  const { name, ...params } = event;
  if (oncePerSession) {
    const key = `ts-sent-${name}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Blocked storage: a refresh may count twice, nothing worse.
    }
  }
  if (ids.ga4 && consent.analytics) {
    loadGa(ids.ga4);
    gtag("event", name, { ...params, ...pageFields() });
  }
  sendMeta(META_EVENT[name]);
}

/** Google's cookies stay behind after a refusal unless we delete them. */
export function clearTrackerCookies() {
  const host = window.location.hostname;
  const parts = host.split(".");
  const domains = ["", ...parts.map((_, i) => `; domain=.${parts.slice(i).join(".")}`)];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim() ?? "";
    if (!/^(_ga|_gid|_gcl)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}
