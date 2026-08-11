import type { MetadataRoute } from "next";
import { ROADMAPS } from "@/lib/roadmaps";
import { siteUrl } from "@/lib/site";

// The boards are the content — one entry each, generated from the same list
// that renders them, so a new roadmap can never be missing here. /me is
// per-user and deliberately absent (it declares robots: noindex too).
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...ROADMAPS.map((r) => ({
      url: `${base}/roadmaps/${r.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${base}/login`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
