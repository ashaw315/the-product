# DESIGN.md — the design book of the product

This book governs how the product looks, reads and moves in every sprint.
Every build follows it. It is read-only for builds: changes to it, to
`design/` and to `app/globals.css` and `app/layout.tsx` come only through the
design pass.

## Principles

0. **High-end, always.** The product is held to the standard of Apple's
   product pages, in finish only: it keeps its own faces, colors and marks.
   Every page is slick, high-end and exact: restraint, generous space, precise
   type, few elements each placed with care, color used sparingly, motion that
   is smooth and purposeful. Nothing looks improvised, playful or handmade.
1. **Composition comes first.** Every page is composed before it is filled.
   A new feature earns its place in the layout; it never just lands at the
   bottom of the page. The page stays painterly and balanced at any density.
2. **The work always builds.** Each sprint adds to what came before. Nothing is
   removed to make room; older work is superseded, marked and archived.
3. **A robust foundation.** The era table, the marks and the motion toolbox are
   fixed and tested. Surfaces are built from them, never around them.
4. **Every color is solid.** No transparency, no opacity fades, no gradients
   that fade to nothing. Changes are shown with opaque patches and wipes.
5. **Square and serious.** The product is a serious company's product, and it
   looks it. Every card, patch and band sits square to the grid, aligned to its
   column, at a size the grid gives it. Nothing is tilted, skewed or rotated,
   and no card overlaps another card.

## The frame

The product presents itself as a software company presenting its product,
an autonomous product team: a navigation bar with one button, "Open the
app"; a hero with the line, what the product is and the way in; the app
itself, live, in a window, showing this week's run; how it works, a stage at a
time; a changelog, pricing, a company page and a status page. The app at
`/app` is a workspace: a sidebar of views and teams beside the view it shows,
in solid tiles. The
homepage shows real things only: no invented customers, logos, quotes or
figures, and no internal measures. The footer
gives the release: "Version 2.2 · Refinement". The
copy is plain, confident and specific, in the voice of a company that ships
every week. Copy speaks to the customer about the product. It never describes
the page itself: not its slots, cards, grid, layout or the rules it follows.

## Type

| Role | Face | Notes |
|---|---|---|
| House sans | Archivo, variable | Width 62 to 125, weight 100 to 900. Every era's display cut. |
| Serif companion | Newsreader, variable | Introduced in era 7, the first rebrand. |
| Figures | Spline Sans Mono | 400 and 500. Figures, sprint numbers and stamps only. Never for labels. |

All three are open-license and load through `next/font` in `app/layout.tsx`.
Use the classes `.face`, `.declarative`, `.heading`, `.label` and `.mono`, or the
`--era-face`, `--era-stretch`, `--era-weight`, `--era-case` and
`--era-tracking` variables. Never name a font or a weight directly.

## Color

Cobalt is the product's color. It runs through every era: as the accent in
eras 1 to 11 and 13, and as the ground in era 12. Each era sets four solid
colors, and surfaces read them as variables:

| Variable | Use |
|---|---|
| `--era-ground` | The page. |
| `--era-ink` | Text and rules. Passes 7:1 on the ground in every era. |
| `--era-accent` | The cobalt lineage: status, highlights, the progress bar. Passes 3:1. |
| `--era-second` | Planes and quiet panels. |
| `--era-fill` | The panel fill the era can carry text on (`--era-second` or the ground). |

`--ink-30` and `--ink-12` are solid mixes of ink into the ground, for secondary
text and hairlines.

## The eras

The product's identity grows over 52 sprints as thirteen eras of four sprints
each. The full table is `design/eras.json`; `eraForSprint(n)` returns the era
for a sprint, and the layout applies it to the whole site.

| Era | Sprints | Name | Face | Weight | Case | Ground | Accent | Radius | Rule | Ornament |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1–4 | Foundation | Archivo 100% | 600 | lower | `#ffffff` | `#1f3fd6` | 6px | hairline 1px | none |
| 2 | 5–8 | Refinement | Archivo 100% | 650 | lower | `#fafaf7` | `#1f3fd6` | 8px | hairline 1px | index numerals |
| 3 | 9–12 | Scale | Archivo 110% | 650 | lower | `#f4f5f7` | `#1f3fd6` | 8px | hairline 1px | pill badges |
| 4 | 13–16 | Precision | Archivo 110% | 600 | lower | `#ffffff` | `#1a37c4` | 8px | hairline 1px | corner ticks |
| 5 | 17–20 | Keynote | Archivo 110% | 800 | lower | `#08090c` | `#5b77ff` | 8px | hairline 1px | corner ticks |
| 6 | 21–24 | Ecosystem | Archivo 110% | 800 | lower | `#ffffff` | `#1f3fd6` | 12px | hairline 1px | glyph chips |
| 7 | 25–28 | Editorial (rebrand) | Newsreader | 400 | sentence | `#f3ede2` | `#1b2f9e` | 0 | double 4px | folios |
| 8 | 29–32 | Signal | Archivo 62% | 900 | upper | `#ffe14d` | `#1f3fd6` | 0 | double 4px | folios |
| 9 | 33–36 | Annual Review | Newsreader | 300 | sentence | `#f6f3ec` | `#1b2f9e` | 0 | double 4px | folios |
| 10 | 37–40 | Velocity | Archivo 125% | 800 | lower | `#ffffff` | `#2747ff` | 0 | double 4px | folios |
| 11 | 41–44 | Depth | Archivo 125% | 500 | lower | `#0b1222` | `#7088ff` | 0 | hairline 1px | folios |
| 12 | 45–48 | Horizon (rebrand) | Archivo 125% | 900 | upper | `#1f3fd6` | `#ffe14d` | 0 | heavy 6px | full-bleed bands |
| 13 | 49–52 | Core | Archivo 100% | 650 | lower | `#ffffff` | `#2645e6` | 6px | hairline 1px | none |

Sprint 0 uses era 1. The closing Sprint 53 stays in era 13.

The table is the draft. Each era from 2 to 13 is designed on arrival: on the
era's first sprint (5, 9, 13 … 49) the design director looks at the site as it
stands and sets that era's row, keeping every rule below. A row that breaks a
rule is redrawn, up to three times; after that the drafted row stands. Each
arrived era is kept in `design/eras-designed.json`, with the sprint it arrived
on, and `/eras` shows every era so far, newest first, as it was set.

### How the year builds

- **Eras 1 to 6** refine and widen the house sans. Era 5 is the first keynote,
  on a dark ground.
- **Era 7** is the first rebrand: it introduces the serif companion and an
  editorial voice.
- **Eras 8 to 11** are louder, faster cuts of the same two families. Era 11 is
  the second dark ground.
- **Era 12** is the second rebrand: everything at full scale, on cobalt.
- **Era 13** returns to the core: era 1's identity, reissued.

### Rules the table keeps

- Every era's display face is a cut of Archivo or Newsreader.
- Cobalt runs through every era.
- Each era changes two to four of its nine columns from the one before. The
  rebrand eras 7 and 12, and the return in era 13, may change more.
- Eras 5 and 11 are the only dark grounds. Consecutive eras never share a ground.
- Era 13 reissues era 1, changing only the weight and a slightly brighter cobalt.
- Every ink passes 7:1 and every accent 3:1 on its ground.
- `tests/design.test.ts` checks all of these on every build.

### Each era's tagline

1 One product, stated plainly. · 2 The same product, considered more carefully.
· 3 Built for every team that will use it. · 4 Every measurement, accounted for.
· 5 The product, on stage. · 6 One product, many surfaces.
· 7 A company with something to say. · 8 Unmissable, by design.
· 9 A considered account of the year so far. · 10 Faster, at every step.
· 11 Room to think. · 12 Everything we have built, at full scale.
· 13 Back to what made us.

## The line

The product's line is **Built for what comes next.** It is set as written in
every era, on two lines: "Built for" / "what comes next." The case column never
applies to it.

`<Line era={era} />` draws it as one composed knot: a copy for every era so far,
each in its era's cut, on a tight fixed orbit around the first, with the current
era on top in its ink and the earlier eras beneath it as a quiet tint of the
ground. By Sprint 52 the knot holds thirteen copies. Place it in the hero and
nowhere else. Never restyle it, recolor it, resize its copies or set its text.

## The marks

Import from `@/design`.

| Mark | Use |
|---|---|
| `<Reversal sprint department>` | A change that supersedes earlier work. A solid, opaque patch set over what it changes, square to the grid at the width of its column, labelled "Update · Sprint N · Department". Never tilted, never transparent. |
| `<Deprecated era sprint />` | A formal notice over a superseded surface: a hairline rule on a quiet tint of the previous era's ground. |
| `<Scaffold />` | "In development": a quiet solid pill on a surface that is still being built. |
| `<Lineage era />` | The lineage stamp, e1 › e2 › … |
| `<EraLabel era />` | The era as a release: "Version 3 · Scale". |

Departments are Essence, Growth and Brand.

## The parts

Every page is built from the same parts, imported from `@/design`, so the
product reads as one product at any density. Pages compose the parts; they
never restyle them.

| Part | Use |
|---|---|
| `<PageHeader eyebrow title lede />` | The head of every page: a short eyebrow in the accent, the title set large, one lede. |
| `<Section eyebrow title lede>` | One scene: one headline and its parts. |
| `<Figures>` and `<Figure value label note />` | Live figures, each on a solid tile, the value set large. |
| `<Cards>` and `<Card eyebrow title foot>` | Equal tiles for related things: a release, a person, what is next. |
| `<Rows>` and `<Row meta title href aside>` | A list on hairlines: a date or number at the left, the title and body, a badge at the right. |
| `<Badge tone>` | A status: a quiet pill with a solid dot (`live`, `done`, `warn`). |
| `<Empty title>` | What a list shows before it has anything in it. |
| `<More href>` | An onward link with the accent arrow. |
| `.button`, `.button-quiet`, `.choices` | The one main action, a second action, and a choice of answers as a segmented control. |
| `.actions` | A row of buttons: the one main action, then its quiet companions. |
| `.key-terms` | A list of terms and their plain definitions, on hairlines. |
| `.subnav` | A section's own pages as one quiet segmented control above the page head. |
| `<Workspace>`, `<RunView>`, `<SprintList>`, `<TaskList>`, `<ReleaseList>` | The app's own pieces (`app/components/Workspace.tsx`): the workspace frame and its views. The homepage shows them live; new views of the app are built beside them. |
| `.window` | The app shown on a page: a solid frame with soft corners and three quiet dots. |
| `.feature` | A feature on the homepage: what it does at the left, the view that does it at the right. |
| `.closing` | The page's last call: one line and the way in, centered. |

Every page except the homepage, the eras and the evolution opens with the
`PageHeader` and sets no inline style. The guard holds each changed page to
this, and `tests/parts-rule.test.ts` holds the whole site to it.

The site has one menu: the nav bar's links and the footer's map, both from
`design/site-links.ts`. A page joins the map there, through the design pass.

## Motion

Motion is generous: deep parallax, pinned scenes, wipes and split headlines.
Every surface uses the six pieces of the toolbox and nothing else.

| Piece | What it does |
|---|---|
| `<Scene>` | A section that owns its scroll range. Every other piece belongs to a scene. |
| `<Pin length>` | Holds its content while the scene scrolls past. `length` is in viewport heights. |
| `<Layer depth>` | A parallax plane. `depth` 0 stays put; 1 travels a third of the viewport. |
| `<Reveal>` | A solid wipe in from the bottom with a short move. Never opacity. `stagger` reveals children in turn. |
| `<SplitText text>` | A heading that arrives word by word through a clip. |
| `<ScrollColor to>` | The next era's ground wipes across the panel, tied to the scroll. |

```tsx
import { Scene, Layer, Reveal, SplitText, Line } from "@/design";

<Scene>
  <Layer depth={0.2} className="plane" />
  <Layer depth={0.6}><Line era={era} /></Layer>
  <SplitText as="h2" className="heading" text="Every measurement, accounted for." />
  <Reveal stagger>{panels}</Reveal>
</Scene>
```

Each era sets the ease and the beat (`--era-ease`, `--era-beat`). The sprint's
departments then adjust the toolbox through levers:

- **Growth** (0 to 3): deeper parallax, quicker beats, longer pins.
- **Essence** (0 to 4): strips one layer per step: split text, then parallax,
  then pins, then reveals.
- **Brand**: sets the era.

**Reduced motion and capture mode.** When a visitor asks for reduced motion, or
the page is opened with `?capture=1` for the archive and the book, every scene
renders at its end state with no smooth scrolling, and capture mode hides the
progress bar. Every surface must look complete in this still state.

## Composition at density

Each sprint ships more than the last, so pages grow dense. These rules keep a
dense page balanced:

1. **One focal point per scene.** The hero holds the line. Every other scene
   has one headline and one primary panel; everything else is subordinate.
2. **A twelve-column grid** inside `--gutter`. Panels span 3, 4, 6, 8 or 12
   columns. No panel is narrower than 3.
3. **Scale steps, not sizes.** Use `.declarative`, `.heading`, body and `.label`.
   Nothing sits between them.
4. **Planes carry groups.** Related features share one `.plane` or `.panel`;
   unrelated ones get their own scene.
5. **New features join a scene or open one.** When a scene holds more than six
   panels, open a new scene below it.
6. **Space follows the era.** Use `--space`, which scales with the era's density.
7. **Depth is for hierarchy.** Nearer layers are more important. Keep at most
   three depths in a scene.

### The launch-page finish

Every page reads like a launch page for a flagship product. These rules hold at
any density:

1. **One idea per screen.** Each scene opens with one large headline and gives
   it room; the hero holds the line alone on the first screen. A scene that
   tries to say two things becomes two scenes.
2. **Tiles, never boxes.** Planes, panels, metrics and updates are solid fills
   with soft corners (`.plane`, `.panel`, `.metric`, `<Reversal>`). Nothing is
   outlined in ink; hairlines are `--ink-12` and only separate rows.
3. **Quiet labels.** Labels are short, in sentence case, in the house sans at
   the `.label` size. Capitals and the mono face are for figures and stamps.
4. **Space before elements.** When a page feels busy, add space or open a new
   scene; never shrink type or squeeze columns to fit more in.
5. **Few, large, exact.** Fewer elements, set larger, aligned to the grid. One
   figure set big says more than six set small.

### The composition check

Before each sprint merges, the design director looks at the first screen of the
homepage and of every page the sprint changed, and judges whether each holds
its balance. A balanced sprint merges. One out of balance gets notes, page by
page, and a rebalance: a short build that changes only placement, scale and
color, with commits that start "Rebalance". The director looks again after each
rebalance, three times at most. If the pages are still out of balance after the
third look, the sprint's pages are set back to the last balanced release, the
update is kept, and the sprint's features carry to the next sprint's roadmap.
The judgment, its notes and every look are kept.

## Build pace

The product ships at full speed. Every sprint ships as many features as it can,
and every sprint's roadmap plans at least one more feature than the sprint
before. The count keeps rising through Sprint 52. Nothing pauses to
consolidate: superseded work is marked with a `<Reversal>` or `<Deprecated>`
and kept. The homepage is the exception: it shows only its current words, so an
update there rewrites the element in place and the changelog keeps the earlier
words.

Each build runs within a spend ceiling of $1.85 ($1.60 on a sprint that opens
a new era), which keeps the month within the product's $10 budget. Build tickets in priority order and commit after each
one, so every finished ticket ships. Tickets the ceiling leaves unbuilt carry
forward to the next sprint's roadmap. A rebalance runs within $0.40.

## What builds never do

- Edit `design/`, `DESIGN.md`, `app/globals.css` or `app/layout.tsx`.
- Restyle, recolor or set the text of the line.
- Name a font, a weight or a hex color directly; use the era variables.
- Use opacity, transparency or fades, in CSS or in motion.
- Write copy about the page itself (its slots, cards, layout or rules) instead
  of about the product.
- Add an animation library or a UI framework; the toolbox is the motion.
