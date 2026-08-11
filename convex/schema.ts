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

export default defineSchema({
  ...authTables,
  // One row per (user, roadmap, topic). The roadmap CONTENT is not here — it's
  // static and lives in `lib/roadmaps/` (git is its source of truth, same as
  // roadmap.sh). This table stores only per-user state, keyed by the string ids
  // from that content.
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
