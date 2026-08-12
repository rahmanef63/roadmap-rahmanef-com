import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { RoadmapBoard } from "@/components/roadmap/roadmap-board";

type Params = { params: Promise<{ slug: string }> };

// Content comes from Convex now, and these two keep the route `●` anyway:
// `fetchQuery` sets `cache: "no-store"`, so without them every board would go
// dynamic and lose its prerender. The roadmap is passed to the client board as a
// PROP — read it with `useQuery` instead and the board's content leaves the RSC
// flight payload, which is the only server-rendered content this app has.
export const dynamic = "force-static";
export const revalidate = 300;

export async function generateStaticParams() {
  // Frontend-only preview builds have no backend to ask; an empty list means
  // "prerender nothing", not a failed build. On the production path
  // `convex deploy` runs first inside the same command, so this never fires.
  const list = await fetchQuery(api.roadmaps.list).catch(() => []);
  return list.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const roadmap = await fetchQuery(api.roadmaps.getBySlug, { slug });
  // ponytail: a slug nobody published still answers 200 — `force-static` above
  // means Next serves the not-found body from the cache instead of a 404 status,
  // and the slug space is infinite, so that is a soft-404 a crawler would index.
  // `noindex` is what closes the SEO hole without giving up the prerender.
  // Ceiling: the STATUS stays 200. A real 404 needs either `dynamicParams = false`
  // (and then a newly published roadmap 404s until the next build, which breaks
  // the five-minute promise in README) or Cache Components (`use cache`), which
  // is a next.config change for the whole app.
  if (!roadmap) return { title: "Not found", robots: { index: false } };
  const url = `/roadmaps/${roadmap.slug}`;
  return {
    title: roadmap.title,
    description: roadmap.description,
    alternates: { canonical: url },
    openGraph: { title: roadmap.title, description: roadmap.tagline, url },
  };
}

export default async function RoadmapPage({ params }: Params) {
  const { slug } = await params;
  // `null` covers both "no such slug" and "still a draft" — a draft must not be
  // distinguishable from a typo (convex/roadmaps.ts).
  const roadmap = await fetchQuery(api.roadmaps.getBySlug, { slug });
  if (!roadmap) notFound();
  return (
    <main>
      <RoadmapBoard roadmap={roadmap} />
    </main>
  );
}
