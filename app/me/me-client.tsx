"use client";

// Every roadmap, with what this user has marked on it. The roadmaps arrive as a
// server-fetched prop (app/me/page.tsx) and ONE authed query supplies the marks
// for all of them (convex/progress.ts → list with no roadmap); the counts are
// derived here, so storing them would be a second source of truth.
import Link from "next/link";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/skeleton";
import type { RoadmapCard } from "@/lib/content";
import { progressPercent, type Status } from "@/lib/status";
import { ProgressBar } from "@/components/roadmap/progress-bar";

export function MyProgress({ roadmaps }: { roadmaps: RoadmapCard[] }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const rows = useQuery(api.progress.list, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && rows === undefined)) {
    return (
      <div className="mt-8 space-y-3">
        {roadmaps.map((r) => (
          <Skeleton key={r.slug} className="h-24 w-full" />
        ))}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <p className="mt-8 text-muted-foreground">
        <Link href="/login" className="text-accent underline-offset-4 hover:underline">
          Sign in
        </Link>{" "}
        to track topics across every roadmap.
      </p>
    );
  }

  // Signed in with nothing marked anywhere: say what to do, not "No data".
  if ((rows ?? []).length === 0) {
    return (
      <p className="mt-8 text-muted-foreground">
        Nothing marked yet — open a roadmap and mark your first topic.
      </p>
    );
  }

  return (
    <ul className="mt-8 space-y-3">
      {roadmaps.map((r) => {
        const marks = Object.fromEntries(
          (rows ?? []).filter((m) => m.roadmap === r.slug).map((m) => [m.nodeId, m.status]),
        ) as Record<string, Status>;
        const statuses = Object.values(marks);
        const pct = progressPercent(marks, r.topicCount);
        const done = statuses.filter((s) => s === "done").length;
        const learning = statuses.filter((s) => s === "learning").length;
        const skipped = statuses.filter((s) => s === "skipped").length;
        return (
          <li key={r.slug}>
            <Link
              href={`/roadmaps/${r.slug}`}
              className="card block p-5 transition-colors hover:border-border-hover hover:bg-card-hover"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-semibold tracking-tight">{r.title}</h2>
                <span className="font-mono text-xs text-accent">{pct}%</span>
              </div>
              <div className="mt-3">
                <ProgressBar value={pct} label={`${r.title} progress`} />
              </div>
              {/* A zero is noise — only counters that say something render. */}
              <p className="mt-3 text-sm text-muted-foreground">
                {done} of {r.topicCount} done
                {learning > 0 ? ` · ${learning} learning` : ""}
                {skipped > 0 ? ` · ${skipped} skipped` : ""}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
