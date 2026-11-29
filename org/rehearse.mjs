#!/usr/bin/env node
// Rehearses the planning job end to end on an empty local database.
//
//   node rehearse.mjs --sprints 3
//
// Builds the database from db/ (the schema, the Sprint 0 seed, every migration
// and the foundation, twice over, to prove each can be re-run), then runs the
// given number of sprints in a row through the loop's own steps: plan, record
// the build, ship and write the status line. Planning calls are answered by
// the rehearsal model, so nothing is sent to the API.
//
// Runs only against a local database (localhost or 127.0.0.1).

import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { setupStatements } from "./lib/setup.mjs";
import { connect } from "./lib/db.mjs";
import { readState, previousTickets, originalTickets } from "./lib/context.mjs";
import { rehearsalModel } from "./lib/model.mjs";
import { planSprint } from "./lib/planner.mjs";
import { savePlan } from "./lib/persist.mjs";

const { values: args } = parseArgs({ options: { sprints: { type: "string", default: "3" } } });
const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) {
  console.error("The rehearsal runs only against a local database. Set DATABASE_URL to one on localhost.");
  process.exit(1);
}

const step = (script, ...argv) =>
  execFileSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...argv], {
    env: { ...process.env, DATABASE_URL: url, GITHUB_OUTPUT: "", GITHUB_STEP_SUMMARY: "" },
    encoding: "utf8",
  });

const db = connect(url);
try {
  const [{ count }] = await db.query("select count(*)::int as count from pg_tables where schemaname = 'public'");
  if (count) throw new Error("The rehearsal needs an empty database.");

  const setup = setupStatements();
  for (const pass of [1, 2]) for (const { sql } of setup) await db.query(sql);
  console.log(`Database ready: ${setup.map((s) => s.label).join(", ")}, each applied twice.`);

  const model = rehearsalModel();
  for (let i = 0; i < Number(args.sprints); i++) {
    const state = await readState(db);
    const n = state.last.number + 1;
    const open = state.items.filter((item) => !item.built).map((item) => item.id);
    const plan = await planSprint({
      state,
      previousTickets: await previousTickets(db, n - 1),
      originals: await originalTickets(db, open),
      model,
    });
    await savePlan(db, plan);
    const built = plan.tickets.map((t) => t.id).join(",");
    step("./loop/finish-build.mjs", String(n), "--built", built, "--pr", String(100 + n));
    step("./loop/ship.mjs", String(n), "--pr", String(100 + n));
    step("./loop/status.mjs", "--sprint", String(n), "--action", "ship", "--outcome", "success", "--note", "rehearsal");
    console.log(
      `Sprint ${n}: ${plan.department}, ${plan.tickets.length} tickets ` +
        `(${plan.carried.length} carried, ${plan.update ? 1 : 0} update, ${plan.newItems.length} new), ` +
        `${plan.requirements.length} requirements.`,
    );
  }

  const checks = await db.query(`
    select
      (select count(*)::int from sprints where number > 0) as sprints,
      (select count(*)::int from sprints where number > 1 and release_notes is null) as missing_release_notes,
      (select count(*)::int from restatements) as restatements,
      (select count(*)::int from roadmap_items) as roadmap_items,
      (select count(*)::int from reversals) as updates,
      (select count(*)::int from sprints where number > 0 and shipped_at is null) as unshipped,
      (select count(*)::int from roadmap_events where event = 'shipped') as shipped_events,
      (select count(*)::int from loop_status) as status_lines`);
  const c = checks[0];
  const expected = Number(args.sprints);
  if (
    c.sprints !== expected ||
    c.missing_release_notes ||
    c.restatements !== expected * 3 ||
    !c.updates ||
    c.unshipped ||
    !c.shipped_events ||
    c.status_lines !== expected
  ) {
    throw new Error(`The rehearsal's record is incomplete: ${JSON.stringify(c)}`);
  }
  console.log(`Rehearsal complete: ${JSON.stringify(c)}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
