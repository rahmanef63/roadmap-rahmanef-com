"use client";

// The board for one roadmap: a spine of milestones, a grid of markable topics
// under each, and a detail panel. Content comes from props (static, from
// lib/roadmaps); only the marks come from Convex, and only when signed in.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { nextMark, percentDone, type Mark, type Status } from "@/lib/status";
import type { Roadmap } from "@/lib/roadmaps";
import { MilestoneRow } from "./milestone-row";
import { ProgressBar } from "./progress-bar";
import { TopicPanel } from "./topic-panel";

export function RoadmapBoard({ roadmap }: { roadmap: Roadmap }) {
  const { isAuthenticated } = useConvexAuth();
  // "skip" until signed in: progress.list requires auth, so asking as a guest
  // would just throw. Guests still get the whole board, unmarked.
  const rows = useQuery(api.progress.list, isAuthenticated ? { roadmap: roadmap.slug } : "skip");
  const setMark = useMutation(api.progress.set);
  const resetRoadmap = useMutation(api.progress.reset);
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);

  const marks = useMemo(
    () => Object.fromEntries((rows ?? []).map((r) => [r.nodeId, r.status])) as Record<string, Status>,
    [rows],
  );
  const topics = useMemo(() => roadmap.milestones.flatMap((m) => m.topics), [roadmap]);
  const open = topics.find((t) => t.id === openId) ?? null;
  const pct = percentDone(marks, topics.length);
  const doneCount = Object.values(marks).filter((s) => s === "done").length;

  async function mark(nodeId: string, status: Mark) {
    if (!isAuthenticated) {
      toast("Sign in to track your progress.");
      return;
    }
    try {
      await setMark({ roadmap: roadmap.slug, nodeId, status });
    } catch (err) {
      toast(errorMessage(err), { variant: "error" });
    }
  }

  async function reset() {
    try {
      await resetRoadmap({ roadmap: roadmap.slug });
      toast("Progress cleared.");
    } catch (err) {
      toast(errorMessage(err), { variant: "error" });
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="border-b border-border pb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{roadmap.title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{roadmap.description}</p>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="w-full max-w-xs">
            <ProgressBar value={pct} label={`${roadmap.title} progress`} />
          </div>
          <p className="text-sm text-muted-foreground">
            {isAuthenticated ? (
              <>
                <span className="text-foreground">{doneCount}</span> of {topics.length} done · {pct}%
              </>
            ) : (
              <>
                {topics.length} topics ·{" "}
                <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                  sign in to track progress
                </Link>
              </>
            )}
          </p>
          {isAuthenticated && doneCount + Object.keys(marks).length > 0 ? (
            <button type="button" onClick={reset} className="btn-ghost ml-auto px-3 py-1 text-xs">
              Reset
            </button>
          ) : null}
        </div>
      </header>

      {/* The flow diagram. The spine is one dashed line down the middle that the
          milestone chips sit on; each row branches its topics off to one side. */}
      <ol className="relative mt-12 space-y-10">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px border-l border-dashed border-border sm:block"
        />
        {roadmap.milestones.map((m, i) => (
          <MilestoneRow
            key={m.id}
            milestone={m}
            index={i}
            marks={marks}
            onOpen={(t) => setOpenId(t.id)}
            onCycle={(t) => mark(t.id, nextMark(marks[t.id] ?? "none"))}
          />
        ))}
      </ol>

      <TopicPanel
        topic={open}
        status={open ? marks[open.id] : undefined}
        onMark={(status) => open && mark(open.id, status)}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}
