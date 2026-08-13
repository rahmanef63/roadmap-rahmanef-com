"use client";

// The row of verbs under an open topic. Split out of topic-editor.tsx purely
// for size (AGENTS.md: past ~200 lines, split) — it owns no state but the
// delete confirmation, which is deliberately INLINE: a second modal to delete a
// row nobody has invested anything in is ceremony, not safety.
import { useState } from "react";

export function TopicActions({
  name,
  busy,
  canMoveUp,
  canMoveDown,
  onSave,
  onMove,
  onDelete,
}: {
  name: string;
  busy: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onSave: () => void;
  onMove: (direction: "up" | "down") => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-disabled={busy}
        className="btn-primary px-3 py-1.5 text-xs aria-disabled:opacity-50"
        onClick={onSave}
      >
        {busy ? "Saving…" : `Save "${name}"`}
      </button>
      <button
        type="button"
        aria-disabled={busy || !canMoveUp}
        className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
        onClick={() => onMove("up")}
      >
        {`Move "${name}" up`}
      </button>
      <button
        type="button"
        aria-disabled={busy || !canMoveDown}
        className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
        onClick={() => onMove("down")}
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
            onClick={onDelete}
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
  );
}
