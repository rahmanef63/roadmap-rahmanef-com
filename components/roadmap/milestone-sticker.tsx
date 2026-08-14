// The yellow milestone sticker, shared by both renderers — the automatic spine
// (milestone-row.tsx) and the hand-placed canvas (board-canvas.tsx). Extracted
// on the second caller, which is the rule; the number badge and the loud
// `node-primary` fill are the board's strongest signal and must not drift.
import { cn } from "@/lib/cn";

export function MilestoneSticker({
  index,
  title,
  className,
}: {
  index: number;
  title: string;
  className?: string;
}) {
  return (
    <h2
      className={cn(
        "node node-primary inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-semibold tracking-tight",
        className,
      )}
    >
      <span className="font-mono text-xs tracking-widest opacity-60">
        {String(index + 1).padStart(2, "0")}
      </span>
      {title}
    </h2>
  );
}
