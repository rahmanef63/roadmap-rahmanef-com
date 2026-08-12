import type { MetadataRoute } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { siteUrl } from "@/lib/site";

// Same as every other prerendered route: `fetchQuery` would make this dynamic,
// so it is pinned static and refreshed hourly.
export const dynamic = "force-static";
export const revalidate = 3600;

// The boards are the content — one entry each, generated from the same query
// that renders them, so a new roadmap can never be missing here and a DRAFT can
// never appear (`roadmaps.list` returns published only). /me and /admin are
// per-user or private and deliberately absent — both declare robots: noindex.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const roadmaps = await fetchQuery(api.roadmaps.list);
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...roadmaps.map((r) => ({
      url: `${base}/roadmaps/${r.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${base}/login`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
