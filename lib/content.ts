// The frontend's view of roadmap content. Every type here is DERIVED — from
// `Doc<"roadmaps">` for the document shape, from the query's own return type for
// the list-card shape — so `convex/schema.ts` stays the single source of truth
// and nothing in `components/` ever hand-writes a content interface.
//
// Pure TS on purpose: no JSX, no "use client", no node builtins, so a Convex
// module could import it too if the sort order ever needs to run server-side.
import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";

export type RoadmapDoc = Doc<"roadmaps">;
export type Milestone = RoadmapDoc["milestones"][number];
export type Topic = Milestone["topics"][number];
export type Link = NonNullable<Topic["links"]>[number];
export type LinkType = NonNullable<Link["type"]>;

// What the index page, /me and the admin list render a row from. Derived from
// the query rather than re-typed, so `summarize()` in convex/_shared/content.ts
// can add a field without this drifting: `{ slug, title, tagline, group?,
// order, milestoneCount, topicCount }`.
export type RoadmapCard = FunctionReturnType<typeof api.roadmaps.list>[number];

/** Every markable topic on a board, in board order. */
export function topicsOf(roadmap: Pick<RoadmapDoc, "milestones">): Topic[] {
  return roadmap.milestones.flatMap((m) => m.topics);
}

// roadmap.sh's resource vocabulary, in roadmap.sh's display order — official
// docs first, someone's podcast last. Exhaustive BY CONSTRUCTION: add a literal
// to LINK_TYPE in convex/schema.ts and this object stops typechecking until the
// new kind is listed here, so the picker can never fall behind the schema.
const ALL: Record<LinkType, true> = {
  official: true,
  opensource: true,
  article: true,
  video: true,
  feed: true,
  course: true,
  book: true,
  podcast: true,
  roadmap: true,
};

/** Display/sort order. Untyped links sort after every typed one. */
export const LINK_SORT = Object.keys(ALL) as LinkType[];

/** The admin picker's options — the same list, named for its other job. */
export const LINK_TYPES: readonly LinkType[] = LINK_SORT;

/**
 * LINK_SORT order, untyped last, stable inside a bucket (Array#sort is stable),
 * and non-mutating — the array it is handed comes straight off a Convex doc.
 */
export function sortLinks(links: Link[]): Link[] {
  const rank = (l: Link) => (l.type ? LINK_SORT.indexOf(l.type) : LINK_SORT.length);
  return [...links].sort((a, b) => rank(a) - rank(b));
}
