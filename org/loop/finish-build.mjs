#!/usr/bin/env node
// Records a finished build: which of the sprint's tickets were built (read
// from the commit messages, which start with the ticket id), the roadmap's
// "built" events for the features among them, the pull request, and the
// time the build finished. Tickets left unbuilt stay open on the roadmap and
// carry forward to the next sprint's plan.
//
//   node finish-build.mjs <sprint> --built PM-3-1,PM-3-2 --pr 41
//   node finish-build.mjs <sprint> --log subjects.txt --pr 41
//
// --log reads the commit subjects (one per line, as `git log --format=%s`
// prints them) and takes the built tickets from them.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { arg, setOutput } from "./lib.mjs";

// Ticket ids named at the start of commit subjects, in order, without repeats.
export function ticketsInCommits(subjects, sprint) {
  const pattern = new RegExp(`^(PM-${sprint}-\\d+)\\b`);
  const ids = [];
  for (const s of subjects) {
    const m = pattern.exec(s.trim());
    if (m && !ids.includes(m[1])) ids.push(m[1]);
  }
  return ids;
}

async function main() {
  const n = Number(process.argv[2]);
  const log = arg("log", null);
  const built = log
    ? ticketsInCommits(readFileSync(log, "utf8").split("\n").reverse(), n)
    : (arg("built", "") || "").split(",").filter(Boolean);
  const pr = Number(arg("pr", "")) || null;
  if (!Number.isInteger(n) || n < 1) {
    console.error("Usage: node finish-build.mjs <sprint> --built <ids> --pr <number>");
    process.exit(1);
  }
  const db = connect();
  try {
    await db.transaction(async (tx) => {
      const tickets = await tx.query(`select id, kind, roadmap_id from tickets where sprint_number = $1`, [n]);
      const known = new Set(tickets.map((t) => t.id));
      const unknown = built.filter((id) => !known.has(id));
      if (unknown.length) throw new Error(`Not tickets of Sprint ${n}: ${unknown.join(", ")}.`);

      // Items built now: their last built or carried event is "built", or
      // they have shipped. A feature taken back by the fallback is open again.
      const latest = await tx.query(
        `select distinct on (item_id) item_id, event from roadmap_events
          where event in ('built', 'carried', 'shipped') and item_id = any($1)
          order by item_id, (event = 'shipped') desc, id desc`,
        [tickets.map((t) => t.roadmap_id).filter(Boolean)],
      );
      const already = new Set(latest.filter((r) => r.event !== "carried").map((r) => r.item_id));
      for (const t of tickets) {
        if (t.kind !== "feature" || !t.roadmap_id || !built.includes(t.id) || already.has(t.roadmap_id)) continue;
        await tx.query(`insert into roadmap_events (item_id, sprint_number, event) values ($1, $2, 'built')`, [
          t.roadmap_id,
          n,
        ]);
      }
      await tx.query(`update sprints set built_at = now(), pr_number = $2 where number = $1`, [n, pr]);
    });
    const total = (await db.query(`select count(*)::int as c from tickets where sprint_number = $1`, [n]))[0].c;
    setOutput("built", built.length);
    setOutput("ids", built.join(","));
    setOutput("total", total);
    console.log(`Sprint ${n}: ${built.length} of ${total} tickets built${pr ? `, pull request #${pr}` : ""}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
