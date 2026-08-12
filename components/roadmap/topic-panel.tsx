"use client";

// Detail drawer for one topic: what it is, where to learn it, and the three
// marks. A right sheet on `sm`+ (600px — roughly what a description plus six
// links needs), full-screen below it.
//
// It is MODAL: an overlay that closes on click, `aria-modal`, Tab trapped
// inside, and focus returned to whatever opened it. roadmap.sh ships none of
// that; AGENTS.md says accessibility is not where we are lazy, and it costs
// about fifteen lines.
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { STATUS_META, STATUS_ORDER, type Mark, type Status } from "@/lib/status";
import type { Topic } from "@/lib/content";
import { ResourceList } from "./resource-list";

// Single-key marks, roadmap.sh's letters. Documented in the footer, because an
// undocumented shortcut is worth nothing.
const KEYS: Record<string, Mark> = { d: "done", l: "learning", s: "skipped", r: "none" };
const HINTS: [string, string][] = [
  ["D", STATUS_META.done.label],
  ["L", STATUS_META.learning.label],
  ["S", STATUS_META.skipped.label],
  ["R", "Reset"],
  ["Esc", "Close"],
];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function TopicPanel({
  topic,
  status,
  onMark,
  onClose,
}: {
  topic: Topic | null;
  status?: Status;
  onMark: (status: Mark) => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Focus in, focus back out. Keyed on `topic` ALONE: marking a topic changes
  // `status`, and if that re-ran this effect the cleanup would yank focus back
  // to the board mid-interaction.
  useEffect(() => {
    if (!topic) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, [topic]);

  useEffect(() => {
    if (!topic) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key === "Tab") return trapTab(e, panelRef.current);
      // A letter typed into a field is text, not a command. The drawer has no
      // input today; the guard is what makes adding one safe.
      const tag = (e.target as HTMLElement | null)?.tagName ?? "";
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      const next = KEYS[e.key.toLowerCase()];
      if (!next || next === (status ?? "none")) return; // already there — no write
      e.preventDefault();
      onMark(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topic, status, onMark, onClose]);

  if (!topic) return null;

  return (
    <>
      {/* Sits directly before the dialog in the DOM, so it is reachable as the
          dialog's previousElementSibling. Pointer-only: Escape is the keyboard
          equivalent and the Close button is the visible one. */}
      <div
        aria-hidden
        onClick={onClose}
        className="fixed inset-0 z-30 bg-background/70 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={topic.title}
        className="card fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-y-auto rounded-b-none p-6 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[min(600px,90vw)] sm:rounded-none sm:border-y-0 sm:border-r-0"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">{topic.title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="btn-ghost shrink-0 px-2 py-1 text-xs"
          >
            Close
          </button>
        </div>

        {/* Segmented control, not three loose buttons: one group, one label,
            `aria-pressed` per state. Clicking the active one clears the mark. */}
        <div
          role="group"
          aria-label="Mark as"
          className="mt-4 inline-flex flex-wrap gap-2 rounded-lg"
        >
          {STATUS_ORDER.map((s) => {
            const active = status === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => onMark(active ? "none" : s)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-accent/50 bg-accent/10 text-foreground"
                    : "border-border text-muted-foreground hover:border-border-hover hover:text-foreground",
                )}
              >
                {STATUS_META[s].label}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{topic.desc}</p>

        <ResourceList links={topic.links} />

        <div className="mt-8 border-t border-border pt-4">
          <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Shortcuts
          </h3>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {HINTS.map(([key, label]) => (
              <li key={key} className="flex items-center gap-1.5">
                <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {key}
                </kbd>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

/** Tab cycles inside the panel — the half of "modal" that keyboards feel. */
function trapTab(e: KeyboardEvent, panel: HTMLElement | null) {
  const items = panel?.querySelectorAll<HTMLElement>(FOCUSABLE);
  if (!items?.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const outside = !panel?.contains(active);
  if (e.shiftKey ? active === first || outside : active === last || outside) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
}
