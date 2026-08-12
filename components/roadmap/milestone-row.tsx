"use client";

// One row of the flow diagram: the milestone sits ON the spine, its topics
// branch off to one side, and dashed connectors join them — the roadmap.sh
// shape. Sides alternate by index so the diagram zig-zags instead of listing.
// Below `sm` there is no room for two sides, so everything stacks left.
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
        <h2 className="inline-flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm font-semibold tracking-tight">
          <span className="font-mono text-xs tracking-widest text-accent">
            {String(index + 1).padStart(2, "0")}
          </span>
          {milestone.title}
        </h2>
      </div>

      <ul
        className={cn(
          "relative ml-3 space-y-2 border-l border-dashed border-border pl-6 sm:ml-0 sm:row-start-1",
          right
            ? "sm:col-start-3"
            : "sm:col-start-1 sm:border-l-0 sm:border-r sm:border-dashed sm:pl-0 sm:pr-6",
        )}
      >
        {/* Trunk → branch. Only on `sm`+, where the spine exists to reach. */}
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 hidden w-10 border-t border-dashed border-border sm:block",
            right ? "-left-10" : "-right-10",
          )}
        />
        {milestone.topics.map((topic) => (
          <li key={topic.id} className="relative">
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 w-6 border-t border-dashed border-border",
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
        "card flex items-center gap-3 px-3 py-2.5 transition-colors",
        mirrored && "sm:flex-row-reverse",
        meta?.box,
      )}
    >
      <button
        type="button"
        onClick={onCycle}
        aria-label={`Mark ${topic.title}${status ? ` (currently ${STATUS_META[status].label.toLowerCase()})` : ""}`}
        className={cn(
          "flex size-4.5 shrink-0 items-center justify-center rounded-full border border-border-hover text-[10px] leading-none transition-colors",
          meta?.dot,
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
        className={cn("flex-1 text-sm", mirrored ? "text-left sm:text-right" : "text-left")}
      >
        {topic.title}
      </button>
    </div>
  );
}
