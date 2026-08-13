"use client";

// The board's header: what this roadmap is, how far through it you are, what
// the three marks mean, and the one destructive action. Split out of
// roadmap-board.tsx to keep both files under 200 lines — the board owns the
// data, this owns how the numbers read.
import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { Dropdown, DropdownItem } from "@/components/ui/dropdown";
import { STATUS_META, STATUS_ORDER, progressPercent, type Status } from "@/lib/status";
import { TAGS, TAG_META } from "@/lib/content";
import { ProgressBar } from "./progress-bar";

export function BoardHeader({
  title,
  description,
  marks,
  total,
  isAuthenticated,
  onReset,
}: {
  title: string;
  description: string;
  marks: Record<string, Status>;
  total: number;
  isAuthenticated: boolean;
  onReset: () => void;
}) {
  const statuses = Object.values(marks);
  const pct = progressPercent(marks, total);
  const done = statuses.filter((s) => s === "done").length;
  const learning = statuses.filter((s) => s === "learning").length;
  const skipped = statuses.filter((s) => s === "skipped").length;

  return (
    <header className="border-b border-border pb-8">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="w-full max-w-xs">
          {/* Exactly one progressbar on the page — a per-milestone bar each
              would be four, which reads as four competing answers to "how far
              am I?" and breaks the singular query in the board's test. */}
          <ProgressBar value={pct} label={`${title} progress`} />
        </div>
        <p className="text-sm text-muted-foreground">
          {isAuthenticated ? (
            <>
              {/* One element, one contiguous sentence: "{done} of {total} done".
                  A counter that is zero says nothing, so it doesn't render. */}
              <span className="text-foreground">
                {done} of {total} done
              </span>
              {learning > 0 ? ` · ${learning} learning` : ""}
              {skipped > 0 ? ` · ${skipped} skipped` : ""}
              {` · ${pct}%`}
            </>
          ) : (
            <>
              {total} topics ·{" "}
              <Link href="/login" className="text-accent underline-offset-4 hover:underline">
                sign in to track progress
              </Link>
            </>
          )}
        </p>
        {isAuthenticated && statuses.length > 0 ? (
          <div className="ml-auto">
            <ResetMenu onReset={onReset} />
          </div>
        ) : null}
      </div>

      <ul aria-label="Status legend" className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
        {STATUS_ORDER.map((s) => (
          <li key={s} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              aria-hidden
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-node-line text-[10px] leading-none",
                STATUS_META[s].dot,
              )}
            >
              {STATUS_META[s].glyph}
            </span>
            {STATUS_META[s].label}
          </li>
        ))}
      </ul>

      {/* The other half of the key: a mark is what YOU decided, a tag is what
          the roadmap claims. Two lists, because they answer different
          questions — and the tag chips are the same ones the board draws. */}
      <ul aria-label="Tag legend" className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {TAGS.map((t) => (
          <li key={t} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={cn(
                "shrink-0 rounded-sm border px-1.5 py-px text-[9px] font-bold uppercase tracking-wider",
                TAG_META[t].chip,
              )}
            >
              {TAG_META[t].label}
            </span>
            {TAG_META[t].hint}
          </li>
        ))}
      </ul>
    </header>
  );
}

// Reset is destructive and un-undoable, so it confirms — in place, inside the
// dropdown that already exists. A second modal for one yes/no is a component
// nobody needs (CHECKLIST §6: destructive actions confirm).
function ResetMenu({ onReset }: { onReset: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Dropdown
      label="Progress actions"
      align="end"
      onClose={() => setConfirming(false)}
      trigger={<span className="btn-ghost px-3 py-1 text-xs">Progress</span>}
    >
      {(close) =>
        confirming ? (
          <>
            <p className="px-2.5 py-2 text-sm text-muted-foreground">
              Reset every mark on this roadmap?
            </p>
            <DropdownItem
              destructive
              onClick={() => {
                close();
                onReset();
              }}
            >
              Yes, reset progress
            </DropdownItem>
            <DropdownItem onClick={() => setConfirming(false)}>No, keep it</DropdownItem>
          </>
        ) : (
          <DropdownItem destructive onClick={() => setConfirming(true)}>
            Reset progress
          </DropdownItem>
        )
      }
    </Dropdown>
  );
}
