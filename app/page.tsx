import type { Metadata } from "next";
import Link from "next/link";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { RoadmapCard } from "@/lib/content";
import { SITE_TAGLINE } from "@/lib/site";

// Title and description come from the root layout — they describe this page
// exactly, so copying them here would store one fact twice. The canonical does
// not: the root deliberately declares none (it would leak to every nested
// route), so "/" claims its own.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

// `fetchQuery` sets `cache: "no-store"`, which on its own turns this route `ƒ`.
// These two put it back to `●`: prerendered at build time, refetched at most
// every 5 minutes. Check the route table printed by `bun run build`.
export const dynamic = "force-static";
export const revalidate = 300;

// Sections in `order` sequence — the list already arrives ordered, so first
// appearance decides where a group heading lands. No `group` is not a bug: most
// sites have one shelf, and "Roadmaps" is what it is called.
function sections(cards: RoadmapCard[]): [string, RoadmapCard[]][] {
  const groups = new Map<string, RoadmapCard[]>();
  for (const card of cards) {
    const key = card.group || "Roadmaps";
    const bucket = groups.get(key);
    if (bucket) bucket.push(card);
    else groups.set(key, [card]);
  }
  return [...groups];
}

export default async function Home() {
  const roadmaps = await fetchQuery(api.roadmaps.list);

  return (
    <main className="mx-auto max-w-4xl px-6 py-20">
      <section>
        <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/[0.06] px-3 py-1 text-xs font-medium text-accent">
          <span className="size-1.5 rounded-full bg-accent" />
          Community roadmaps
        </span>
        <h1 className="mt-6 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          {SITE_TAGLINE}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Pick a path, work through it topic by topic, and mark what you know. Your progress
          is saved to your account — no course, no upsell.
        </p>
      </section>

      {/* Reachable on a fresh deployment: the content lives in Convex now, so a
          new backend genuinely starts with nothing published. */}
      {roadmaps.length === 0 ? (
        <p className="mt-14 text-muted-foreground">No roadmaps published yet.</p>
      ) : (
        sections(roadmaps).map(([group, cards]) => (
          <section key={group} className="mt-14">
            <h2 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              {group}
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {cards.map((r) => (
                <li key={r.slug}>
                  <Link
                    href={`/roadmaps/${r.slug}`}
                    className="card block h-full p-5 transition-colors hover:border-border-hover hover:bg-card-hover"
                  >
                    <h3 className="font-semibold tracking-tight">{r.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {r.tagline}
                    </p>
                    <p className="mt-4 font-mono text-xs text-accent">
                      {r.milestoneCount} milestones · {r.topicCount} topics
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
