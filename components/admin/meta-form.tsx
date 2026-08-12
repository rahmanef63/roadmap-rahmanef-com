"use client";

// A roadmap's metadata, plus the two things that only belong next to it:
// publishing it, and deleting it. Explicit Save — an autosave over a whole
// document patch is how you lose the other tab's work (D9).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToast } from "@/components/toast";
import { Field } from "@/components/ui/field";
import type { RoadmapDoc } from "@/lib/content";
import { useSave } from "./use-save";

export function MetaForm({ doc }: { doc: RoadmapDoc }) {
  const update = useMutation(api.admin.roadmaps.update);
  const setPublished = useMutation(api.admin.roadmaps.setPublished);
  const remove = useMutation(api.admin.roadmaps.remove);
  const router = useRouter();
  const toast = useToast();
  const { busy, run } = useSave();
  const [form, setForm] = useState({
    title: doc.title,
    tagline: doc.tagline,
    description: doc.description,
    group: doc.group ?? "",
  });
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    // Only what actually changed goes over the wire, so two people editing
    // different fields of the same roadmap don't overwrite each other (D9).
    const changed = {
      ...(form.title !== doc.title && { title: form.title }),
      ...(form.tagline !== doc.tagline && { tagline: form.tagline }),
      ...(form.description !== doc.description && { description: form.description }),
      ...(form.group !== (doc.group ?? "") && { group: form.group }),
    };
    if (Object.keys(changed).length === 0) {
      toast("Nothing to save.");
      return;
    }
    await run(() => update({ slug: doc.slug, ...changed }), "Saved.");
  }

  return (
    <section className="space-y-6">
      <form onSubmit={save} aria-busy={busy} className="card space-y-4 p-5">
        <Field id="meta-title" label="Title" value={form.title} onChange={set("title")} required />
        <Field id="meta-tagline" label="Tagline" value={form.tagline} onChange={set("tagline")} />
        <div className="space-y-1.5">
          <label htmlFor="meta-description" className="block text-xs font-medium text-muted-foreground">
            Description
          </label>
          <textarea
            id="meta-description"
            rows={4}
            className="field"
            value={form.description}
            onChange={set("description")}
          />
        </div>
        <Field
          id="meta-group"
          label="Group"
          hint="The heading this card sits under on the index page. Empty means “Roadmaps”."
          value={form.group}
          onChange={set("group")}
        />
        <Field
          id="meta-slug"
          label="Slug"
          hint="The slug is permanent — learner progress is keyed to it."
          value={doc.slug}
          readOnly
          className="field font-mono text-muted-foreground"
        />
        <div className="flex items-center gap-3">
          <button type="submit" aria-disabled={busy} className="btn-primary aria-disabled:opacity-50">
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            aria-disabled={busy}
            className="btn-ghost aria-disabled:opacity-50"
            onClick={() =>
              void run(
                () => setPublished({ slug: doc.slug, published: !doc.published }),
                doc.published ? "Unpublished." : "Published.",
              )
            }
          >
            {doc.published ? "Unpublish (live now)" : "Publish (draft now)"}
          </button>
        </div>
      </form>

      <div className="card border-destructive/30 p-5">
        <h2 className="text-sm font-medium text-destructive">Danger zone</h2>
        {confirming ? (
          <div className="mt-3 space-y-3">
            <Field
              id="meta-delete-confirm"
              label={`Type "${doc.title}" to delete this roadmap`}
              hint="Its milestones, topics and links go with it. Learners' marks stay behind, inert."
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                type="button"
                aria-disabled={busy}
                className="btn-ghost border-destructive/40 text-destructive aria-disabled:opacity-50"
                onClick={async () => {
                  const gone = () => remove({ slug: doc.slug, confirmTitle: typed });
                  if (await run(gone, "Roadmap deleted.")) router.push("/admin");
                }}
              >
                Delete roadmap
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirming(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="btn-ghost mt-3 border-destructive/40 text-destructive"
            onClick={() => setConfirming(true)}
          >
            Delete roadmap…
          </button>
        )}
      </div>
    </section>
  );
}
