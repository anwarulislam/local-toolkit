import type { MetadataRoute } from "next"
import { absolute, sitePages } from "@/core/site"
export const dynamic = "force-static"
export default function sitemap(): MetadataRoute.Sitemap {
  return Array.from(sitePages.values())
    .filter((p) => p.index)
    .map((p) => ({ url: absolute(p.path) }))
}
