// The wires on a hand-placed board. Nothing here is stored: an edge is derived
// from the two nodes it joins, so dragging a node redraws its wires and there is
// no second thing to keep in sync (and no "orphan edge" state to handle).
//
// Two kinds, the same two the automatic layout draws: a solid trunk down the
// milestones in order, and a dotted branch from a milestone to each of its
// topics. Straight lines — on a free canvas the author decides what is near
// what, and a routing algorithm would just argue with them.
import { NODE, nodeKey, type Point } from "@/convex/_shared/layout";
import type { Milestone } from "@/lib/content";

const centre = (p: Point, height: number) => ({
  x: p.x + NODE.width / 2,
  y: p.y + height / 2,
});

export function CanvasEdges({
  milestones,
  positions,
  width,
  height,
}: {
  milestones: Milestone[];
  positions: Map<string, Point>;
  width: number;
  height: number;
}) {
  const spine: Array<[Point, Point]> = [];
  const branches: Array<[Point, Point]> = [];

  milestones.forEach((milestone, i) => {
    const from = positions.get(nodeKey("milestone", milestone.id));
    if (!from) return;
    const head = centre(from, NODE.milestoneHeight);

    const next = milestones[i + 1];
    const to = next && positions.get(nodeKey("milestone", next.id));
    if (to) spine.push([head, centre(to, NODE.milestoneHeight)]);

    for (const topic of milestone.topics) {
      const at = positions.get(nodeKey("topic", topic.id));
      if (at) branches.push([head, centre(at, NODE.topicHeight)]);
    }
  });

  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute inset-0"
    >
      {branches.map(([a, b], i) => (
        <line
          key={`b${i}`}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="var(--edge)"
          strokeWidth="2"
          strokeDasharray="4 5"
          strokeLinecap="round"
        />
      ))}
      {spine.map(([a, b], i) => (
        <line
          key={`s${i}`}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
          stroke="var(--edge)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
