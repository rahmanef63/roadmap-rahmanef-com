import type { Doc } from "@/convex/_generated/dataModel";

// The status vocabulary is the schema's (convex/schema.ts → STATUS); this file
// only says how each one LOOKS and reads. "none" is the UI's word for a topic
// with no row — the mutation takes it, the table never stores it.
export type Status = Doc<"progress">["status"];
export type Mark = Status | "none";

export const STATUS_ORDER: Status[] = ["learning", "done", "skipped"];

// DONE RECEDES. The board's job is to show what is LEFT, so `done` greys out
// and `learning` is the only state that spends the accent — the thing you are
// doing now is the thing that should catch your eye. (Before this, done and
// learning both glowed amber and the board read as "what I've touched".)
//
// Three orthogonal signals — glyph, weight, line-through — so no state is
// carried by hue alone (CHECKLIST §4). Line-through is `skipped` only: it is
// what separates "I resolved this by not doing it" from "I did it".
export const STATUS_META: Record<
  Status,
  { label: string; glyph: string; dot: string; box: string }
> = {
  learning: {
    label: "Learning",
    glyph: "•",
    dot: "border-accent text-accent",
    box: "border-accent/40 text-foreground",
  },
  done: {
    label: "Done",
    glyph: "✓",
    dot: "border-border-hover bg-card-hover text-muted-foreground",
    box: "border-border text-muted-foreground",
  },
  skipped: {
    label: "Skipped",
    glyph: "–",
    dot: "border-border text-muted-foreground/70",
    box: "border-border text-muted-foreground/70 line-through decoration-muted-foreground/40",
  },
};

// Clicking a topic cycles it: untouched → learning → done → untouched. Skipped
// is deliberate, so it's only reachable from the panel.
export function nextMark(current: Mark): Mark {
  if (current === "learning") return "done";
  if (current === "done") return "none";
  return "learning";
}

/** Clicking a mark you already have clears it — the panel's buttons and the
 *  board's modifier gestures both mean "toggle", not "set". */
export function toggleMark(current: Mark | undefined, target: Status): Mark {
  return current === target ? "none" : target;
}

// Progress counts a SKIP as resolved, not as pending — roadmap.sh's rule, and
// the honest one: a topic you decided not to learn is not work left to do.
export function progressPercent(marks: Record<string, Status>, total: number) {
  if (total === 0) return 0;
  const resolved = Object.values(marks).filter((s) => s === "done" || s === "skipped").length;
  return Math.round((resolved / total) * 100);
}
