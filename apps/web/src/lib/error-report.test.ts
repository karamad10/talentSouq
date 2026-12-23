import { describe, expect, it } from "vitest";
import { NO_DATA_COLLECTION, scrubBreadcrumb, scrubReport, scrubText } from "./error-report";

describe("scrubText", () => {
  it.each([
    ["No user sara.ahmed+jobs@example.com found", "No user [email] found"],
    ["Bad token eyJhbGciOi.eyJzdWIi.sig-na_ture", "Bad token [token]"],
    ["Key (phone)=(0501234567) already exists", "Key (phone)=([value]) already exists"],
    ["Calling +971 50 123 4567 failed", "Calling [phone] failed"],
    ["GET https://x.supabase.co/storage/v1/cvs/a.pdf?token=abc.def failed", "GET https://x.supabase.co/storage/v1/cvs/a.pdf failed"],
    ["/employer/candidates?q=Sara+Ahmed", "/employer/candidates"],
    ["/auth/callback#access_token=abc", "/auth/callback"],
    ['button.row[aria-label="Message Sara Ahmed"]', "button.row[aria-label]"],
  ])("%s", (input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it("leaves ordinary error texts readable", () => {
    const text = "Cannot read properties of undefined (reading 'title') in and/or? case 1234567890";
    expect(scrubText(text)).toBe(text);
  });
});

describe("scrubReport", () => {
  const frames = [{ filename: "app:///_next/chunk.js?dpl=1", lineno: 4 }];
  const event = {
    message: "for sara@example.com",
    user: { id: "1", email: "sara@example.com", ip_address: "1.2.3.4" },
    request: {
      url: "https://admin.example/candidates?q=Sara",
      method: "POST",
      headers: { cookie: "sb=1" },
      cookies: { sb: "1" },
      data: { full_name: "Sara" },
    },
    exception: { values: [{ type: "Error", value: "sara@example.com", stacktrace: { frames } }] },
    breadcrumbs: [{ category: "http", data: { url: "https://x.co/rest?email=eq.sara", "http.query": "email=eq.sara" } }],
  };

  it("drops who it was and what they sent", () => {
    const text = JSON.stringify(scrubReport(event)).toLowerCase();
    expect(text).not.toContain("sara");
    expect(text).not.toContain("1.2.3.4");
    expect(text).not.toContain("cookie");
  });

  it("keeps the code position untouched, so source maps still match", () => {
    expect(scrubReport(event).exception.values[0]!.stacktrace.frames).toEqual(frames);
  });

  it("does not change the original event", () => {
    scrubReport(event);
    expect(event.user.email).toBe("sara@example.com");
  });
});

it("drops console breadcrumbs and cleans the others", () => {
  expect(scrubBreadcrumb({ category: "console", message: "x" })).toBeNull();
  expect(scrubBreadcrumb({ category: "navigation", data: { to: "/jobs?q=hr" } })).toEqual({
    category: "navigation",
    data: { to: "/jobs" },
  });
});

it("switches off every kind of data the web SDK can collect", () => {
  const { frameContextLines, ...rest } = NO_DATA_COLLECTION;
  expect(frameContextLines).toBe(5); // our own source code, not user data
  const flat = JSON.stringify(rest);
  expect(flat).not.toContain("true");
});
