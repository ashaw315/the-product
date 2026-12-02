#!/usr/bin/env node
// Writes the pull request for a sprint's build: a clean title and a
// professional description, from the sprint's plan and the tickets the build
// finished. Every pull request the loop opens follows this standard.
//
//   node pr-body.mjs <sprint> --built PM-3-1,PM-3-2 --out body.md
//   node pr-body.mjs <sprint> --log subjects.txt --out body.md
//
// Outputs: title, ids.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { arg, setOutput } from "./lib.mjs";
import { ticketsInCommits } from "./finish-build.mjs";
import { bareTitle } from "../lib/titles.mjs";

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

export function prTitle(n, prdTitle) {
  const title = bareTitle(prdTitle).replace(/[.]+$/, "");
  return `Sprint ${n}: ${title || "Weekly release"}`;
}

export function prBody({ sprint, tickets, built }) {
  const prd = typeof sprint.prd === "string" ? JSON.parse(sprint.prd) : sprint.prd || {};
  const done = tickets.filter((t) => built.includes(t.id));
  const open = tickets.filter((t) => !built.includes(t.id));
  const lines = ["## Summary", ""];
  lines.push(clean(prd.proposed_solution) || clean(prd.problem_statement) || `The release for Sprint ${sprint.number}.`);
  lines.push("", "## What changed", "");
  for (const t of done) lines.push(`- **${t.id}** ${clean(t.title)}${t.route ? ` (\`${t.route}\`)` : ""}`);
  if (!done.length) lines.push("- No tickets were completed in this build.");
  if (open.length) {
    lines.push("", "## Carried forward", "");
    for (const t of open) lines.push(`- **${t.id}** ${clean(t.title)}`);
    lines.push("", `These stay on the roadmap and lead the plan for Sprint ${sprint.number + 1}.`);
  }
  const metrics = Array.isArray(prd.success_metrics) ? prd.success_metrics.map(clean).filter(Boolean) : [];
  if (metrics.length) {
    lines.push("", "## Success metrics", "");
    for (const m of metrics) lines.push(`- ${m}`);
  }
  lines.push(
    "",
    "## How it was tested",
    "",
    "- Each ticket ships with tests for its acceptance criteria.",
    "- Lint, build and the full test suite pass before every commit and again in CI.",
    "- Protected paths and the word list are checked with main's own copies before this pull request is opened.",
    "",
    "## Notes",
    "",
    `Planned by ${sprint.department || "the product"}${sprint.pm_name ? `, led by ${clean(sprint.pm_name)}, ${clean(sprint.pm_title)}` : ""}. Full specification: \`/specs/${sprint.number}\`.`,
  );
  return lines.join("\n");
}

async function main() {
  const n = Number(process.argv[2]);
  const log = arg("log", null);
  const built = log
    ? ticketsInCommits(readFileSync(log, "utf8").split("\n").reverse(), n)
    : (arg("built", "") || "").split(",").filter(Boolean);
  const db = connect();
  try {
    const [sprint] = await db.query(
      `select number, department, pm_name, pm_title, prd from sprints where number = $1`,
      [n],
    );
    if (!sprint) throw new Error(`Sprint ${n} has not been planned.`);
    const tickets = await db.query(
      `select t.id, t.title, coalesce(e.route, i.route) as route
         from tickets t
         left join elements e on e.id = t.element_id
         left join roadmap_items i on i.id = t.roadmap_id
        where t.sprint_number = $1`,
      [n],
    );
    tickets.sort((a, b) => Number(a.id.split("-")[2]) - Number(b.id.split("-")[2]));
    const prd = typeof sprint.prd === "string" ? JSON.parse(sprint.prd) : sprint.prd;
    writeFileSync(arg("out", "pr-body.md"), prBody({ sprint, tickets, built }));
    setOutput("title", prTitle(n, prd?.title));
    setOutput("ids", built.join(","));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
