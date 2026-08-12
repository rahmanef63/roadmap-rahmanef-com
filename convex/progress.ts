import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./_shared/auth";
import { assertId } from "./_shared/ids";
import { STATUS } from "./schema";

// Per-user roadmap progress. Every row belongs to exactly one user; reads use
// the by_user_node index (never a scan) and every write re-derives the userId
// from the caller's token instead of trusting an argument.

// A user can only mark topics that exist, and the biggest roadmap here is far
// under this. It exists so one scripted client can't grow a user's row set
// without bound.
export const MAX_MARKS_PER_ROADMAP = 500;

// ponytail: still a shape check (assertId, convex/_shared/ids.ts), not an
// existence check — even now that the topics live in the `roadmaps` table.
// Verifying would mean loading the roadmap document on every mark, and seeding
// content in every progress test, to prevent rows that nothing renders and that
// MAX_MARKS_PER_ROADMAP already bounds. Ceiling: deleting a topic in /admin
// leaves that topic's marks behind, invisible and inert. Upgrade path: load the
// doc in `set` and check the id against its topics, and sweep on delete in
// convex/admin/topics.ts.

// Every mark the caller owns — for one roadmap (the board) or all of them (the
// dashboard). Bounded either way.
export const list = query({
  args: { roadmap: v.optional(v.string()) },
  handler: async (ctx, { roadmap }) => {
    const userId = await requireUser(ctx);
    return ctx.db
      .query("progress")
      .withIndex("by_user_node", (q) =>
        roadmap === undefined
          ? q.eq("userId", userId)
          : q.eq("userId", userId).eq("roadmap", roadmap),
      )
      .take(MAX_MARKS_PER_ROADMAP * 8);
  },
});

// Upsert one topic's status. "none" clears it — deleting the row rather than
// storing an "untouched" state that would mean the same thing twice.
export const set = mutation({
  args: {
    roadmap: v.string(),
    nodeId: v.string(),
    status: v.union(STATUS, v.literal("none")),
  },
  handler: async (ctx, { roadmap, nodeId, status }) => {
    const userId = await requireUser(ctx);
    assertId(roadmap, nodeId);

    const existing = await ctx.db
      .query("progress")
      .withIndex("by_user_node", (q) =>
        q.eq("userId", userId).eq("roadmap", roadmap).eq("nodeId", nodeId),
      )
      .unique();

    if (status === "none") {
      if (existing) await ctx.db.delete(existing._id);
      return;
    }
    if (existing) {
      await ctx.db.patch(existing._id, { status });
      return;
    }

    const marks = await ctx.db
      .query("progress")
      .withIndex("by_user_node", (q) => q.eq("userId", userId).eq("roadmap", roadmap))
      .take(MAX_MARKS_PER_ROADMAP);
    if (marks.length >= MAX_MARKS_PER_ROADMAP) {
      throw new ConvexError({
        code: "LIMIT",
        message: `You can only mark ${MAX_MARKS_PER_ROADMAP} topics per roadmap.`,
      });
    }
    await ctx.db.insert("progress", { userId, roadmap, nodeId, status });
  },
});

// Start a roadmap over. One indexed read + one delete per row the user owns.
export const reset = mutation({
  args: { roadmap: v.string() },
  handler: async (ctx, { roadmap }) => {
    const userId = await requireUser(ctx);
    assertId(roadmap);
    const marks = await ctx.db
      .query("progress")
      .withIndex("by_user_node", (q) => q.eq("userId", userId).eq("roadmap", roadmap))
      .take(MAX_MARKS_PER_ROADMAP);
    await Promise.all(marks.map((m) => ctx.db.delete(m._id)));
  },
});
