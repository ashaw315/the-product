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
npm install
cp .env.example .env.local        # add your Neon DATABASE_URL
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed-sprint-0.sql
npm run dev
```

The engagement dashboard is at `/`, and the spine at `/changelog`, `/roadmap`,
`/org`, `/status` and `/specs/0`. With only Sprint 0 seeded, the spine shows
its empty states.

## Protected paths

Sprint work opens PRs against the surface. It does not modify the spine or the
design system. Three guards enforce this:

1. The build brief forbids editing `app/(spine)/`, `lib/`, `db/`, `ci/` and the
   design system.
2. `.github/CODEOWNERS` assigns those paths to the owner.
3. `npm run guard` (run in CI) fails any PR whose diff reaches them.

## Metrics

`lib/product-metrics.ts` defines the product's metrics: sprint count, feature
count, velocity, engagement, tests passing, the NPS lift index and the north
star. The north star combines sprints shipped and features shipped, so it rises
with every sprint.

## Engagement

`getEngagement()` reads the `hits` table. Recording a hit is the one write the
product makes, and it is not wired on render. It belongs in a client beacon or
a route handler, as surface work in an early sprint.
