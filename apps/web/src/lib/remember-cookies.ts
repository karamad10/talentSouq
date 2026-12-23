/**
 * Safari deletes a cookie written by JavaScript after 7 days, whatever its
 * max-age. Call this after writing one of the visitor's choices (language,
 * theme, cookie consent): the server sends the same cookies back, and those
 * last the full year. If it fails, the choice still holds for a week.
 */
export async function rememberCookies(): Promise<void> {
  try {
    await fetch("/api/remember", { method: "POST", keepalive: true });
  } catch {
    // Offline: the cookie written by the page stays.
  }
}
