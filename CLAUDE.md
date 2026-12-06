# Daily Reflections

A private, single-user daily reflection web app: a ~20-second nightly check-in
on my phone, then history, Wrapped and patterns to look back on.

## Before doing anything

1. Read [docs/SPEC.md](docs/SPEC.md): what the app is and isn't.
2. Read [docs/PLAN.md](docs/PLAN.md): working decisions, database schema and
   the numbered build steps.

## How to work

- **Build one step at a time.** Take the next unticked step in docs/PLAN.md
  (or the one I name), build only that, then **stop** so I can test it. Don't
  start the next step until I say so.
- When a step is done, tell me how to test it (use the step's "Test it" line)
  and tick its box in docs/PLAN.md once I confirm.
- If a step needs a decision the docs don't cover, ask me. If a working decision
  or the schema changes, update docs/PLAN.md in the same step.

## Stack

- Next.js (App Router, TypeScript)
- Supabase: Postgres database + Storage for photos. SQL migrations in
  `supabase/migrations/`.
- Deployed on Vercel
- Recharts for charts (Version 2 onward)
- Vitest for tests

## Project notes

- **Next.js 16** with `cacheComponents` and `partialPrefetching` on. APIs differ
  from older versions: see [AGENTS.md](AGENTS.md) and check the bundled docs in
  `node_modules/next/dist/docs/` before writing Next.js code.
- Commands: `npm run dev`, `npm test`, `npm run lint`, `npm run build`.
- `npm test` runs Vitest through `scripts/vitest.mjs`, which works around a
  Windows drive-letter case bug. Run tests with `npm test`, not bare `npx vitest`.

## Rules

- **Keep it simple.** No extra abstractions, settings or features I didn't ask
  for. No state-management libraries, no ORM, no UI kit unless I agree to it.
- **Single user.** A simple password login is enough. No user accounts, no
  multi-tenant code.
- **Mobile-first.** Design for a phone screen first: big tap targets, one-handed
  use, installed to the home screen.
- **Tests for stats.** Anything that computes stats (Wrapped, patterns, learned
  options, day boundary) is a pure function in `lib/` with
  Vitest tests.
- **No pressure, ever.** Never add streaks, missed-day counts, guilt messages,
  countdowns or required fields. A missed day is just blank.
- **Secrets stay on the server.** The Supabase secret key, Spotify client
  secret, password hash and session secret are only used in server code. Never commit `.env*`
  files; keep `.env.example` current.
