import { createClient } from "@/lib/supabase/server";
import { isPackage, PACKAGES, type PackageId, type Pay } from "./packages";

export type CompanyAccount = {
  kind: "company";
  canManage: boolean;
  /** What the company has right now; "free" when nothing is running. */
  plan: string;
  trial: boolean;
  /** How the running package is paid. */
  pay: Pay;
  /** When the running package renews or ends. */
  until: string | null;
  ending: boolean;
  /** There is a subscription in Stripe to change (some plans were given for free). */
  inStripe: boolean;
  /** Bought before, so no second free trial. */
  hadSubscription: boolean;
  /** Stripe couldn't collect the last payment. */
  paymentProblem: boolean;
};

export type BillingAccount =
  | { kind: "signed-out" }
  | { kind: "no-company" }
  | { kind: "individual" }
  | { kind: "unavailable" }
  | CompanyAccount;

type SubscriptionRow = {
  plan: string | null;
  status: string | null;
  billing_mode: string | null;
  current_period_end: string | null;
  term_end: string | null;
  cancel_at_period_end: boolean | null;
  stripe_subscription_id: string | null;
};

export function companyAccount(row: SubscriptionRow | null, canManage: boolean): CompanyAccount {
  const live = row?.status === "active" || row?.status === "trialing";
  return {
    kind: "company",
    canManage,
    plan: live ? (row?.plan ?? "free") : "free",
    trial: row?.status === "trialing",
    pay: row?.billing_mode === "upfront" ? "yearly" : "monthly",
    until: live ? (row?.term_end ?? row?.current_period_end ?? null) : null,
    ending: live && Boolean(row?.cancel_at_period_end),
    inStripe: live && Boolean(row?.stripe_subscription_id),
    hadSubscription: Boolean(row?.stripe_subscription_id),
    paymentProblem: ["past_due", "unpaid", "paused"].includes(row?.status ?? "")
  };
}

export type CardAction = "sign-in" | "buy" | "current" | "up" | "down" | null;

/** What the button on a package does. The payment functions check the same rules again. */
export function cardAction(account: BillingAccount, target: PackageId): CardAction {
  if (account.kind === "signed-out") return "sign-in";
  if (account.kind !== "company") return null;
  if (account.plan === target) return "current";
  if (!account.canManage || account.paymentProblem) return null;
  if (account.plan === "free") return "buy";
  if (!account.inStripe || !isPackage(account.plan)) return null;
  if (PACKAGES.indexOf(target) > PACKAGES.indexOf(account.plan)) return "up";
  return account.pay === "monthly" ? "down" : null;
}

/** The signed-in person's company and its plan, read with their own access. */
export async function loadBillingAccount(): Promise<BillingAccount> {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getClaims();
    const userId = auth?.claims?.sub;
    if (!userId) return { kind: "signed-out" };

    const members = await supabase
      .from("organization_members")
      .select("organization_id, role")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });
    if (members.error) return { kind: "unavailable" };
    // Their own company first, else the first they joined: the same rule as the app.
    const member = members.data.find((m) => m.organization_id === userId) ?? members.data[0];
    if (!member) return { kind: "no-company" };

    const [profile, permission, subscription] = await Promise.all([
      supabase.from("employer_profiles").select("account_kind").eq("profile_id", member.organization_id).maybeSingle(),
      supabase.from("role_permissions").select("role").eq("role", member.role).eq("permission", "org.manage_billing").maybeSingle(),
      supabase
        .from("subscriptions")
        .select("plan, status, billing_mode, current_period_end, term_end, cancel_at_period_end, stripe_subscription_id")
        .eq("employer_id", member.organization_id)
        .maybeSingle()
    ]);
    // Never offer to sell a plan to a company whose current plan we couldn't read.
    if (profile.error || permission.error || subscription.error) return { kind: "unavailable" };
    if (profile.data?.account_kind === "individual") return { kind: "individual" };
    return companyAccount(subscription.data as SubscriptionRow | null, Boolean(permission.data));
  } catch {
    return { kind: "unavailable" };
  }
}
