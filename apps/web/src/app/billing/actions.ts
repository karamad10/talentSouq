"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { billingMessage } from "@/lib/billing/messages";
import { isPackage, payFrom } from "@/lib/billing/packages";
import { getLocale } from "@/lib/locale";
import { requireSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type BillingState = { error: string } | null;
type Answer = { ok: true; url: string | null } | { ok: false; error: string };

/** Calls a payment function as the signed-in person. It checks who they are and what they may do. */
async function callBilling(name: string, body: Record<string, unknown> = {}): Promise<Answer> {
  const locale = await getLocale();
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return { ok: false, error: billingMessage(401, "You need to sign in again.", locale) };

    const { url, publishableKey } = requireSupabaseEnv();
    const res = await fetch(`${url}/functions/v1/${name}`, {
      method: "POST",
      headers: { apikey: publishableKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000)
    });
    const answer = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (!res.ok) return { ok: false, error: billingMessage(res.status, answer?.error, locale) };
    return { ok: true, url: answer?.url ?? null };
  } catch {
    return { ok: false, error: billingMessage(500, undefined, locale) };
  }
}

async function openStripe(name: string, body?: Record<string, unknown>): Promise<BillingState> {
  const answer = await callBilling(name, body);
  if (!answer.ok) return { error: answer.error };
  if (!answer.url?.startsWith("https://")) return { error: billingMessage(500, undefined, await getLocale()) };
  redirect(answer.url as Route);
}

export async function startCheckout(_: BillingState, form: FormData): Promise<BillingState> {
  const tier = form.get("package");
  if (!isPackage(tier)) return { error: billingMessage(500, undefined, await getLocale()) };
  return openStripe("create-checkout-session", { tier, mode: payFrom(form.get("pay")) === "yearly" ? "upfront" : "installments" });
}

export async function openPaymentDetails(): Promise<BillingState> {
  return openStripe("create-portal-session");
}

export async function changePackage(_: BillingState, form: FormData): Promise<BillingState> {
  const tier = form.get("package");
  if (!isPackage(tier)) return { error: billingMessage(500, undefined, await getLocale()) };
  const answer = await callBilling("upgrade-subscription", { tier });
  if (!answer.ok) return { error: answer.error };
  redirect("/billing?done=changed" as Route);
}

export async function endSubscription(): Promise<BillingState> {
  const answer = await callBilling("cancel-subscription");
  if (!answer.ok) return { error: answer.error };
  redirect("/billing?done=ended" as Route);
}
