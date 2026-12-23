import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryOptions,
  // Errors only: no "someone opened a page" message on every visit.
  integrations: (defaults) => defaults.filter((integration) => integration.name !== "BrowserSession"),
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
