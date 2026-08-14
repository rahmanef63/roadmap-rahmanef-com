"use client";

// The right half of /admin/[slug]. Two things live here because they are the
// same question — what does this board look like?
//
//  • Auto layout: the real public board, rendered `inert` so it is a picture.
//    The order in the outline decides everything; there is nothing to place.
//  • Free layout: the same canvas the public route will draw, but editable —
//    drag a node and its x/y is saved. This is roadmap.sh's editor.
//
// Switching to Free seeds every node with the position the automatic layout was
// already drawing it at (convex/admin/roadmaps.ts), so the board never jumps at
// the moment it becomes movable.
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { BoardCanvas } from "@/components/roadmap/board-canvas";
import { RoadmapBoard } from "@/components/roadmap/roadmap-board";
import type { RoadmapDoc } from "@/lib/content";
import { useSave } from "./use-save";

const LAYOUTS = [
  { value: "auto", label: "Auto", done: "Automatic layout — the spine draws itself." },
  { value: "free", label: "Free", done: "Free layout — drag nodes to place them." },
] as const;

export function BoardPreview({ doc }: { doc: RoadmapDoc }) {
  const setLayout = useMutation(api.admin.roadmaps.setLayout);
  const setPosition = useMutation(api.admin.roadmaps.setPosition);
  const toast = useToast();
  const { run } = useSave();
  const layout = doc.layout ?? "auto";
  const free = layout === "free";

  // No toast on success: a drop is its own feedback (the node is where you put
  // it), and one toast per drag would bury the screen. Failures still speak.
  const place = (kind: "milestone" | "topic", id: string, x: number, y: number) => {
    setPosition({ slug: doc.slug, kind, id, x, y }).catch((err) =>
      toast(errorMessage(err), { variant: "error" }),
    );
  };

  return (
    <aside className="hidden lg:sticky lg:top-6 lg:block">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{free ? "Canvas" : "Live preview"}</h2>
        <div role="group" aria-label="Board layout" className="flex gap-1">
          {LAYOUTS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={layout === option.value}
              onClick={() =>
                void run(
                  () => setLayout({ slug: doc.slug, layout: option.value }),
                  option.done,
                )
              }
              className={cn(
                "btn-ghost px-3 py-1 text-xs",
                layout === option.value && "border-accent text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-1 text-xs text-muted-foreground">
        {free
          ? "Drag a node to place it. Arrow keys nudge, Shift+arrow strides. Saved on drop."
          : "Drafts included. The public board follows within five minutes of a publish."}
      </p>

      <div className="mt-3 max-h-[calc(100vh-9rem)] overflow-y-auto overflow-x-hidden rounded-xl border border-border">
        {free ? (
          <div className="bg-canvas p-3">
            <BoardCanvas roadmap={doc} onPlace={place} />
          </div>
        ) : (
          // Scaled down so the two-column board still reads as a board in half a
          // screen: the layout box stays 125% wide, hence overflow-x-hidden.
          <div inert aria-hidden className="w-[125%] origin-top-left scale-[0.8]">
            <RoadmapBoard roadmap={doc} />
          </div>
        )}
      </div>
    </aside>
  );
}
