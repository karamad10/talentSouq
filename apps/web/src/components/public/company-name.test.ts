import { describe, expect, it } from "vitest";
import { companyName } from "./job-card";

const job = (name: string, confidential?: boolean) => ({
  company: { name, logoUrl: null, industry: null, careerSlug: null, verified: false },
  confidential
});

describe("companyName", () => {
  it("shows the employer", () => {
    expect(companyName(job("Acme"), "en")).toBe("Acme");
    expect(companyName(job(""), "en")).toBe("TalentSouq employer");
  });

  it("names the agency, never the client, on a confidential job", () => {
    expect(companyName(job("Triovate", true), "en")).toBe("Client of Triovate");
    expect(companyName(job("Triovate", true), "ar")).toBe("عميل لدى Triovate");
    expect(companyName(job("", true), "en")).toBe("Confidential client");
  });
});
