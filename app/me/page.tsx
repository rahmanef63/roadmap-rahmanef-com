import type { Metadata } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { MyProgress } from "./me-client";

export const metadata: Metadata = {
  title: "My progress",
  description: "Every roadmap and how far through it you are.",
  alternates: { canonical: "/me" },
  openGraph: { url: "/me" },
  // Personal, and empty for a crawler — no reason to index it.
  robots: { index: false },
};

// The roadmap LIST is public content, so it is fetched here (prerendered, same
// deal as every other route) and handed down. That keeps MyProgress on exactly
// one client query — the private one — so its skeleton condition still means
// "the marks haven't arrived", not "something hasn't arrived".
export const dynamic = "force-static";
export const revalidate = 300;

export default async function MePage() {
  const roadmaps = await fetchQuery(api.roadmaps.list);
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">My progress</h1>
      <MyProgress roadmaps={roadmaps} />
    </main>
  );
}
