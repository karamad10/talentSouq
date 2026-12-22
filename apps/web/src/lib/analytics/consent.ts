/**
 * The visitor's cookie choice (B7). Kept in one first-party cookie for 12
 * months; "necessary" is always on and is not stored. Anything unreadable,
 * tampered with or from an older version counts as "not asked yet", which
 * means nothing optional may load.
 */
export type Consent = { analytics: boolean; marketing: boolean };

export const CONSENT_COOKIE = "ts-consent";
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;
/** Raise this when a tool or purpose is added: everyone is then asked again. */
export const CONSENT_VERSION = 1;

export const REFUSED: Consent = { analytics: false, marketing: false };
export const ACCEPTED: Consent = { analytics: true, marketing: true };

export function serializeConsent({ analytics, marketing }: Consent): string {
  return `v${CONSENT_VERSION}.a${analytics ? 1 : 0}.m${marketing ? 1 : 0}`;
}

/** null = the visitor has not chosen yet. */
export function parseConsent(value: string | undefined | null): Consent | null {
  const match = /^v(\d+)\.a([01])\.m([01])$/.exec(value ?? "");
  if (!match || Number(match[1]) !== CONSENT_VERSION) return null;
  return { analytics: match[2] === "1", marketing: match[3] === "1" };
}
