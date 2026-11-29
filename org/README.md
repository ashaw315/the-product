# Planning

The planning job writes each sprint of the product: the user's research, the
product requirements document, the tickets, the standup notes and the release
notes for the sprint before. The builder reads what it writes and builds it.

## How a sprint is planned

1. **The user looks at the product.** The latest captures of the homepage go to
   the user, who says in a few sentences how it is going.
2. **One department holds the pen.** Essence, Growth and Brand take turns, in
   that order, from Sprint 1. The department holding the pen reads the roadmap
   first, then writes the PRD, plans its new features, chooses the element it
   updates and restates the vision.
3. **Code assembles the tickets.** Roadmap items that are not yet built carry
   forward first, then the update, then the new features.
4. **The other two departments review.** Each adds one requirement to every
   ticket, on the element the ticket acts on, and restates the vision.

Every answer is checked in code against the rules below. An answer that breaks
a rule is sent back once with the problems listed. If it still fails, nothing
is written and the next run plans the sprint again.

## The rules

- **The roadmap grows by one.** Each sprint plans one more new feature than the
  sprint before. Each feature names its page and what it builds on: a roadmap
  item, a page that exists, or a feature planned earlier in the same sprint.
- **Nothing is taken away.** Roadmap items, their events, elements, readings,
  updates, restatements and requirements are append-only in the database.
  Earlier work is changed only by an update placed over it, with the original
  still visible beneath.
- **The update.** The department holding the pen chooses one element to update
  from a list code prepares: on any page, not locked, not its own, at most four
  updates in its life and none in the last thirteen sprints. If the first screen
  has gone four sprints without an update, only first-screen elements qualify.
  Essence lists the elements carrying the most ink first, Growth those reaching
  the least, Brand the oldest.
- **The restatements.** Essence says the vision in at most 53 minus N words and
  never the same way twice. Growth keeps everything it has said before and adds
  to it, starting from the vision. Brand uses exactly ten words, a new name for
  the product, and a yes or no on whether it is still the product of the first
  day, alternating each time.
- **The leads.** Each sprint's lead comes from the department holding the pen.
  Essence titles get shorter, Growth titles longer, and Brand renames the role
  at the same rank.

## Running it

```sh
npm ci
npm test                       # the rules, the roadmap and the planner
npm run rehearse -- --sprints 4  # an empty local database, four sprints through the loop's steps, no API
node plan.mjs --dry-run        # plan the next sprint and print it
node plan.mjs                  # plan the next sprint and write it
node capture.mjs               # capture every page for the record
```

`plan.mjs` needs `DATABASE_URL` and `ANTHROPIC_API_KEY`. With `--rehearsal`,
the planning calls are answered from the sprint's own context, so the whole
pipeline runs without the API. `rehearse.mjs` runs only against a local
database. The planning model is `claude-haiku-5-5`; set `PLAN_MODEL` to use
another.

`capture.mjs` needs `DATABASE_URL`, and for storing, `GITHUB_TOKEN` and
`GITHUB_REPOSITORY`. Each sprint's captures and their SHA-256 manifest go to
that sprint's GitHub release (`sprint-0001` and on).

## The daily loop

`loop/` holds the steps of the daily workflow (`.github/workflows/sprint.yml`):

1. **The gate** (`loop/gate.mjs`) reads the calendar (`loop/calendar.mjs`) and
   the record, and decides today's step: plan, build, wait, ship, blocked, idle
   or done. Sprints are never skipped: a late sprint is still the next one built.
2. **The plan** is written to a file, scanned for listed words, then saved with
   `plan.mjs --from`.
3. **The brief** (`loop/build-prompt.mjs`) gives the engineer the sprint's
   tickets and their review requirements, and nothing else. It sets the spend
   ceiling: $1.85, or $1.60 on a sprint that opens a new era.
4. **The build** is recorded from the commit subjects, which start with the
   ticket id (`loop/finish-build.mjs`). Unbuilt tickets carry forward.
5. **The pull request** (`loop/pr-body.mjs`) has a clean title and a summary,
   what changed, what carried forward, success metrics, testing and notes.
6. **The ship** (`loop/ship.mjs`) records the sprint and its features as shipped
   once the pull request has merged.
7. **The status** (`loop/status.mjs`) writes one line per run to `loop_status`
   and emails the owner the same day when a sprint fails or is late.

The planning calls and the build fall back to `claude-haiku-4-5` when the main
model is unavailable (`FALLBACK_MODEL`).

## Resetting to Sprint 0

```sh
node reset.mjs                              # print what would be cleared
node reset.mjs --confirm reset-to-sprint-0  # clear it and re-seed Sprint 0
```

Save the database's data first. The reset runs in one transaction: the schema,
`db/reset-sprint-0.sql`, the Sprint 0 seed, every migration and the foundation
(`db/seed-foundation.sql`).

## The database

`db/schema.sql` creates the base tables and `db/seed-sprint-0.sql` writes
Sprint 0. The migrations in `db/migrations/` add the planning tables and the
loop's columns and status table, in order, and `db/seed-foundation.sql` adds the
homepage's elements. Each can be run more than once (`lib/setup.mjs`).

## Layout

| Path | What it holds |
| --- | --- |
| `plan.mjs` | Plans the next sprint |
| `capture.mjs` | Captures every page of the product |
| `rehearse.mjs` | Rehearses several sprints on an empty local database |
| `reset.mjs` | Resets a database to Sprint 0 |
| `loop/` | The daily loop's steps |
| `lib/setup.mjs` | The database's setup files, in order |
| `lib/planner.mjs` | The order of the planning calls and the checks |
| `lib/prompts/` | What each call is told |
| `lib/departments.mjs`, `lib/roster.mjs` | The departments, their leads and titles |
| `lib/roadmap.mjs`, `lib/targets.mjs`, `lib/restatement.mjs` | The rules |
| `lib/schemas.mjs` | The structured output each call returns |
| `lib/context.mjs`, `lib/persist.mjs` | Reading and writing the record |
| `lib/release.mjs` | Storing files on the sprint's release |
