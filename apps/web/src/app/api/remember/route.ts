import { NextResponse, type NextRequest } from "next/server";
import { CONSENT_COOKIE, CONSENT_MAX_AGE, parseConsent } from "@/lib/analytics/consent";
import { isLocale } from "@/lib/i18n";

/** The visitor's own choices, and what a valid value looks like. */
const CHOICES: Record<string, (value: string) => boolean> = {
  "ts-locale": isLocale,
  "ts-theme": (value) => value === "light" || value === "dark",
  [CONSENT_COOKIE]: (value) => parseConsent(value) !== null
};

/** Sends the visitor's choices back as server cookies, which Safari keeps: lib/remember-cookies.ts. */
export function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  for (const [name, valid] of Object.entries(CHOICES)) {
    const value = request.cookies.get(name)?.value;
    if (!value || !valid(value)) continue;
    // Not httpOnly: the page itself changes them.
    response.cookies.set(name, value, {
      path: "/", maxAge: CONSENT_MAX_AGE, sameSite: "lax", secure: request.nextUrl.protocol === "https:"
    });
  }
  return response;
}
