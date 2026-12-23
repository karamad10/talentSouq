import { describe, expect, it } from "vitest";
import { placeLabel } from "./places";

describe("placeLabel", () => {
  it("writes the places in our markets in Arabic", () => {
    expect(placeLabel("Dubai, UAE", "ar")).toBe("دبي، الإمارات العربية المتحدة");
    expect(placeLabel("Dubai, United Arab Emirates", "ar")).toBe("دبي، الإمارات العربية المتحدة");
    expect(placeLabel("Jeddah, Saudi Arabia", "ar")).toBe("جدة، المملكة العربية السعودية");
    expect(placeLabel("Damascus, Syria", "ar")).toBe("دمشق، سوريا");
    expect(placeLabel("Remote — GCC", "ar")).toBe("عن بُعد، دول الخليج");
  });

  it("knows every other country", () => {
    expect(placeLabel("Equatorial Guinea", "ar")).toBe("غينيا الاستوائية");
  });

  it("leaves an unknown place as the employer wrote it, never half translated", () => {
    expect(placeLabel("Al Quoz, Dubai", "ar")).toBe("Al Quoz, Dubai");
    expect(placeLabel("دبي", "ar")).toBe("دبي");
  });

  it("leaves English and empty values alone", () => {
    expect(placeLabel("Dubai, United Arab Emirates", "en")).toBe("Dubai, UAE");
    expect(placeLabel(null, "ar")).toBe("");
  });
});
