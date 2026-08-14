"use client";

// One topic sticker, and the quick-actions bar that opens over it on hover or
// keyboard focus. The bar is what makes the board usable without the drawer:
// four marks and a Close, one click each, on the node you are already pointing
// at. It is RENDERED, not just faded, so an invisible button can never take
// focus — and every action it offers is reachable another way (the marker
// button, the drawer, the D/L/S/R shortcuts), so it is an accelerator only.
import { useState } from "react";
import { cn } from "@/lib/cn";
import { STATUS_META, STATUS_ORDER, toggleMark, type Mark, type Status } from "@/lib/status";
import { TAG_META, type Topic } from "@/lib/content";

export function TopicNode({
  topic,
  status,
  mirrored,
  className,
  onOpen,
  onCycle,
  onMark,
}: {
  topic: Topic;
  status?: Status;
  mirrored: boolean;
  /** The canvas renderer pins every node to one height; the spine doesn't. */
  className?: string;
  onOpen: () => void;
  onCycle: () => void;
  onMark: (status: Mark) => void;
}) {
  const [open, setOpen] = useState(false);
  const meta = status ? STATUS_META[status] : null;
  const tag = topic.tag ? TAG_META[topic.tag] : null;

  return (
    <div
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      // Only close when focus leaves the node entirely — moving between the
      // bar's own buttons must not dismiss it.
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      // roadmap.sh's gestures for people who already know the board: right-click
      // marks done, Shift+click learning, Alt+click skipped.
      onContextMenu={(e) => {
        e.preventDefault();
        onMark(toggleMark(status, "done"));
      }}
      className={cn(
        "node relative flex items-center px-4 py-2.5 transition-colors",
        meta?.box,
        className,
      )}
    >
      {open ? (
        <div
          role="group"
          aria-label={`Actions for ${topic.title}`}
          // Centred OVER its own sticker. Floating it above would cover the
          // neighbouring topic (the node you were most likely aiming for) and
          // docking it outside runs off the viewport on the right-hand column.
          // Over the node it is always in reach, never clipped, and the title it
          // hides is the one you are pointing at.
          className="absolute inset-y-1 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-md border-2 border-node-line bg-badge-empty px-1 shadow-[3px_3px_0_0_var(--node-line)]"
        >
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              aria-label={`${STATUS_META[s].label} · ${topic.title}`}
              aria-pressed={status === s}
              onClick={() => onMark(toggleMark(status, s))}
              className={cn(
                "rounded px-2 py-1 text-[11px] font-semibold text-node-ink transition-colors hover:bg-node-alt",
                status === s && "bg-node-alt",
              )}
            >
              {STATUS_META[s].label}
            </button>
          ))}
          <button
            type="button"
            aria-label={`Reset · ${topic.title}`}
            onClick={() => onMark("none")}
            className="rounded px-2 py-1 text-[11px] font-semibold text-node-ink transition-colors hover:bg-node-alt"
          >
            Reset
          </button>
          <button
            type="button"
            aria-label={`Close actions · ${topic.title}`}
            onClick={() => setOpen(false)}
            className="rounded px-2 py-1 text-[11px] font-semibold text-node-ink transition-colors hover:bg-node-alt"
          >
            Close
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={onCycle}
        aria-label={`Mark ${topic.title}${status ? ` (currently ${STATUS_META[status].label.toLowerCase()})` : ""}`}
        // On the sticker's OUTER edge, overlapping the keyline — roadmap.sh's
        // check-in-a-circle. One background class ever: two `bg-*` utilities of
        // equal weight resolve by stylesheet order, not by the order written.
        className={cn(
          "absolute top-1/2 z-10 flex size-5 -translate-y-1/2 items-center justify-center rounded-full border-2 border-node-line text-[10px] leading-none transition-colors",
          // Outer edge — the side the branch does NOT come in on. Below `sm`
          // every bracket is on the left, so every badge is on the right.
          mirrored ? "-right-2.5 sm:right-auto sm:-left-2.5" : "-right-2.5",
          meta ? meta.dot : "bg-badge-empty",
        )}
      >
        <span aria-hidden>{meta?.glyph}</span>
      </button>

      {tag ? (
        <span
          className={cn(
            "mr-2 shrink-0 rounded-sm border px-1.5 py-px text-[9px] font-bold uppercase tracking-wider",
            tag.chip,
          )}
        >
          {tag.label}
        </span>
      ) : null}

      <button
        type="button"
        onClick={(e) => {
          if (e.shiftKey) onMark(toggleMark(status, "learning"));
          else if (e.altKey) onMark(toggleMark(status, "skipped"));
          else onOpen();
        }}
        className="flex-1 px-1 text-center text-sm font-medium text-node-ink"
      >
        {topic.title}
      </button>
    </div>
  );
}
