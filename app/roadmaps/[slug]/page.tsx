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
  if (!roadmap) return {};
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
