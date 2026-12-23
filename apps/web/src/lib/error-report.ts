/**
 * What a Sentry error report may carry.
 *
 * TalentSouq handles CVs, phone numbers and private messages, so a report says
 * what broke and where in the code, never who or with what data. Two layers:
 * `NO_DATA_COLLECTION` stops the web SDK from gathering it (version 11 collects
 * headers, cookies and form contents unless told not to), and `scrubReport`
 * cleans what still ends up inside error texts and breadcrumbs.
 *
 * Same file as in the karehan repo: packages/shared/src/error-report.ts. Change both.
 */
export const NO_DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
};

/** Code positions, not content. Changing them would stop Sentry matching source maps. */
const LEAVE_ALONE = new Set(["stacktrace", "debug_meta", "sdk", "event_id"]);

const DROP = new Set([
  "user", "cookies", "headers", "env", "query_string", "http.query", "http.fragment",
  "url.query", "url.fragment", "request_body", "response_body",
]);

/** Remove personal data and secrets from one piece of text. */
export function scrubText(text: string): string {
  return text
    // Sign-in tokens (JWTs) and the project's API keys.
    .replace(/\beyJ[\w-]+\.[\w-]+(?:\.[\w-]*)?/g, "[token]")
    .replace(/\b(?:sb_secret|sb_publishable|sk_live|sk_test|whsec|re)_\w{8,}/g, "[key]")
    // Everything after ? or # in an address: searches, signed-link tokens, ids.
    .replace(/((?:[a-z][a-z\d+.-]*:\/\/|\/)[^\s"'<>?#]*)[?#][^\s"'<>]+/gi, "$1")
    .replace(/[\w.+-]+(?:@|%40)[\w-]+(?:\.[\w-]+)+/g, "[email]")
    // Postgres names the offending value: Key (phone)=(0501234567) already exists.
    .replace(/(\([\w, ]+\))=\([^)]*\)/g, "$1=([value])")
    .replace(/\+\d[\d\s()-]{7,}\d/g, "[phone]")
    // Click breadcrumbs quote labels such as "Message Sara Ahmed".
    .replace(/\[(aria-label|title|alt|name|placeholder)="[^"]*"\]/g, "[$1]");
}

function scrub(value: unknown, depth: number): unknown {
  if (typeof value === "string") return scrubText(value);
  if (value === null || typeof value !== "object") return value;
  if (depth > 12) return "[too deep]";
  if (Array.isArray(value)) return value.map((item) => scrub(item, depth + 1));
  // Dates and class instances are left for the SDK to serialise.
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (DROP.has(key)) continue;
    out[key] = LEAVE_ALONE.has(key) ? item : scrub(item, depth + 1);
  }
  return out;
}

/** For Sentry's `beforeSend`: the same report without personal data. */
export function scrubReport<T extends object>(event: T): T {
  const clean = scrub(event, 0) as T & { request?: { url?: string; method?: string } };
  if (clean.request) clean.request = { url: clean.request.url, method: clean.request.method };
  return clean;
}

/** For Sentry's `beforeBreadcrumb`: no console output (it can hold anything), the rest cleaned. */
export function scrubBreadcrumb<T extends { category?: string }>(crumb: T): T | null {
  return crumb.category === "console" ? null : (scrub(crumb, 0) as T);
}
