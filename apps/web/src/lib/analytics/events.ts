/**
 * Every event the website can send. Values are fixed words, never free text,
 * so there is no field a name, e-mail or search term could slip into.
 * Profile completed, job posted and in-app applications happen in the app and
 * belong to phase 2.
 */
export type AnalyticsEvent =
  | { name: "sign_up"; account: "seeker" | "employer" | "unknown" }
  | { name: "apply_click"; method: "external" | "signup" | "app" }
  | { name: "subscription_started" };

export const META_EVENT: Record<AnalyticsEvent["name"], string> = {
  sign_up: "CompleteRegistration",
  apply_click: "Lead",
  subscription_started: "Subscribe"
};

/**
 * A sign-up finishes on the server, which can't send browser events. It leaves
 * this one-minute cookie (only when the visitor agreed to tracking) and the
 * next page sends the event and deletes it.
 */
export const SIGN_UP_COOKIE = "ts-signed-up";

export function signUpEvent(marker: string | undefined | null): AnalyticsEvent | null {
  if (marker === "seeker" || marker === "employer" || marker === "unknown") return { name: "sign_up", account: marker };
  return null;
}

/** True when a social sign-in just created the account (an e-mail sign-up is counted at the form). */
export function isNewSocialAccount(
  user: { created_at?: string; app_metadata?: { provider?: string } } | null | undefined,
  now = Date.now()
): boolean {
  const created = Date.parse(user?.created_at ?? "");
  const provider = user?.app_metadata?.provider;
  return Boolean(provider && provider !== "email") && Number.isFinite(created) && now - created < 2 * 60 * 1000;
}
