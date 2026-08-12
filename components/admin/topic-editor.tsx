"use client";

// One topic. Collapsed it is a row; expanded it is the only place a topic's
// text, links and parent milestone can be changed.
//
// The rule this component exists to respect: the topic `id` is permanent —
// every learner's progress row points at it by string. So the id is shown and
// never editable, and moving a topic is "Move to milestone" (which carries the
// id across), never delete-and-re-add.
import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Field } from "@/components/ui/field";
import type { Link, Milestone, Topic } from "@/lib/content";
import { LinkRows } from "./link-rows";
import { useSave } from "./use-save";

export function TopicEditor({
  slug,
  topic,
  position,
  count,
  milestoneId,
  milestones,
}: {
  slug: string;
  topic: Topic;
  position: number;
  count: number;
  milestoneId: string;
  milestones: Milestone[];
}) {
  const update = useMutation(api.admin.topics.update);
  const setLinks = useMutation(api.admin.topics.setLinks);
  const move = useMutation(api.admin.topics.move);
  const reparent = useMutation(api.admin.topics.reparent);
  const remove = useMutation(api.admin.topics.remove);
  const { busy, run } = useSave();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: topic.title, desc: topic.desc });
  const [links, setDraftLinks] = useState<Link[]>(topic.links ?? []);
  const [confirming, setConfirming] = useState(false);
  const name = topic.title;

  // Two mutations, one button: the text and the links are separate deltas on the
  // server (D9) but one edit to the person doing it.
  const save = () =>
    void run(async () => {
      await update({ slug, topicId: topic.id, ...draft });
      await setLinks({ slug, topicId: topic.id, links });
    }, "Saved.");

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex-1 text-left text-sm"
        >
          {name}{" "}
          {/* Counts what is STORED, not the draft — see the save button below. */}
          <span className="text-xs text-muted-foreground">{`· ${topic.links?.length ?? 0} links`}</span>
        </button>
        <span className="font-mono text-[10px] text-muted-foreground">{topic.id}</span>
      </div>

      {open && (
        <div className="mt-3 space-y-3 border-t border-border pt-3">
          <Field
            id={`topic-${topic.id}-title`}
            label="Title"
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          />
          <div className="space-y-1.5">
            <label htmlFor={`topic-${topic.id}-desc`} className="block text-xs font-medium text-muted-foreground">
              Description
            </label>
            <textarea
              id={`topic-${topic.id}-desc`}
              rows={3}
              className="field"
              value={draft.desc}
              onChange={(e) => setDraft((d) => ({ ...d, desc: e.target.value }))}
            />
          </div>
          <Field
            id={`topic-${topic.id}-id`}
            label="Topic id"
            hint="Permanent — every learner's mark points at this string."
            value={topic.id}
            readOnly
            className="field font-mono text-muted-foreground"
          />

          <div>
            <h3 className="text-xs font-medium text-muted-foreground">Links</h3>
            <div className="mt-2">
              <LinkRows links={links} onChange={setDraftLinks} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-disabled={busy}
              className="btn-primary px-3 py-1.5 text-xs aria-disabled:opacity-50"
              onClick={save}
            >
              {busy ? "Saving…" : `Save "${name}"`}
            </button>
            <button
              type="button"
              aria-disabled={busy || position === 0}
              className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
              onClick={() => void run(() => move({ slug, topicId: topic.id, direction: "up" }), "Moved.")}
            >
              {`Move "${name}" up`}
            </button>
            <button
              type="button"
              aria-disabled={busy || position === count - 1}
              className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
              onClick={() => void run(() => move({ slug, topicId: topic.id, direction: "down" }), "Moved.")}
            >
              {`Move "${name}" down`}
            </button>
            {confirming ? (
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {`Delete "${name}"?`}
                <button
                  type="button"
                  aria-disabled={busy}
                  className="btn-ghost px-3 py-1.5 text-xs text-destructive aria-disabled:opacity-50"
                  onClick={() => void run(() => remove({ slug, topicId: topic.id }), "Topic deleted.")}
                >
                  Yes
                </button>
                <button type="button" className="btn-ghost px-3 py-1.5 text-xs"
                  onClick={() => setConfirming(false)}>
                  No
                </button>
              </span>
            ) : (
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs text-destructive"
                onClick={() => setConfirming(true)}>
                {`Delete "${name}"`}
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`topic-${topic.id}-parent`} className="block text-xs font-medium text-muted-foreground">
              Move to milestone
            </label>
            <select
              id={`topic-${topic.id}-parent`}
              className="field"
              value={milestoneId}
              aria-describedby={`topic-${topic.id}-parent-hint`}
              onChange={(e) =>
                void run(
                  () => reparent({ slug, topicId: topic.id, toMilestoneId: e.target.value }),
                  "Topic moved.",
                )
              }
            >
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
            <p id={`topic-${topic.id}-parent-hint`} className="text-xs text-muted-foreground">
              The topic keeps its id, so learners keep their marks.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
