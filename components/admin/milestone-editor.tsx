"use client";

// One milestone: its title, its place in the spine, its topics. Every control
// carries the milestone's title in its accessible name — a board has up to
// twenty of these and six identical "Move up" buttons are unusable with a
// screen reader and unaddressable from a test.
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Milestone } from "@/lib/content";
import { TopicEditor } from "./topic-editor";
import { useSave } from "./use-save";

export function MilestoneEditor({
  slug,
  milestone,
  position,
  milestones,
}: {
  slug: string;
  milestone: Milestone;
  position: number;
  milestones: Milestone[];
}) {
  const update = useMutation(api.admin.milestones.update);
  const move = useMutation(api.admin.milestones.move);
  const remove = useMutation(api.admin.milestones.remove);
  const addTopic = useMutation(api.admin.topics.add);
  const { busy, run } = useSave();
  const [title, setTitle] = useState(milestone.title);
  const [topicTitle, setTopicTitle] = useState("");
  const [confirming, setConfirming] = useState(false);
  const name = milestone.title;

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="field flex-1"
          aria-label={`Title of "${name}"`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          type="button"
          aria-disabled={busy}
          className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
          onClick={() =>
            void run(() => update({ slug, milestoneId: milestone.id, title }), "Saved.")
          }
        >
          {`Save "${name}"`}
        </button>
        <button
          type="button"
          aria-disabled={busy || position === 0}
          className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
          onClick={() =>
            void run(() => move({ slug, milestoneId: milestone.id, direction: "up" }), "Moved.")
          }
        >
          {`Move "${name}" up`}
        </button>
        <button
          type="button"
          aria-disabled={busy || position === milestones.length - 1}
          className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
          onClick={() =>
            void run(() => move({ slug, milestoneId: milestone.id, direction: "down" }), "Moved.")
          }
        >
          {`Move "${name}" down`}
        </button>
        {/* Inline confirm: the question replaces the button it was asked about. */}
        {confirming ? (
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {`Delete "${name}" and its topics?`}
            <button
              type="button"
              aria-disabled={busy}
              className="btn-ghost px-3 py-1.5 text-xs text-destructive aria-disabled:opacity-50"
              onClick={() =>
                void run(() => remove({ slug, milestoneId: milestone.id }), "Milestone deleted.")
              }
            >
              Yes
            </button>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => setConfirming(false)}
            >
              No
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="btn-ghost px-3 py-1.5 text-xs text-destructive"
            onClick={() => setConfirming(true)}
          >
            {`Delete "${name}"`}
          </button>
        )}
      </div>

      {milestone.topics.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No topics in this milestone yet.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {milestone.topics.map((topic, i) => (
            <li key={topic.id}>
              <TopicEditor
                slug={slug}
                topic={topic}
                position={i}
                count={milestone.topics.length}
                milestoneId={milestone.id}
                milestones={milestones}
              />
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <input
          className="field flex-1"
          aria-label={`New topic in "${name}"`}
          placeholder="Topic title"
          value={topicTitle}
          onChange={(e) => setTopicTitle(e.target.value)}
        />
        <button
          type="button"
          aria-disabled={busy}
          className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
          onClick={async () => {
            const add = () => addTopic({ slug, milestoneId: milestone.id, title: topicTitle });
            // Only clear on success — a refused title (empty, too long) stays put
            // so the fix is a keystroke, not a retype.
            if (await run(add, "Topic added.")) setTopicTitle("");
          }}
        >
          {`Add topic to "${name}"`}
        </button>
      </div>
    </div>
  );
}
