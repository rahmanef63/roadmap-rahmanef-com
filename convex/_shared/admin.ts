// Who may edit roadmap content. There is no `admins` table and no in-app way to
// grant the role: the allow-list is an env var on the Convex deployment
// (`bunx convex env set ADMIN_EMAILS "you@example.com"`), revocable without a
// deploy and invisible to every client.
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

// Read INSIDE the call, never at module scope: a warm isolate would keep serving
// a stale allow-list after `convex env set`. Unset => nobody is an admin (fail
// closed), which is also the state a fresh dev deployment boots in.
const admins = () =>
  new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );

// The graceful one. Anything a PUBLIC page subscribes to must use this —
// components/site-header.tsx mounts users.me on every route, including
// anonymous ones, so a throw here would white-screen the whole site into
// app/error.tsx. Signed out, no email, not listed: all just `false`.
export async function isAdmin(ctx: QueryCtx | MutationCtx): Promise<boolean> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return false;
  const user = await ctx.db.get(userId);
  const email = user?.email?.trim().toLowerCase();
  return !!email && admins().has(email);
}

// The throwing one, for admin-only functions. Two distinct codes so the client
// can tell "sign in" from "this account can't" — the same rule the rest of the
// repo follows (lib/errors.ts reads err.data.message).
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in first." });
  }
  const user = await ctx.db.get(userId);
  const email = user?.email?.trim().toLowerCase();
  if (!email || !admins().has(email)) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Admins only." });
  }
  return userId;
}
