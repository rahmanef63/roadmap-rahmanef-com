"use client";

// One header for every page: brand, the two nav destinations, theme, and the
// auth action. Client-side because the auth state decides what it renders.
import Link from "next/link";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { ThemePicker } from "@/components/theme-picker";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  const { isAuthenticated, isLoading } = useConvexAuth();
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
