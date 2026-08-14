// Milestones are the board's spine. They live inside their roadmap document, so
// every mutation here is: load the doc, rebuild the `milestones` array, one
// patch. Deltas, never a whole-document save (D9) — that is what lets Convex's
// OCC protect two people editing different parts of the same board.
import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireAdmin } from "../_shared/admin";
import {
  MAX_MILESTONES,
  TEXT,
  loadRoadmap,
  moveInArray,
  placeInArray,
  text,
} from "../_shared/content";
import { uniqueId } from "../_shared/ids";

const NOT_FOUND = new ConvexError({
  code: "NOT_FOUND",
  message: "That milestone doesn't exist.",
});

export const add = mutation({
  args: { slug: v.string(), title: v.string() },
  handler: async (ctx, { slug, title }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    if (doc.milestones.length >= MAX_MILESTONES) {
      throw new ConvexError({
        code: "LIMIT",
        message: `A roadmap can have ${MAX_MILESTONES} milestones.`,
      });
    }
    const clean = text(title, TEXT.title, "Title");
    const id = uniqueId(clean, doc.milestones.map((m) => m.id));
    await ctx.db.patch(doc._id, {
      milestones: [...doc.milestones, { id, title: clean, topics: [] }],
    });
    return id;
  },
});

// Title only. The `id` is what the ordering and the topic tree hang off, and it
// is not worth a rename affordance — see the topic rule in admin/topics.ts.
export const update = mutation({
  args: { slug: v.string(), milestoneId: v.string(), title: v.string() },
  handler: async (ctx, { slug, milestoneId, title }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const at = doc.milestones.findIndex((m) => m.id === milestoneId);
    if (at === -1) throw NOT_FOUND;
    const milestones = [...doc.milestones];
    milestones[at] = { ...milestones[at], title: text(title, TEXT.title, "Title") };
    await ctx.db.patch(doc._id, { milestones });
  },
});

export const remove = mutation({
  args: { slug: v.string(), milestoneId: v.string() },
  handler: async (ctx, { slug, milestoneId }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const milestones = doc.milestones.filter((m) => m.id !== milestoneId);
    if (milestones.length === doc.milestones.length) throw NOT_FOUND;
    // ponytail: its topics go with it, and their progress rows stay behind —
    // same ceiling and same upgrade path as admin/roadmaps.ts → remove.
    await ctx.db.patch(doc._id, { milestones });
  },
});

// What a DROP sends: an absolute position, because a drag knows where it landed
// and not how many steps that was. `move` below stays for the buttons — the
// keyboard path can't drag, and clamped up/down is the whole of what it needs.
export const place = mutation({
  args: { slug: v.string(), milestoneId: v.string(), toIndex: v.number() },
  handler: async (ctx, { slug, milestoneId, toIndex }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const at = doc.milestones.findIndex((m) => m.id === milestoneId);
    if (at === -1) throw NOT_FOUND;
    await ctx.db.patch(doc._id, { milestones: placeInArray(doc.milestones, at, toIndex) });
  },
});

export const move = mutation({
  args: {
    slug: v.string(),
    milestoneId: v.string(),
    direction: v.union(v.literal("up"), v.literal("down")),
  },
  handler: async (ctx, { slug, milestoneId, direction }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const at = doc.milestones.findIndex((m) => m.id === milestoneId);
    if (at === -1) throw NOT_FOUND;
    await ctx.db.patch(doc._id, { milestones: moveInArray(doc.milestones, at, direction) });
  },
});
