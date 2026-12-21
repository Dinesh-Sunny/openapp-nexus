import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["/", "/pricing", "/trends", "/get-hired"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "/trends" ? "daily" : "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
