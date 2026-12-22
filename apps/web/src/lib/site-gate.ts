/**
 * Pre-launch gate. While SITE_PASSWORD is set, the website asks for a password
 * (browser sign-in box, any user name) and tells search engines not to index
 * anything, so nobody finds the test jobs or signs up by mistake. Remove the
 * variable in Vercel and redeploy to open the site at launch.
 *
 * Some paths stay public because something outside the browser depends on them:
 * the App Store and Google Play (privacy, terms, support, account deletion),
 * emails (unsubscribe/preferences, logo and store badge images), the app
 * (password reset, team invites, Stripe return, deep-link files) and testers
 * (the Android APK page).
 */
const PUBLIC_PREFIXES = [
  "/privacy",
  "/terms",
  "/support",
  "/delete-account",
  "/email/",
  "/auth/callback",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/invite/",
  "/billing/return",
  "/android",
  "/api/",
  "/.well-known/",
  "/brand/",
  "/badges/",
  "/images/",
  "/icon.svg",
  "/opengraph-image",
  "/twitter-image",
  "/robots.txt"
];

export function sitePassword(): string | null {
  const value = process.env.SITE_PASSWORD?.trim();
  return value ? value : null;
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PREFIXES.some((prefix) =>
    prefix.endsWith("/") ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

/** True when the Authorization header carries the right password (user name is ignored). */
export function hasSitePassword(authorization: string | null, password: string): boolean {
  if (!authorization?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = atob(authorization.slice(6).trim());
  } catch {
    return false;
  }
  const colon = decoded.indexOf(":");
  if (colon < 0) return false;
  return safeEqual(decoded.slice(colon + 1), password);
}

export const NOINDEX = "noindex, nofollow, noarchive";
