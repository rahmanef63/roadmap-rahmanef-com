"use client";

// A topic's links, in roadmap.sh's order: official docs first, someone's
// podcast last, untyped links after everything typed (sortLinks, lib/content).
//
// The type is a CHIP in the repo's tokens, not one of roadmap.sh's nine hues. A
// nine-colour badge map would mean nine new CSS variables and a contrast check
// per theme, to encode something the word already says — `official` earns the
// accent because it is the one distinction worth spending it on.
import { cn } from "@/lib/cn";
import { sortLinks, type Link } from "@/lib/content";

export function ResourceList({ links }: { links?: Link[] }) {
  const sorted = sortLinks(links ?? []);

  return (
    <div className="mt-6">
      <h3 className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        Resources
      </h3>
      {sorted.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No resources yet.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {sorted.map((l) => (
            <li key={l.url} className="flex items-baseline gap-2">
              {/* Untyped links are the majority of the seeded set — no type, no
                  chip, rather than a guessed one. */}
              {l.type ? (
                <span
                  className={cn(
                    "shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                    l.type === "official"
                      ? "border-accent/40 text-accent"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {l.type}
                </span>
              ) : null}
              <a
                href={l.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
