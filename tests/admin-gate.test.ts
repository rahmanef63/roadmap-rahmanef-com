// The admin gate, over EVERY admin function reference. The table is the point:
// a new function under convex/admin/ that forgets `requireAdmin` is only caught
// if the suite enumerates the whole surface, so add a row here when you add one
// there. Three refusals per function — anonymous, allow-list unset, and a
// signed-in stranger — plus the one query that must never refuse anybody.
import { afterEach, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { errorCode, setup, signUp, type Caller } from "./harness";

// The variable is process-wide and read inside every call, so a test that sets
// it and doesn't clean up silently poisons the fail-closed case below.
afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});

// Args are shape-valid and otherwise meaningless: every one of these must be
// refused before the handler ever looks at them.
const A = api.admin;
const ADMIN_CALLS: [name: string, call: (c: Caller) => Promise<unknown>][] = [
  ["roadmaps.list", (c) => c.query(A.roadmaps.list, {})],
  ["roadmaps.get", (c) => c.query(A.roadmaps.get, { slug: "frontend" })],
  ["roadmaps.create", (c) => c.mutation(A.roadmaps.create, { title: "New" })],
  ["roadmaps.update", (c) => c.mutation(A.roadmaps.update, { slug: "frontend", title: "X" })],
  ["roadmaps.setPublished", (c) => c.mutation(A.roadmaps.setPublished, { slug: "f", published: true })],
  ["roadmaps.move", (c) => c.mutation(A.roadmaps.move, { slug: "frontend", direction: "up" })],
  ["roadmaps.setLayout", (c) => c.mutation(A.roadmaps.setLayout, { slug: "f", layout: "free" })],
  ["roadmaps.setPosition", (c) => c.mutation(A.roadmaps.setPosition, { slug: "f", kind: "topic", id: "t", x: 0, y: 0 })],
  ["roadmaps.remove", (c) => c.mutation(A.roadmaps.remove, { slug: "frontend", confirmTitle: "X" })],
  ["milestones.add", (c) => c.mutation(A.milestones.add, { slug: "frontend", title: "M" })],
  ["milestones.update", (c) => c.mutation(A.milestones.update, { slug: "f", milestoneId: "m", title: "M" })],
  ["milestones.remove", (c) => c.mutation(A.milestones.remove, { slug: "frontend", milestoneId: "m" })],
  ["milestones.move", (c) => c.mutation(A.milestones.move, { slug: "f", milestoneId: "m", direction: "up" })],
  ["milestones.place", (c) => c.mutation(A.milestones.place, { slug: "f", milestoneId: "m", toIndex: 0 })],
  ["topics.add", (c) => c.mutation(A.topics.add, { slug: "frontend", milestoneId: "m", title: "T" })],
  ["topics.update", (c) => c.mutation(A.topics.update, { slug: "frontend", topicId: "t", title: "T" })],
  ["topics.remove", (c) => c.mutation(A.topics.remove, { slug: "frontend", topicId: "t" })],
  ["topics.move", (c) => c.mutation(A.topics.move, { slug: "frontend", topicId: "t", direction: "up" })],
  ["topics.place", (c) => c.mutation(A.topics.place, { slug: "f", topicId: "t", toMilestoneId: "m" })],
  ["topics.setLinks", (c) => c.mutation(A.topics.setLinks, { slug: "f", topicId: "t", links: [] })],
];

test.each(ADMIN_CALLS)("admin.%s refuses an anonymous caller", async (_name, call) => {
  expect(await errorCode(call(setup()))).toBe("UNAUTHENTICATED");
});

// Fail closed. This is the state a fresh dev or preview deployment boots in,
// and the reason there is no in-app way to grant the role.
test.each(ADMIN_CALLS)("admin.%s refuses everyone while ADMIN_EMAILS is unset", async (_n, call) => {
  const t = setup();
  const owner = await signUp(t, "owner@example.com");
  expect(await errorCode(call(owner))).toBe("FORBIDDEN");
});

test.each(ADMIN_CALLS)("admin.%s refuses a signed-in stranger", async (_name, call) => {
  const t = setup();
  process.env.ADMIN_EMAILS = "owner@example.com";
  const stranger = await signUp(t, "stranger@example.com");
  expect(await errorCode(call(stranger))).toBe("FORBIDDEN");
});

test("matching ignores case and surrounding whitespace on both sides", async () => {
  const t = setup();
  process.env.ADMIN_EMAILS = " Owner@Example.com , x@y.z ";
  const owner = await signUp(t, "owner@example.com");
  // Resolves at all = admitted. The content is roadmap-crud.test.ts's business.
  expect(await owner.query(api.admin.roadmaps.list, {})).toEqual([]);
});

// The anti-white-screen proof. components/site-header.tsx subscribes to this on
// every page, signed out included — if someone ever refactors `me` to use
// `requireAdmin`, this is the test that stops them.
test("users.me never throws, whoever is asking", async () => {
  const t = setup();
  expect(await t.query(api.users.me, {})).toBeNull();

  process.env.ADMIN_EMAILS = "owner@example.com";
  const stranger = await signUp(t, "stranger@example.com");
  expect(await stranger.query(api.users.me, {})).toMatchObject({
    email: "stranger@example.com",
    isAdmin: false,
  });

  const owner = await signUp(t, "owner@example.com");
  expect(await owner.query(api.users.me, {})).toMatchObject({ isAdmin: true });
});

test("a user with no email address is not an admin", async () => {
  const t = setup();
  process.env.ADMIN_EMAILS = "owner@example.com";
  const userId = await t.run(async (ctx) => ctx.db.insert("users", {}));
  const nameless = t.withIdentity({ subject: `${userId}|test-session` });

  expect(await nameless.query(api.users.me, {})).toMatchObject({ isAdmin: false });
  expect(await errorCode(nameless.query(api.admin.roadmaps.list, {}))).toBe("FORBIDDEN");
});
