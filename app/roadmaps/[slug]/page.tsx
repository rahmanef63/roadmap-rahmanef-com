import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ROADMAPS, getRoadmap } from "@/lib/roadmaps";
import { RoadmapBoard } from "@/components/roadmap/roadmap-board";

type Params = { params: Promise<{ slug: string }> };

// The content is static, so every board prerenders at build time.
export function generateStaticParams() {
  return ROADMAPS.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const roadmap = getRoadmap(slug);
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
  const roadmap = getRoadmap(slug);
  if (!roadmap) notFound();
  return (
    <main>
      <RoadmapBoard roadmap={roadmap} />
    </main>
  );
}
