"use client";

/** Fired on window to open the cookie settings from anywhere. */
export const COOKIE_SETTINGS_EVENT = "ts-cookie-settings";

export function CookieSettingsButton({ children, className }: { children: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}>
      {children}
    </button>
  );
}
