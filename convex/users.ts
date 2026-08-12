import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { isAdmin } from "./_shared/admin";

// components/site-header.tsx subscribes to this on EVERY page, signed out
// included, so it must never throw — hence the graceful `isAdmin` and not
// `requireAdmin`. `isAdmin` here only decides whether an Admin link is drawn;
// the data behind /admin is gated by requireAdmin inside convex/admin/*.
export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const user = await ctx.db.get(userId);
    if (!user) return null;
    return { ...user, isAdmin: await isAdmin(ctx) };
  },
});
