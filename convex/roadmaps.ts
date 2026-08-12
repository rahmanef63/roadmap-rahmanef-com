// The public read path — and the ONLY unauthenticated functions in the app.
// Everything else here starts with requireUser (convex/progress.ts) or
// requireAdmin (convex/admin/*). These two deliberately do not: a signed-out
// visitor must be able to read a board, and app/roadmaps/[slug]/page.tsx
// fetches them at build time with no token at all.
//
// The line they must never cross: drafts are invisible here. Publishing content
// did not open the private door — tests/roadmaps.test.ts asserts an anonymous
// caller still cannot read `progress`.
import { v } from "convex/values";
import { query } from "./_generated/server";
import { MAX_ROADMAPS, summarize } from "./_shared/content";

// The index page. Summaries only — no `milestones`, because 40 whole documents
// is a payload nobody renders.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db
      .query("roadmaps")
      .withIndex("by_published_order", (q) => q.eq("published", true))
      .take(MAX_ROADMAPS);
    return docs.map(summarize);
  },
});

// One whole board, in one indexed read. `null` for both "no such slug" and
// "not published yet" — a draft must not be distinguishable from a typo.
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const doc = await ctx.db
      .query("roadmaps")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();
    return doc?.published ? doc : null;
  },
});
