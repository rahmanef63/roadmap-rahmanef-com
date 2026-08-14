"use client";

// The hand-placed board: every node sits where a human dragged it, the way
// roadmap.sh's own editor works. Used twice — read-only on the public route, and
// editable in /admin/[slug]'s preview pane, which is where the dragging happens.
//
// The canvas is a FIXED 1000-unit space (convex/_shared/layout.ts) scaled to
// whatever width it is handed, so one stored x/y means the same thing on a
// phone, in a half-width editor pane, and on a desktop board. Pointer maths
// divides by that scale, which is why the drag lands under the cursor at any
// size. Nothing about the layout is measured from the DOM — only the width is.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  CANVAS,
  GRID,
  NODE,
  canvasHeight,
  nodeKey,
  positionsOf,
  type Point,
} from "@/convex/_shared/layout";
import { cn } from "@/lib/cn";
import type { Mark, Status } from "@/lib/status";
import type { RoadmapDoc, Topic } from "@/lib/content";
import { CanvasEdges } from "./canvas-edges";
import { MilestoneSticker } from "./milestone-sticker";
import { TopicNode } from "./topic-node";

export type NodeKind = "milestone" | "topic";
type Held = Point & { key: string; offX: number; offY: number };

const STEP: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export function BoardCanvas({
  roadmap,
  marks = {},
  onOpen,
  onCycle,
  onMark,
  onPlace,
}: {
  roadmap: Pick<RoadmapDoc, "milestones">;
  marks?: Record<string, Status>;
  onOpen?: (topic: Topic) => void;
  onCycle?: (topic: Topic) => void;
  onMark?: (topic: Topic, status: Mark) => void;
  /** Present = editable. Fired once per gesture, on drop or key release. */
  onPlace?: (kind: NodeKind, id: string, x: number, y: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(CANVAS.width);
  const [held, setHeld] = useState<Held | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width || CANVAS.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stored = useMemo(() => positionsOf(roadmap.milestones), [roadmap.milestones]);
  // What is on screen right now: the document, with the node in hand moved. The
  // edges read this too, so a wire follows its node during the drag.
  const live = useMemo(() => {
    if (!held) return stored;
    return new Map(stored).set(held.key, { x: held.x, y: held.y });
  }, [stored, held]);
  const height = canvasHeight(live);
  const scale = width / CANVAS.width;

  const at = (key: string): Point => live.get(key) ?? { x: 0, y: 0 };
  // Divide by the live scale, not the state copy: a resize mid-drag would
  // otherwise offset every subsequent move by the stale factor.
  const space = () => {
    const rect = box.current?.getBoundingClientRect();
    const s = rect?.width ? rect.width / CANVAS.width : 1;
    return { left: rect?.left ?? 0, top: rect?.top ?? 0, s };
  };

  function grab(e: React.PointerEvent, key: string) {
    if (!onPlace) return;
    const { left, top, s } = space();
    const p = at(key);
    // Capture keeps the moves coming when the pointer outruns the node. `?.`
    // because jsdom has no pointer capture and the drag maths is what the test
    // is there to check.
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setHeld({
      key,
      ...p,
      offX: (e.clientX - left) / s - p.x,
      offY: (e.clientY - top) / s - p.y,
    });
  }

  function drag(e: React.PointerEvent, key: string) {
    if (held?.key !== key) return;
    const { left, top, s } = space();
    setHeld({ ...held, x: (e.clientX - left) / s - held.offX, y: (e.clientY - top) / s - held.offY });
  }

  function nudge(e: React.KeyboardEvent, key: string) {
    const step = STEP[e.key];
    if (!step || !onPlace) return;
    // Arrow keys are the keyboard equivalent of the drag; Shift makes it a
    // stride. Without this the canvas would be mouse-only.
    e.preventDefault();
    const size = e.shiftKey ? GRID * 5 : GRID;
    const p = at(key);
    setHeld({ key, x: p.x + step.x * size, y: p.y + step.y * size, offX: 0, offY: 0 });
  }

  function drop(kind: NodeKind, id: string) {
    const key = nodeKey(kind, id);
    if (held?.key !== key) return;
    const was = stored.get(key);
    // A click that moved nothing is not an edit — don't spend a mutation on it.
    if (!was || was.x !== held.x || was.y !== held.y) onPlace?.(kind, id, held.x, held.y);
    setHeld(null);
  }

  function node(kind: NodeKind, id: string, label: string, sticker: React.ReactNode) {
    const key = nodeKey(kind, id);
    // Fixed height as well as width: the stored rectangle IS the drawn one, so a
    // two-line title can't grow a node into its neighbour.
    const style = {
      left: at(key).x,
      top: at(key).y,
      width: NODE.width,
      height: kind === "milestone" ? NODE.milestoneHeight : NODE.topicHeight,
    };
    if (!onPlace) {
      return (
        <div key={key} className="absolute" style={style}>
          {sticker}
        </div>
      );
    }
    return (
      // role=button, not <button>: the sticker inside owns real buttons of its
      // own, and a button inside a button is invalid HTML. `inert` on the
      // sticker takes those out of the tab order and the a11y tree, which
      // leaves exactly one focusable thing per node — this handle.
      <div
        key={key}
        role="button"
        tabIndex={0}
        aria-label={`Position of "${label}"`}
        style={style}
        className={cn(
          "absolute cursor-grab touch-none rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
          held?.key === key && "z-20 cursor-grabbing",
        )}
        onPointerDown={(e) => grab(e, key)}
        onPointerMove={(e) => drag(e, key)}
        onPointerUp={() => drop(kind, id)}
        onLostPointerCapture={() => drop(kind, id)}
        onKeyDown={(e) => nudge(e, key)}
        onKeyUp={() => drop(kind, id)}
      >
        <div inert>{sticker}</div>
      </div>
    );
  }

  return (
    <div
      ref={box}
      className="relative w-full overflow-hidden"
      style={{ height: height * scale }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: CANVAS.width, height, transform: `scale(${scale})` }}
      >
        <CanvasEdges
          milestones={roadmap.milestones}
          positions={live}
          width={CANVAS.width}
          height={height}
        />
        {roadmap.milestones.map((milestone, i) => (
          <Fragment key={milestone.id}>
            {node(
              "milestone",
              milestone.id,
              milestone.title,
              <MilestoneSticker
                index={i}
                title={milestone.title}
                className="h-full w-full justify-center"
              />,
            )}
            {milestone.topics.map((topic) =>
              node(
                "topic",
                topic.id,
                topic.title,
                <TopicNode
                  topic={topic}
                  status={marks[topic.id]}
                  mirrored={false}
                  className="h-full"
                  onOpen={() => onOpen?.(topic)}
                  onCycle={() => onCycle?.(topic)}
                  onMark={(status) => onMark?.(topic, status)}
                />,
              ),
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
