"use client";

// The /admin index: every roadmap, drafts included, plus the one form that mints
// a new one. Reads on the CLIENT only — an admin query on the server would be an
// anonymous call (see app/admin/page.tsx).
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { useToast } from "@/components/toast";
import { Skeleton } from "@/components/skeleton";
import { Field } from "@/components/ui/field";
import { Dropdown, DropdownDivider, DropdownItem } from "@/components/ui/dropdown";
import { useSave } from "./use-save";

// The row shape is the query's return shape. Never re-typed by hand.
type Row = FunctionReturnType<typeof api.admin.roadmaps.list>[number];

export function RoadmapList() {
  const roadmaps = useQuery(api.admin.roadmaps.list, {});
  const create = useMutation(api.admin.roadmaps.create);
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      // create() answers with the slug it minted — the only place it is decided.
      const slug = await create({ title });
      router.push(`/admin/${slug}`);
    } catch (err) {
      toast(errorMessage(err), { variant: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {roadmaps === undefined ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : roadmaps.length === 0 ? (
        <p className="text-muted-foreground">No roadmaps yet. Create the first one below.</p>
      ) : (
        <ul className="space-y-3">
          {roadmaps.map((row) => (
            <li key={row.slug}>
              <RoadmapRow row={row} />
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} aria-busy={busy} className="card space-y-3 p-5">
        <h2 className="text-sm font-medium">New roadmap</h2>
        <Field
          id="new-roadmap-title"
          label="Roadmap title"
          hint="The slug is generated from this title, once, and is permanent."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <button type="submit" aria-disabled={busy} className="btn-primary aria-disabled:opacity-50">
          {busy ? "Saving…" : "Create roadmap"}
        </button>
      </form>
    </div>
  );
}

function RoadmapRow({ row }: { row: Row }) {
  const setPublished = useMutation(api.admin.roadmaps.setPublished);
  const move = useMutation(api.admin.roadmaps.move);
  const remove = useMutation(api.admin.roadmaps.remove);
  const { busy, run } = useSave();
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");

  // The non-destructive menu, as data — three rows that differ only in label and
  // mutation don't need three copies of the close-then-run wiring.
  const actions = [
    { label: row.published ? "Unpublish" : "Publish",
      ok: row.published ? "Unpublished." : "Published.",
      go: () => setPublished({ slug: row.slug, published: !row.published }) },
    { label: "Move up", ok: "Moved.", go: () => move({ slug: row.slug, direction: "up" as const }) },
    { label: "Move down", ok: "Moved.",
      go: () => move({ slug: row.slug, direction: "down" as const }) },
  ];

  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="min-w-0 flex-1">
        <Link href={`/admin/${row.slug}`} className="font-medium underline-offset-4 hover:underline">
          {row.title}
        </Link>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">{row.slug}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {row.milestoneCount} milestones · {row.topicCount} topics
        </p>
      </div>
      {/* The word carries the state; the border is decoration, not the signal. */}
      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
        row.published ? "border-accent/40 text-accent" : "border-border text-muted-foreground"}`}>
        {row.published ? "Published" : "Draft"}
      </span>
      <Dropdown
        label={`Actions for ${row.title}`}
        align="end"
        onClose={() => { setConfirming(false); setTyped(""); }}
        trigger={<span className="btn-ghost px-3 py-1.5 text-xs">Actions</span>}
      >
        {(close) =>
          // The confirm replaces the menu in place — a second modal over a
          // dropdown is two overlays to escape from and one focus trap too many.
          confirming ? (
            <div className="space-y-2 p-2">
              <p className="text-xs text-muted-foreground">
                Type <span className="font-mono text-foreground">{row.title}</span> to delete this
                roadmap and its topics.
              </p>
              <input
                className="field"
                aria-label={`Type ${row.title} to confirm deletion`}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-disabled={busy}
                  className="btn-ghost border-destructive/40 px-3 py-1.5 text-xs text-destructive aria-disabled:opacity-50"
                  onClick={async () => {
                    const gone = () => remove({ slug: row.slug, confirmTitle: typed });
                    if (await run(gone, "Roadmap deleted.")) close();
                  }}
                >
                  Delete
                </button>
                <button type="button" className="btn-ghost px-3 py-1.5 text-xs"
                  onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {actions.map((a) => (
                <DropdownItem key={a.label} onClick={() => { close(); void run(a.go, a.ok); }}>
                  {a.label}
                </DropdownItem>
              ))}
              <DropdownDivider />
              <DropdownItem destructive onClick={() => setConfirming(true)}>
                Delete…
              </DropdownItem>
            </>
          )
        }
      </Dropdown>
    </div>
  );
}
