import { v, ConvexError } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUser } from "./_shared/auth";
import { STATUS } from "./schema";

// Per-user roadmap progress. Every row belongs to exactly one user; reads use
// the by_user_node index (never a scan) and every write re-derives the userId
// from the caller's token instead of trusting an argument.

// A user can only mark topics that exist, and the biggest roadmap here is far
// under this. It exists so one scripted client can't grow a user's row set
// without bound.
export const MAX_MARKS_PER_ROADMAP = 500;

// ponytail: shape check, not an existence check — the roadmap/topic ids live in
// the frontend content (lib/roadmaps/). An id that matches this but names no
// real topic is inert: nothing renders it, and the cap above bounds it. Import
// the id set here if that ever stops being true.
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;

function checkIds(roadmap: string, nodeId: string) {
  if (!ID.test(roadmap) || !ID.test(nodeId)) {
    throw new ConvexError({ code: "BAD_INPUT", message: "Unknown roadmap topic." });
  }
}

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
    checkIds(roadmap, nodeId);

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
    checkIds(roadmap, "x");
    const marks = await ctx.db
      .query("progress")
      .withIndex("by_user_node", (q) => q.eq("userId", userId).eq("roadmap", roadmap))
      .take(MAX_MARKS_PER_ROADMAP);
    await Promise.all(marks.map((m) => ctx.db.delete(m._id)));
  },
});
