import type { Doc } from "@/convex/_generated/dataModel";

// The status vocabulary is the schema's (convex/schema.ts → STATUS); this file
// only says how each one LOOKS and reads. "none" is the UI's word for a topic
// with no row — the mutation takes it, the table never stores it.
export type Status = Doc<"progress">["status"];
export type Mark = Status | "none";

export const STATUS_ORDER: Status[] = ["learning", "done", "skipped"];

export const STATUS_META: Record<Status, { label: string; dot: string; box: string }> = {
  done: {
    label: "Done",
    dot: "bg-accent",
    box: "border-accent/50 bg-accent/[0.07] text-foreground",
  },
  learning: {
    label: "Learning",
    dot: "bg-accent/40 ring-2 ring-accent/40",
    box: "border-accent/30 text-foreground",
  },
  skipped: {
    label: "Skipped",
    dot: "bg-muted-foreground/40",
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
