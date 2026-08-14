# roadmap-rahmanef-com

Developer roadmaps you can track — a [roadmap.sh](https://roadmap.sh)-style app on
**Next.js 16 + Convex**. Pick a path, work through it topic by topic, mark what you
know. Live at **https://roadmap.rahmanef.com**.

Built on [`template-convex-starter`](https://github.com/rahmanef63/template-convex-starter);
`AGENTS.md` + `CHECKLIST.md` still govern how to build here.

## How it works

- **Roadmap content lives in Convex** — one document per roadmap (the `roadmaps`
  table: milestones → topics → links), edited at `/admin`. Boards are still
  statically prerendered: the page fetches on the server with `force-static` +
  `revalidate = 300`, so a publish appears within five minutes.
- **Convex stores the per-user marks too** — `convex/progress.ts` + the
  `progress` table. One row per (user, roadmap, topic); clearing a mark deletes
  the row. Every read is indexed and bounded, every write re-derives the user
  from their token — **and the marks are keyed by string** (roadmap slug + topic
  id), so the content move touched zero progress rows.
- **Signed out is a first-class state** — the whole board renders, the marks just
  aren't there and the query is skipped.
- **Two layouts, one board** — `auto` draws the alternating spine from the
  outline order and maintains itself; `free` is roadmap.sh's editor, where every
  node keeps the x/y an admin dragged it to (`convex/_shared/layout.ts` holds the
  geometry both sides share). Switching to free seeds the coordinates the auto
  layout was already drawing, so nothing jumps.

| Route | What |
| --- | --- |
| `/` | Landing + the roadmap index |
| `/roadmaps/[slug]` | One board: milestone spine, topic grid, detail panel |
| `/me` | Per-roadmap progress for the signed-in user (noindex) |
| `/login` | Sign up / sign in / password reset |
| `/admin` | Roadmap CRUD (admin only, noindex) |
| `/admin/[slug]` | Split editor: outline + CRUD on the left, live board (or the drag-to-place canvas) on the right |

## Adding a roadmap

1. Sign in with an admin account (see **Deploy → Admin access**) and open `/admin`.
2. **Create roadmap** — the title becomes the slug.
3. Add milestones, then topics, then each topic's links. Drag ⠿ to reorder;
   the Move buttons do the same thing from the keyboard.
4. Optional: switch the preview to **Free** and drag nodes where you want them
   (arrow keys nudge, Shift+arrow strides). **Auto** puts the spine back and
   keeps your coordinates for next time.
5. **Publish**. It reaches the public site within five minutes.

Two things are permanent, and the UI gives you no way to change either:

- **The slug is permanent.** Progress rows key on it by string, so renaming it
  would void every learner's marks on that board.
- **Topic ids are permanent.** Renaming a topic's title is free — the id doesn't
  move, so the marks follow. Deleting a topic and re-adding it under another
  milestone loses them; use **Move to milestone**, which keeps the id.

The `/admin` URL itself is public; the data behind it is not. Every byte it shows
comes from a `requireAdmin`-gated Convex query, so an anonymous visitor who types
the URL gets a sign-in prompt and nothing else.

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

### Admin access

Who may edit content is one env var, on the **Convex** deployment (never Vercel —
the check runs inside `convex/_shared/admin.ts`, which never sees Next's env):

```bash
bunx convex env set ADMIN_EMAILS "you@example.com"     # comma-separated
bunx convex env remove ADMIN_EMAILS                    # revoke everyone
```

It takes effect on the next function call — no deploy, no migration. Unset means
nobody is an admin (fail closed), and there is no in-app way to grant it.

**Register that account first, then set the variable.** Sign-up here does not
verify email ownership (`convex/auth.ts` uses `Password` with no `verify:`), so an
address listed in `ADMIN_EMAILS` that nobody has signed up with yet belongs to
whoever registers it first.

## Known limits

- **Publishing takes up to 5 minutes to reach the public page.** Boards are
  prerendered with `revalidate = 300`; the admin dashboard itself is live.
- **Deleting a roadmap or a topic leaves that content's progress rows behind.**
  They are inert (nothing renders them) and already capped per roadmap; deleting
  them would mean an unbounded write across every user.
- **One admin at a time.** Two people editing the same roadmap is last-write-wins
  per field — the mutations patch deltas, not whole documents, but they do not
  merge.
- **`ADMIN_EMAILS` is per deployment**, so a dev or preview deployment has no
  admins until you set it there too.
- **A free-layout board is one fixed 1000-unit canvas, scaled to fit.** On a
  phone that means small type rather than a pan-and-zoom viewport; there is no
  zoom control yet.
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
