// The hand-placed board. What matters here is that a stored coordinate is what
// gets drawn, that a gesture reports the coordinate it landed on (once), and
// that the canvas is not mouse-only — so the same node can be moved with the
// keyboard by someone who can't drag.
//
// jsdom has no layout, so getBoundingClientRect is all zeros and the canvas
// scale falls back to 1. That is exactly the arithmetic being asserted: at
// scale 1, a pointer that travelled 60px moved the node 60 units.
import { expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BoardCanvas } from "@/components/roadmap/board-canvas";
import { CANVAS, GRID, NODE } from "@/convex/_shared/layout";
import type { RoadmapDoc } from "@/lib/content";
import { expectNoA11yViolations } from "./axe";
import { frontend } from "./fixtures";

// One milestone, two topics: the first placed by hand, the second never touched.
const placed: Pick<RoadmapDoc, "milestones"> = {
  milestones: [
    {
      ...frontend.milestones[0],
      x: 40,
      y: 60,
      topics: [
        { ...frontend.milestones[0].topics[0], x: 400, y: 60 },
        frontend.milestones[0].topics[1],
      ],
    },
  ],
};

const node = (title: string) => screen.getByRole("button", { name: `Position of "${title}"` });

test("a placed node is drawn where it was placed", () => {
  const { container } = render(<BoardCanvas roadmap={placed} />);
  const box = container.querySelector('[style*="left: 400px"]');
  expect(box).toHaveStyle({ top: "60px", width: `${NODE.width}px` });
  expect(box).toHaveTextContent("HTTP & HTTPS");
});

test("a node nobody has placed falls back to the automatic position", () => {
  const { container } = render(<BoardCanvas roadmap={placed} />);
  // Second topic in the first milestone's stack: opposite column, one row down.
  const x = CANVAS.width - NODE.width - CANVAS.pad;
  const y = CANVAS.pad + NODE.topicHeight + NODE.gap;
  expect(container.querySelector(`[style*="left: ${x}px"][style*="top: ${y}px"]`)).toHaveTextContent(
    "DNS & hosting",
  );
});

test("read-only: the nodes are not handles", () => {
  render(<BoardCanvas roadmap={placed} />);
  expect(screen.queryByRole("button", { name: /^Position of/ })).toBeNull();
});

test("a drag reports where it landed, once", () => {
  const onPlace = vi.fn();
  render(<BoardCanvas roadmap={placed} onPlace={onPlace} />);
  const handle = node("HTTP & HTTPS");

  fireEvent.pointerDown(handle, { pointerId: 1, clientX: 400, clientY: 60 });
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 430, clientY: 90 });
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 460, clientY: 100 });
  fireEvent.pointerUp(handle, { pointerId: 1 });

  expect(onPlace).toHaveBeenCalledTimes(1);
  expect(onPlace).toHaveBeenCalledWith("topic", "http", 460, 100);
});

test("a click that moved nothing is not an edit", () => {
  const onPlace = vi.fn();
  render(<BoardCanvas roadmap={placed} onPlace={onPlace} />);
  const handle = node("How the web works");
  fireEvent.pointerDown(handle, { pointerId: 1, clientX: 40, clientY: 60 });
  fireEvent.pointerUp(handle, { pointerId: 1 });
  expect(onPlace).not.toHaveBeenCalled();
});

test("arrow keys move a node, Shift strides", () => {
  const onPlace = vi.fn();
  render(<BoardCanvas roadmap={placed} onPlace={onPlace} />);
  const handle = node("HTTP & HTTPS");

  fireEvent.keyDown(handle, { key: "ArrowRight" });
  fireEvent.keyUp(handle, { key: "ArrowRight" });
  expect(onPlace).toHaveBeenLastCalledWith("topic", "http", 400 + GRID, 60);

  fireEvent.keyDown(handle, { key: "ArrowUp", shiftKey: true });
  fireEvent.keyUp(handle, { key: "ArrowUp" });
  expect(onPlace).toHaveBeenLastCalledWith("topic", "http", 400, 60 - GRID * 5);
});

test("the canvas is accessible in both modes", async () => {
  const read = render(<BoardCanvas roadmap={placed} />);
  await expectNoA11yViolations(read.container);
  read.unmount();

  const edit = render(<BoardCanvas roadmap={placed} onPlace={vi.fn()} />);
  await expectNoA11yViolations(edit.container);
});
