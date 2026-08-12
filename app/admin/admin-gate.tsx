"use client";

// The whole admin gate, in one place, for both admin routes. `/admin` is a
// public URL — the DATA behind it is what's gated (AGENTS.md: no route gate on
// purpose, auth tokens live in localStorage where no middleware can read them).
//
// It reads `users.me`, the one query that never throws for a signed-out or
// non-admin caller, and renders `children` only in the last state. That is what
// keeps a refused visitor from ever mounting a `requireAdmin` query and sitting
// behind a subscription that can only fail.
import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Skeleton } from "@/components/skeleton";

export function AdminGate({ children }: { children: ReactNode }) {
  const me = useQuery(api.users.me, {});

  if (me === undefined) {
    return (
      // `status` takes its name from the author, not its content — and the
      // skeletons are aria-hidden, so aria-label is the only thing here a screen
      // reader (or a test) can read.
      <div role="status" aria-live="polite" aria-label="Loading admin" className="mt-8 space-y-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  if (me === null) {
    return (
      <p className="mt-8 text-muted-foreground">
        <Link href="/login" className="text-accent underline-offset-4 hover:underline">
          Sign in
        </Link>{" "}
        to manage roadmap content.
      </p>
    );
  }

  // Deliberately says nothing about how one becomes an admin: it is an env var
  // on the Convex deployment, and a stranger reading this page has no business
  // learning that.
  if (!me.isAdmin) {
    return (
      <div className="card mt-8 p-5">
        <p className="text-sm">This account can&apos;t manage content.</p>
        <p className="mt-1 text-xs text-muted-foreground">Signed in as {me.email}</p>
      </div>
    );
  }

  return <>{children}</>;
}
