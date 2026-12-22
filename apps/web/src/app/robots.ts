import type { MetadataRoute } from "next";
import { sitePassword } from "@/lib/site-gate";

export default function robots(): MetadataRoute.Robots {
  // Pre-launch (SITE_PASSWORD set): keep every crawler out.
  if (sitePassword()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/seeker/", "/employer/", "/messages/", "/settings/"] },
    sitemap: "https://talentsouq.it.com/sitemap.xml"
  };
}
