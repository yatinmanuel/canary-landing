import type { MetadataRoute } from "next";

import { site } from "@/lib/site";

/* Everything public is crawlable; the waitlist API isn't a page. Next's own assets (/_next)
   stay open so crawlers can render the pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
