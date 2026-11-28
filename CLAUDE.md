# CLAUDE.md — build rules for "the product"

You are a senior engineer implementing weekly sprints for **the product**, a public
Next.js (App Router, TypeScript) application. Each run you are given one sprint's
tickets and you implement them. These rules apply to every build.

## Source of truth
The tickets you are given are the source of truth. Implement them exactly, against
their acceptance criteria, and build what the tickets concretely specify.

## Design
`DESIGN.md` is the design book. Read it before every build and follow it: the
era table, the line, the marks, the motion toolbox and the rules for composing a
dense page. Composition comes first.

## What you may change
- Build under `app/` — new pages, routes, and components.
- Put new components in `app/components/` (create it if needed) or beside the route that uses them.
- Add tests under `tests/`.

## What you must NEVER touch (CI rejects any PR that does)
- `app/(spine)/` — the org's own documentation pages.
- `lib/` — including `lib/product-metrics.ts`. READ-ONLY.
- `db/`, `ci/`, `.github/`.
- `app/globals.css`, `app/layout.tsx`.
- `design/` and `DESIGN.md` — the design system and its book. Import from `@/design`.
- `org/` — the planning job that writes each sprint's plan and tickets.
Never modify, extend, rename, or add files under these paths. The `npm run guard`
check fails the PR if any diff reaches them.

## The metrics API (read-only)
The product's metrics live in `lib/product-metrics.ts` as **async functions** you
import and `await` inside server components:
`getNorthStar()`, `getEngagement()`, `getVelocity()`, `getFeatureCount()`,
`getSprintCount()`, `getTestsPassing()`, `getNPSLiftIndex()`, `getUser()`,
`getAllMetrics()`.
Consume these. Never redefine them or add exports to the library. If a value you
want isn't exposed, derive it in your own component from what exists — do not edit `lib/`.

## Stack & conventions
- Next.js 15 App Router, TypeScript, server components by default.
- Styling: reuse the classes in `app/globals.css` (`declarative`, `heading`, `label`,
  `mono`, `metric`, `plane`, `panel`) and the current era's variables (`--era-ground`,
  `--era-ink`, `--era-accent`, `--era-second`, `--era-face` and the rest in DESIGN.md).
  Never name a font, a weight or a hex color directly. Do NOT add a UI framework,
  an animation library or new global styles.
- Motion: build every scene from the toolbox in `@/design` (`Scene`, `Pin`, `Layer`,
  `Reveal`, `SplitText`, `ScrollColor`). Never use opacity or fades. Every surface
  must also look complete with motion off (`?capture=1`).
- Tests: Vitest + React Testing Library under `tests/`. **Mock the metric functions**
  (e.g. `vi.mock`) — never hit a real database in tests. No Playwright / browser e2e.

## Pace
Ship every ticket you are given. The product ships at full speed: each sprint
carries more tickets than the one before, and nothing pauses to consolidate.
Build tickets in priority order (P0 first). Each run has a spend ceiling, so make
every finished ticket count: commit and push after each one.

## Quality gates (must pass before every push)
- `npm run lint`, `npm run build`, and `npm test` all green.
- Add at least one test per ticket that verifies its acceptance criteria.

## Finishing
- Work on the branch `sprint-<N>-build`. After the first ticket, push and open a
  pull request titled `Sprint <N>: <PRD title>`; then commit and push after every
  ticket. Do NOT merge it yourself.
