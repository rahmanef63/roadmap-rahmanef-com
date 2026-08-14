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
import { BoardCanvas } from "./board-canvas";
import { BoardHeader } from "./board-header";
import { MilestoneRow } from "./milestone-row";
import { TrunkBend } from "./trunk";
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

      {/* Two renderers, one board. "free" means an admin placed every node by
          hand (convex/_shared/layout.ts) and we draw exactly that; anything else
          is the automatic spine — which does NOT run straight down: the trunk
          BENDS between milestones (trunk.tsx), which is what turns a list into a
          route. The canvas colour is a token either way, so the paper follows
          the theme while the stickers do not. */}
      {roadmap.layout === "free" ? (
        <div className="mt-10 rounded-xl bg-canvas p-4">
          <BoardCanvas
            roadmap={roadmap}
            marks={marks}
            onOpen={(t) => setOpenId(t.id)}
            onCycle={(t) => mark(t.id, nextMark(marks[t.id] ?? "none"))}
            onMark={(t, status) => mark(t.id, status)}
          />
        </div>
      ) : (
        <ol className="relative mt-10 rounded-xl bg-canvas px-4 py-10 sm:px-8">
          {roadmap.milestones.map((m, i) => (
            <li key={m.id}>
              <MilestoneRow
                milestone={m}
                index={i}
                marks={marks}
                onOpen={(t) => setOpenId(t.id)}
                onCycle={(t) => mark(t.id, nextMark(marks[t.id] ?? "none"))}
                onMark={(t, status) => mark(t.id, status)}
              />
              {i < roadmap.milestones.length - 1 ? <TrunkBend toRight={i % 2 === 0} /> : null}
            </li>
          ))}
        </ol>
      )}

      <TopicPanel
        topic={open}
        status={open ? marks[open.id] : undefined}
        onMark={(status) => open && mark(open.id, status)}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}
