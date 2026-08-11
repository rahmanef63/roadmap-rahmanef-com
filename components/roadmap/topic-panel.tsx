"use client";

// Detail sheet for one topic: what it is, where to learn it, and the three
// marks. Slides in on the right (full width on phones). Not a modal — the board
// stays readable behind it — but Escape closes it and focus lands on Close.
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { STATUS_META, STATUS_ORDER, type Mark, type Status } from "@/lib/status";
import type { Topic } from "@/lib/roadmaps";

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
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!topic) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topic, onClose]);

  if (!topic) return null;

  return (
    <div
      role="dialog"
      aria-label={topic.title}
      className="card fixed inset-x-0 bottom-0 z-40 max-h-[80vh] overflow-y-auto rounded-b-none p-6 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-96 sm:rounded-none sm:border-y-0 sm:border-r-0"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">{topic.title}</h2>
        <button ref={closeRef} type="button" onClick={onClose} className="btn-ghost px-2 py-1 text-xs">
          Close
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{topic.desc}</p>

      <div className="mt-6">
        <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Mark as</h3>
        <div className="mt-2 flex flex-wrap gap-2">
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
      </div>

      {topic.links?.length ? (
        <div className="mt-6">
          <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">Resources</h3>
          <ul className="mt-2 space-y-2">
            {topic.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-foreground underline-offset-4 hover:text-accent hover:underline"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
