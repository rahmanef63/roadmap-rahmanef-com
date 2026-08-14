// Content for the component suites. NOT a test file — the ui project's include
// glob is `tests/ui/*.test.{ts,tsx}`, so this is only ever imported.
//
// It replaces the board suite's old deep import of lib/roadmaps/frontend: that
// module is the seed's source and is deleted once prod has been seeded, and a
// UI test has no business depending on production content anyway. Small on
// purpose (2 milestones, 5 topics) — every number the board asserts is derived
// from this object, but five strings are hard-coded there and must live here:
// the milestone "How the web works", topics `http` / "HTTP & HTTPS" and
// `dns-hosting` / "DNS & hosting", and that topic's "How DNS works" link.
//
// It also owns the `convex/react` double the admin suites share (below): the
// mock has to be argument-aware there, and one copy of that wiring is better
// than two that can disagree.
import { vi } from "vitest";
import { getFunctionName, type FunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import type { RoadmapDoc } from "@/lib/content";

export const frontend: RoadmapDoc = {
  _id: "roadmap_frontend" as Id<"roadmaps">,
  _creationTime: 0,
  slug: "frontend",
  title: "Frontend Developer",
  tagline: "From your first HTML tag to a deployed React app.",
  description: "How the web moves bytes, then the languages that render a page.",
  order: 0,
  published: true,
  milestones: [
    {
      id: "how-the-web-works",
      title: "How the web works",
      topics: [
        {
          id: "http",
          title: "HTTP & HTTPS",
          desc: "Requests, responses, status codes, and why TLS is not optional.",
          tag: "required",
          links: [
            {
              type: "official",
              label: "MDN — HTTP overview",
              url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
            },
          ],
        },
        {
          id: "dns-hosting",
          title: "DNS & hosting",
          desc: "What a domain points at, and where your files actually sit.",
          links: [{ label: "How DNS works", url: "https://howdns.works/" }],
        },
        {
          id: "browsers",
          title: "How browsers render",
          desc: "Parse → DOM → layout → paint. The order explains most performance bugs.",
        },
      ],
    },
    {
      id: "html",
      title: "HTML",
      topics: [
        {
          id: "semantic-html",
          title: "Semantic elements",
          desc: "Use the element that means the thing.",
        },
        {
          id: "forms",
          title: "Forms & validation",
          desc: "Native inputs, labels, and constraint validation.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// The argument-aware `convex/react` double.
//
// The board suite's mock answers every `useQuery` with the same value, which is
// fine for a component that issues one. The admin screens issue two (the gate's
// `users.me` and the screen's own admin query), so the double has to know WHICH
// function it is being asked about — and comparing the `api.x.y` proxies by
// identity is not reliable. `getFunctionName` is the supported way to name one:
// it gives "users:me", "admin/roadmaps:list", the same strings Convex uses.
//
// Use it as:  vi.mock("convex/react", async () => (await import("./fixtures")).convexReact());

// `convex/server` exports no public name for "any function reference"; this is
// the shape getFunctionName accepts.
type AnyRef = FunctionReference<"query" | "mutation" | "action">;

const queries = new Map<string, unknown>();
const mutations = new Map<string, ReturnType<typeof vi.fn>>();

export function convexReact() {
  return {
    useQuery: (ref: AnyRef) => queries.get(getFunctionName(ref)),
    useMutation: (ref: AnyRef) => mutation(ref),
    // The admin editor previews the real board, and the board asks who you are
    // before it subscribes to progress. Signed out is the honest answer here:
    // this double has no session.
    useConvexAuth: () => ({ isAuthenticated: false, isLoading: false }),
  };
}

/** What `useQuery(ref, …)` will answer. Unset = `undefined` = still loading. */
export function stubQuery(ref: AnyRef, value: unknown) {
  queries.set(getFunctionName(ref), value);
}

/** The spy `useMutation(ref)` hands the component. Same instance every render. */
export function mutation(ref: AnyRef) {
  const key = getFunctionName(ref);
  const fn = mutations.get(key) ?? vi.fn();
  mutations.set(key, fn);
  return fn;
}

export function resetConvexMock() {
  queries.clear();
  mutations.clear();
}
