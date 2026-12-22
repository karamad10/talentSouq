import { cookies } from "next/headers";
import { trackingConfigured, trackingIds } from "./config";
import { CONSENT_COOKIE, parseConsent } from "./consent";
import { SIGN_UP_COOKIE } from "./events";

/** Leaves the sign-up marker for the next page, only if tracking is on and the visitor agreed. */
export async function markSignUp(account: "seeker" | "employer" | "unknown") {
  if (!trackingConfigured(trackingIds())) return;
  const store = await cookies();
  const consent = parseConsent(store.get(CONSENT_COOKIE)?.value);
  if (!consent?.analytics && !consent?.marketing) return;
  store.set(SIGN_UP_COOKIE, account, { path: "/", maxAge: 60, sameSite: "lax" });
}
