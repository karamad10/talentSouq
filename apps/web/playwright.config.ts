import { defineConfig, devices } from "@playwright/test";

const port = 3011;
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${port}`;

/** A second copy of the same build with made-up tracking IDs, for the cookie-consent tests. */
const consentPort = 3012;
export const CONSENT_BASE_URL = `http://localhost:${consentPort}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
    // Edge is Chromium. These two are the engines behind Safari and Firefox;
    // the accessibility rules don't differ per browser, so they run once.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: /accessibility|error-reports/ },
    { name: "safari", use: { ...devices["Desktop Safari"] }, testIgnore: /accessibility|error-reports/ },
    { name: "iphone", use: { ...devices["iPhone 15"] }, testIgnore: /accessibility|error-reports/ }
  ],
  // Started in order: the first builds, the second reuses that build.
  webServer: [
    {
      command: `pnpm build && TALENTSOUQ_DISABLE_AUTH_GUARDS=1 pnpm exec next start -p ${port}`,
      // A made-up address: e2e/error-reports.spec.ts catches what would be sent.
      env: { NEXT_PUBLIC_SENTRY_DSN: "https://e2e@sentry.invalid/1" },
      url: baseURL,
      reuseExistingServer: Boolean(process.env.PLAYWRIGHT_REUSE_SERVER)
    },
    ...(process.env.PLAYWRIGHT_BASE_URL
      ? []
      : [
          {
            command: `pnpm exec next start -p ${consentPort}`,
            url: CONSENT_BASE_URL,
            env: { GA4_MEASUREMENT_ID: "G-TEST123456", META_PIXEL_ID: "123456789012345", LINKEDIN_PARTNER_ID: "1234567" },
            reuseExistingServer: Boolean(process.env.PLAYWRIGHT_REUSE_SERVER)
          }
        ])
  ]
});
