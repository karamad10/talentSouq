import { describe, expect, it } from "vitest";
import { trackingConfigured, trackingIds } from "./config";
import { ACCEPTED, parseConsent, REFUSED, serializeConsent } from "./consent";
import { isNewSocialAccount, signUpEvent } from "./events";
import { cleanReferrer, cleanUrl, isTrackedPath, looksPersonal } from "./privacy";

const ORIGIN = "https://talentsouq.it.com";
const UUID = "3f1c2b4a-1111-4222-8333-444455556666";

describe("consent cookie", () => {
  it("round-trips every choice", () => {
    for (const choice of [ACCEPTED, REFUSED, { analytics: true, marketing: false }]) {
      expect(parseConsent(serializeConsent(choice))).toEqual(choice);
    }
  });

  it("treats a missing, broken or older value as not asked", () => {
    for (const value of [undefined, null, "", "yes", "v1.a1", "v0.a1.m1", "v1.a1.m1x"]) expect(parseConsent(value)).toBeNull();
  });
});

describe("tracking IDs", () => {
  it("is off without IDs, or with malformed ones", () => {
    expect(trackingConfigured(trackingIds({}))).toBe(false);
    expect(trackingConfigured(trackingIds({ GA4_MEASUREMENT_ID: "UA-1", META_PIXEL_ID: "abc", LINKEDIN_PARTNER_ID: " " }))).toBe(false);
  });

  it("turns on with one valid ID", () => {
    const ids = trackingIds({ GA4_MEASUREMENT_ID: " G-ABC123DEF4 " });
    expect(ids).toEqual({ ga4: "G-ABC123DEF4", metaPixel: null, linkedin: null });
    expect(trackingConfigured(ids)).toBe(true);
  });
});

describe("addresses sent to trackers", () => {
  it("drops e-mails, search terms and every unknown parameter", () => {
    expect(cleanUrl(`${ORIGIN}/auth/login?error=Email%20%22sara%40example.com%22%20is%20invalid&next=/jobs`)).toBe(`${ORIGIN}/auth/login`);
    expect(cleanUrl(`${ORIGIN}/jobs?q=sara+haddad#top`)).toBe(`${ORIGIN}/jobs`);
  });

  it("replaces record ids and tokens in the path, keeps readable names", () => {
    expect(cleanUrl(`${ORIGIN}/jobs/${UUID}`)).toBe(`${ORIGIN}/jobs/:id`);
    expect(cleanUrl(`${ORIGIN}/x/a8Fk29dkQ0plMn38sdkfjQ2z9Zx1`)).toBe(`${ORIGIN}/x/:id`);
    expect(cleanUrl(`${ORIGIN}/careers/al-noor-medical-services-group`)).toBe(`${ORIGIN}/careers/al-noor-medical-services-group`);
  });

  it("keeps campaign parameters unless they hold personal data", () => {
    expect(cleanUrl(`${ORIGIN}/?utm_source=linkedin&fbclid=IwAR0123456789012&q=x`)).toBe(`${ORIGIN}/?utm_source=linkedin&fbclid=IwAR0123456789012`);
    expect(cleanUrl(`${ORIGIN}/?utm_source=mail&utm_content=sara@example.com&utm_term=%2B971501234567`)).toBe(`${ORIGIN}/?utm_source=mail`);
  });

  it("keeps ad ids and dates in campaign parameters", () => {
    const url = `${ORIGIN}/?utm_source=facebook&utm_campaign=120211234567890123&utm_content=sale-20261222`;
    expect(cleanUrl(url)).toBe(url);
    expect(cleanUrl(`${ORIGIN}/?utm_term=00971%2050%20123%204567`)).toBe(`${ORIGIN}/`);
  });

  it("reduces other sites to their origin", () => {
    expect(cleanReferrer("https://mail.example.com/inbox?user=sara", ORIGIN)).toBe("https://mail.example.com/");
    expect(cleanReferrer(`${ORIGIN}/jobs/${UUID}?q=x`, ORIGIN)).toBe(`${ORIGIN}/jobs/:id`);
    expect(cleanReferrer("", ORIGIN)).toBe("");
  });

  it("spots e-mails and phone numbers", () => {
    expect(looksPersonal("a@b.co")).toBe(true);
    expect(looksPersonal("+971 50 123 4567")).toBe(true);
    expect(looksPersonal("spring-2027")).toBe(false);
  });

  it("never tracks pages with secrets or private data", () => {
    for (const path of ["/invite/abc", "/email/preferences", "/auth/callback", "/auth/reset-password", "/seeker", "/employer/jobs", "/delete-account"]) {
      expect(isTrackedPath(path), path).toBe(false);
    }
    for (const path of ["/", "/jobs", "/auth/login", "/billing/return"]) expect(isTrackedPath(path), path).toBe(true);
  });
});

describe("sign-up", () => {
  it("accepts only known markers", () => {
    expect(signUpEvent("employer")).toEqual({ name: "sign_up", account: "employer" });
    expect(signUpEvent("sara@example.com")).toBeNull();
    expect(signUpEvent(undefined)).toBeNull();
  });

  it("counts a social account only when it was just created", () => {
    const now = Date.parse("2026-12-22T12:00:00Z");
    const google = { app_metadata: { provider: "google" } };
    expect(isNewSocialAccount({ ...google, created_at: "2026-12-22T11:59:30Z" }, now)).toBe(true);
    expect(isNewSocialAccount({ ...google, created_at: "2026-12-01T11:59:30Z" }, now)).toBe(false);
    expect(isNewSocialAccount({ app_metadata: { provider: "email" }, created_at: "2026-12-22T11:59:30Z" }, now)).toBe(false);
    expect(isNewSocialAccount(null, now)).toBe(false);
  });
});
