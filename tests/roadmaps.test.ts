// The public read path — the only place in this app where "an unauthenticated
// caller succeeds" is the thing being proven. Everything else asserts the
// opposite, so read the expectations here carefully: `roadmaps.list` and
// `roadmaps.getBySlug` MUST answer a stranger, and `progress.list` still must
// not. Publishing content did not open the private door.
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { MAX_ROADMAPS } from "../convex/_shared/content";
import { setup, seedRoadmap, signUp } from "./harness";

const milestones = [
  {
    id: "how-the-web-works",
    title: "How the web works",
    topics: [{ id: "http", title: "HTTP & HTTPS", desc: "Requests and responses." }],
  },
];

test("an anonymous caller can read a published roadmap", async () => {
  const t = setup();
  await seedRoadmap(t, { slug: "frontend", title: "Frontend Developer", milestones });

  const list = await t.query(api.roadmaps.list, {});
  expect(list.map((r) => r.slug)).toEqual(["frontend"]);

  const board = await t.query(api.roadmaps.getBySlug, { slug: "frontend" });
  expect(board?.title).toBe("Frontend Developer");
  expect(board?.milestones[0].topics[0].id).toBe("http"); // the whole board, in one read
});

test("a draft is invisible to the public path", async () => {
  const t = setup();
  await seedRoadmap(t, { slug: "published", order: 0 });
  await seedRoadmap(t, { slug: "draft", order: 1, published: false });

  expect((await t.query(api.roadmaps.list, {})).map((r) => r.slug)).toEqual(["published"]);
  // Null, not a 403: a draft must not be distinguishable from a typo.
  expect(await t.query(api.roadmaps.getBySlug, { slug: "draft" })).toBeNull();
  expect(await t.query(api.roadmaps.getBySlug, { slug: "no-such-thing" })).toBeNull();
});

test("reading roadmaps did not open the private door", async () => {
  const t = setup();
  await seedRoadmap(t, { slug: "frontend", milestones });
  await t.query(api.roadmaps.list, {}); // fine

  await expect(t.query(api.progress.list, {})).rejects.toThrow("Not authenticated");
  // And a signed-in learner still only sees their own marks (tests/progress.ts).
  const alice = await signUp(t, "alice@example.com");
  expect(await alice.query(api.progress.list, {})).toHaveLength(0);
});

test("the list is ordered, summary-only and bounded", async () => {
  const t = setup();
  await seedRoadmap(t, { slug: "third", order: 2 });
  await seedRoadmap(t, { slug: "first", order: 0, milestones });
  await seedRoadmap(t, { slug: "second", order: 1 });

  const list = await t.query(api.roadmaps.list, {});
  expect(list.map((r) => r.slug)).toEqual(["first", "second", "third"]);
  // Summaries: 40 whole documents is a payload nobody renders.
  expect(list[0]).not.toHaveProperty("milestones");
  expect(list[0]).toMatchObject({ milestoneCount: 1, topicCount: 1 });

  for (let i = 0; i < MAX_ROADMAPS; i++) {
    await seedRoadmap(t, { slug: `filler-${i}`, order: 10 + i });
  }
  expect(await t.query(api.roadmaps.list, {})).toHaveLength(MAX_ROADMAPS);
});
