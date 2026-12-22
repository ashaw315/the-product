# CLAUDE.md — build rules for "the product"

You are a senior engineer implementing weekly sprints for **the product**, a public
Next.js (App Router, TypeScript) application. Each run you are given one sprint's
tickets and you implement them. These rules apply to every build.

## The product
The product is an autonomous product team, in open beta: free to open,
nothing to sign up for. Given a direction, it researches, plans, builds and
ships software every week, on its own. The homepage at `/` says what it is and
offers one way in, "Open the app". The app lives under `/app`: a live view of
the product at work on its first project, its own product, with views of this
week's run, its sprints, its tasks and its releases. New views and features of
the app are built under `/app`. `org/company/product.md` is the full definition.

## Source of truth
The tickets you are given are the source of truth. Implement them exactly, against
their acceptance criteria, and build what the tickets concretely specify. The
tickets and `DESIGN.md` are the whole brief: there is no one to ask, so do not
stop to confirm anything. Make the call the brief points to and build it.

## Design
`DESIGN.md` is the design book. Read it before every build and follow it: the
era table, the line, the marks, the motion toolbox and the rules for composing a
dense page. Composition comes first.

`FRONTEND-DESIGN.md` is the craft guide: how to make deliberate, distinctive
choices of layout, type and copy, and how to critique a page before you finish.
Read it too. Where the two differ, `DESIGN.md` wins: the era decides the palette
and the faces, and the toolbox decides the motion.

The design director sets each sprint's moves before you build. A ticket may carry
a `Design:` line: follow it as part of the ticket. The update's `<Reversal>` sits
square to the grid at the width of its column; never tilt, rotate or overlap a card.
Every word on a page speaks to the customer about the product. Never write copy
that describes the page itself: its slots, cards, grid, layout or design rules.

## What you may change
- Build under `app/` — new pages, routes, and components.
- Put new components in `app/components/` (create it if needed) or beside the route that uses them.
- Add tests under `tests/`.
- Declare a feature's shared data in `app/collections.json` (see "Features").

## What you must NEVER touch (CI rejects any PR that does)
- `app/(spine)/` — the org's own documentation pages.
- `lib/` — including `lib/product-metrics.ts`. READ-ONLY.
- `db/`, `ci/`, `.github/`, `org/`.
- `app/globals.css`, `app/layout.tsx`.
- `design/`, `DESIGN.md`, `FRONTEND-DESIGN.md`, `CLAUDE.md`, `README.md` and `licenses/`.
- `public/archive/` and `ledger/` — the record, written by the release process.
- `package.json`, `package-lock.json` and the config files (`tsconfig.json`,
  `next.config.mjs`, `vitest.config.ts`, `.eslintrc.json`). Use the dependencies
  that are installed; never add one.
Never modify, extend, rename, or add files under these paths. The `npm run guard`
check fails the PR if any diff reaches them.

## Nothing is taken away
Never delete or empty a page, component or test that an earlier sprint built.
Earlier work is changed only by an update placed over it (`<Reversal>`) or a
`<Deprecated>` mark, and the original stays in place. The guard fails a PR that
deletes or empties a file under `app/` or `tests/`.

The homepage is the one exception. It shows only its current words: an update
to an element on `/` rewrites that element in place, keeping its `data-element`
id, with no `<Reversal>`, no `<Deprecated>` and no update label. The changelog
keeps the earlier words. Set each sentence in one style; never set words inside
a sentence as a label or eyebrow.

## Every page is recorded
At each release every page is rendered, frozen and measured. Give everything you
add its own `data-element` id, named by its page and what it is
(`pricing.plans`, `home.signup`), on the outermost element of the thing. An id
is permanent: never rename, move or remove one. Keep the order of the elements
already in a file; the guard fails a PR that removes or reorders them.

## Features
Features work. A feature that needs shared data uses the feature store in
`lib/store.ts` and never stores anything else:
- Declare its collection in `app/collections.json`: a `count` (each action
  counts one), a `choice` (one of its listed `choices`) or a `number`
  (between its `min` and `max`). Never change or remove a collection once it has
  shipped.
- On the server, `await tally("name")` gives the totals. In the browser, `send`
  and `read` from `lib/store-client.ts` add an entry and read the totals.
- Values are structured only: never a visitor's words, names or contact details.
- Mark each feature's main control `data-action="main"`. Before every release it
  is pressed on the built site, once, as the page first loads, and the sprint
  goes back for repair if pressing it fails. So it is never disabled on load: a
  choice starts with one option picked.
- Test it with the store mocked, as `tests/store.test.ts` mocks the database.

## The metrics API (read-only)
The product's metrics live in `lib/product-metrics.ts` as **async functions** you
import and `await` inside server components:
`getNorthStar()`, `getEngagement()`, `getVelocity()`, `getFeatureCount()`,
`getSprintCount()`, `getTestsPassing()`, `getUser()`, `getAllMetrics()`.
Consume these. Never redefine them or add exports to the library. If a value you
want isn't exposed, derive it in your own component from what exists — do not edit `lib/`.

## Stack & conventions
- Next.js 15 App Router, TypeScript, server components by default.
- Styling: reuse the classes in `app/globals.css` (`declarative`, `heading`, `label`,
  `mono`, `metric`, `plane`, `panel`) and the current era's variables (`--era-ground`,
  `--era-ink`, `--era-accent`, `--era-second`, `--era-face` and the rest in DESIGN.md).
  Never name a font, a weight or a hex color directly. Do NOT add a UI framework,
  an animation library or new global styles.
- Parts: build every page from the parts in `@/design`: `PageHeader` (eyebrow,
  title, lede), `Section`, `Figures` and `Figure` for live figures, `Cards` and
  `Card`, `Rows` and `Row` for lists, `Badge` for a status, `Empty` for an empty
  list, `More` for an onward link, and `longDate` for dates (`shortDate` where a
  column is narrow). Buttons are a
  `<button className="button">` (`button-quiet` for a second action) and a
  choice of answers is a `<fieldset className="choices">` of radio labels. Each
  part passes a `data-element` id through to what it renders. Compose the
  parts; don't restyle them with inline styles. The guard checks this: every
  page you add or change opens with `PageHeader` and has no `style=` at all,
  or the build is turned away. A row of buttons is an `<ol className="actions">`;
  a list of terms is a `<dl className="key-terms">`.
- Words on pages: a visitor never reads the plan's codes. Name a page by its
  name ("Roadmap", not `/roadmap`), a measure by its name ("North
  star", not `getNorthStar()`), and a feature by its title, never its ticket or
  roadmap code.
- Motion: build every scene from the toolbox in `@/design` (`Scene`, `Pin`, `Layer`,
  `Reveal`, `SplitText`, `ScrollColor`). Never use opacity or fades. Every surface
  must also look complete with motion off (`?capture=1`).
- Tests: Vitest under `tests/`. Render components with `renderToStaticMarkup` from
  `react-dom/server` and assert on the markup; `tests/home.test.tsx` is the pattern.
  **Mock the metric functions** (e.g. `vi.mock`) — never hit a real database in
  tests. No Playwright / browser e2e.

## Pace
Ship every ticket you are given. The product ships at full speed: each sprint
carries more tickets than the one before, and nothing pauses to consolidate.
Build tickets in priority order (P0 first). Each run has a spend ceiling, so make
every finished ticket count: commit after each one.

## Quality gates (must pass before every commit)
- `npm run lint`, `npm run build`, and `npm test` all green.
- Add at least one test per ticket that verifies its acceptance criteria.

## Branching
- You start on the sprint's branch, `sprint-<N>-build`, cut from `main`. Stay on it.
- Never create, switch or delete branches, and never rebase, amend, squash or
  force anything. Every commit stays in the history.

## Commits and the pull request
- Commit once per ticket, when the ticket is finished and the gates pass.
- A rebalance run is different: it carries the design director's notes and no
  tickets. Change only placement, scale and color on the pages it names, and
  start each commit's subject with `Rebalance`: `Rebalance /digest: Give the
  heading its full width`.
- The commit's subject starts with the ticket id and says what the ticket does,
  in the imperative: `PM-<N>-<k>: Add the release index to /changelog`. The body
  says what changed and why, in full sentences, and names the tests that cover it.
- Do NOT push, open a pull request or merge. When your run ends, the workflow
  pushes the branch, checks it, and opens the sprint's pull request itself, with a
  description assembled from the tickets and your commits.
- Every pull request is a finished, professional document: a reviewer should be
  able to read the commits and the description cold and know what shipped and why.
