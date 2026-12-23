import * as Sentry from "@sentry/nextjs";
import { expect, it, vi } from "vitest";
import { reportError } from "./report-error";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

it("reports a browser error once, and leaves server errors to the server", () => {
  const error = new Error("boom");
  reportError(error);
  reportError(Object.assign(new Error("server"), { digest: "123" }));
  expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  expect(Sentry.captureException).toHaveBeenCalledWith(error);
});
