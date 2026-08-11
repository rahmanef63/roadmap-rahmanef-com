import type { Metadata } from "next";
import Link from "next/link";
import { ROADMAPS, topicsOf } from "@/lib/roadmaps";
import { SITE_TAGLINE } from "@/lib/site";

// Title and description come from the root layout — they describe this page
// exactly, so copying them here would store one fact twice. The canonical does
// not: the root deliberately declares none (it would leak to every nested
// route), so "/" claims its own.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

export default function Home() {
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

      <section className="mt-14">
        <h2 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Roadmaps
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {ROADMAPS.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/roadmaps/${r.slug}`}
                className="card block h-full p-5 transition-colors hover:border-border-hover hover:bg-card-hover"
              >
                <h3 className="font-semibold tracking-tight">{r.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{r.tagline}</p>
                <p className="mt-4 font-mono text-xs text-accent">
                  {r.milestones.length} milestones · {topicsOf(r).length} topics
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
