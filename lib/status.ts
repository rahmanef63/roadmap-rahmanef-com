import type { Doc } from "@/convex/_generated/dataModel";

// The status vocabulary is the schema's (convex/schema.ts → STATUS); this file
// only says how each one LOOKS and reads. "none" is the UI's word for a topic
// with no row — the mutation takes it, the table never stores it.
export type Status = Doc<"progress">["status"];
export type Mark = Status | "none";

export const STATUS_ORDER: Status[] = ["learning", "done", "skipped"];

// `glyph` is what makes the state readable without color — the marker shows a
// shape as well as a hue (CHECKLIST §4: nothing by color alone).
export const STATUS_META: Record<
  Status,
  { label: string; glyph: string; dot: string; box: string }
> = {
  done: {
    label: "Done",
    glyph: "✓",
    dot: "border-accent bg-accent text-accent-foreground",
    box: "border-accent/50 bg-accent/[0.07] text-foreground",
  },
  learning: {
    label: "Learning",
    glyph: "•",
    dot: "border-accent text-accent",
    box: "border-accent/30 text-foreground",
  },
  skipped: {
    label: "Skipped",
    glyph: "–",
    dot: "border-border-hover text-muted-foreground",
    box: "border-border text-muted-foreground line-through decoration-muted-foreground/50",
  },
};

// Clicking a topic cycles it: untouched → learning → done → untouched. Skipped
// is deliberate, so it's only reachable from the panel.
export function nextMark(current: Mark): Mark {
  if (current === "learning") return "done";
  if (current === "done") return "none";
  return "learning";
}

export function percentDone(marks: Record<string, Status>, total: number) {
  if (total === 0) return 0;
  const done = Object.values(marks).filter((s) => s === "done").length;
  return Math.round((done / total) * 100);
}
