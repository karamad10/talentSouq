import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Job match emails (karehan migration 20261208090000_job_match_emails).
 * Anon-callable RPCs, called from the server: the unsubscribe token in the
 * link is the credential, so nobody needs to sign in to change their emails.
 * Never cached.
 */
async function call<T>(name: string, args: Record<string, unknown>): Promise<T | null> {
  const env = getSupabaseEnv();
  if (!env) return null;
  try {
    const res = await fetch(`${env.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: env.publishableKey,
        Authorization: `Bearer ${env.publishableKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args),
      cache: "no-store"
    });
    if (!res.ok) return null;
    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T | null;
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isToken = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export type Frequency = "daily" | "weekly";
export type EmailPrefs = { on: boolean; frequency: Frequency; language: "en" | "ar" };

export async function prefsByToken(token: string): Promise<EmailPrefs | null> {
  if (!isToken(token)) return null;
  const rows = await call<{ job_match_email: boolean; job_match_frequency: string; language: string | null }[]>(
    "email_prefs_by_token",
    { p_token: token }
  );
  const row = rows?.[0];
  if (!row) return null;
  return {
    on: row.job_match_email,
    frequency: row.job_match_frequency === "weekly" ? "weekly" : "daily",
    language: row.language === "ar" ? "ar" : "en"
  };
}

export async function setPrefsByToken(token: string, on: boolean, frequency?: Frequency): Promise<boolean> {
  if (!isToken(token)) return false;
  const ok = await call<boolean>("email_prefs_set_by_token", { p_token: token, p_on: on, p_frequency: frequency ?? null });
  return ok === true;
}

/** Count a click from a job match email (?src=email&s={send id}). Ignores anything malformed. */
export async function logEmailClick(sendId: unknown, jobId: string): Promise<void> {
  if (!isToken(sendId) || !isToken(jobId)) return;
  await call("log_job_match_click", { p_send_id: sendId, p_job_id: jobId });
}
