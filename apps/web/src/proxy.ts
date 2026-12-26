import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authRedirectPath } from "@/lib/auth/redirects";
import { canonicalRedirect } from "@/lib/auth/web-origin";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { webWorkspaceOpen } from "@/lib/workspace-flag";
import { hasSitePassword, isPublicPath, NOINDEX, sitePassword } from "@/lib/site-gate";

const protectedPrefixes = ["/seeker", "/employer"];

export async function proxy(request: NextRequest) {
  // One host in production. Sign-in keeps its one-time PKCE key in a cookie on
  // the host where it started and always returns to the canonical origin, so a
  // login begun on www. or *.vercel.app failed with "code verifier not found".
  const canonical = canonicalRedirect(request.nextUrl, process.env.VERCEL_ENV);
  if (canonical) return NextResponse.redirect(canonical, 308);

  // Pre-launch: the whole site sits behind a password unless the path is one the
  // stores, emails or the app need (see lib/site-gate.ts).
  const gatePassword = sitePassword();
  if (
    gatePassword &&
    !isPublicPath(request.nextUrl.pathname) &&
    !hasSitePassword(request.headers.get("authorization"), gatePassword)
  ) {
    // Public pages preload the links on them. Asking for the password on those
    // background requests opens the browser's sign-in box over the public page.
    // Our monitors send no sec-fetch-dest and rely on the prompt.
    const inBackground = request.headers.get("sec-fetch-dest") === "empty";
    return new NextResponse("This site is not open yet.", {
      status: 401,
      headers: {
        ...(inBackground ? {} : { "WWW-Authenticate": 'Basic realm="TalentSouq (pre-launch)", charset="UTF-8"' }),
        "X-Robots-Tag": NOINDEX,
        "Cache-Control": "no-store"
      }
    });
  }

  const env = getSupabaseEnv();
  let response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const needsAuth = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const guardsDisabledForTests = process.env.TALENTSOUQ_DISABLE_AUTH_GUARDS === "1";

  // The workspace is app-only at launch (it still shows demo data): everyone goes to the app page.
  if (needsAuth && !webWorkspaceOpen()) {
    return NextResponse.redirect(new URL("/download", request.url));
  }

  if (!env) {
    // No auth backend means nobody can be signed in: the workspace stays closed
    // (it used to open to everyone whenever the Supabase env was missing).
    if (needsAuth && !guardsDisabledForTests) {
      return NextResponse.redirect(new URL(authRedirectPath({ next: `${pathname}${request.nextUrl.search}` }), request.url));
    }
    return response;
  }

  // Next.js Link prefetches fire in the background for every link on screen and don't
  // represent a real navigation. Letting them run the Supabase session refresh below causes
  // many concurrent refresh attempts against the same (soon-to-rotate) refresh token, which
  // Supabase's rotation/reuse detection treats as a replay attack and revokes the session —
  // logging the user out with no way back in except a fresh login. Skip refresh entirely for
  // prefetches; a real navigation right behind it will refresh the session normally.
  if (request.headers.get("next-router-prefetch") || request.headers.get("purpose") === "prefetch") {
    return response;
  }

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      }
    }
  });

  const { data, error } = await supabase.auth.getClaims();

  // A transient error here (network blip, a concurrent refresh-token rotation racing
  // another request) is not proof the session is invalid — only a definitive "no
  // claims" response means the user is actually signed out. Redirecting on any error
  // was logging users out mid-navigation whenever a refresh happened to race.
  const isSignedOut = !data?.claims && (!error || error.status === 401 || error.status === 403);

  if (!guardsDisabledForTests && needsAuth && isSignedOut) {
    const url = new URL(authRedirectPath({
      next: `${pathname}${request.nextUrl.search}`,
      error: "Log in to continue."
    }), request.url);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images|fonts|robots.txt).*)"]
};
