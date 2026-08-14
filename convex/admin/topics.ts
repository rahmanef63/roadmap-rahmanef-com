// Topics and their links. Same delta discipline as admin/milestones.ts: load,
// splice, one patch.
//
// The rule this file exists to enforce: a topic's `id` is permanent. Every
// learner's progress row points at it by string (convex/schema.ts), so `update`
// takes a title and a desc and NOTHING else, and moving a topic anywhere is
// `place` — which carries the id across — rather than delete and re-add, which
// would throw the marks away.
import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { LINK_TYPE, TAG } from "../schema";
import { requireAdmin } from "../_shared/admin";
import {
  MAX_LINKS_PER_TOPIC,
  MAX_TOPICS_PER_ROADMAP,
  TEXT,
  clampIndex,
  findTopic,
  httpUrl,
  loadRoadmap,
  moveInArray,
  optionalText,
  placeInArray,
  text,
  type Milestone,
  type Roadmap,
  type Topic,
} from "../_shared/content";
import { uniqueId } from "../_shared/ids";

const NO_MILESTONE = new ConvexError({
  code: "NOT_FOUND",
  message: "That milestone doesn't exist.",
});

/** One milestone's topic list, swapped out. The rest of the document is untouched. */
function replaceTopics(doc: Roadmap, m: number, topics: Topic[]): Milestone[] {
  const milestones = [...doc.milestones];
  milestones[m] = { ...milestones[m], topics };
  return milestones;
}

const milestoneAt = (doc: Roadmap, milestoneId: string) => {
  const m = doc.milestones.findIndex((x) => x.id === milestoneId);
  if (m === -1) throw NO_MILESTONE;
  return m;
};

export const add = mutation({
  args: { slug: v.string(), milestoneId: v.string(), title: v.string() },
  handler: async (ctx, { slug, milestoneId, title }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const m = milestoneAt(doc, milestoneId);
    // The cap is per ROADMAP, not per milestone — the document size it protects
    // doesn't care how the topics are distributed.
    const all = doc.milestones.flatMap((x) => x.topics);
    if (all.length >= MAX_TOPICS_PER_ROADMAP) {
      throw new ConvexError({
        code: "LIMIT",
        message: `A roadmap can have ${MAX_TOPICS_PER_ROADMAP} topics.`,
      });
    }
    const clean = text(title, TEXT.title, "Title");
    const id = uniqueId(clean, all.map((t) => t.id));
    const topics = [...doc.milestones[m].topics, { id, title: clean, desc: "" }];
    await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
    return id;
  },
});

// Title and description. There is no `id` argument — that omission IS D6.
export const update = mutation({
  args: {
    slug: v.string(),
    topicId: v.string(),
    title: v.optional(v.string()),
    desc: v.optional(v.string()),
    // "none" is how the UI CLEARS a tag — `undefined` already means "don't
    // touch this field", so it can't do double duty.
    tag: v.optional(v.union(TAG, v.literal("none"))),
  },
  handler: async (ctx, { slug, topicId, title, desc, tag }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const { m, t } = findTopic(doc, topicId);
    const topics = [...doc.milestones[m].topics];
    topics[t] = {
      ...topics[t],
      ...(title !== undefined && { title: text(title, TEXT.title, "Title") }),
      ...(desc !== undefined && { desc: optionalText(desc, TEXT.desc, "Description") }),
      ...(tag !== undefined && { tag: tag === "none" ? undefined : tag }),
    };
    await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
  },
});

export const remove = mutation({
  args: { slug: v.string(), topicId: v.string() },
  handler: async (ctx, { slug, topicId }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const { m } = findTopic(doc, topicId);
    const topics = doc.milestones[m].topics.filter((x) => x.id !== topicId);
    // ponytail: the marks on this topic stay behind — same ceiling and upgrade
    // path as admin/roadmaps.ts → remove.
    await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
  },
});

// One step, within its own milestone. Anywhere else is `place`, below.
export const move = mutation({
  args: {
    slug: v.string(),
    topicId: v.string(),
    direction: v.union(v.literal("up"), v.literal("down")),
  },
  handler: async (ctx, { slug, topicId, direction }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const { m, t } = findTopic(doc, topicId);
    const topics = moveInArray(doc.milestones[m].topics, t, direction);
    await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
  },
});

// Put a topic somewhere — a milestone, and optionally a position inside it —
// WITH ITS ID, so every learner who marked it keeps that mark. This is the
// affordance that makes "delete and re-add" never the right answer, and it is
// what a drop sends: dragging knows the target, not the number of steps.
// No `toIndex` means "append", which is what the Move-to-milestone picker does.
export const place = mutation({
  args: {
    slug: v.string(),
    topicId: v.string(),
    toMilestoneId: v.string(),
    toIndex: v.optional(v.number()),
  },
  handler: async (ctx, { slug, topicId, toMilestoneId, toIndex }) => {
    await requireAdmin(ctx);
    const doc = await loadRoadmap(ctx, slug);
    const { m, t } = findTopic(doc, topicId);
    const to = milestoneAt(doc, toMilestoneId);

    // Same milestone: a reorder, and the index is read against the list the
    // topic has already been lifted out of (placeInArray does the lifting).
    if (to === m) {
      const current = doc.milestones[m].topics;
      const topics = placeInArray(current, t, toIndex ?? current.length);
      await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
      return;
    }

    const topic = doc.milestones[m].topics[t];
    const milestones = doc.milestones.map((milestone, i) => {
      if (i === m) {
        return { ...milestone, topics: milestone.topics.filter((x) => x.id !== topicId) };
      }
      if (i === to) {
        const topics = [...milestone.topics];
        topics.splice(clampIndex(toIndex ?? topics.length, topics.length), 0, topic);
        return { ...milestone, topics };
      }
      return milestone;
    });
    await ctx.db.patch(doc._id, { milestones });
  },
});

// Whole-list replace for ONE topic — the smallest delta a link table can send
// without needing per-row ids we would then have to mint and store.
export const setLinks = mutation({
  args: {
    slug: v.string(),
    topicId: v.string(),
    links: v.array(
      v.object({ type: v.optional(LINK_TYPE), label: v.string(), url: v.string() }),
    ),
  },
  handler: async (ctx, { slug, topicId, links }) => {
    await requireAdmin(ctx);
    if (links.length > MAX_LINKS_PER_TOPIC) {
      throw new ConvexError({
        code: "LIMIT",
        message: `A topic can have ${MAX_LINKS_PER_TOPIC} links.`,
      });
    }
    const clean = links.map((l) => ({
      ...(l.type !== undefined && { type: l.type }),
      label: text(l.label, TEXT.label, "Link label"),
      url: httpUrl(l.url),
    }));
    const doc = await loadRoadmap(ctx, slug);
    const { m, t } = findTopic(doc, topicId);
    const topics = [...doc.milestones[m].topics];
    topics[t] = { ...topics[t], links: clean };
    await ctx.db.patch(doc._id, { milestones: replaceTopics(doc, m, topics) });
  },
});
