"use client";

// One row of the flow diagram, in roadmap.sh's visual grammar: the milestone is
// a loud yellow sticker sitting ON the blue trunk, its topics are pale stickers
// branching off one side, and DOTTED blue lines fan out to each of them. Every
// sticker is `.node` (app/globals.css) — keyline + hard offset shadow, no blur.
// Sides alternate by index so the diagram zig-zags instead of listing. Below
// `sm` there is no room for two sides, so everything stacks left.
import { cn } from "@/lib/cn";
import { STATUS_META, toggleMark, type Mark, type Status } from "@/lib/status";
import type { Milestone, Topic } from "@/lib/content";

export function MilestoneRow({
  milestone,
  index,
  marks,
  onOpen,
  onCycle,
  onMark,
}: {
  milestone: Milestone;
  index: number;
  marks: Record<string, Status>;
  onOpen: (topic: Topic) => void;
  onCycle: (topic: Topic) => void;
  onMark: (topic: Topic, status: Mark) => void;
}) {
  const right = index % 2 === 0;

  return (
    <li className="relative grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-x-10">
      <div className="relative z-10 sm:col-start-2 sm:row-start-1">
        <h2 className="node node-primary inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-semibold tracking-tight">
          <span className="font-mono text-xs tracking-widest opacity-60">
            {String(index + 1).padStart(2, "0")}
          </span>
          {milestone.title}
        </h2>
      </div>

      <ul
        className={cn(
          "relative ml-3 space-y-3 border-l-2 border-dotted border-edge pl-6 sm:ml-0 sm:row-start-1",
          right
            ? "sm:col-start-3"
            : "sm:col-start-1 sm:border-l-0 sm:border-r-2 sm:border-dotted sm:pl-0 sm:pr-6",
        )}
      >
        {/* Trunk → branch. Only on `sm`+, where the spine exists to reach. */}
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 hidden w-10 border-t-2 border-dotted border-edge sm:block",
            right ? "-left-10" : "-right-10",
          )}
        />
        {milestone.topics.map((topic) => (
          <li key={topic.id} className="relative">
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 w-6 border-t-2 border-dotted border-edge",
                right ? "-left-6" : "-left-6 sm:left-auto sm:-right-6",
              )}
            />
            <TopicNode
              topic={topic}
              status={marks[topic.id]}
              mirrored={!right}
              onOpen={() => onOpen(topic)}
              onCycle={() => onCycle(topic)}
              onMark={(status) => onMark(topic, status)}
            />
          </li>
        ))}
      </ul>
    </li>
  );
}

function TopicNode({
  topic,
  status,
  mirrored,
  onOpen,
  onCycle,
  onMark,
}: {
  topic: Topic;
  status?: Status;
  mirrored: boolean;
  onOpen: () => void;
  onCycle: () => void;
  onMark: (status: Mark) => void;
}) {
  const meta = status ? STATUS_META[status] : null;
  return (
    <div
      // roadmap.sh's gestures for people who already know the board: right-click
      // marks done, Shift+click learning, Alt+click skipped. Every one of them
      // is also reachable from the marker button and the drawer's shortcuts —
      // they are an accelerator, never the only way to do something.
      onContextMenu={(e) => {
        e.preventDefault();
        onMark(toggleMark(status, "done"));
      }}
      className={cn(
        "node relative flex items-center px-4 py-2.5 transition-colors",
        meta?.box,
      )}
    >
      <button
        type="button"
        onClick={onCycle}
        aria-label={`Mark ${topic.title}${status ? ` (currently ${STATUS_META[status].label.toLowerCase()})` : ""}`}
        // On the sticker's OUTER edge, overlapping the keyline — roadmap.sh's
        // check-in-a-circle. Absolute so it never competes with the title for
        // width, and `z-10` so the shadow can't cover it.
        className={cn(
          "absolute top-1/2 z-10 flex size-5 -translate-y-1/2 items-center justify-center rounded-full border-2 border-node-line text-[10px] leading-none transition-colors",
          // Always the OUTER edge — the side the branch does NOT come in on.
          mirrored ? "-right-2.5 sm:right-auto sm:-left-2.5" : "-right-2.5",
          // One background class, ever: two `bg-*` utilities of equal weight
          // resolve by stylesheet order, not by the order they are written here.
          meta ? meta.dot : "bg-badge-empty",
        )}
      >
        {/* A glyph as well as a color — status must not be carried by hue alone. */}
        <span aria-hidden>{meta?.glyph}</span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          if (e.shiftKey) onMark(toggleMark(status, "learning"));
          else if (e.altKey) onMark(toggleMark(status, "skipped"));
          else onOpen();
        }}
        className="flex-1 px-3 text-center text-sm font-medium text-node-ink"
      >
        {topic.title}
      </button>
    </div>
  );
}
