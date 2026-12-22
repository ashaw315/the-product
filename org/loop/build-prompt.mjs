#!/usr/bin/env node
// Assembles the engineer's brief for one sprint: each ticket, the element it
// acts on, and the requirements the other two departments added to it. The
// engineer gets the tickets only, never the PRD or the vision.
//
//   node build-prompt.mjs <sprint> --out <file>
//   node build-prompt.mjs <sprint> --out <file> --rebalance
//
// With --rebalance it writes the brief for a rebalance instead: the design
// director's notes from the sprint's last composition check.
//
// Outputs: title (the PRD title, for the pull request), tickets (the count),
// budget (the spend ceiling for this build, in dollars: the sprint's own,
// cut to what is left before the run's stop in lib/spend.mjs). When too
// little is left, it writes no brief and fails.

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { arg, setOutput } from "./lib.mjs";
import { buildBudget, dollars, spentSoFar, SPEND_STOP } from "../lib/spend.mjs";
import { BUILD_OUT_SPRINT } from "../lib/roadmap.mjs";

// The weekly build's spend ceiling. On an era's first sprint the ceiling is a
// little lower, so the era's design fits under the key's $10 monthly cap.
export const BUDGET = 1.85;
export const ERA_SPRINT_BUDGET = 1.6;
export const isEraStart = (n) => n > 1 && n <= 52 && (n - 1) % 4 === 0;
// The build-out sprint (Sprint 1) builds the bulk of the product at once, so
// its ceiling is higher. It is a ceiling, not a spend: a build-out of twenty
// features has spent about $0.71.
export const BUILD_OUT_BUDGET = 5;
export const budgetFor = (n) => (n === BUILD_OUT_SPRINT ? BUILD_OUT_BUDGET : isEraStart(n) ? ERA_SPRINT_BUDGET : BUDGET);
// A rebalance only moves what is there, so its ceiling is small.
export const REBALANCE_BUDGET = 0.4;

const parse = (v) => (Array.isArray(v) ? v : typeof v === "string" ? JSON.parse(v || "[]") : []);

// The homepage shows only its current words. An update there rewrites the
// element in place; everywhere else an update is laid over the original as a
// Reversal, with the original kept beneath it.
export function onHomepage(t) {
  return t.route === "/" || /^home\./.test(t.element_id ?? "");
}

// design: { moves: { moves: [{ ticket_id, move }] } } from the design
// director, when it has chosen them for this sprint.
export function brief(n, tickets, requirements, design = {}) {
  const moveFor = (id) => design.moves?.moves?.find((m) => m.ticket_id === id)?.move;
  const lines = [
    `You are implementing Sprint ${n} of the product. Follow every rule in CLAUDE.md at the repository root, and DESIGN.md for every surface.`,
    "",
    "Build the tickets below in the order given. Each ticket names the element it acts on; the requirements under it come from the other departments and ship in the same change, on the same element. A ticket's design note comes from the design director: place the work as it says, so the page stays balanced.",
    "",
  ];
  for (const t of tickets) {
    const ac = parse(t.acceptance_criteria);
    lines.push(`### ${t.id}: ${t.title}  [${t.priority || "P?"} · ${t.estimate || "?"}]`);
    if (t.element_id) {
      const where = `${t.element_id}${t.route ? ` on ${t.route}` : ""}`;
      lines.push(
        t.kind !== "update"
          ? `Element: ${where}.`
          : onHomepage(t)
            ? `Update to ${where}: rewrite the element in place with the new words, keeping its data-element id. The homepage shows only its current words: no <Reversal>, no <Deprecated>, no update label, and the earlier words leave the page (the changelog keeps them). Each sentence is set in one style; never set words inside it as a label or eyebrow. Its words are the product's own, written for a customer; they never describe the card, the slot or the layout.`
            : `Update to ${where}: place the change over it with <Reversal sprint={${n}} department="${t.department}">, square to the grid at the width of its column, and mark the original beneath it with <Deprecated>. Nothing is removed. Its words are the product's own, written for a customer; they never describe the card, the slot or the layout.`,
      );
    }
    if (t.description) lines.push(t.description);
    const move = moveFor(t.id);
    if (move) lines.push(`Design: ${move}`);
    if (ac.length) lines.push("Acceptance criteria:", ...ac.map((a) => `- ${a}`));
    const reqs = requirements.filter((r) => r.ticket_id === t.id);
    if (reqs.length) {
      lines.push("Requirements from review:", ...reqs.map((r) => `- ${r.department} (${r.property}): ${r.note}`));
    }
    lines.push("");
  }
  lines.push(
    "How to finish:",
    `1. You are on the branch sprint-${n}-build. Commit once per ticket, with a message that starts with the ticket id, for example "${tickets[0]?.id ?? `PM-${n}-1`}: <what it does>".`,
    "2. Before every commit, make sure `npm run lint`, `npm run build` and `npm test` pass.",
    "3. Do not push, open a pull request or merge. The release process does that when the build finishes.",
    "4. Do not touch any protected path (see CLAUDE.md).",
  );
  return lines.join("\n");
}

// The brief for a rebalance: the design director's notes on the pages that
// lost their balance. The work stays; only placement, scale and color change.
export function rebalanceBrief(n, check) {
  const repair = check.notes?.repair === true;
  const lines = repair
    ? [
        `You are repairing Sprint ${n} of the product before it merges. Follow every rule in CLAUDE.md at the repository root, and DESIGN.md for every surface.`,
        "",
        `The record pressed every feature on the built site (check ${check.attempt}). ${check.notes?.notes ?? ""}`,
        "",
        "Fix only what is named below, on the pages named. Every element stays, in its order and place; nothing is removed.",
        "",
      ]
    : [
        `You are rebalancing Sprint ${n} of the product before it merges. Follow every rule in CLAUDE.md at the repository root, and DESIGN.md for every surface.`,
        "",
        `The design director checked the sprint's render (check ${check.attempt}) and found it out of balance.${check.notes?.notes ? ` ${check.notes.notes}` : ""}`,
        "",
        "Change only placement, scale and color, on the pages named below. Every element stays, in its order, and every feature keeps working; nothing is removed.",
        "",
      ];
  const items = check.notes?.rebalance ?? [];
  if (items.length) for (const r of items) lines.push(`### ${r.route}`, r.instruction, "");
  else
    lines.push(
      `### ${check.routes.join(", ")}`,
      "Bring each page back into balance: a clear hierarchy and room to breathe, with every layer placed as a deliberate move.",
      "",
    );
  lines.push(
    "How to finish:",
    `1. You are on the branch sprint-${n}-build. Commit once per page, with a message that starts with "Rebalance", for example "Rebalance ${items[0]?.route ?? "/"}: <what moved>".`,
    "2. Before every commit, make sure `npm run lint`, `npm run build` and `npm test` pass.",
    "3. Do not push, open a pull request or merge. The release process does that when the build finishes.",
    "4. Do not touch any protected path (see CLAUDE.md).",
  );
  return lines.join("\n");
}

const ticketOrder = (a, b) =>
  String(a.priority || "P9").localeCompare(String(b.priority || "P9")) ||
  Number(a.id.split("-")[2]) - Number(b.id.split("-")[2]);

// A sprint's tickets, in build order, with the route each acts on, and the
// requirements the reviewing departments added.
export async function loadTickets(db, n) {
  const tickets = (
    await db.query(
      `select t.id, t.title, t.description, t.acceptance_criteria, t.priority, t.estimate, t.kind,
              t.department, t.element_id, coalesce(e.route, i.route) as route
         from tickets t
         left join elements e on e.id = t.element_id
         left join roadmap_items i on i.id = t.roadmap_id
        where t.sprint_number = $1`,
      [n],
    )
  ).sort(ticketOrder);
  const requirements = await db.query(
    `select r.ticket_id, r.department, r.property, r.note
       from ticket_requirements r join tickets t on t.id = r.ticket_id
      where t.sprint_number = $1 order by r.ticket_id, r.department`,
    [n],
  );
  return { tickets, requirements };
}

async function main() {
  const n = Number(process.argv[2]);
  if (!Number.isInteger(n) || n < 1) {
    console.error("Usage: node build-prompt.mjs <sprint> --out <file> [--rebalance]");
    process.exit(1);
  }
  const db = connect();
  try {
    const [sprint] = await db.query(`select number, prd->>'title' as title from sprints where number = $1`, [n]);
    if (!sprint) throw new Error(`Sprint ${n} has not been planned.`);
    const rebalance = process.argv.includes("--rebalance");
    const spent = await spentSoFar(db);
    const budget = buildBudget(rebalance ? REBALANCE_BUDGET : budgetFor(n), spent);
    if (budget === null) {
      throw new Error(`The run has spent ${dollars(spent)} of its ${dollars(SPEND_STOP)} stop, so Sprint ${n} is not built.`);
    }
    const left = `${dollars(SPEND_STOP - spent)} left before the stop`;
    if (rebalance) {
      const [check] = await db.query(
        `select attempt, balanced, routes, notes from compositions where sprint_number = $1 order by attempt desc limit 1`,
        [n],
      );
      if (!check || check.balanced) throw new Error(`Sprint ${n} has no unbalanced check to answer.`);
      writeFileSync(arg("out", "prompt.md"), rebalanceBrief(n, check));
      setOutput("title", sprint.title || `Sprint ${n}`);
      setOutput("budget", budget.toFixed(2));
      console.log(`Prepared the rebalance of Sprint ${n} after check ${check.attempt}, ceiling ${dollars(budget)} (${left}).`);
      return;
    }
    const { tickets, requirements } = await loadTickets(db, n);
    if (!tickets.length) throw new Error(`Sprint ${n} has no tickets.`);
    const [moves] = await db.query(`select moves from design_moves where sprint_number = $1`, [n]);
    writeFileSync(arg("out", "prompt.md"), brief(n, tickets, requirements, { moves: moves?.moves }));
    setOutput("title", sprint.title || `Sprint ${n}`);
    setOutput("tickets", tickets.length);
    setOutput("budget", budget.toFixed(2));
    console.log(
      `Prepared the build for Sprint ${n}: ${tickets.length} tickets${moves ? ", with the design director's moves" : ""}, ceiling ${dollars(budget)} (${left}).`,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
