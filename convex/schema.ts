import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// What a signed-in learner can say about one roadmap topic. "Untouched" is the
// ABSENCE of a row, not a fourth literal — clearing a mark deletes it, so the
// table only ever holds decisions the user actually made.
export const STATUS = v.union(
  v.literal("done"),
  v.literal("learning"),
  v.literal("skipped"),
);

// Resource kinds, copied verbatim from roadmap.sh's official vocabulary so an
// imported link never needs a translation table. OPTIONAL on purpose: the
// seeded links carry no type, and guessing one for every MDN page would be
// storing an opinion we don't have. No type => no badge.
export const LINK_TYPE = v.union(
  v.literal("official"),
  v.literal("opensource"),
  v.literal("article"),
  v.literal("course"),
  v.literal("video"),
  v.literal("podcast"),
  v.literal("book"),
  v.literal("feed"),
  v.literal("roadmap"),
);

// How much of a claim a topic makes on the learner. roadmap.sh carries the same
// idea in its legend (personal recommendation / alternative option / order not
// strict); we name it on the topic itself so the board can show it and an admin
// can set it. OPTIONAL: an untagged topic simply makes no claim.
export const TAG = v.union(
  v.literal("required"),
  v.literal("recommended"),
  v.literal("alternative"),
  v.literal("optional"),
);

const link = v.object({
  type: v.optional(LINK_TYPE),
  label: v.string(),
  url: v.string(),
});

// Where a node sits when a human placed it: canvas pixels, top-left origin, in
// the fixed design space of convex/_shared/layout.ts. OPTIONAL on both node
// kinds — an unplaced node falls back to the automatic position, so a board can
// be half hand-placed without a hole in it, and a board that has never been
// touched stores nothing at all.
const placement = {
  x: v.optional(v.number()),
  y: v.optional(v.number()),
};

// `id` is the load-bearing key: progress rows point at it by string, so it is
// generated once from the title and never changes again. The title is free to
// change (that's the lesson from roadmap.sh's `slug@nodeId` filenames).
const topic = v.object({
  id: v.string(),
  title: v.string(),
  desc: v.string(),
  tag: v.optional(TAG),
  links: v.optional(v.array(link)),
  ...placement,
});

const milestone = v.object({
  id: v.string(),
  title: v.string(),
  topics: v.array(topic),
  ...placement,
});

// Which renderer the board uses. "auto" is the alternating spine the template
// ships with — order in, diagram out, nothing to maintain. "free" is
// roadmap.sh's editor: every node keeps the x/y a human dragged it to.
// OPTIONAL because absent means "auto", so no existing document needs a write.
export const LAYOUT = v.union(v.literal("auto"), v.literal("free"));

export default defineSchema({
  ...authTables,

  // One document per roadmap, milestones and topics nested inside it. Measured:
  // the biggest roadmap here is 6 KB, and the caps in convex/_shared/content.ts
  // bound the worst case at ~290 KB — under a third of Convex's 1 MiB document
  // limit. One indexed read renders a whole board; reordering is an array
  // splice instead of an `order` rewrite across N rows.
  //
  // `slug` is permanent: progress rows key on it by string (see below), and
  // renaming it would void every learner's marks. No mutation accepts a slug
  // argument for update.
  roadmaps: defineTable({
    slug: v.string(),
    title: v.string(),
    tagline: v.string(),
    description: v.string(),
    group: v.optional(v.string()), // index-page section heading; unset = "Roadmaps"
    order: v.number(),
    published: v.boolean(),
    layout: v.optional(LAYOUT),
    milestones: v.array(milestone),
  })
    // by_slug: the board read and every admin write (uniqueness is enforced on
    // create — Convex indexes are not unique constraints, so `.unique()` here
    // throwing is the alarm, not the guard).
    .index("by_slug", ["slug"])
    // by_published_order: the public index page, in curated order.
    .index("by_published_order", ["published", "order"])
    // by_order: the admin list, which must also see drafts.
    .index("by_order", ["order"]),

  // One row per (user, roadmap, topic). Content now lives in `roadmaps` above,
  // but these two columns stay STRINGS — the roadmap slug and the topic id —
  // not v.id("roadmaps"). That is what makes the content move a zero-row
  // migration: every mark written before the move still points at the same
  // slug and the same topic id afterwards, so nothing was read, rewritten or
  // deleted to get here.
  //
  // One index, three prefixes: (userId) for the whole dashboard, (userId,
  // roadmap) for one board, (userId, roadmap, nodeId) for the upsert lookup.
  progress: defineTable({
    userId: v.id("users"),
    roadmap: v.string(),
    nodeId: v.string(),
    status: STATUS,
  }).index("by_user_node", ["userId", "roadmap", "nodeId"]),

  // Fixed-window counters for convex/_shared/rateLimit.ts — one row per key
  // (`credentials:<email>`, …), reset in place when the window rolls over. In
  // the DB so the budget is global, not per serverless instance.
  // `expiresAt` (not a start + a length) is the whole window: it says when the
  // count dies, which is both the retry-after the caller reports and the only
  // thing the reaper needs — hence by_expiry, so rows keyed by an address a
  // stranger chose can be swept instead of accumulating forever.
  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    expiresAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_expiry", ["expiresAt"]),
});
