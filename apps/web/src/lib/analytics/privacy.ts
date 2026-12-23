/**
 * Keeps personal data out of everything sent to Google, Meta and LinkedIn
 * (K166). Addresses on this site can hold an e-mail (sign-in errors quote it),
 * a search term, an invite token or a record id, so no raw address ever leaves:
 * only the cleaned one built here.
 */

/** Pages that carry secrets or private data: nothing is sent from them. */
const UNTRACKED = /^\/(seeker|employer|invite|email|delete-account|auth\/(callback|reset-password|forgot-password))(\/|$)/;

export function isTrackedPath(pathname: string): boolean {
  return !UNTRACKED.test(pathname);
}

/** The only query parameters that may be sent: where an ad click came from. */
const CAMPAIGN_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "li_fat_id"];

/** An e-mail address, or a run of digits that could be a phone number. */
export function looksPersonal(value: string): boolean {
  return /@|%40/i.test(value) || /\+?\d(?:[\s().-]*\d){7,}/.test(value);
}

/**
 * Campaign names are written by us, and often hold an ad id or a date
 * ("120211234567890123", "sale-20261222"), so digits alone are fine there. An
 * e-mail address or an international phone number (+971…, 00971…) is not.
 */
function personalCampaign(value: string): boolean {
  return /@|%40/i.test(value) || /(?:\+|(?<!\d)00)[\s().-]*\d(?:[\s().-]*\d){6,}/.test(value);
}

function cleanSegment(segment: string): string {
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  const token = /^(?=.*\d)[A-Za-z0-9_-]{24,}$/;
  return uuid.test(segment) || token.test(segment) || /^\d+$/.test(segment) || looksPersonal(segment) ? ":id" : segment;
}

export function cleanPath(pathname: string): string {
  return pathname.split("/").map(cleanSegment).join("/");
}

export function cleanUrl(href: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return "";
  }
  const kept = new URLSearchParams();
  for (const name of CAMPAIGN_PARAMS) {
    const value = url.searchParams.get(name);
    if (!value || value.length > 300) continue;
    // Click ids are random strings that can contain long digit runs; only an "@" is suspicious there.
    const personal = name.startsWith("utm_") ? personalCampaign(value) : value.includes("@");
    if (!personal) kept.set(name, value);
  }
  const query = kept.toString();
  return `${url.origin}${cleanPath(url.pathname)}${query ? `?${query}` : ""}`;
}

/** Our own pages cleaned; other sites reduced to their origin. */
export function cleanReferrer(referrer: string, origin: string): string {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    return url.origin === origin ? `${origin}${cleanPath(url.pathname)}` : `${url.origin}/`;
  } catch {
    return "";
  }
}
