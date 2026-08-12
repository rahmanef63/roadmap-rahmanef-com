// Progress is the only user-owned table here, so this suite pins the three
// things that must hold for it: a stranger can't read or write it, two users
// never see each other's marks, and a mark is one row per topic — not a log.
import { afterEach, expect, test } from "vitest";
import { ConvexError } from "convex/values";
import { api } from "../convex/_generated/api";
import { asAdmin, seedRoadmap, setup, signUp } from "./harness";

const R = "frontend";

// The last case signs an admin in; the variable is process-wide (see harness).
afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});

test("an unauthenticated caller can neither read nor write", async () => {
  const t = setup();
  await expect(t.query(api.progress.list, {})).rejects.toThrow("Not authenticated");
  await expect(
    t.mutation(api.progress.set, { roadmap: R, nodeId: "http", status: "done" }),
  ).rejects.toThrow("Not authenticated");
  await expect(t.mutation(api.progress.reset, { roadmap: R })).rejects.toThrow("Not authenticated");
});

test("marking is an upsert, and clearing deletes the row", async () => {
  const t = setup();
  const alice = await signUp(t, "alice@example.com");

  await alice.mutation(api.progress.set, { roadmap: R, nodeId: "http", status: "learning" });
  await alice.mutation(api.progress.set, { roadmap: R, nodeId: "http", status: "done" });
  const marks = await alice.query(api.progress.list, { roadmap: R });
  expect(marks).toHaveLength(1); // one row per topic, not one per click
  expect(marks[0].status).toBe("done");

  await alice.mutation(api.progress.set, { roadmap: R, nodeId: "http", status: "none" });
  expect(await alice.query(api.progress.list, { roadmap: R })).toHaveLength(0);
});

test("one user's marks are invisible to another", async () => {
  const t = setup();
  const alice = await signUp(t, "alice@example.com");
  const bob = await signUp(t, "bob@example.com");

  await alice.mutation(api.progress.set, { roadmap: R, nodeId: "css", status: "done" });
  expect(await alice.query(api.progress.list, {})).toHaveLength(1);
  expect(await bob.query(api.progress.list, {})).toHaveLength(0);

  // Bob marking the same topic writes his own row, and resetting clears only his.
  await bob.mutation(api.progress.set, { roadmap: R, nodeId: "css", status: "skipped" });
  await bob.mutation(api.progress.reset, { roadmap: R });
  expect(await bob.query(api.progress.list, {})).toHaveLength(0);
  expect(await alice.query(api.progress.list, {})).toHaveLength(1);
});

test("listing filters by roadmap, and reset only clears the one asked for", async () => {
  const t = setup();
  const alice = await signUp(t, "alice@example.com");
  await alice.mutation(api.progress.set, { roadmap: "frontend", nodeId: "css", status: "done" });
  await alice.mutation(api.progress.set, { roadmap: "backend", nodeId: "sql", status: "done" });

  expect(await alice.query(api.progress.list, { roadmap: "backend" })).toHaveLength(1);
  await alice.mutation(api.progress.reset, { roadmap: "backend" });
  expect(await alice.query(api.progress.list, {})).toHaveLength(1);
  expect((await alice.query(api.progress.list, {}))[0].roadmap).toBe("frontend");
});

test("ids that don't match the content's shape are refused", async () => {
  const t = setup();
  const alice = await signUp(t, "alice@example.com");
  const err: unknown = await alice
    .mutation(api.progress.set, { roadmap: R, nodeId: "../../etc/passwd", status: "done" })
    .then(() => null, (e: unknown) => e);
  expect(err).toBeInstanceOf(ConvexError);
  expect((err as ConvexError<{ code: string }>).data.code).toBe("BAD_INPUT");
});

// The executable form of the promise in the content move: marks point at the
// topic's ID, not its title, so editing content never orphans one. If this ever
// goes red, someone has added a way to change an id — that is a P0
// conversation, not a test to update.
test("a rename does not orphan a mark", async () => {
  const t = setup();
  await seedRoadmap(t, {
    slug: R,
    title: "Frontend Developer",
    milestones: [
      {
        id: "how-the-web-works",
        title: "How the web works",
        topics: [{ id: "http", title: "HTTP & HTTPS", desc: "Requests and responses." }],
      },
    ],
  });
  const alice = await signUp(t, "alice@example.com");
  await alice.mutation(api.progress.set, { roadmap: R, nodeId: "http", status: "done" });

  const admin = await asAdmin(t);
  await admin.mutation(api.admin.topics.update, {
    slug: R,
    topicId: "http",
    title: "HTTP, HTTPS & TLS",
  });

  const marks = await alice.query(api.progress.list, { roadmap: R });
  expect(marks).toHaveLength(1);
  expect(marks[0]).toMatchObject({ nodeId: "http", status: "done" });
});
