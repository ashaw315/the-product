#!/usr/bin/env node
// The run's spend ledger.
//
//   node spend.mjs record <sprint> build <usd> [--note <text>]
//   node spend.mjs total
//
// The planning and design steps record their own calls; the loop's Spend job
// records each build with this. total prints what the run has spent and what
// is left before the stop. Needs DATABASE_URL.

import { connect } from "../lib/db.mjs";
import { dollars, recordSpend, spentSoFar, SPEND_STOP } from "../lib/spend.mjs";
import { arg, summary } from "./lib.mjs";

const STAGES = ["plan", "design", "compose", "build"];

const [command, sprintText, stage, usdText] = process.argv.slice(2);
const db = connect();
try {
  if (command === "record") {
    const sprint = Number(sprintText);
    const usd = Number(usdText);
    if (!Number.isInteger(sprint) || sprint < 0) throw new Error("Usage: node spend.mjs record <sprint> <stage> <usd>");
    if (!STAGES.includes(stage)) throw new Error(`The stage must be one of ${STAGES.join(", ")}.`);
    if (!(usd >= 0)) throw new Error(`Not an amount: ${usdText}`);
    await recordSpend(db, { sprint, stage, usd, note: arg("note", null) });
  } else if (command !== "total") {
    throw new Error("Usage: node spend.mjs <record|total> ...");
  }
  const spent = await spentSoFar(db);
  summary(
    (command === "record" ? `Recorded ${dollars(Number(usdText))} for Sprint ${sprintText}'s ${stage}. ` : "") +
      `The run has spent ${dollars(spent)} of its ${dollars(SPEND_STOP)} stop; ${dollars(Math.max(0, SPEND_STOP - spent))} is left.`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
