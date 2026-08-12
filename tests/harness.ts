// Shared test harness — every backend suite boots the same way.
import { expect } from "vitest";
import { convexTest } from "convex-test";
import { ConvexError } from "convex/values";
import schema from "../convex/schema";
import type { Doc } from "../convex/_generated/dataModel";

// Paths are relative to this file; harness.ts sits in tests/ alongside the suites.
const modules = import.meta.glob(["../convex/**/*.{js,ts}", "!../convex/**/*.d.ts"]);

export function setup() {
  return convexTest(schema, modules);
}

/** The deployment itself — anonymous, and the only thing that hands out identities. */
export type Deployment = ReturnType<typeof setup>;

/** Anyone who can call a function: the deployment (signed out) or a signed-in identity. */
export type Caller = ReturnType<Deployment["withIdentity"]>;

// @convex-dev/auth encodes identities as "<userId>|<sessionId>" in the JWT
// subject; getAuthUserId reads the part before the divider.
export async function signUp(t: Deployment, email: string) {
  const userId = await t.run(async (ctx) => ctx.db.insert("users", { email }));
  return t.withIdentity({ subject: `${userId}|test-session` });
}

// Sign up an admin: the allow-list is an env var read INSIDE every call
// (convex/_shared/admin.ts), and a value assigned here IS visible to a Convex
// function under convex-test + edge-runtime.
//
// Every suite that calls this must `afterEach(() => { delete
// process.env.ADMIN_EMAILS; })`. The "unset means nobody is an admin" case is
// the whole point of the gate, and it can't be proven in a file where an
// earlier test left the variable behind.
export async function asAdmin(t: Deployment, email = "owner@example.com") {
  process.env.ADMIN_EMAILS = email;
  return signUp(t, email);
}

// Content, inserted straight into the table. Read-path tests must not depend on
// the admin mutations working — those have their own suite (roadmap-crud), and
// a shared setup path would let one bug redden both.
type SeedRoadmap = Partial<Omit<Doc<"roadmaps">, "_id" | "_creationTime">> & {
  slug: string;
};

/**
 * The `code` of a call that must fail — `expect(await errorCode(p)).toBe("LIMIT")`.
 * Fails loudly if the call succeeded, so a refusal test can never pass by
 * accident. Typed failures are the repo's contract (AGENTS.md → ConvexError).
 */
export async function errorCode(promise: Promise<unknown>): Promise<string> {
  const err: unknown = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(ConvexError);
  return (err as ConvexError<{ code: string }>).data.code;
}

export async function seedRoadmap(t: Caller, roadmap: SeedRoadmap) {
  return t.run(async (ctx) =>
    ctx.db.insert("roadmaps", {
      title: roadmap.slug,
      tagline: "",
      description: "",
      order: 0,
      published: true,
      milestones: [],
      ...roadmap,
    }),
  );
}
