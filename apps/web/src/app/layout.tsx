import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans_Arabic, Instrument_Sans } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { AppInteractionLayer } from "@/components/app-interaction-layer";
import { AppBanner } from "@/components/public/app-banner";
import { MaintenanceBanner } from "@/components/public/maintenance-banner";
import { ConsentManager } from "@/components/consent/consent-manager";
import { trackingConfigured, trackingIds } from "@/lib/analytics/config";
import { CONSENT_COOKIE, parseConsent } from "@/lib/analytics/consent";
import { cookies } from "next/headers";
import { Suspense } from "react";
import "./globals.css";
import { getPreferences } from "@/lib/locale";

// The app's Refresh type. Instrument Sans keeps the old `--font-inter`
// variable name so every existing `var(--font-inter)` reads it unchanged.
const inter = Instrument_Sans({ subsets: ["latin"], variable: "--font-inter", display: "optional", fallback: ["Arial", "sans-serif"] });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500"], variable: "--font-bricolage", display: "optional", fallback: ["Arial", "sans-serif"] });
const arabic = IBM_Plex_Sans_Arabic({ weight: ["400", "500"], subsets: ["arabic"], variable: "--font-arabic", display: "optional", fallback: ["Arial", "sans-serif"] });

const DESCRIPTION = "Discover meaningful roles and build great teams across the Gulf and Syria.";

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.origin),
  title: { default: `TalentSouq — ${BRAND.tagline.en}`, template: "%s · TalentSouq" },
  description: DESCRIPTION,
  openGraph: {
    title: `TalentSouq ${BRAND.signature}`,
    description: `${BRAND.tagline.en} ${DESCRIPTION}`,
    type: "website",
    locale: "en_US",
    alternateLocale: ["ar_AE"],
    siteName: "TalentSouq"
  },
  twitter: { card: "summary_large_image", title: `TalentSouq ${BRAND.signature}`, description: BRAND.tagline.en }
};

/**
 * `viewportFit: "cover"` lets the layout paint into a notched phone's inset
 * area; the fixed bars then reserve it back with `env(safe-area-inset-*)`.
 * Scale is deliberately left unpinned so pinch-zoom keeps working.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Browser chrome colour can't read CSS variables: these mirror --ts-paper (light / dark).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E7EDF0" },
    { media: "(prefers-color-scheme: dark)", color: "#070C0E" }
  ]
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { locale, theme } = await getPreferences();
  // Off (no banner, no requests) until a tracking ID is set: lib/analytics/config.ts.
  const ids = trackingIds();
  const consent = trackingConfigured(ids) ? parseConsent((await cookies()).get(CONSENT_COOKIE)?.value) : null;

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} data-theme={theme} data-scroll-behavior="smooth" className={`${inter.variable} ${bricolage.variable} ${arabic.variable}`}>
      {/* Browser extensions such as Grammarly add data-* attributes to body before hydration. */}
      <body suppressHydrationWarning><Suspense fallback={null}><MaintenanceBanner locale={locale} /></Suspense><AppInteractionLayer />{children}<AppBanner />{trackingConfigured(ids) ? <ConsentManager ids={ids} initial={consent} locale={locale} /> : null}</body>
    </html>
  );
}
