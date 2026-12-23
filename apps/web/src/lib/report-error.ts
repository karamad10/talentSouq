import * as Sentry from "@sentry/nextjs";

/** For the error pages. An error with a digest happened on the server, which has already reported it. */
export function reportError(error: unknown) {
  const fromServer = typeof error === "object" && error !== null && "digest" in error && Boolean(error.digest);
  if (!fromServer) Sentry.captureException(error);
}
