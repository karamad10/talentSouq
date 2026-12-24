import { describe, expect, it } from "vitest";
import { cardAction, companyAccount } from "./account";
import { billingMessage } from "./messages";
import { FEATURES, PACKAGES, payFrom, PRICES } from "./packages";

const row = {
  plan: "professional", status: "active", billing_mode: null as string | null, current_period_end: "2027-01-24T00:00:00Z",
  term_end: null, cancel_at_period_end: false, stripe_subscription_id: "sub_1" as string | null
};
const actions = (account: Parameters<typeof cardAction>[0]) => PACKAGES.map((p) => cardAction(account, p));

describe("what each package button does", () => {
  it("asks a visitor to log in, and lets a company on Free buy", () => {
    expect(actions({ kind: "signed-out" })).toEqual(["sign-in", "sign-in", "sign-in"]);
    expect(actions(companyAccount(null, true))).toEqual(["buy", "buy", "buy"]);
  });

  it("moves a monthly customer both ways, a yearly one only up", () => {
    expect(actions(companyAccount(row, true))).toEqual(["down", "current", "up"]);
    expect(actions(companyAccount({ ...row, billing_mode: "upfront" }, true))).toEqual([null, "current", "up"]);
  });

  it("sells nothing to someone without billing rights, after a failed payment, or when the plan is unknown", () => {
    expect(actions(companyAccount(null, false))).toEqual([null, null, null]);
    expect(actions(companyAccount({ ...row, status: "past_due" }, true))).toEqual([null, null, null]);
    for (const kind of ["unavailable", "no-company", "individual"] as const) expect(actions({ kind })).toEqual([null, null, null]);
  });

  it("leaves retired and free-of-charge plans alone", () => {
    expect(actions(companyAccount({ ...row, plan: "premium" }, true))).toEqual([null, null, null]);
    expect(actions(companyAccount({ ...row, stripe_subscription_id: null }, true))).toEqual([null, "current", null]);
  });

  it("an ended subscription is Free again, without a second trial", () => {
    expect(companyAccount({ ...row, status: "canceled" }, true)).toMatchObject({ plan: "free", until: null, hadSubscription: true });
  });
});

describe("billing messages", () => {
  it("passes on a reason, in both languages", () => {
    const reason = "Starter includes 3 active vacancies and you have 7. Close some first.";
    expect(billingMessage(409, reason, "en")).toBe(reason);
    expect(billingMessage(409, reason, "ar")).toMatch(/3.*7/);
  });

  it("never shows a server fault", () => {
    expect(billingMessage(500, "Error: missing Stripe price secret: STRIPE_PRICE_STARTER_MONTHLY", "en")).not.toMatch(/secret/i);
    expect(billingMessage(409, "Something new in English", "ar")).not.toMatch(/Something/);
  });
});

describe("packages", () => {
  it("a year costs ten months, and both languages list the same features", () => {
    for (const p of PACKAGES) {
      expect(PRICES[p].yearly).toBe(PRICES[p].monthly * 10);
      expect(FEATURES[p].ar).toHaveLength(FEATURES[p].en.length);
    }
    expect(payFrom("nonsense")).toBe("yearly");
  });
});
