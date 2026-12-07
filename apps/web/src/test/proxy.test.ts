import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const KEYS = [
  "SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "TALENTSOUQ_DISABLE_AUTH_GUARDS",
  "TALENTSOUQ_WEB_WORKSPACE"
];

describe("proxy without a Supabase environment", () => {
  beforeEach(() => {
    for (const key of KEYS) vi.stubEnv(key, "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sends every workspace route to the app page while the web workspace is closed", async () => {
    for (const path of ["/seeker", "/seeker/profile", "/employer/jobs?tab=open"]) {
      const res = await proxy(new NextRequest(`https://talentsouq.it.com${path}`));
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/download");
    }
  });

  it("keeps an opened workspace behind log-in", async () => {
    vi.stubEnv("TALENTSOUQ_WEB_WORKSPACE", "1");
    for (const path of ["/seeker", "/seeker/profile", "/employer/jobs?tab=open"]) {
      const res = await proxy(new NextRequest(`https://talentsouq.it.com${path}`));
      expect(res.status).toBe(307);
      const location = new URL(res.headers.get("location")!);
      expect(location.pathname).toBe("/auth/login");
      expect(location.searchParams.get("next")).toBe(path);
    }
  });

  it("leaves public pages alone", async () => {
    for (const path of ["/", "/jobs", "/companies", "/auth/login"]) {
      const res = await proxy(new NextRequest(`https://talentsouq.it.com${path}`));
      expect(res.headers.get("location")).toBeNull();
    }
  });

  it("stays open only when tests switch the guards off", async () => {
    vi.stubEnv("TALENTSOUQ_DISABLE_AUTH_GUARDS", "1");
    const res = await proxy(new NextRequest("https://talentsouq.it.com/seeker"));
    expect(res.headers.get("location")).toBeNull();
  });
});

describe("canonical host in production", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("moves www. and the vercel.app alias to the canonical origin, keeping path and query", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("APP_URL", "https://talentsouq.it.com");
    for (const host of ["www.talentsouq.it.com", "talent-souq-ui.vercel.app"]) {
      const res = await proxy(new NextRequest(`https://${host}/auth/login?next=%2Fseeker`));
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe("https://talentsouq.it.com/auth/login?next=%2Fseeker");
    }
  });

  it("leaves the canonical host, previews and app-link files alone", async () => {
    vi.stubEnv("APP_URL", "https://talentsouq.it.com");
    vi.stubEnv("VERCEL_ENV", "production");
    expect((await proxy(new NextRequest("https://talentsouq.it.com/jobs"))).status).not.toBe(308);
    expect((await proxy(new NextRequest("https://www.talentsouq.it.com/.well-known/assetlinks.json"))).status).not.toBe(308);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await proxy(new NextRequest("https://talent-souq-abc.vercel.app/jobs"))).status).not.toBe(308);
  });
});
