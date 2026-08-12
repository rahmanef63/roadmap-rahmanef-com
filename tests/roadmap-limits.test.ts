// What the content mutations REFUSE. Split out of roadmap-crud.test.ts (which
// covers what they do) once the two together passed 200 lines: the caps in
// convex/_shared/content.ts are what keep one nested document under Convex's
// 1 MiB limit, and the text rules are the trust boundary in front of an <a href>.
import { afterEach, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import {
  MAX_LINKS_PER_TOPIC,
  MAX_MILESTONES,
  MAX_ROADMAPS,
  MAX_TOPICS_PER_ROADMAP,
  TEXT,
} from "../convex/_shared/content";
import { ID_RE } from "../convex/_shared/ids";
import { asAdmin, errorCode, seedRoadmap, setup } from "./harness";

const A = api.admin;

afterEach(() => {
  delete process.env.ADMIN_EMAILS;
});

test("every cap refuses the N+1", async () => {
  const a = await asAdmin(setup());
  const topics = Array.from({ length: MAX_TOPICS_PER_ROADMAP }, (_, i) => ({
    id: `t-${i}`,
    title: `T${i}`,
    desc: "",
  }));
  // Every topic sits in the first milestone: the cap counts across the whole
  // document, because what it protects is the document's size.
  const milestones = Array.from({ length: MAX_MILESTONES }, (_, i) => ({
    id: `m-${i}`,
    title: `M${i}`,
    topics: i === 0 ? topics : [],
  }));
  await seedRoadmap(a, { slug: "full", milestones });
  const links = Array.from({ length: MAX_LINKS_PER_TOPIC + 1 }, (_, i) => ({
    label: `L${i}`,
    url: `https://example.com/${i}`,
  }));

  const at = { slug: "full", topicId: "t-0" };
  expect(await errorCode(a.mutation(A.milestones.add, { slug: "full", title: "More" }))).toBe("LIMIT");
  expect(
    await errorCode(a.mutation(A.topics.add, { slug: "full", milestoneId: "m-1", title: "More" })),
  ).toBe("LIMIT");
  expect(await errorCode(a.mutation(A.topics.setLinks, { ...at, links }))).toBe("LIMIT");

  for (let i = 1; i < MAX_ROADMAPS; i++) await seedRoadmap(a, { slug: `r-${i}`, order: i });
  expect(await errorCode(a.mutation(A.roadmaps.create, { title: "More" }))).toBe("LIMIT");
});

test("text and url rules hold at the trust boundary", async () => {
  const a = await asAdmin(setup());
  const long = "x".repeat(TEXT.title + 1);
  expect(await errorCode(a.mutation(A.roadmaps.create, { title: "   " }))).toBe("BAD_INPUT");
  expect(await errorCode(a.mutation(A.roadmaps.create, { title: long }))).toBe("BAD_INPUT");

  const slug = await a.mutation(A.roadmaps.create, { title: "Frontend" });
  const web = await a.mutation(A.milestones.add, { slug, title: "How the web works" });
  const dns = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "DNS" });
  const link = (url: string) =>
    a.mutation(A.topics.setLinks, { slug, topicId: dns, links: [{ label: "  How DNS works  ", url }] });

  // These end up in an <a href>, so the scheme allow-list is the whole defence.
  expect(await errorCode(link("javascript:alert(1)"))).toBe("BAD_INPUT");
  expect(await errorCode(link("howdns.works"))).toBe("BAD_INPUT");
  expect(await errorCode(a.mutation(A.topics.update, { slug, topicId: dns, title: " " }))).toBe(
    "BAD_INPUT",
  );

  await link("  https://howdns.works/  ");
  const doc = await a.query(A.roadmaps.get, { slug });
  expect(doc?.milestones[0].topics[0].links).toEqual([
    { label: "How DNS works", url: "https://howdns.works/" },
  ]);
});

// The guarantee behind the zero-migration promise: `progress.set` validates ids
// with ID_RE, so an id the admin just minted must always pass it. A title that
// cannot produce one is refused at creation, rather than producing a topic that
// nobody can ever mark.
test("generated ids always satisfy ID_RE, however the title is spelled", async () => {
  const a = await asAdmin(setup());
  const nasty = ["C++ & You!", "Résumé", "  spaced  out  ", "2026: the year of TS"];
  const slugs: string[] = [];
  for (const title of nasty) slugs.push(await a.mutation(A.roadmaps.create, { title }));
  expect(slugs).toEqual(["c-you", "rsum", "spaced-out", "2026-the-year-of-ts"]);
  expect(slugs.every((s) => ID_RE.test(s))).toBe(true);

  const slug = slugs[0];
  const web = await a.mutation(A.milestones.add, { slug, title: "C++ & You!" });
  const topic = await a.mutation(A.topics.add, { slug, milestoneId: web, title: "Résumé" });
  expect(ID_RE.test(web) && ID_RE.test(topic)).toBe(true);

  for (const title of ["!!!", "   "]) {
    expect(await errorCode(a.mutation(A.roadmaps.create, { title }))).toBe("BAD_INPUT");
  }
});
