"use client";

// One header for every page: brand, the two nav destinations, theme, and the
// auth action. Client-side because the auth state decides what it renders.
import Link from "next/link";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { ThemePicker } from "@/components/theme-picker";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  // `users.me` is the GRACEFUL check — `null` signed out, `isAdmin: false` for
  // everyone else, never a throw. This query is mounted on every page including
  // anonymous ones, so a requireAdmin-backed one here would white-screen the
  // whole public site into app/error.tsx (AGENTS.md, Convex rules).
  const me = useQuery(api.users.me);
  const { signOut } = useAuthActions();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <nav className="mx-auto flex max-w-4xl items-center gap-4 px-6 py-3">
        <Link href="/" className="font-semibold tracking-tight">
          {SITE_NAME}
        </Link>
        {isAuthenticated ? (
          <Link href="/me" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            My progress
          </Link>
        ) : null}
        {/* A convenience, not a gate: /admin is a public URL whose DATA is
            gated, so hiding the link costs nothing and claims nothing. */}
        {me?.isAdmin ? (
          <Link href="/admin" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Admin
          </Link>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <ThemePicker />
          {isLoading ? null : isAuthenticated ? (
            <button type="button" onClick={() => void signOut()} className="btn-ghost px-3 py-1.5 text-xs">
              Sign out
            </button>
          ) : (
            <Link href="/login" className="btn-ghost px-3 py-1.5 text-xs">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
