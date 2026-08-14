"use client";

// One milestone's topics, in board order, and the drag that reorders them.
// Split out of milestone-editor.tsx because the list owns the positions: a row
// only knows it is a row, and a drop needs to know WHICH index it landed on.
//
// The drop sends `topics.place` — an absolute index — while the Move up / Move
// down buttons inside each row still send `topics.move`. Same permanent topic
// id either way, so nobody's marks move (convex/admin/topics.ts).
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/cn";
import type { Milestone, Topic } from "@/lib/content";
import { HANDLE, TOPIC, dragProps, dropProps } from "./dnd";
import { TopicEditor } from "./topic-editor";
import { useSave } from "./use-save";

export function TopicList({
  slug,
  milestoneId,
  topics,
  milestones,
}: {
  slug: string;
  milestoneId: string;
  topics: Topic[];
  milestones: Milestone[];
}) {
  const place = useMutation(api.admin.topics.place);
  const { run } = useSave();
  const [overId, setOverId] = useState<string | null>(null);

  if (topics.length === 0) {
    return (
      <p className="mt-4 text-sm text-muted-foreground">
        No topics in this milestone yet — add one below, or drag one here.
      </p>
    );
  }

  return (
    <ol className="mt-4 space-y-2">
      {topics.map((topic, i) => (
        <li
          key={topic.id}
          {...dropProps(
            { [TOPIC]: (id) => void run(() => place({ slug, topicId: id, toMilestoneId: milestoneId, toIndex: i }), "Moved.") },
            (over) => setOverId(over ? topic.id : null),
          )}
          className={cn(
            "flex items-start gap-1 rounded-lg",
            overId === topic.id && "outline-2 outline-offset-2 outline-accent",
          )}
        >
          {/* Mouse-only, and deliberately not in the tab order: the same move is
              two buttons away inside the row, which is the keyboard path. */}
          <span
            {...dragProps(TOPIC, topic.id)}
            aria-hidden
            title={`Drag "${topic.title}" to reorder`}
            className={cn(HANDLE, "mt-3")}
          >
            ⠿
          </span>
          <div className="min-w-0 flex-1">
            <TopicEditor
              slug={slug}
              topic={topic}
              position={i}
              count={topics.length}
              milestoneId={milestoneId}
              milestones={milestones}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
