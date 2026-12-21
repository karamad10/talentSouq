import { describe, expect, it } from "vitest";
import { maintenanceNotice } from "./maintenance";

describe("maintenanceNotice", () => {
  it("is null when maintenance is off or the status is unknown", () => {
    expect(maintenanceNotice(null, "en")).toBeNull();
    expect(maintenanceNotice({}, "en")).toBeNull();
    expect(maintenanceNotice({ maintenance: { enabled: false, message_en: "x" } }, "en")).toBeNull();
  });

  it("uses the admin's message for the visitor's language", () => {
    const status = { maintenance: { enabled: true, message_en: "Back at 6", message_ar: "نعود الساعة ٦" } };
    expect(maintenanceNotice(status, "en")).toBe("Back at 6");
    expect(maintenanceNotice(status, "ar")).toBe("نعود الساعة ٦");
  });

  it("falls back to the other language, then a default", () => {
    expect(maintenanceNotice({ maintenance: { enabled: true, message_en: "Back at 6", message_ar: " " } }, "ar")).toBe("Back at 6");
    expect(maintenanceNotice({ maintenance: { enabled: true } }, "en")).toMatch(/maintenance/);
    expect(maintenanceNotice({ maintenance: { enabled: true } }, "ar")).toMatch(/صيانة/);
  });
});
