// The bounds and the small pure helpers that every roadmap-content function
// shares. Nothing here is a Convex function, so nothing here needs codegen.
import { ConvexError } from "convex/values";
import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

// Types flow from the schema — never re-declared (AGENTS.md SSOT map).
export type Roadmap = Doc<"roadmaps">;
export type Milestone = Roadmap["milestones"][number];
export type Topic = Milestone["topics"][number];

// Why caps at all: a roadmap is ONE document, and Convex's document limit is
// 1 MiB. These numbers are what keep the nested shape (D1) safe to keep.
//
//   worst case = 20 milestones x 100 (title)
//              + 80 topics x (100 title + 1000 desc + 6 links x (100 label + 300 url))
//              = 2,000 + 80 x 3,500 = ~282 KB  — 28% of the limit.
//
// Today's biggest real roadmap is ~6 KB. If a roadmap ever needs more than
// this, that is the signal to promote `topics` to its own table keyed by
// (roadmapSlug, topicId) — not to raise the numbers.
export const MAX_ROADMAPS = 40;
export const MAX_MILESTONES = 20;
export const MAX_TOPICS_PER_ROADMAP = 80;
export const MAX_LINKS_PER_TOPIC = 6;

export const TEXT = {
  title: 100,
  tagline: 160,
  description: 1000,
  desc: 1000,
  label: 100,
  url: 300,
};

/** Required user text: trimmed, non-empty, bounded. `field` is the human label. */
export function text(value: string, max: number, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ConvexError({ code: "BAD_INPUT", message: `${field} is required.` });
  }
  if (trimmed.length > max) {
    throw new ConvexError({
      code: "BAD_INPUT",
      message: `${field} must be ${max} characters or fewer.`,
    });
  }
  return trimmed;
}

/** Same, but "" is a legitimate value (an unset tagline, a cleared group). */
export function optionalText(value: string, max: number, field: string): string {
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw new ConvexError({
      code: "BAD_INPUT",
      message: `${field} must be ${max} characters or fewer.`,
    });
  }
  return trimmed;
}

/**
 * A link target we are willing to render. The scheme allow-list is the point:
 * these urls end up in an `<a href>`, so `javascript:` and `data:` must never
 * survive the trust boundary, and a bare word is a typo, not a link.
 */
export function httpUrl(value: string): string {
  const trimmed = value.trim();
  if (!/^https?:\/\/\S/.test(trimmed)) {
    throw new ConvexError({
      code: "BAD_INPUT",
      message: "Links need an http:// or https:// address.",
    });
  }
  if (trimmed.length > TEXT.url) {
    throw new ConvexError({
      code: "BAD_INPUT",
      message: `URL must be ${TEXT.url} characters or fewer.`,
    });
  }
  return trimmed;
}

/** The one indexed read every content mutation starts from. */
export async function loadRoadmap(
  ctx: QueryCtx | MutationCtx,
  slug: string,
): Promise<Roadmap> {
  const doc = await ctx.db
    .query("roadmaps")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique();
  if (!doc) {
    throw new ConvexError({ code: "NOT_FOUND", message: "That roadmap doesn't exist." });
  }
  return doc;
}

/** Where a topic sits: which milestone, which position. Throws if it is gone. */
export function findTopic(doc: Roadmap, topicId: string): { m: number; t: number } {
  for (let m = 0; m < doc.milestones.length; m++) {
    const t = doc.milestones[m].topics.findIndex((topic) => topic.id === topicId);
    if (t !== -1) return { m, t };
  }
  throw new ConvexError({ code: "NOT_FOUND", message: "That topic doesn't exist." });
}

/**
 * Swap an item with its neighbour. Pure and clamped: a move off either end is a
 * no-op copy, not an error — the UI leaves both buttons enabled and this is the
 * cheaper half of that bargain (D8: two buttons, no drag-and-drop).
 */
export function moveInArray<T>(items: T[], index: number, dir: "up" | "down"): T[] {
  const to = dir === "up" ? index - 1 : index + 1;
  const next = [...items];
  if (to < 0 || to >= next.length) return next;
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/**
 * Where an index is allowed to land. The clamp is the trust boundary: `toIndex`
 * arrives from a drag in a browser, so a float, a NaN or a number past the end
 * has to mean "the end", never a hole in the array.
 */
export function clampIndex(index: number, length: number): number {
  if (!Number.isFinite(index)) return length;
  return Math.max(0, Math.min(Math.trunc(index), length));
}

/**
 * Move an item to an absolute position — what a drop does, where `moveInArray`
 * is what a Move-up button does. Pure, and the clamp above makes every index
 * safe, so a drop can never fail: it lands at the nearest legal spot.
 */
export function placeInArray<T>(items: T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(clampIndex(to, next.length), 0, item);
  return next;
}

/**
 * What a list row needs and nothing else. The public index page and the admin
 * list both render from this — 40 full documents is a payload nobody asked for.
 */
export function summarize(doc: Roadmap) {
  return {
    slug: doc.slug,
    title: doc.title,
    tagline: doc.tagline,
    group: doc.group,
    order: doc.order,
    milestoneCount: doc.milestones.length,
    topicCount: doc.milestones.reduce((n, m) => n + m.topics.length, 0),
  };
}
