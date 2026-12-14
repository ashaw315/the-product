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
spine is at `/changelog`, `/roadmap`, `/org`, `/status`, `/specs/0`, `/press`,
`/evidence`, `/campaigns`, `/partners` and `/archive`. `/evidence/[sprint]` is
each sprint's evidence, read from the record: what it shipped, the screens it
captured, the checks it ran and the log of its run. `/campaigns/[era]` is each
era's category and poster. `/partners` lists the platforms the product runs
on (`lib/partners.ts`). With only Sprint 0 seeded, the spine shows its empty states.

## Features and the feature store

Features are live code that does what it says. Most run in the visitor's
browser. A feature that keeps shared data declares a collection in
`app/collections.json` (a `count`, a `choice` from a list, or a `number` in a
range; never free text) and reads and writes it through `lib/store-client.ts`
and `/api/store/<collection>`. Entries are append-only, each collection has a
row cap, and each visitor is limited to 30 entries in ten minutes.

## The record

Each sprint, every page is frozen as static HTML at `/archive/sprint-NNNN/`,
measured, and kept with print files and checksums in the sprint's GitHub
release; `/archive` scrubs any page through its sprints. `ledger/` holds each
sprint's numbers. See `org/README.md`.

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

## The loop

`.github/workflows/sprint.yml` checks every hour. It reads the calendar and the
record, then plans the sprint that is due, builds it, or ships it once its pull
request has merged. Sprint 1 was due on Sunday 13 December 2026 at 6 PM New York
time, and a new sprint is due every Sunday evening through Sprint 53. A step
that fails is tried again after a day, not every hour, and the status is written
once a day for each state.

- **Plan:** the planning job in `org/` writes the sprint's plan and tickets,
  and the design director sets the sprint's moves (and, on an era's first
  sprint, designs the era).
- **Build:** Claude Code builds the tickets on `sprint-<N>-build`, one commit per
  ticket, with a read-only token, no database and a spend ceiling. It cannot
  push or open a pull request.
- **Publish:** the workflow checks the commits with main's guard and word scan,
  pushes the branch, opens the pull request and starts CI on it. With the
  `AUTO_MERGE` variable set to `true`, the pull request merges on its own once
  its checks pass.
- **Record:** before the pull request can merge, the whole site is recorded on
  the branch and its print files kept in the sprint's draft release.
- **Composition:** the design director looks at the recorded pages and sets the
  pull request's "Composition" check. Out of balance, the sprint is rebalanced
  and looked at again, three times at most, then set back to the last balanced
  release with its update kept and its features carried forward. A pull request
  merges on its own only when its composition is balanced.
- **Ship:** once merged, the sprint is recorded as shipped, its release is
  published, its ledger written to the database, its pull request's pages
  printed to PDFs, its board kept as a picture, and a release note written
  (posted only with `POSTS_LIVE`).
- **Board:** every run brings the team's board, a GitHub project, up to date
  with the record: each ticket a card in Planned, Built, Shipped or Dropped
  (with the `BOARD_TOKEN` secret).
- **Spend:** every call that costs money is written to a ledger, and builds
  stop once the run has spent $115.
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
