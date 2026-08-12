"use client";

// The board for one roadmap: a spine of milestones, a grid of markable topics
// under each, and a detail drawer. The CONTENT arrives as a prop — fetched on
// the server in app/roadmaps/[slug]/page.tsx, so it lives in the RSC payload
// and a crawler can read it. Only the marks come from Convex, and only when
// signed in: exactly ONE useQuery in this component, no more.
import { useMemo, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { nextMark, type Mark, type Status } from "@/lib/status";
import { topicsOf, type RoadmapDoc } from "@/lib/content";
import { BoardHeader } from "./board-header";
import { MilestoneRow } from "./milestone-row";
import { TopicPanel } from "./topic-panel";

export function RoadmapBoard({ roadmap }: { roadmap: RoadmapDoc }) {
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
  const topics = useMemo(() => topicsOf(roadmap), [roadmap]);
  const open = topics.find((t) => t.id === openId) ?? null;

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
      <BoardHeader
        title={roadmap.title}
        description={roadmap.description}
        marks={marks}
        total={topics.length}
        isAuthenticated={isAuthenticated}
        onReset={reset}
      />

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
            onMark={(t, status) => mark(t.id, status)}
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
