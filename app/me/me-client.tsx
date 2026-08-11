"use client";

// Every roadmap, with what this user has marked on it. One authed query for all
// of them (convex/progress.ts → list with no roadmap), counted client-side —
// the numbers are derived, so storing them would be a second source of truth.
import Link from "next/link";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/skeleton";
import { ROADMAPS, topicsOf } from "@/lib/roadmaps";
import { percentDone, type Status } from "@/lib/status";
import { ProgressBar } from "@/components/roadmap/progress-bar";

export function MyProgress() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const rows = useQuery(api.progress.list, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && rows === undefined)) {
    return (
      <div className="mt-8 space-y-3">
        {ROADMAPS.map((r) => (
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

  return (
    <ul className="mt-8 space-y-3">
      {ROADMAPS.map((r) => {
        const marks = Object.fromEntries(
          (rows ?? []).filter((m) => m.roadmap === r.slug).map((m) => [m.nodeId, m.status]),
        ) as Record<string, Status>;
        const total = topicsOf(r).length;
        const pct = percentDone(marks, total);
        const learning = Object.values(marks).filter((s) => s === "learning").length;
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
              <p className="mt-3 text-sm text-muted-foreground">
                {Object.values(marks).filter((s) => s === "done").length} of {total} done
                {learning > 0 ? ` · ${learning} in progress` : ""}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
