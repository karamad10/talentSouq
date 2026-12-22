import { describe, expect, it } from "vitest";
import { safeRelativePath } from "@/lib/auth/redirects";

describe("where a login link may lead", () => {
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/.//evil.com", "/a/..//evil.com", "/%2e//evil.com", "javascript:alert(1)", "", null, undefined])(
    "%j goes to the fallback, never to another site",
    (value) => expect(safeRelativePath(value, "/seeker")).toBe("/seeker"),
  );
  it.each(["/employer", "/jobs/123?tab=a#top"])("%s is kept", (value) => expect(safeRelativePath(value)).toBe(value));
});
