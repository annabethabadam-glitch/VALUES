import type { MetadataRoute } from "next";
import { canIndex, canonicalUrl } from "@/modules/seo/config";
export default function robots(): MetadataRoute.Robots {
  if (!canIndex()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/buyer/",
        "/seller/",
        "/staff/",
        "/admin/",
        "/super-admin/",
        "/saved",
        "/marketplace?",
        "/checkout",
        "/downloads/",
      ],
    },
    sitemap: canonicalUrl("/sitemap.xml"),
  };
}
