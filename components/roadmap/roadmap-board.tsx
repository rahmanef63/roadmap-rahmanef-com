"use client";

// The board for one roadmap: a spine of milestones, a grid of markable topics
// under each, and a detail panel. Content comes from props (static, from
// lib/roadmaps); only the marks come from Convex, and only when signed in.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { STATUS_META, nextMark, percentDone, type Mark, type Status } from "@/lib/status";
import type { Roadmap, Topic } from "@/lib/roadmaps";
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

      <ol className="relative mt-10 space-y-12 border-l border-border pl-6 sm:pl-10">
        {roadmap.milestones.map((m, i) => (
          <li key={m.id}>
            <span
              aria-hidden
              className="absolute -left-[7px] mt-1.5 size-3.5 rounded-full border border-border bg-background"
            />
            <h2 className="text-lg font-semibold tracking-tight">
              <span className="mr-3 font-mono text-xs tracking-widest text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              {m.title}
            </h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {m.topics.map((t) => (
                <TopicButton
                  key={t.id}
                  topic={t}
                  status={marks[t.id]}
                  onOpen={() => setOpenId(t.id)}
                  onCycle={() => mark(t.id, nextMark(marks[t.id] ?? "none"))}
                />
              ))}
            </div>
          </li>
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

function TopicButton({
  topic,
  status,
  onOpen,
  onCycle,
}: {
  topic: Topic;
  status?: Status;
  onOpen: () => void;
  onCycle: () => void;
}) {
  const meta = status ? STATUS_META[status] : null;
  return (
    <div className={cn("card flex items-center gap-3 px-3 py-2.5 transition-colors", meta?.box)}>
      <button
        type="button"
        onClick={onCycle}
        aria-label={`Mark ${topic.title}${status ? ` (currently ${STATUS_META[status].label.toLowerCase()})` : ""}`}
        className={cn(
          "size-4 shrink-0 rounded-full border border-border-hover transition-colors",
          meta?.dot,
        )}
      />
      <button type="button" onClick={onOpen} className="flex-1 text-left text-sm">
        {topic.title}
      </button>
    </div>
  );
}
