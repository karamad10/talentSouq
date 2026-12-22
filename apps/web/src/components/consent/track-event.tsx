"use client";

import { useEffect, type ReactNode } from "react";
import { track } from "@/lib/analytics/client";
import type { AnalyticsEvent } from "@/lib/analytics/events";

/** Sends an apply click for the link inside it; does nothing without consent. */
export function TrackApply({ method, children }: { method: "external" | "signup" | "app"; children: ReactNode }) {
  return (
    <span className="contents" onClickCapture={() => track({ name: "apply_click", method })}>
      {children}
    </span>
  );
}

/** Sends an event once per browser session when a page is reached (a refresh doesn't count twice). */
export function TrackOnce({ name }: { name: Extract<AnalyticsEvent["name"], "subscription_started"> }) {
  useEffect(() => track({ name }, true), [name]);
  return null;
}
