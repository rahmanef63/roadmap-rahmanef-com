# roadmap-rahmanef-com

Developer roadmaps you can track — a [roadmap.sh](https://roadmap.sh)-style app on
**Next.js 16 + Convex**. Pick a path, work through it topic by topic, mark what you
know. Live at **https://roadmap.rahmanef.com**.

Built on [`template-convex-starter`](https://github.com/rahmanef63/template-convex-starter);
`AGENTS.md` + `CHECKLIST.md` still govern how to build here.

## How it works

- **Roadmap content is static, in git** — `lib/roadmaps/` (one file per roadmap:
  milestones → topics → links). Adding a topic is a code change, not a migration,
  and every board prerenders at build time.
- **Convex stores only per-user marks** — `convex/progress.ts` + the `progress`
  table. One row per (user, roadmap, topic); clearing a mark deletes the row.
  Every read is indexed and bounded, every write re-derives the user from their
  token.
- **Signed out is a first-class state** — the whole board renders, the marks just
  aren't there and the query is skipped.

| Route | What |
| --- | --- |
| `/` | Landing + the roadmap index |
| `/roadmaps/[slug]` | One board: milestone spine, topic grid, detail panel |
| `/me` | Per-roadmap progress for the signed-in user (noindex) |
| `/login` | Sign up / sign in / password reset |

## Adding a roadmap

1. Add `lib/roadmaps/<slug>.ts` exporting a `Roadmap` (copy `frontend.ts`).
2. Register it in `lib/roadmaps/index.ts` → `ROADMAPS`.

That's it — the index page, the sitemap, `generateStaticParams`, and `/me` all read
that array. Topic `id`s must be lowercase/digits/dashes (`convex/progress.ts`
refuses anything else) and unique inside their roadmap.

## Local dev

```bash
bun install
bunx convex dev   # terminal 1 — writes NEXT_PUBLIC_CONVEX_URL into .env.local
bun run dev       # terminal 2 — http://localhost:3000
bun run check     # typecheck + lint + tests (offline, no deployment needed)
```

The package manager is **bun**. Always `bun run test`, never bare `bun test`
(Bun's runner ignores `vitest.config.mts` and breaks on convex-test).

## Deploy

Vercel + Convex Cloud. Two env vars in Vercel:

| Env var | e.g. |
| --- | --- |
| `NEXT_PUBLIC_CONVEX_URL` | `https://abc-123.convex.cloud` |
| `CONVEX_DEPLOY_KEY` | `prod:abc…` (Convex → Settings → Deploy Keys) |

The build command is `bun run build:auto` (`vercel.json`): it gates on
`bun run lint` + `bun run test`, provisions the auth keys
(`scripts/setup-auth.mjs`), then runs `convex deploy --cmd 'next build'` — a red
suite aborts before anything touches Convex. `CONVEX_SITE_URL` and `SITE_URL` are
derived automatically.

Every push to `main` redeploys both backend and frontend.

**Password reset is optional** and its keys live on the **Convex** deployment (the
sender runs inside a Convex action, which never sees Vercel's env):

```bash
bunx convex env set RESEND_API_KEY re_xxx
bunx convex env set AUTH_EMAIL_FROM "Roadmaps <no-reply@rahmanef.com>"
```

Leave them unset and "Forgot your password?" answers "not configured" — a valid
state, not a crash.

## Known limits

- **No Content-Security-Policy** — it needs per-request nonces; `CHECKLIST.md` →
  Security says how to add one.
- **Auth throttling is per email address only.** A Convex action can't see the
  caller's IP, so credential stuffing spread across many addresses isn't caught —
  that belongs in front of the app (CDN/WAF).
- **Email case isn't normalized for identity** — `Bob@x.com` and `bob@x.com` are
  two accounts (the rate-limit key *is* lowercased).
- **A failed reset send looks like an unknown address.** That's what stops account
  enumeration; if a user reports no code, check the Convex logs.
- **The auth throttle wraps a `@convex-dev/auth` internal** (pinned at 0.0.94). A
  version bump that moves it throws at deploy time on purpose — read the comment in
  `convex/auth.ts` first.
- **`tests/ui/` runs in jsdom**, which has no layout engine: color contrast and
  real focus behaviour are browser checks, not test checks.
- **Signed-in flows can't be exercised offline** — convex-test is in-memory; a real
  write still needs a browser against a live deployment.
