"use client";

// One roadmap, whole: its metadata, then its outline. This is the editor's only
// read — the document is nested (convex/schema.ts), so one query holds every
// milestone, topic and link on the screen, and every write below is a delta
// against it, never a whole-document save.
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { Skeleton } from "@/components/skeleton";
import { Field } from "@/components/ui/field";
import { BoardPreview } from "./board-preview";
import { MetaForm } from "./meta-form";
import { MilestoneEditor } from "./milestone-editor";

export function RoadmapEditor({ slug }: { slug: string }) {
  const doc = useQuery(api.admin.roadmaps.get, { slug });
  const addMilestone = useMutation(api.admin.milestones.add);
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await addMilestone({ slug, title });
      setTitle("");
    } catch (err) {
      toast(errorMessage(err), { variant: "error" });
    } finally {
      setBusy(false);
    }
  }

  if (doc === undefined) {
    return (
      <div className="space-y-3" aria-hidden>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (doc === null) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">That roadmap doesn&apos;t exist.</h1>
        <p className="mt-2 text-muted-foreground">
          <Link href="/admin" className="text-accent underline-offset-4 hover:underline">
            Back to roadmaps
          </Link>
        </p>
      </div>
    );
  }

  return (
    // Split: edit on the left, the board as the reader will see it on the right.
    // One column below `lg` — two panes in 600px is two unusable panes, and the
    // preview is the half that can wait.
    <div className="grid items-start gap-10 lg:grid-cols-2">
      <div className="space-y-10">
        <div>
          <Link
            href="/admin"
            className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← Roadmaps
          </Link>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{doc.title}</h1>
        </div>

        <MetaForm doc={doc} />

        <section>
          <h2 className="text-sm font-medium">Outline</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Drag ⠿ to move a milestone in the spine, or a topic within — and across —
            milestones. Every move keeps the topic&apos;s id, so nobody loses a mark.
          </p>
          {doc.milestones.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No milestones yet. A milestone is one stage of the board — add the first one below.
            </p>
          ) : (
            <ol className="mt-4 space-y-4">
              {doc.milestones.map((milestone, i) => (
                <li key={milestone.id}>
                  <MilestoneEditor
                    slug={doc.slug}
                    milestone={milestone}
                    position={i}
                    milestones={doc.milestones}
                  />
                </li>
              ))}
            </ol>
          )}
          <form onSubmit={submit} aria-busy={busy} className="card mt-4 space-y-3 p-5">
            <Field
              id="new-milestone-title"
              label="Milestone title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <button
              type="submit"
              aria-disabled={busy}
              className="btn-primary aria-disabled:opacity-50"
            >
              {busy ? "Saving…" : "Add milestone"}
            </button>
          </form>
        </section>
      </div>

      <BoardPreview doc={doc} />
    </div>
  );
}
