// What the content mutations DO. The invariant that runs through the whole file
// and matters more than the CRUD itself: a slug and a topic id are minted once
// and can never be changed, because progress rows key on both by string. What
// the mutations refuse — every cap and every text rule — is roadmap-limits.
import { afterEach, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { CANVAS, NODE } from "../convex/_shared/layout";
import { asAdmin, errorCode, setup, signUp, type Caller, type Deployment } from "./harness";

// Every function under test lives here; the shorthand keeps the calls on one line.
const A = api.admin;

afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});

/** A deployment with one admin signed in. `t` is the anonymous public caller. */
async function start(): Promise<{ t: Deployment; a: Caller }> {
  const t = setup();
  return { t, a: await asAdmin(t) };
}

test("create slugifies, de-duplicates, and starts as an empty draft", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend Developer" });
  expect(slug).toBe("frontend-developer");
  expect(await a.query(A.roadmaps.get, { slug })).toMatchObject({
    title: "Frontend Developer",
    published: false,
    milestones: [],
  });

  // Convex indexes are not unique constraints — `uniqueId` is what stops two
  // boards colliding, and a collision would void one of their progress rows.
  const twin = await a.mutation(A.roadmaps.create, { title: "Frontend Developer" });
  expect(twin).toBe("frontend-developer-2");
});

test("a full metadata edit leaves the slug untouched", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  // There is no `slug` argument on `update` at all — that omission IS the rule.
  await a.mutation(A.roadmaps.update, {
    slug,
    title: "Backend",
    tagline: "  Servers, data, and the wires between them.  ",
    description: "The path into backend work.",
    group: "Career",
  });
  expect(await a.query(A.roadmaps.get, { slug })).toMatchObject({
    slug: "frontend",
    title: "Backend",
    tagline: "Servers, data, and the wires between them.", // stored trimmed
    group: "Career",
  });

  // "" is how the UI says "no group", and an absent field is how the index page reads it.
  await a.mutation(A.roadmaps.update, { slug, group: "" });
  expect((await a.query(A.roadmaps.get, { slug }))?.group).toBeUndefined();
});

test("publishing flips what the public path can see, both ways", async () => {
  const { t, a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  expect(await t.query(api.roadmaps.getBySlug, { slug })).toBeNull();

  await a.mutation(A.roadmaps.setPublished, { slug, published: true });
  expect(await t.query(api.roadmaps.getBySlug, { slug })).not.toBeNull();
  expect(await t.query(api.roadmaps.list, {})).toHaveLength(1);

  await a.mutation(A.roadmaps.setPublished, { slug, published: false });
  expect(await t.query(api.roadmaps.list, {})).toEqual([]);
});

test("milestones and topics add, rename, move and remove", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const html = await a.mutation(A.milestones.add, { slug, title: "HTML" });
  expect(web).toBe("how-the-web-works");

  const http = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "HTTP" });
  const dns = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "DNS" });
  await a.mutation(A.topics.move, { slug, topicId: dns, direction: "up" });
  await a.mutation(A.topics.update, { slug, topicId: http, title: "HTTP & HTTPS" });
  await a.mutation(A.milestones.update, { slug, milestoneId: html, title: "HTML & CSS" });
  await a.mutation(A.milestones.move, { slug, milestoneId: html, direction: "up" });

  const doc = await a.query(A.roadmaps.get, { slug });
  expect(doc?.milestones.map((m) => m.title)).toEqual(["HTML & CSS", "How the web works"]);
  expect(doc?.milestones[1].topics.map((x) => [x.id, x.title])).toEqual([
    ["dns", "DNS"],
    ["http", "HTTP & HTTPS"], // renamed; the id it was created with never moved
  ]);

  // A move off either end is a no-op, not an error (D8: two buttons, clamped).
  await a.mutation(A.milestones.move, { slug, milestoneId: html, direction: "up" });
  await a.mutation(A.topics.move, { slug, topicId: dns, direction: "up" });
  await a.mutation(A.topics.remove, { slug, topicId: dns });
  await a.mutation(A.milestones.remove, { slug, milestoneId: html });
  const after = await a.query(A.roadmaps.get, { slug });
  expect(after?.milestones.map((m) => m.id)).toEqual([web]);
  expect(after?.milestones[0].topics.map((x) => x.id)).toEqual([http]);
});

test("place moves a topic between milestones with its id intact", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const html = await a.mutation(A.milestones.add, { slug, title: "HTML" });
  const http = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "HTTP" });

  await a.mutation(A.topics.place, { slug, topicId: http, toMilestoneId: html });
  const doc = await a.query(A.roadmaps.get, { slug });
  expect(doc?.milestones[0].topics).toEqual([]);
  // Same id => every learner who marked it keeps that mark. This is why
  // "delete and re-add" is never the answer.
  expect(doc?.milestones[1].topics[0].id).toBe(http);
});

// What a DROP sends, as opposed to a Move button: an absolute index. Both ends
// of it matter — the position inside a milestone, and the position in the spine.
test("place drops a topic at an index, in its own milestone or another", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const html = await a.mutation(A.milestones.add, { slug, title: "HTML" });
  const ids: string[] = [];
  for (const title of ["HTTP", "DNS", "Browsers"]) {
    ids.push(await a.mutation(A.topics.add, { slug, milestoneId: web, title }));
  }

  // Last to first, inside its own milestone.
  await a.mutation(A.topics.place, { slug, topicId: ids[2], toMilestoneId: web, toIndex: 0 });
  const reordered = await a.query(A.roadmaps.get, { slug });
  expect(reordered?.milestones[0].topics.map((t) => t.id)).toEqual([ids[2], ids[0], ids[1]]);

  // Into the OTHER milestone, at the front of an empty list.
  await a.mutation(A.topics.place, { slug, topicId: ids[0], toMilestoneId: html, toIndex: 0 });
  // An index past the end lands at the end rather than failing — a drop can miss.
  await a.mutation(A.topics.place, { slug, topicId: ids[1], toMilestoneId: html, toIndex: 99 });
  const moved = await a.query(A.roadmaps.get, { slug });
  expect(moved?.milestones[0].topics.map((t) => t.id)).toEqual([ids[2]]);
  expect(moved?.milestones[1].topics.map((t) => t.id)).toEqual([ids[0], ids[1]]);

  // And the spine itself.
  await a.mutation(A.milestones.place, { slug, milestoneId: html, toIndex: 0 });
  const spine = await a.query(A.roadmaps.get, { slug });
  expect(spine?.milestones.map((m) => m.id)).toEqual([html, web]);
});

test("a dropped topic keeps the marks that point at it", async () => {
  const { t, a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const html = await a.mutation(A.milestones.add, { slug, title: "HTML" });
  const http = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "HTTP" });
  await a.mutation(A.roadmaps.setPublished, { slug, published: true });

  const learner = await signUp(t, "learner@example.com");
  await learner.mutation(api.progress.set, { roadmap: slug, nodeId: http, status: "done" });
  await a.mutation(A.topics.place, { slug, topicId: http, toMilestoneId: html, toIndex: 0 });

  // The mark keys on (roadmap slug, topic id) — neither of which a move touches.
  expect(await learner.query(api.progress.list, { roadmap: slug })).toMatchObject([
    { nodeId: http, status: "done" },
  ]);
});

// Free layout is roadmap.sh's editor: the board stops being a rule and becomes
// coordinates. The switch is only safe if it starts from what was already on
// screen, and a drop is only safe if the number it stores is bounded.
test("free layout seeds every node, then stores what was dragged", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const http = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "HTTP" });

  // Nothing is stored while the spine draws itself.
  const auto = await a.query(A.roadmaps.get, { slug });
  expect(auto?.layout).toBeUndefined();
  expect(auto?.milestones[0].x).toBeUndefined();

  await a.mutation(A.roadmaps.setLayout, { slug, layout: "free" });
  const seeded = await a.query(A.roadmaps.get, { slug });
  expect(seeded?.layout).toBe("free");
  // Seeded from the automatic layout, so the board doesn't jump when it becomes
  // movable: the milestone sits left, its topic in the opposite column.
  expect(seeded?.milestones[0].x).toBe(CANVAS.pad);
  expect(seeded?.milestones[0].topics[0].x).toBe(CANVAS.width - NODE.width - CANVAS.pad);

  await a.mutation(A.roadmaps.setPosition, { slug, kind: "topic", id: http, x: 123, y: 457 });
  await a.mutation(A.roadmaps.setPosition, { slug, kind: "milestone", id: web, x: -50, y: 20 });
  const placed = await a.query(A.roadmaps.get, { slug });
  // Snapped to the grid, and clamped inside the canvas — a pointer can report
  // anything, including a negative or a NaN.
  expect(placed?.milestones[0].topics[0]).toMatchObject({ x: 120, y: 460 });
  expect(placed?.milestones[0]).toMatchObject({ x: 0, y: 20 });

  await a.mutation(A.roadmaps.setPosition, { slug, kind: "topic", id: http, x: NaN, y: 1e9 });
  const safe = await a.query(A.roadmaps.get, { slug });
  expect(safe?.milestones[0].topics[0]).toMatchObject({ x: 0, y: CANVAS.maxHeight });

  // Back to auto KEEPS the coordinates — a look at the other layout must not
  // throw away someone's placement.
  await a.mutation(A.roadmaps.setLayout, { slug, layout: "auto" });
  const back = await a.query(A.roadmaps.get, { slug });
  expect(back?.layout).toBe("auto");
  expect(back?.milestones[0].y).toBe(20);
});

test("removing a roadmap needs its exact title", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend Developer" });
  const wrong = a.mutation(A.roadmaps.remove, { slug, confirmTitle: "frontend developer" });
  expect(await errorCode(wrong)).toBe("BAD_INPUT");

  await a.mutation(A.roadmaps.remove, { slug, confirmTitle: " Frontend Developer " });
  expect(await a.query(A.roadmaps.get, { slug })).toBeNull();
});

// A tag is the roadmap's claim about a topic ("you need this", "this is one of
// several"), and it is the only field on a topic besides title/desc an admin
// can change — so it needs the same "undefined leaves it alone, 'none' clears
// it" discipline the UI depends on.
test("a topic's tag is set, left alone, and cleared", async () => {
  const { a } = await start();
  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const http = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "HTTP" });
  const topic = async () => (await a.query(A.roadmaps.get, { slug }))?.milestones[0].topics[0];

  expect((await topic())?.tag).toBeUndefined();

  await a.mutation(A.topics.update, { slug, topicId: http, tag: "required" });
  expect((await topic())?.tag).toBe("required");

  // An edit that doesn't mention the tag must not drop it.
  await a.mutation(A.topics.update, { slug, topicId: http, title: "HTTP & HTTPS" });
  const renamed = await topic();
  expect(renamed?.title).toBe("HTTP & HTTPS");
  expect(renamed?.tag).toBe("required");

  await a.mutation(A.topics.update, { slug, topicId: http, tag: "none" });
  expect((await topic())?.tag).toBeUndefined();
});
