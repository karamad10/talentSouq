export function safeRelativePath(value: FormDataEntryValue | string | null | undefined, fallback = "/seeker") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  try {
    const home = "https://talentsouq.it.com";
    const parsed = new URL(value, home);
    const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    // Parsing tidies the path, and "/.//evil.com" tidies into "//evil.com",
    // which a browser reads as another site. So check the result, not the input.
    return parsed.origin === home && !path.startsWith("//") ? path : fallback;
  } catch {
    return fallback;
  }
}

export function authRedirectPath(params: { mode?: "signup"; next?: string; error?: string; message?: string }) {
  const query = new URLSearchParams();
  if (params.mode) query.set("mode", params.mode);
  if (params.next) query.set("next", safeRelativePath(params.next));
  if (params.error) query.set("error", params.error);
  if (params.message) query.set("message", params.message);
  const text = query.toString();
  return `/auth/login${text ? `?${text}` : ""}`;
}

const RESET_PAGE = "/auth/reset-password";

/** Where a failed email link or social sign-in goes. A dead reset link leads to the form that sends a new one. */
export function failedCallbackPath(error: string, next: string) {
  if (next === RESET_PAGE || next.startsWith(`${RESET_PAGE}?`)) {
    return `/auth/forgot-password?${new URLSearchParams({ error: "This reset link no longer works. Ask for a new one below." })}`;
  }
  return authRedirectPath({ error, next });
}
