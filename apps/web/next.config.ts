import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Pre-launch: while SITE_PASSWORD is set, every response says "don't index".
const preLaunch = Boolean(process.env.SITE_PASSWORD?.trim());

// What a page may load. Scripts may come only from us and Google's tag (used after
// consent, lib/analytics); 'unsafe-inline' stays because Next.js starts pages with
// inline scripts. Development also needs eval for fast refresh.
const csp = [
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'"
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  typedRoutes: true,
  async redirects() {
    return [
      // Company pages moved to the live career pages (report RPT-2026-014 §6:
      // /companies/<slug> showed demo companies). Temporary, so the slug space
      // stays free if company profiles return.
      { source: "/companies/:slug", destination: "/careers/:slug", permanent: false }
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: csp },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(preLaunch ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] : [])
        ]
      },
      {
        // Self-hosted fonts (src/app/fonts.css): each file name carries its hash.
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]
      },
      {
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }]
      }
    ];
  }
};

// Uploads source maps so error reports show our code instead of minified code.
// Only where SENTRY_AUTH_TOKEN is set (Vercel, Production). The browser's maps are
// always deleted from the build: the site must not serve them.
export default withSentryConfig(nextConfig, {
  org: "talentsouq",
  project: "website",
  sentryUrl: "https://de.sentry.io/",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN), delete: true },
  // A failed upload makes reports harder to read. It must not stop a deploy.
  errorHandler: (error: Error) => console.warn("Source maps not uploaded to Sentry:", error.message)
});
