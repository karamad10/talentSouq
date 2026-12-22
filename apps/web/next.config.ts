import type { NextConfig } from "next";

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
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }]
      }
    ];
  }
};

export default nextConfig;
