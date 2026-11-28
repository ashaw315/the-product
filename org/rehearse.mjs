#!/usr/bin/env node
// Rehearses the planning job end to end on an empty local database.
//
//   node rehearse.mjs --sprints 3
//
// Builds the database from db/schema.sql, the Sprint 0 seed and every
// migration (the migrations twice, to prove they can be re-run), adds the
// foundation's elements, then plans the given number of sprints in a row,
// marking each one built before planning the next. Planning calls are
// answered by the rehearsal model, so nothing is sent to the API.
//
// Runs only against a local database (localhost or 127.0.0.1).

import { readFileSync, readdirSync } from "node:fs";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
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

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const sql = (path) => readFileSync(root(path), "utf8");
const migrations = readdirSync(root("db/migrations")).filter((f) => f.endsWith(".sql")).sort();

const db = connect(url);
try {
  const [{ count }] = await db.query("select count(*)::int as count from pg_tables where schemaname = 'public'");
  if (count) throw new Error("The rehearsal needs an empty database.");

  await db.query(sql("db/schema.sql"));
  await db.query(sql("db/seed-sprint-0.sql"));
  for (const pass of [1, 2]) for (const m of migrations) await db.query(sql(`db/migrations/${m}`));
  await db.query(sql("org/tests/fixtures/foundation-elements.sql"));
  console.log(`Database ready: schema, Sprint 0, ${migrations.length} migration(s) applied twice, foundation elements.`);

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
    await db.query("update sprints set built_at = now() where number = $1", [n]);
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
      (select count(*)::int from reversals) as updates`);
  const c = checks[0];
  const expected = Number(args.sprints);
  if (c.sprints !== expected || c.missing_release_notes || c.restatements !== expected * 3 || !c.updates) {
    throw new Error(`The rehearsal's record is incomplete: ${JSON.stringify(c)}`);
  }
  console.log(`Rehearsal complete: ${JSON.stringify(c)}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
