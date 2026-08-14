// Roadmap-level CRUD for /admin. Every handler's first line is `requireAdmin`,
// no exceptions — there is no route gate in front of these (auth tokens live in
// localStorage, so no middleware can read them), which makes this file the gate.
import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { LAYOUT } from "../schema";
import { requireAdmin } from "../_shared/admin";
import {
  MAX_ROADMAPS,
  TEXT,
  findTopic,
  loadRoadmap,
  optionalText,
  summarize,
  text,
} from "../_shared/content";
import { clampPoint, seedPositions } from "../_shared/layout";
import { uniqueId } from "../_shared/ids";

// Like roadmaps.list, but drafts included and each row says which it is.
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const docs = await ctx.db.query("roadmaps").withIndex("by_order").take(MAX_ROADMAPS);
    return docs.map((doc) => ({ ...summarize(doc), published: doc.published }));
  },
});

// The whole document, drafts included — this is the editor's only read.
export const get = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireAdmin(ctx);
    return await ctx.db
      .query("roadmaps")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
  },
});

// The slug is minted here, once, and never again — `uniqueId` against the
// existing slugs is what stops two roadmaps colliding (Convex indexes are not
// unique constraints). New roadmaps start as drafts: nothing reaches the public
// site until someone says so.
export const create = mutation({
  args: { title: v.string(), group: v.optional(v.string()) },
  handler: async (ctx, { title, group }) => {
    await requireAdmin(ctx);
    const clean = text(title, TEXT.title, "Title");
    const existing = await ctx.db.query("roadmaps").withIndex("by_order").take(MAX_ROADMAPS);
    if (existing.length >= MAX_ROADMAPS) {
      throw new ConvexError({
        code: "LIMIT",
        message: `You can only have ${MAX_ROADMAPS} roadmaps.`,
      });
    }
    const slug = uniqueId(clean, existing.map((r) => r.slug));
    const cleanGroup = group === undefined ? "" : optionalText(group, TEXT.title, "Group");
    await ctx.db.insert("roadmaps", {
      slug,
      title: clean,
      tagline: "",
      description: "",
      group: cleanGroup || undefined,
      order: (existing.at(-1)?.order ?? 0) + 1,
      published: false,
      milestones: [],
    });
    return slug;
  },
});

// Metadata only, and only the fields the caller actually sent. There is NO
// `slug` argument and there never will be: progress rows key on the slug
// string, so renaming one would silently void every learner's marks on that
// board (D6). Immutability by omission is the enforcement.
export const update = mutation({
  args: {
    slug: v.string(),
    title: v.optional(v.string()),
    tagline: v.optional(v.string()),
    description: v.optional(v.string()),
    group: v.optional(v.string()),
  },
  handler: async (ctx, { slug, title, tagline, description, group }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const patch: Partial<typeof doc> = {};
    if (title !== undefined) patch.title = text(title, TEXT.title, "Title");
    if (tagline !== undefined) patch.tagline = optionalText(tagline, TEXT.tagline, "Tagline");
    if (description !== undefined) {
      patch.description = optionalText(description, TEXT.description, "Description");
    }
    // "" means "no group", and an absent field is how the index page reads that.
    if (group !== undefined) {
      patch.group = optionalText(group, TEXT.title, "Group") || undefined;
    }
    await ctx.db.patch(doc._id, patch);
  },
});

export const setPublished = mutation({
  args: { slug: v.string(), published: v.boolean() },
  handler: async (ctx, { slug, published }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    await ctx.db.patch(doc._id, { published });
  },
});

// Which renderer the board uses. Switching to "free" SEEDS every node with the
// coordinates the automatic layout was already drawing it at, so the board
// doesn't move the moment it becomes movable — and after that no node is
// positioned by a rule, so dragging one can't shift another.
//
// Switching back to "auto" keeps the coordinates. They cost nothing while the
// spine renderer ignores them, and throwing away someone's hand placement
// because they wanted a look at the other layout would be its own bug.
export const setLayout = mutation({
  args: { slug: v.string(), layout: LAYOUT },
  handler: async (ctx, { slug, layout }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    await ctx.db.patch(doc._id, {
      layout,
      ...(layout === "free" && { milestones: seedPositions(doc.milestones) }),
    });
  },
});

// One node, one drop. The coordinates are clamped and snapped server-side
// (convex/_shared/layout.ts): a pointer can report anything, and a NaN in a
// document is a board that renders nowhere.
export const setPosition = mutation({
  args: {
    slug: v.string(),
    kind: v.union(v.literal("milestone"), v.literal("topic")),
    id: v.string(),
    x: v.number(),
    y: v.number(),
  },
  handler: async (ctx, { slug, kind, id, x, y }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const at = clampPoint(x, y);

    if (kind === "milestone") {
      const m = doc.milestones.findIndex((milestone) => milestone.id === id);
      if (m === -1) {
        throw new ConvexError({ code: "NOT_FOUND", message: "That milestone doesn't exist." });
      }
      const milestones = [...doc.milestones];
      milestones[m] = { ...milestones[m], ...at };
      await ctx.db.patch(doc._id, { milestones });
      return;
    }

    const { m, t } = findTopic(doc, id);
    const topics = [...doc.milestones[m].topics];
    topics[t] = { ...topics[t], ...at };
    const milestones = [...doc.milestones];
    milestones[m] = { ...milestones[m], topics };
    await ctx.db.patch(doc._id, { milestones });
  },
});

// Curated order on the index page. One swap, two patches — `order` is a plain
// number and the list is capped at 40, so there is nothing cleverer to do.
export const move = mutation({
  args: { slug: v.string(), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, { slug, direction }) => {
    await requireAdmin(ctx);
    const docs = await ctx.db.query("roadmaps").withIndex("by_order").take(MAX_ROADMAPS);
    const at = docs.findIndex((d) => d.slug === slug);
    if (at === -1) {
      throw new ConvexError({ code: "NOT_FOUND", message: "That roadmap doesn't exist." });
    }
    const to = direction === "up" ? at - 1 : at + 1;
    if (to < 0 || to >= docs.length) return;
    await ctx.db.patch(docs[at]._id, { order: docs[to].order });
    await ctx.db.patch(docs[to]._id, { order: docs[at].order });
  },
});

// Typing the title is the confirmation. It is a whole board and its topics.
export const remove = mutation({
  args: { slug: v.string(), confirmTitle: v.string() },
  handler: async (ctx, { slug, confirmTitle }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    if (confirmTitle.trim() !== doc.title) {
      throw new ConvexError({
        code: "BAD_INPUT",
        message: "Type the roadmap's title to delete it.",
      });
    }
    // ponytail: this leaves every learner's progress rows for `slug` behind.
    // Ceiling: they are inert (nothing renders a mark whose topic is gone) and
    // already bounded by MAX_MARKS_PER_ROADMAP per user — but they never go
    // away. Deleting them here is an unbounded write across every user in one
    // transaction, which is worse. Upgrade path: add a `by_roadmap` index to
    // `progress` and sweep it from a paginated scheduled function.
    await ctx.db.delete(doc._id);
  },
});
