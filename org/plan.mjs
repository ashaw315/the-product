#!/usr/bin/env node
// Plans the next sprint and writes it to the database.
//
//   node plan.mjs               plan with Claude and write the sprint
//   node plan.mjs --dry-run     plan and print, write nothing
//   node plan.mjs --rehearsal   answer the planning calls without the API
//   node plan.mjs --out plan.json   also save the plan as JSON
//   node plan.mjs --from plan.json  write a plan saved earlier with --out
//
// The daily loop plans with --dry-run --out, scans the plan, then writes it
// with --from, so nothing reaches the database before the scan passes.
//
// Needs DATABASE_URL, and ANTHROPIC_API_KEY unless --rehearsal is given.

import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { connect } from "./lib/db.mjs";
import { readState, previousTickets, originalTickets, recentHomepageCaptures } from "./lib/context.mjs";
import { paceModel, rehearsalModel } from "./lib/model.mjs";
import { planSprint } from "./lib/planner.mjs";
import { savePlan } from "./lib/persist.mjs";
import { screensFrom } from "./lib/screens.mjs";
import { dollars, recordSpend } from "./lib/spend.mjs";
import { readIntranet } from "./lib/intranet/digest.mjs";

const { values: args } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    rehearsal: { type: "boolean", default: false },
    out: { type: "string" },
    from: { type: "string" },
  },
});

const log = (line) => console.log(line);

async function saveFrom(db, path) {
  const plan = JSON.parse(readFileSync(path, "utf8"));
  const next = (await readState(db)).last.number + 1;
  if (plan.sprintNumber !== next) {
    throw new Error(`The saved plan is for Sprint ${plan.sprintNumber}, but Sprint ${next} is next.`);
  }
  await savePlan(db, plan);
  log(`Sprint ${next} is planned (from ${path}).`);
}

// spent: filled in with the sprint and the model, so what the calls cost is
// recorded even when the plan fails partway.
async function planNext(db, spent) {
  const state = await readState(db);
  const n = state.last.number + 1;
  const model = args.rehearsal ? rehearsalModel() : await paceModel(db, n, { log });
  Object.assign(spent, { sprint: n, model });
  log(`Planning Sprint ${n} with ${model.name}${args["dry-run"] ? " (dry run)" : ""}.`);

  const open = state.items.filter((i) => !i.built).map((i) => i.id);
  const captures = await recentHomepageCaptures(db);
  const plan = await planSprint({
    state,
    previousTickets: await previousTickets(db, n - 1),
    originals: await originalTickets(db, open),
    screens: args.rehearsal ? captures.map(() => ({})) : await screensFrom(captures, { log }),
    intranet: await readIntranet(db, { log }),
    model,
    log,
  });

  log(`${plan.department} holds the pen. Lead: ${plan.lead.name}, ${plan.lead.title}.`);
  log(`PRD: ${plan.prd.title}`);
  for (const r of plan.restatements) log(`${r.department} restates the vision (${r.word_count} words): "${r.statement}"`);
  log(`Tickets: ${plan.tickets.length} (${plan.carried.length} carried, ${plan.update ? 1 : 0} update, ${plan.newItems.length} new).`);
  for (const t of plan.tickets) log(`  ${t.id} [${t.priority}] ${t.kind}: ${t.title} (on ${t.element_id})`);
  if (plan.update) log(`Update: ${plan.update.element_id}${plan.update.fallback ? " (oldest candidate, after an invalid pick)" : ""}.`);
  log(`Requirements: ${plan.requirements.length}.`);
  if (model.usage.input_tokens) log(`Tokens: ${model.usage.input_tokens} in, ${model.usage.output_tokens} out, over ${model.usage.calls} calls.`);

  if (args.out) writeFileSync(args.out, JSON.stringify(plan, null, 2));
  if (args["dry-run"]) {
    log("Dry run: nothing written.");
  } else {
    await savePlan(db, plan);
    log(`Sprint ${n} is planned.`);
  }
}

const db = connect();
const spent = {};
try {
  if (args.from) await saveFrom(db, args.from);
  else await planNext(db, spent);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  const usd = spent.model?.usage.usd ?? 0;
  if (usd > 0) {
    try {
      await recordSpend(db, { sprint: spent.sprint, stage: "plan", usd });
      log(`Spent ${dollars(usd)} on the plan.`);
    } catch (error) {
      console.log(`::warning::What the plan spent (${dollars(usd)}) was not recorded: ${error.message}`);
    }
  }
  await db.end();
}
