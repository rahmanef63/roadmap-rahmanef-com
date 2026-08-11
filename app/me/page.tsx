import type { Metadata } from "next";
import { MyProgress } from "./me-client";

export const metadata: Metadata = {
  title: "My progress",
  description: "Every roadmap and how far through it you are.",
  alternates: { canonical: "/me" },
  openGraph: { url: "/me" },
  // Personal, and empty for a crawler — no reason to index it.
  robots: { index: false },
};

export default function MePage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">My progress</h1>
      <MyProgress />
    </main>
  );
}
