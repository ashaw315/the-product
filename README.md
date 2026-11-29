# the product

A public web application that reports on its own usage and its own
construction. There are no accounts: every visitor is the user. The product is
rebuilt every week by its engineering team, and the spine records that work.

## Repository layout

- **Surface** (`app/page.tsx`, `app/components/`, `app/<features>/`, `tests/`):
  built and extended each sprint.
- **Spine** (`app/(spine)/`, `lib/`, `db/`): the product's record of its own
  development, rendered from the database. Hand-authored and protected.
- **Design system** (`design/`, `app/globals.css`, `app/layout.tsx`,
  `DESIGN.md`): eras, motion and marks. Protected.

## Run locally

```bash
npm ci
cp .env.example .env.local        # add your Neon DATABASE_URL
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed-sprint-0.sql
npm run dev
```

The homepage is at `/`: the line, and the product as it is being built. The
spine is at `/changelog`, `/roadmap`, `/org`, `/status` and `/specs/0`. With only
Sprint 0 seeded, the spine shows its empty states.

## Protected paths

Sprint work opens PRs against the surface. It does not modify the spine, the
design system, the build rules or the tooling, and it never deletes or empties
earlier work. Three guards enforce this:

1. The build rules (`CLAUDE.md`) forbid editing `app/(spine)/`, `lib/`, `db/`,
   `ci/`, `org/`, the design system, the build rules and the package and config
   files.
2. `.github/CODEOWNERS` assigns those paths to the owner.
3. `ci/guard.mjs` fails any PR whose diff reaches them, or deletes or empties a
   file under `app/` or `tests/`. CI and the daily loop always run main's copy of
   the guard, so a PR can't change the guard that checks it.

A word scan (`ci/word-scan.mjs`) also checks the build rules, the prompts, the
plans and the product for a list of words kept in the `WORD_SCAN_LIST` secret.
It reports only the file and line of a match.

## The daily loop

`.github/workflows/sprint.yml` runs every morning. It reads the calendar and the
record, then plans the sprint that is due, builds it, or ships it once its pull
request has merged. Sprint 1 is due on Monday 4 January 2027 and a new sprint is
due every week through Sprint 53.

- **Plan:** the planning job in `org/` writes the sprint's plan and tickets.
- **Build:** Claude Code builds the tickets on `sprint-<N>-build`, one commit per
  ticket, with a read-only token, no database and a spend ceiling. It cannot
  push or open a pull request.
- **Publish:** the workflow checks the commits with main's guard and word scan,
  pushes the branch, opens the pull request and starts CI on it. With the
  `AUTO_MERGE` variable set to `true`, the pull request merges on its own once
  its checks pass.
- **Ship:** once merged, the sprint is recorded as shipped.
- **Status:** every run writes a one-line status. A failed run, a closed pull
  request or a sprint still unshipped a day after it was due sends an email the
  same day (`RESEND_API_KEY` and `ALERT_EMAIL`).

`org/reset.mjs` resets a database to Sprint 0 and seeds the foundation. It
changes nothing without `--confirm reset-to-sprint-0`.

## Metrics

`lib/product-metrics.ts` defines the product's metrics: sprint count, feature
count, velocity, engagement, tests passing and the north star. The north star combines sprints shipped and features shipped, so it rises
with every sprint.

## Engagement

`getEngagement()` reads the `hits` table. Recording a hit is the one write the
product makes, and it is not wired on render. It belongs in a client beacon or
a route handler, as surface work in an early sprint.
