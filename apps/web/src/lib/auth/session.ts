import { createClient } from "@/lib/supabase/server";
import { webWorkspaceOpen } from "@/lib/workspace-flag";

export type SessionUser = {
  email: string;
  role: "seeker" | "employer";
};

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.email) return null;

    const role = data.claims.user_metadata?.requested_role === "employer" ? "employer" : "seeker";
    return { email: data.claims.email, role };
  } catch {
    return null;
  }
}

/** Where a signed-in visitor goes: their workspace, or the app page while the web workspace is closed. */
export function dashboardHrefFor(user: SessionUser | null) {
  if (!webWorkspaceOpen()) return "/download" as const;
  return user?.role === "employer" ? ("/employer" as const) : ("/seeker" as const);
}
