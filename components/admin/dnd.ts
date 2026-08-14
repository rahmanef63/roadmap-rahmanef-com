"use client";

// Drag-and-drop, native. The browser already ships one (HTML5 DnD), it works
// with the OS drag image and autoscroll, and it costs nothing to install — so
// there is no library here and no pointer maths.
//
// The trick that makes it usable: the KIND travels as the dataTransfer's MIME
// type, not inside the payload. `dataTransfer.getData` is blocked during
// `dragover` (any page could read what you are dragging), but `.types` is
// readable — so a drop zone can tell "this is a topic" from "this is a
// milestone" while the drag is still in the air, and refuse the wrong one by
// simply not calling preventDefault.
//
// Every drop this file enables also has a keyboard equivalent already on screen
// (the Move up / Move down buttons, the Move-to-milestone picker). Drag is an
// accelerator; it is never the only way to move something.
import type { DragEvent } from "react";

export const TOPIC = "application/x-roadmap-topic";
export const MILESTONE = "application/x-roadmap-milestone";

/** Put on the HANDLE, not the card — a card full of inputs can't be draggable. */
export function dragProps(kind: string, id: string) {
  return {
    draggable: true,
    onDragStart: (e: DragEvent) => {
      // A topic handle sits inside a milestone card that is itself draggable.
      e.stopPropagation();
      e.dataTransfer.setData(kind, id);
      e.dataTransfer.effectAllowed = "move";
    },
  };
}

/**
 * A drop zone for one or more kinds. `handlers` is keyed by MIME type, so an
 * element can accept a topic and a milestone and route each to its own move.
 * `onOver` drives the highlight — the caller owns that state because a list
 * renders N of these and hooks can't live in a `.map`.
 */
export function dropProps(
  handlers: Record<string, (id: string) => void>,
  onOver?: (over: boolean) => void,
) {
  const kinds = Object.keys(handlers);
  return {
    onDragOver: (e: DragEvent) => {
      if (!kinds.some((k) => e.dataTransfer.types.includes(k))) return;
      // Both are required: preventDefault says "droppable here", and without
      // stopPropagation a topic row's drop would also fire on its milestone.
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "move";
      onOver?.(true);
    },
    // ponytail: dragleave also fires when the pointer crosses onto a CHILD, so
    // the highlight can blink mid-zone. dragover re-lights it within a frame, so
    // the fix (an enter/leave depth counter on every zone) buys a flicker.
    onDragLeave: () => onOver?.(false),
    onDrop: (e: DragEvent) => {
      onOver?.(false);
      const kind = kinds.find((k) => e.dataTransfer.getData(k));
      if (!kind) return;
      e.preventDefault();
      e.stopPropagation();
      handlers[kind](e.dataTransfer.getData(kind));
    },
  };
}

/** The grab affordance. Mouse-only by design — see the keyboard note above. */
export const HANDLE =
  "cursor-grab select-none rounded px-1 text-sm leading-none text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing";
