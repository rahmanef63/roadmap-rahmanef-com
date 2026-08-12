// One-time content import: the roadmaps that used to live in git become rows.
// Deleted (with lib/roadmaps/) once production has been seeded — keeping both is
// a second source of truth that goes stale the first time someone edits a topic
// in /admin.
//
//   bunx convex run seed:importRoadmaps '{}'          # dev
//   bunx convex run seed:importRoadmaps '{}' --prod   # production
import { internalMutation } from "./_generated/server";
// RELATIVE, not "@/lib/roadmaps": convex/tsconfig.json declares no baseUrl or
// paths, so the alias fails twice — in esbuild when `convex deploy` bundles, and
// in the `tsc -p convex/tsconfig.json` it runs first.
import { ROADMAPS } from "../lib/roadmaps";

// internalMutation, not mutation: it is absent from the public `api` surface, so
// no client can reach it at all. Strictly better than an admin-gated mutation
// that is one requireAdmin bug away from overwriting every board.
export const importRoadmaps = internalMutation({
  args: {},
  handler: async (ctx) => {
    let inserted = 0;
    let updated = 0;

    for (const [order, roadmap] of ROADMAPS.entries()) {
      // `slug` and every topic `id` are copied VERBATIM. That is the whole
      // migration story: progress.roadmap already holds these slugs and
      // progress.nodeId already holds these ids, so existing marks light up the
      // moment the boards start reading Convex. No progress row is touched.
      const doc = {
        slug: roadmap.slug,
        title: roadmap.title,
        tagline: roadmap.tagline,
        description: roadmap.description,
        order,
        published: true, // the live site must not go dark
        milestones: roadmap.milestones.map((m) => ({
          id: m.id,
          title: m.title,
          topics: m.topics.map((t) => ({
            id: t.id,
            title: t.title,
            desc: t.desc,
            // No `type` — the seeded links have none, and guessing one for
            // every MDN page would be storing an opinion we don't have.
            links: t.links?.map((l) => ({ label: l.label, url: l.url })),
          })),
        })),
      };

      // Keyed on slug, so this is the content-sync command and not a one-shot.
      const existing = await ctx.db
        .query("roadmaps")
        .withIndex("by_slug", (q) => q.eq("slug", roadmap.slug))
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, doc);
        updated++;
      } else {
        await ctx.db.insert("roadmaps", doc);
        inserted++;
      }
    }

    console.log(`[seed] roadmaps inserted=${inserted} updated=${updated}`);
    return { inserted, updated };
  },
});
