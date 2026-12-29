# Planning

The planning job writes each sprint of the product: the user's research, the
product requirements document, the tickets, the standup notes and the release
notes for the sprint before. The builder reads what it writes and builds it.

## How a sprint is planned

0. **Brand names the era's category and writes its poster.** At the first plan
   of each era, after the departments choose the role model and set the
   customer, Brand names the product's category, the market the company says
   the product leads, in two to five words, and writes the era's out-of-home
   poster: a headline and one line. Code checks them (a new category and a new
   headline every era, no figures, no addresses, within their lengths), adds
   the address the poster's QR code opens, with the campaign's tags, and saves
   the campaign with the plan (`lib/campaign.mjs`). The category leads the
   homepage's hero from then on; the plans and reviews read every category
   named so far. The poster is shown in its setting at `/campaigns`, one page
   per era, which the book keeps. The loop buys no media.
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
5. **Brand announces the launch.** In Sprint 1 only, Brand writes the press
   release the product launches with: a headline, a subhead, three to five
   paragraphs, the lead's words and "About the product". Code checks it (no
   figures, no addresses, within its lengths), dates it the day the sprint
   starts and saves it with the plan, so it is scanned with the plan first.
   It is published at `/press`, which the footer links to from then on.

The plan, the reviews and the era's role-model choice read the company's intranet first: the
founding set, the record as it stands and the documents filed so far (see
"The intranet" below). If it cannot be read, the plan goes on without it.

Every answer is checked in code against the rules below. An answer that breaks
a rule is sent back once with the problems listed. If it still fails, nothing
is written and the next run plans the sprint again.

## The intranet

The company's own documents, read by every plan, review and role-model choice.

- **The founding set** (`company/`): why the company exists, what the product
  is, how we work, the departments' charters, the users and how we measure.
  Changed only by hand, in a reviewed pull request.
- **The record** (`lib/intranet/record.mjs`): numbers, decisions sprint by
  sprint, the user's words, the org, the eras and what each department has
  said about the vision, written fresh from the database for each plan.
- **Documents** (`intranet.mjs`, `lib/intranet/writers.mjs`): after each plan
  is saved, beside the build, three panelists say how the product is going,
  one reviewing department writes a research note on what they said, the other
  a study of a real organization (with web search), and the pen writes the
  sprint memo; at the sprint that chooses a role model, the era's goals, and
  at an era's last sprint, its retrospective. The records review then reads
  each against the record. A document it flags is kept and left out of what
  the planners read. Every document is optional: a failure files nothing and
  changes nothing else about the sprint.

The builder reads none of it. Its brief stays the tickets, the reviews'
requirements and the design moves.

### Web searches

Two calls search the web: each sprint's study, and the role-model nominations
at the start of an era. Both leave out the domains listed in the
`SEARCH_BLOCKED_DOMAINS` secret (one per line, subdomains included), and an
answer that drew on one is discarded. Without the secret nothing is searched:
the study is left out, and an era's first plan stops until it is set.

## The rules

- **The roadmap grows.** Sprint 1 is the build-out: 20 new features, the bulk
  of the product. Every sprint after it holds 12 features, the ones it carries
  first, and always plans at least 4 new ones. Each feature names its page and what it builds on: a roadmap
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
node record.mjs --sprint 3     # record every page of a running site (default http://127.0.0.1:3000)
node record-check.mjs 3 4      # check a sprint's record, and that the next found nothing changed
node prologue.mjs --data run-1.json --no-upload --out out   # the prologue, kept locally
```

`plan.mjs` needs `DATABASE_URL` and `ANTHROPIC_API_KEY`. With `--rehearsal`,
the planning calls are answered from the sprint's own context, so the whole
pipeline runs without the API. `rehearse.mjs` runs only against a local
database. The sprint workflow plans on `claude-sonnet-5-5` (`PLAN_MODEL`; without it,
`claude-haiku-5-5`). When the run's spend is ahead of its pace (a straight line
to $100 over 53 sprints, plus $5), a sprint is planned on `claude-haiku-5-5`
instead (`lib/spend.mjs`), and the next sprint under pace goes back to
`PLAN_MODEL`. Every sprint is built on `claude-haiku-5-5`.

## The record

`record.mjs` visits every page of the running site: the pages under `app/`
and every page they link to, up to 300. For each page it:

- freezes the page as static HTML with its styles, images and fonts, at
  `public/archive/sprint-NNNN/<route>/`, with scripts removed and links pointed
  at the same sprint's copies;
- compares it with the last sprint's copy by checksum. A page that changed gets
  print files (a 2x full-page PNG and a vector PDF cut to the page's own
  height, plus the line's crop on the homepage); a page that didn't gets a small page pointing at the copy
  from the sprint that last changed it;
- takes a first-screen view (a JPEG) of each page that changed, for the
  composition check;
- measures each `data-element`: its ink against the ground and its share of
  the first screen, and presses the page's `data-action="main"` control, so
  every feature is shown working before it merges.

It writes the sprint's ledger (`ledger/sprint-NNNN.json`: routes, how deep the
site map goes, flows, features, elements, ink, reversals and each page's
numbers), adds the sprint to `public/archive/manifest.json` for the version
slider at `/archive`, and lists every file with its SHA-256. The daily loop
records each sprint on its branch before the pull request can merge
(`loop/store-record.mjs` keeps the print files in the sprint's draft release),
and at ship `loop/ship-record.mjs` publishes the release and writes the ledger,
the captures, and every new element and its reading to the database.

At ship the loop also prints the pull request's GitHub page to PDFs
(`loop/pr-pdf.mjs`) and writes the week's post with a picture of the newest
page (`loop/post.mjs`). Brand's social copywriter (`lib/social.mjs`) writes the
post on the build model, from what the sprint shipped: a few calm sentences,
then the page's address. A caption with a figure, an address, a hashtag, an
emoji or an exclamation mark goes back once with the reasons; if it still can't
be accepted, or the copywriter can't be reached, the post is the plain release
note. Its cost is recorded under compose. The post goes out on the product's
Instagram and Threads accounts only when the `POSTS_LIVE` variable is `true`; a
failed post emails the owner and never stops the ship.

Sprint 1's note is the launch post: Brand's headline, the line and the press
page, with the homepage. It waits on each network until it has gone out there,
so the first run that posts sends the launch ahead of its own sprint's note.

## The board

Every sprint's tickets are cards on the team's board, a GitHub project, in
four columns: **Planned** (in the plan, not built yet), **Built** (on the
sprint's branch), **Shipped** (merged and live) and **Dropped** (not in the
sprint as it shipped, carried to the next roadmap). `lib/board.mjs` reads each
card's column from the record: a feature follows its roadmap item's events in
its own sprint, and an update follows the sprint, since the fallback always
keeps it. The board reads the record and never writes to it.

`loop/board.mjs sync` runs at the end of every loop run. It makes the project
(titled by the `BOARD_TITLE` variable, "The product" by default) and its fields
if they are missing, puts the four columns in the project's Status field, adds
a card for each new ticket and sets only the values that changed. It needs the
`BOARD_TOKEN` secret, a token that can write its owner's projects; without it
the step does nothing, and a failed sync never fails the run.

At ship, `loop/board.mjs snapshot` draws that sprint's board as it shipped and
keeps it in the sprint's release for the book, beside the pull request's PDFs:
`sprint-NNNN-board.png`, `.pdf` and `.json`, with their checksums. It reads the
record, not the project, so it needs no board token. `.github/workflows/board.yml`
runs either by hand, for a sprint that shipped before the board existed.

## The prologue

`prologue.mjs` keeps the work before Sprint 1 in the `sprint-0000` release:
run 1's data, captures and last pages, a specimen of each era from
`design/eras.json`, and every pull request merged from #12 on, with its title,
description and PDFs of its GitHub page. `.github/workflows/prologue.yml` runs
it by hand; run it before the live database is reset. The release stays a
draft until a run is started with "publish" ticked.

## The daily loop

`loop/` holds the steps of the daily workflow (`.github/workflows/sprint.yml`):

1. **The gate** (`loop/gate.mjs`) reads the calendar (`loop/calendar.mjs`) and
   the record, and decides today's step: plan, build, wait, ship, blocked, idle, stopped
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
7. **The record and the ship** keep each sprint's pages, ledger and print
   files, as described below.
8. **The status** (`loop/status.mjs`) writes one line per run to `loop_status`
   and emails the owner the same day when a sprint fails or is late.

### The design director

`loop/design.mjs` holds the design director's steps (`lib/design-agent.mjs`
says what it is asked and checks each answer):

- **plan** sets the sprint's moves before the build: one line of direction
  per ticket, which the brief carries. On an era's first sprint it also designs the era's row from the
  draft, against `lib/era-rules.mjs`, up to three tries before the draft stands.
- **era-file** adds the arrived era to `design/eras-designed.json` on the
  sprint's branch. The guard lets a sprint's branch add that one row and
  nothing else.
- **compose** looks at the homepage and the changed pages and writes the
  judgment to `compositions`. The finish job sets the pull request's
  "Composition" status, comments the notes, and starts the loop again when the
  sprint is out of balance, so the gate (`MAX_CHECKS` in `loop/calendar.mjs`)
  sends it to a rebalance or, after the third look, to the fallback.
- **fallback** sets the sprint's pages back to main in new commits, keeps the
  update's commits, and **carry** carries the sprint's features to the next
  roadmap. The fallback's own look is recorded as the fourth.

The planning calls and the build fall back to `claude-haiku-4-5` when the main
model is unavailable (`FALLBACK_MODEL`).

## Spend

The run stops building once it has spent $115 (`SPEND_STOP` in
`lib/spend.mjs`). Every call that costs money is written to `loop.spend`:

- **Planning and design:** `plan.mjs` and `loop/design.mjs` price each call
  from its token counts (`PRICES`) and add one row per step.
- **Builds:** the build job adds up what each agent run cost, from the
  action's execution file, or its full ceiling when the file has no cost
  (`loop/build-cost.mjs`). A separate job, on a fresh checkout of main,
  writes it (`loop/spend.mjs record`), so a failed build is still counted.
- **Before the ledger:** Sprint 1 and the launch are seeded as $1.00.

The gate reads the total each day. At the stop, a plan or a build becomes
`stopped`, and a rebalance becomes the fallback, so a sprint already built can
still merge and ship. The brief cuts the last build's ceiling to what is left.
The owner is emailed on the first stopped day. `node loop/spend.mjs total`
prints the total. A reset keeps the ledger.

## Resetting to Sprint 0

```sh
node reset.mjs                              # print what would be cleared
node reset.mjs --confirm reset-to-sprint-0  # clear it and re-seed Sprint 0
```

Save the database's data first. The reset runs in one transaction: the schema,
`db/reset-sprint-0.sql`, the Sprint 0 seed, every migration and the foundation
(`db/seed-foundation.sql`).

## Closing the pilot

The product opened on December 7, 2026 with a two-week pilot. On December 14
the pilot closed and the count began again at Sprint 1. Closing it is done once:

```sh
node close-pilot.mjs database                            # print what would move
node close-pilot.mjs database --confirm close-pilot      # close it
node close-pilot.mjs github --sprints 2                  # print what would move
node close-pilot.mjs github --sprints 2 --confirm close-pilot
```

or the `close-pilot` workflow, which runs both. Save the database's data first.

The database step runs `db/close-pilot.sql` and then the reset (`lib/setup.mjs`)
in one transaction. It copies every table to the `pilot` schema, append-only,
so the pilot's weeks stay whole, and records the move in `pilot.about`. The
spend ledger keeps every row, filed under Sprint 0, so the spend stop still
counts the pilot. Then the live tables are cleared and Sprint 0 and the
foundation are seeded again: Sprint 1 plans from the site's elements as they
stand (`db/seed-foundation.sql`) and from nothing the pilot planned.

The GitHub step moves each pilot week's release, with all its files, from
`sprint-NNNN` to `pilot-NN` ("Pilot, week N"), renames its branch to
`pilot-NN-build`, and renames and closes the board's project, so the next sync
starts a new one. The repository's own copies are `ledger/pilot-NN.json` and
`public/archive/pilot-NN`, listed under `pilot` in the archive's manifest.

Sprint 1 is the build-out: it builds 20 features on the larger budget, and
every sprint after it builds 15.

`node rehearse.mjs --pilot 2 --sprints 5` rehearses two pilot weeks, the close
and five sprints after it.

## The database

`db/schema.sql` creates the base tables and `db/seed-sprint-0.sql` writes
Sprint 0. The migrations in `db/migrations/` add the planning tables and the
loop's columns and status table, in order, and `db/seed-foundation.sql` adds the
site's elements. Each can be run more than once (`lib/setup.mjs`).

`003_record.sql` adds the ledger, the captures' checksums, the feature store
(`store.collections` and `store.entries`: append-only, structured values only,
a row cap per collection and 30 entries per visitor in ten minutes), the
release notes' posts and tokens (`loop.posts`, `loop.tokens`), and two roles
without login, `product_site` and `product_loop`, that can add rows but never
change or remove them. To use them, make a login role in Neon that belongs to
one and point that side's `DATABASE_URL` at it.

`004_design.sql` adds the design director's tables: `design_eras` (each era as
it arrived), `design_moves` (each sprint's moves) and `compositions` (every
look before a merge). All three are append-only.

`005_announcements.sql` adds `announcements`: each press release as Brand
wrote it, with its date and the lead it quotes. Append-only; a reset clears it
with the sprints.

`007_spend.sql` adds `loop.spend`, every dollar the run has spent, by sprint
and stage. Append-only, and kept through a reset.

`008_identity.sql` adds `role_models` (the organization each era learns from,
with its mission, practices and the three nominations) and `staff` (everyone
the departments have hired). Both are append-only: nobody leaves.

`010_customers.sql` adds `customers`: who the product is built for, one
profile per era. The first is the founding customer, solo founders
(`org/company/customer.md`); from the second era on, the identity meeting
writes the era's customer by the pen's mandate (Growth widens it to a segment
not served before, Brand describes it anew, Essence returns it to solo
founders; `org/lib/customer.mjs`). Append-only: every profile is kept, and
the plans and reviews read them all.

`011_app_project.sql` adds the app's project header (`app.project`) to the
foundation: /app opens on its project, the product itself, with who it is
built for this era and where its work stands.

`012_campaigns.sql` adds `campaigns`: each era's category and poster, as
Brand wrote them, with the setting the poster is shown in and the address its
code opens. Append-only: every campaign is kept. It also adds the partners
page's elements (`partners.head`, `partners.list`) to the foundation.

`009_intranet.sql` adds `intranet_docs`, every document filed on the
intranet, with whether the records review checked or flagged it. Append-only.

`migrate.mjs` applies every migration to a database, and the
loop runs it before each plan, so a migration added after the last reset is in
place before anything needs it.

## Layout

| Path | What it holds |
| --- | --- |
| `plan.mjs` | Plans the next sprint |
| `record.mjs`, `record-check.mjs` | Records every page of the product, and checks the record |
| `prologue.mjs` | Keeps the work before Sprint 1 |
| `intranet.mjs`, `lib/intranet/` | The intranet: its documents, the record pages and what the planners read |
| `company/` | The founding set |
| `rehearse.mjs` | Rehearses several sprints on an empty local database |
| `reset.mjs` | Resets a database to Sprint 0 |
| `close-pilot.mjs`, `db/close-pilot.sql` | Closes the pilot and carries what it built into Sprint 0 |
| `migrate.mjs` | Applies every migration to a database |
| `lib/announcement.mjs`, `lib/prompts/announce.mjs` | Brand's launch release and the launch post |
| `lib/campaign.mjs`, `lib/prompts/campaign.mjs` | Brand's campaign each era: the category and the poster |
| `lib/social.mjs`, `lib/prompts/social.mjs` | Brand's social copywriter and the week's post |
| `loop/` | The daily loop's steps |
| `loop/design.mjs`, `lib/design-agent.mjs`, `lib/era-rules.mjs` | The design director |
| `lib/setup.mjs` | The database's setup files, in order |
| `lib/planner.mjs` | The order of the planning calls and the checks |
| `lib/prompts/` | What each call is told |
| `lib/departments.mjs`, `lib/roster.mjs` | The departments, their leads and titles |
| `lib/roadmap.mjs`, `lib/targets.mjs`, `lib/restatement.mjs` | The rules |
| `lib/schemas.mjs` | The structured output each call returns |
| `lib/context.mjs`, `lib/persist.mjs` | Reading and writing the record |
| `lib/release.mjs` | Storing files on the sprint's release |
| `lib/board.mjs`, `loop/board.mjs` | The team's board, and its picture at each ship |
| `lib/spend.mjs`, `loop/spend.mjs`, `loop/build-cost.mjs` | The spend ledger and the $115 stop |
| `lib/record.mjs`, `lib/record-db.mjs` | Freezing pages, the ledger, and writing it to the database |
