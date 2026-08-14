// The board's geometry, in one place, because both sides need the same numbers:
// the server seeds and clamps coordinates here, and the canvas renderer draws
// from the same constants. Pure TS, no Convex function, so the frontend can
// import it too (tests already import from convex/_shared/content.ts).
//
// The canvas is a FIXED design space — 1000 units wide — and the renderer scales
// it to whatever width it is given. That is what makes a stored x/y mean the
// same thing on a phone, in the editor's half-width preview, and on a desktop
// board: one number, one meaning, no re-layout per viewport.
import type { Milestone } from "./content";

export const CANVAS = {
  width: 1000,
  /** No board may run past this; it is also the clamp for a dropped node. */
  maxHeight: 8000,
  pad: 32,
};

// Every node is drawn at EXACTLY this size (board-canvas.tsx fixes the height),
// so what is stored and what is on screen are the same rectangle: edges meet
// node centres, and two seeded topics can never overlap because their titles
// wrapped to two lines.
export const NODE = {
  width: 220,
  milestoneHeight: 48,
  topicHeight: 56,
  /** Vertical space between two stacked topics in the automatic layout. */
  gap: 16,
  /** Vertical space between two milestone rows in the automatic layout. */
  rowGap: 64,
};

/** Drags snap to this, so hand-placed nodes still line up with each other. */
export const GRID = 10;

export type Point = { x: number; y: number };

const snap = (n: number) => Math.round(n / GRID) * GRID;
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));

/**
 * A coordinate we are willing to store. Snapped and inside the canvas — this is
 * the trust boundary for a number that arrives from a pointer drag, so NaN and
 * Infinity land at 0 rather than poisoning the document.
 */
export function clampPoint(x: number, y: number): Point {
  return {
    x: Number.isFinite(x) ? clamp(snap(x), CANVAS.width - NODE.width) : 0,
    y: Number.isFinite(y) ? clamp(snap(y), CANVAS.maxHeight) : 0,
  };
}

/** Keys are namespaced: a milestone and a topic may legitimately share an id. */
export const nodeKey = (kind: "milestone" | "topic", id: string) => `${kind}:${id}`;

/**
 * The automatic layout as COORDINATES — the same alternating spine the auto
 * renderer draws with CSS, expressed as numbers so switching a board to free
 * layout starts from exactly what was already on screen instead of a pile in
 * the corner.
 */
export function autoPositions(milestones: Milestone[]): Map<string, Point> {
  const left = CANVAS.pad;
  const right = CANVAS.width - NODE.width - CANVAS.pad;
  const out = new Map<string, Point>();
  let top = CANVAS.pad;

  milestones.forEach((milestone, i) => {
    const onLeft = i % 2 === 0;
    const stack = milestone.topics.length;
    const stackHeight = stack * NODE.topicHeight + Math.max(0, stack - 1) * NODE.gap;
    const rowHeight = Math.max(stackHeight, NODE.milestoneHeight);

    out.set(nodeKey("milestone", milestone.id), {
      x: onLeft ? left : right,
      // Centred against its own stack, which is what the CSS row does.
      y: top + (rowHeight - NODE.milestoneHeight) / 2,
    });
    milestone.topics.forEach((topic, j) => {
      out.set(nodeKey("topic", topic.id), {
        x: onLeft ? right : left,
        y: top + j * (NODE.topicHeight + NODE.gap),
      });
    });
    top += rowHeight + NODE.rowGap;
  });

  return out;
}

/**
 * Where every node actually sits: what a human placed, falling back to the
 * automatic position for anything they haven't touched (a topic added after the
 * switch, a board seeded before this feature existed).
 */
export function positionsOf(milestones: Milestone[]): Map<string, Point> {
  const positions = autoPositions(milestones);
  for (const milestone of milestones) {
    if (milestone.x !== undefined && milestone.y !== undefined) {
      positions.set(nodeKey("milestone", milestone.id), { x: milestone.x, y: milestone.y });
    }
    for (const topic of milestone.topics) {
      if (topic.x !== undefined && topic.y !== undefined) {
        positions.set(nodeKey("topic", topic.id), { x: topic.x, y: topic.y });
      }
    }
  }
  return positions;
}

/** Tall enough for the lowest node, plus room to drop one below it. */
export function canvasHeight(positions: Map<string, Point>): number {
  let bottom = 0;
  for (const p of positions.values()) bottom = Math.max(bottom, p.y + NODE.topicHeight);
  return Math.min(CANVAS.maxHeight, bottom + CANVAS.pad * 2);
}

/**
 * Every node's stored coordinates, filled in from the automatic layout where
 * they are missing. What `setLayout("free")` writes: after this, dragging one
 * node can never make the other nineteen jump, because none of them is still
 * being positioned by a rule.
 */
export function seedPositions(milestones: Milestone[]): Milestone[] {
  const positions = positionsOf(milestones);
  const at = (kind: "milestone" | "topic", id: string) => positions.get(nodeKey(kind, id))!;
  return milestones.map((milestone) => ({
    ...milestone,
    ...at("milestone", milestone.id),
    topics: milestone.topics.map((topic) => ({ ...topic, ...at("topic", topic.id) })),
  }));
}
