import { NextResponse, type NextRequest } from "next/server";
import { authRedirectPath, safeRelativePath } from "@/lib/auth/redirects";
import { isNewSocialAccount } from "@/lib/analytics/events";
import { markSignUp } from "@/lib/analytics/mark-sign-up";
import { createClient } from "@/lib/supabase/server";

const SIGN_IN_EXPIRED = "That sign-in didn't finish. Please try again.";

/** Supabase's PKCE and expired-link errors are developer text; show one plain sentence. */
function friendlyAuthError(message: string) {
  return /code verifier|pkce|flow state|invalid.*(grant|code)|expired/i.test(message) ? SIGN_IN_EXPIRED : message;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeRelativePath(requestUrl.searchParams.get("next"), "/seeker");
  const providerError = requestUrl.searchParams.get("error_description") ?? requestUrl.searchParams.get("error");

  if (providerError) {
    return NextResponse.redirect(
      new URL(authRedirectPath({ error: friendlyAuthError(providerError), next }), request.url)
    );
  }

  if (!code) {
    return NextResponse.redirect(new URL(authRedirectPath({ error: "Missing auth callback code.", next }), request.url));
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(new URL(authRedirectPath({ error: friendlyAuthError(error.message), next }), request.url));
    }

    if (isNewSocialAccount(data.user)) await markSignUp("unknown");
  } catch {
    return NextResponse.redirect(new URL(authRedirectPath({ error: "Supabase is not configured for this environment yet.", next }), request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
