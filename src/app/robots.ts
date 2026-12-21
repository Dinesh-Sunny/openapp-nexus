import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Public pages can be indexed; the signed-in app and the API cannot.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/pricing", "/trends"],
      disallow: [
        "/api/",
        "/studio",
        "/goals",
        "/fit",
        "/connections",
        "/connect",
        "/spaces",
        "/get-hired/messages",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
