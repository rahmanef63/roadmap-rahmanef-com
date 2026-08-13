"use client";

// One row of the flow diagram, in roadmap.sh's visual grammar: a loud yellow
// milestone sticker, its topics as pale stickers bracketed off to the side, and
// dotted blue branches reaching each one. Every sticker is `.node`
// (app/globals.css) — keyline + hard offset shadow, no blur.
//
// Milestones ALTERNATE sides down the page and the trunk bends between them
// (components/roadmap/trunk.tsx), so the board snakes instead of running
// straight down. The topics always take the opposite column, which keeps both
// halves of every row occupied.
//
// Below `sm` there is one column: milestone, then its topics, bracket on the
// left, and no bend to draw.
import { cn } from "@/lib/cn";
import type { Mark, Status } from "@/lib/status";
import type { Milestone, Topic } from "@/lib/content";
import { TopicNode } from "./topic-node";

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
  // Even rows put the milestone on the left; the bend after this row carries the
  // trunk across (roadmap-board.tsx derives its direction from the same parity).
  const left = index % 2 === 0;

  return (
    <div className="grid gap-5 sm:grid-cols-2 sm:items-center sm:gap-x-12">
      <div
        className={cn(
          "relative z-10 flex sm:row-start-1 sm:justify-center",
          left ? "sm:col-start-1" : "sm:col-start-2",
        )}
      >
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
          left
            ? "sm:col-start-2"
            : "sm:col-start-1 sm:border-l-0 sm:border-r-2 sm:border-dotted sm:pl-0 sm:pr-6",
        )}
      >
        {/* Milestone → bracket. Only on `sm`+, where the two columns exist. */}
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 hidden w-12 border-t-2 border-dotted border-edge sm:block",
            left ? "-left-12" : "-right-12",
          )}
        />
        {milestone.topics.map((topic) => (
          <li key={topic.id} className="relative">
            <span
              aria-hidden
              className={cn(
                "absolute top-1/2 w-6 border-t-2 border-dotted border-edge",
                left ? "-left-6" : "-left-6 sm:left-auto sm:-right-6",
              )}
            />
            <TopicNode
              topic={topic}
              status={marks[topic.id]}
              mirrored={!left}
              onOpen={() => onOpen(topic)}
              onCycle={() => onCycle(topic)}
              onMark={(status) => onMark(topic, status)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
