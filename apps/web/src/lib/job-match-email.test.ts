import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/env", () => ({ getSupabaseEnv: () => ({ url: "https://db.example", publishableKey: "pk" }) }));

import { isToken, logEmailClick, prefsByToken, setPrefsByToken } from "./job-match-email";

const TOKEN = "4365d8e7-950e-48fb-9cd7-5e37825e5eec";
const JOB = "9dbaa2b5-65d9-4fb4-8d28-be386e751b88";

function mockFetch(body: unknown, ok = true) {
  const fn = vi.fn(async () => ({ ok, text: async () => JSON.stringify(body) }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("job match email helpers", () => {
  it("only accepts UUID tokens", () => {
    expect(isToken(TOKEN)).toBe(true);
    expect(isToken("nope")).toBe(false);
    expect(isToken(undefined)).toBe(false);
  });

  it("reads preferences by token", async () => {
    mockFetch([{ job_match_email: false, job_match_frequency: "weekly", language: "ar" }]);
    expect(await prefsByToken(TOKEN)).toEqual({ on: false, frequency: "weekly", language: "ar" });
  });

  it("returns null for an unknown token", async () => {
    mockFetch([]);
    expect(await prefsByToken(TOKEN)).toBeNull();
  });

  it("never calls the database with a malformed token", async () => {
    const fn = mockFetch(true);
    expect(await setPrefsByToken("x", false)).toBe(false);
    await logEmailClick("x", JOB);
    expect(fn).not.toHaveBeenCalled();
  });

  it("sends the change and the click", async () => {
    const fn = mockFetch(true);
    expect(await setPrefsByToken(TOKEN, true, "weekly")).toBe(true);
    await logEmailClick(TOKEN, JOB);
    expect(fn).toHaveBeenCalledTimes(2);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://db.example/rest/v1/rpc/email_prefs_set_by_token");
    expect(JSON.parse(String(init.body))).toEqual({ p_token: TOKEN, p_on: true, p_frequency: "weekly" });
  });
});
