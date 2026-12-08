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
// The design director's steps run too: the moves before each build, the era on
// an era's first sprint (Sprint 5), and the composition check on a stand-in
// record. Sprint 3 is judged out of balance three times and merges on the
// fallback, so its features carry to Sprint 4.
//
// Each sprint the intranet writes its documents (org/intranet.mjs), and the
// next sprint's plan reads them.
//
//   node rehearse.mjs --pilot 2 --sprints 3
//
// Runs two sprints first, closes them as the pilot (close-pilot.mjs), then runs
// the given number of sprints from Sprint 1 again, and checks the new count
// alone.
//
// Runs only against a local database (localhost or 127.0.0.1).

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { setupStatements } from "./lib/setup.mjs";
import { connect } from "./lib/db.mjs";
import { readState, previousTickets, originalTickets } from "./lib/context.mjs";
import { rehearsalModel } from "./lib/model.mjs";
import { planSprint } from "./lib/planner.mjs";
import { savePlan } from "./lib/persist.mjs";
import { readIntranet } from "./lib/intranet/digest.mjs";
import { eraEndingAt } from "./lib/intranet/writers.mjs";

const { values: args } = parseArgs({ options: { sprints: { type: "string", default: "3" }, pilot: { type: "string", default: "0" } } });
const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url)) {
  console.error("The rehearsal runs only against a local database. Set DATABASE_URL to one on localhost.");
  process.exit(1);
}

const stepWith = (env, script, ...argv) =>
  execFileSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...argv], {
    env: { ...process.env, DATABASE_URL: url, GITHUB_OUTPUT: "", GITHUB_STEP_SUMMARY: "", GITHUB_REPOSITORY: "", ...env },
    encoding: "utf8",
  });
const step = (script, ...argv) => stepWith({}, script, ...argv);

const FALLBACK_SPRINT = 3;
const work = mkdtempSync(join(tmpdir(), "rehearse-"));
const tag = (n) => `sprint-${String(n).padStart(4, "0")}`;

// A stand-in for the record job's output: a ledger with a first-screen view of
// the homepage and of each page the sprint planned.
function standInRecord(n, routes, phase = "") {
  const dir = join(work, `${phase}record-${n}`);
  mkdirSync(join(dir, tag(n)), { recursive: true });
  const pages = ["/", ...routes].map((route) => {
    const name = `${tag(n)}-${route === "/" ? "home" : route.slice(1).replace(/\//g, "_")}-view.jpg`;
    writeFileSync(join(dir, tag(n), name), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
    return { route, changed: true, files: [{ kind: "view", name, sprint: n }] };
  });
  writeFileSync(join(dir, tag(n), `${tag(n)}-ledger.json`), JSON.stringify({ sprint: n, pages }));
  return dir;
}

const db = connect(url);
try {
  const [{ count }] = await db.query("select count(*)::int as count from pg_tables where schemaname = 'public'");
  if (count) throw new Error("The rehearsal needs an empty database.");

  const setup = setupStatements();
  for (const pass of [1, 2]) for (const { sql } of setup) await db.query(sql);
  console.log(`Database ready: ${setup.map((s) => s.label).join(", ")}, each applied twice.`);

  const model = rehearsalModel();
  const pilotWeeks = Number(args.pilot);
  for (let i = 0; i < pilotWeeks + Number(args.sprints); i++) {
    if (pilotWeeks && i === pilotWeeks) {
      process.stdout.write(step("./close-pilot.mjs", "database", "--confirm", "close-pilot"));
    }
    const phase = i < pilotWeeks ? "pilot-" : "";
    const state = await readState(db);
    const n = state.last.number + 1;
    const open = state.items.filter((item) => !item.built).map((item) => item.id);
    const plan = await planSprint({
      state,
      previousTickets: await previousTickets(db, n - 1),
      originals: await originalTickets(db, open),
      intranet: await readIntranet(db),
      model,
    });
    await savePlan(db, plan);

    const designFile = join(work, `${phase}design-${n}.json`);
    step("./loop/design.mjs", "plan", String(n), "--rehearsal", "--out", designFile);
    step("./loop/design.mjs", "save", designFile);
    const designed = JSON.parse(readFileSync(designFile, "utf8"));
    const eraText = step("./loop/design.mjs", "era-file", String(n), "--file", join(work, "eras-designed.json"));

    // The intranet, as its own job runs it beside the build.
    const intranetFile = join(work, `${phase}intranet-${n}.json`);
    step("./intranet.mjs", "write", String(n), "--rehearsal", "--out", intranetFile);
    step("./intranet.mjs", "save", intranetFile);
    const docs = JSON.parse(readFileSync(intranetFile, "utf8"));

    const built = plan.tickets.map((t) => t.id).join(",");
    step("./loop/finish-build.mjs", String(n), "--built", built, "--pr", String(100 + n));

    const record = standInRecord(n, plan.newItems.map((i) => i.route), phase);
    if (n === FALLBACK_SPRINT && !phase) {
      for (let check = 1; check <= 3; check++) stepWith({ REHEARSAL_JUDGE: "unbalanced" }, "./loop/design.mjs", "compose", String(n), "--dir", record, "--rehearsal");
      const features = plan.tickets.filter((t) => t.kind === "feature").map((t) => t.id).join(",");
      step("./loop/design.mjs", "carry", String(n), "--tickets", features);
      stepWith({ REHEARSAL_JUDGE: "unbalanced" }, "./loop/design.mjs", "compose", String(n), "--dir", record, "--rehearsal", "--fallback");
    } else {
      step("./loop/design.mjs", "compose", String(n), "--dir", record, "--rehearsal");
    }
    step("./loop/ship.mjs", String(n), "--pr", String(100 + n));
    step("./loop/status.mjs", "--sprint", String(n), "--action", "ship", "--outcome", "success", "--note", "rehearsal");
    console.log(
      `${phase ? "Pilot week" : "Sprint"} ${n}: ${plan.department}, ${plan.tickets.length} tickets ` +
        `(${plan.carried.length} carried, ${plan.update ? 1 : 0} update, ${plan.newItems.length} new), ` +
        `${plan.requirements.length} requirements.`,
    );
    console.log(
      `  design: ${designed.moves ? `${designed.moves.moves.length} moves` : "no moves"}` +
        `${designed.era ? `, era ${designed.era.n} ${designed.era.source}` : ""}` +
        `${/changed=true/.test(eraText) ? ", era file written" : ""}; composition: ${n === FALLBACK_SPRINT ? "fallback after 3 checks" : "balanced"}.`,
    );
    console.log(`  intranet: ${docs.map((d) => `${d.kind} (${d.status})`).join(", ")}.`);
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
      (select count(*)::int from loop_status) as status_lines,
      (select count(*)::int from design_moves) as moves,
      (select count(*)::int from compositions) as checks,
      (select count(*)::int from compositions where fallback) as fallbacks,
      (select count(*)::int from design_eras) as eras,
      (select count(*)::int from roadmap_events c join roadmap_events s on s.item_id = c.item_id and s.event = 'shipped' and s.sprint_number = c.sprint_number
        where c.event = 'carried' and c.sprint_number = ${FALLBACK_SPRINT}) as carried_but_shipped,
      (select count(*)::int from intranet_docs where sprint_number > 0) as documents,
      (select count(*)::int from intranet_docs where sprint_number > 0 and status = 'flagged') as flagged,
      (select count(*)::int from intranet_docs where sprint_number > 0 and kind = 'goals') as goals,
      (select count(*)::int from role_models where sprint_number > 0) as role_models,
      (select count(*)::int from intranet_docs where sprint_number > 0 and kind = 'retro') as retros,
      (select count(*)::int from roadmap_events where event = 'carried' and sprint_number = ${FALLBACK_SPRINT + 1}) as carried_on`);
  const c = checks[0];
  const expected = Number(args.sprints);
  if (
    c.sprints !== expected ||
    c.missing_release_notes ||
    c.restatements !== expected * 3 ||
    !c.updates ||
    c.unshipped ||
    !c.shipped_events ||
    c.status_lines !== expected ||
    c.moves !== expected ||
    (expected >= FALLBACK_SPRINT && c.fallbacks !== 1) ||
    (expected >= FALLBACK_SPRINT && c.checks !== expected + 3) ||
    c.carried_but_shipped ||
    (expected > FALLBACK_SPRINT && !c.carried_on) ||
    (expected >= 5 && c.eras !== 1) ||
    c.documents !== expected * 6 + c.goals + c.retros ||
    c.flagged ||
    c.goals !== c.role_models ||
    c.retros !== Array.from({ length: expected }, (_, i) => eraEndingAt(i + 1)).filter(Boolean).length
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
