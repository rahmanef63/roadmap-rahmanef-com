// The string ids that everything else keys on: a roadmap `slug` and a topic
// `id`. Progress rows point at both by string (convex/schema.ts), so they are
// generated once and never change — which is why this lives here now instead of
// inside convex/progress.ts: the writer that mints them and the reader that
// validates them must agree on one shape.
import { ConvexError } from "convex/values";

export const ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

const MAX_ID = 64;

/** Reject anything that could not have been produced by `uniqueId`. */
export function assertId(...values: string[]): void {
  for (const value of values) {
    if (!ID_RE.test(value)) {
      throw new ConvexError({ code: "BAD_INPUT", message: "Unknown roadmap topic." });
    }
  }
}

const trimDashes = (s: string) => s.replace(/^-+|-+$/g, "");

/** A title turned into an id shape. May be empty — callers decide what that means. */
export function slugify(title: string): string {
  return trimDashes(
    title
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, MAX_ID),
  );
}

/**
 * `slugify`, then `-2`, `-3` … until it is free within `taken`.
 *
 * The return value ALWAYS satisfies ID_RE — the numeric suffix is budgeted out
 * of the 64 characters rather than appended past them. That is the guarantee
 * that `progress.set` can never refuse a mark on a topic an admin just created,
 * and it is pinned by a test.
 */
export function uniqueId(title: string, taken: readonly string[]): string {
  const base = slugify(title);
  if (!base) {
    throw new ConvexError({
      code: "BAD_INPUT",
      message: "Give it a name with letters or numbers.",
    });
  }
  const used = new Set(taken);
  if (!used.has(base)) return base;
  // Terminates: `taken` is bounded by the caps in ./content.ts and each `n`
  // yields a distinct candidate.
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = trimDashes(base.slice(0, MAX_ID - suffix.length)) + suffix;
    if (!used.has(candidate)) return candidate;
  }
}
