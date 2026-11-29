#!/usr/bin/env node
// Assembles the engineer's brief for one sprint: each ticket, the element it
// acts on, and the requirements the other two departments added to it. The
// engineer gets the tickets only, never the PRD or the vision.
//
//   node build-prompt.mjs <sprint> --out <file>
//
// Outputs: title (the PRD title, for the pull request), tickets (the count),
// budget (the spend ceiling for this build, in dollars).

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { arg, setOutput } from "./lib.mjs";

// The weekly build's spend ceiling. On an era's first sprint the ceiling is a
// little lower, so the era's design fits under the key's $10 monthly cap.
export const BUDGET = 1.85;
export const ERA_SPRINT_BUDGET = 1.6;
export const isEraStart = (n) => n > 1 && n <= 52 && (n - 1) % 4 === 0;
export const budgetFor = (n) => (isEraStart(n) ? ERA_SPRINT_BUDGET : BUDGET);

const parse = (v) => (Array.isArray(v) ? v : typeof v === "string" ? JSON.parse(v || "[]") : []);

export function brief(n, tickets, requirements) {
  const lines = [
    `You are implementing Sprint ${n} of the product. Follow every rule in CLAUDE.md at the repository root, and DESIGN.md for every surface.`,
    "",
    "Build the tickets below in the order given. Each ticket names the element it acts on; the requirements under it come from the other departments and ship in the same change, on the same element.",
    "",
  ];
  for (const t of tickets) {
    const ac = parse(t.acceptance_criteria);
    lines.push(`### ${t.id}: ${t.title}  [${t.priority || "P?"} · ${t.estimate || "?"}]`);
    if (t.element_id) {
      const where = `${t.element_id}${t.route ? ` on ${t.route}` : ""}`;
      lines.push(
        t.kind === "update"
          ? `Update to ${where}: place the change over it with <Reversal sprint={${n}} department="${t.department}">, and mark the original beneath it with <Deprecated>. Nothing is removed.`
          : `Element: ${where}.`,
      );
    }
    if (t.description) lines.push(t.description);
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

const ticketOrder = (a, b) =>
  String(a.priority || "P9").localeCompare(String(b.priority || "P9")) ||
  Number(a.id.split("-")[2]) - Number(b.id.split("-")[2]);

async function main() {
  const n = Number(process.argv[2]);
  if (!Number.isInteger(n) || n < 1) {
    console.error("Usage: node build-prompt.mjs <sprint> --out <file>");
    process.exit(1);
  }
  const db = connect();
  try {
    const [sprint] = await db.query(`select number, prd->>'title' as title from sprints where number = $1`, [n]);
    if (!sprint) throw new Error(`Sprint ${n} has not been planned.`);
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
    if (!tickets.length) throw new Error(`Sprint ${n} has no tickets.`);
    const requirements = await db.query(
      `select r.ticket_id, r.department, r.property, r.note
         from ticket_requirements r join tickets t on t.id = r.ticket_id
        where t.sprint_number = $1 order by r.ticket_id, r.department`,
      [n],
    );
    writeFileSync(arg("out", "prompt.md"), brief(n, tickets, requirements));
    setOutput("title", sprint.title || `Sprint ${n}`);
    setOutput("tickets", tickets.length);
    setOutput("budget", budgetFor(n).toFixed(2));
    console.log(`Prepared the build for Sprint ${n}: ${tickets.length} tickets, ceiling $${budgetFor(n).toFixed(2)}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
