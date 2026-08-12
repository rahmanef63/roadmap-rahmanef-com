import type { Metadata } from "next";
import { AdminGate } from "./admin-gate";
import { RoadmapList } from "@/components/admin/roadmap-list";

// noindex, and absent from app/sitemap.ts: the URL is public, the content is not.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

// A shell, nothing more. There is deliberately NO fetchQuery here: server reads
// in this app are anonymous (tokens live in localStorage), so asking for an
// admin function on the server would throw UNAUTHENTICATED at build time. Every
// byte below arrives from a requireAdmin-guarded query in the browser.
export default function AdminPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Roadmaps</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Everything the public site shows, drafts included.
      </p>
      <AdminGate>
        <RoadmapList />
      </AdminGate>
    </main>
  );
}
