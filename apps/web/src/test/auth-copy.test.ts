import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { authMessage } from "@/lib/auth-copy";

/** The sentences people see after we send them an email, as the actions send them. */
const sent = [...readFileSync("src/app/auth/actions.ts", "utf8").matchAll(/message: "(Check your email[^"]+)"/g)].map((m) => m[1]);

describe("messages after sending an email", () => {
  it("point to the spam folder, in English and Arabic", () => {
    expect(sent).toHaveLength(2);
    for (const text of sent) {
      expect(text).toContain("spam folder");
      expect(authMessage(text, "en")).toBe(text);
      expect(authMessage(text, "ar")).toContain("الرسائل غير المرغوب فيها");
    }
  });
});
