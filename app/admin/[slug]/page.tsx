import type { Metadata } from "next";
import { AdminGate } from "../admin-gate";
import { RoadmapEditor } from "@/components/admin/roadmap-editor";

// noindex, and absent from app/sitemap.ts — see app/admin/page.tsx.
export const metadata: Metadata = {
  title: "Edit roadmap",
  robots: { index: false },
};

type Params = { params: Promise<{ slug: string }> };

// The slug is all the server contributes. No fetchQuery: an admin read here is
// anonymous and would throw (see app/admin/page.tsx), and the title of a draft
// has no business in server-rendered metadata anyway.
export default async function AdminRoadmapPage({ params }: Params) {
  const { slug } = await params;
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <AdminGate>
        <RoadmapEditor slug={slug} />
      </AdminGate>
    </main>
  );
}
