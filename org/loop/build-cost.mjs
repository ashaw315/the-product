#!/usr/bin/env node
// Adds up what one build cost, from the engineer's execution files.
//
//   node build-cost.mjs <ceiling> <outcome> <file> [<outcome> <file>]
//
// One outcome and file for each run of the engineer (the first model, then
// the fallback model): a run whose outcome is "skipped" or empty did not
// start. A run that started counts the cost it reported, or its whole ceiling
// when its file holds none. Output: cost, in dollars.
//
// The build job runs a copy of this file kept aside before the engineer
// works, so it imports only node and lib/spend.mjs, which imports nothing.

import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { buildCost, dollars, executionCost } from "../lib/spend.mjs";
import { setOutput } from "./lib.mjs";

export function runsFrom(pairs, read = (f) => (f && existsSync(f) ? readFileSync(f, "utf8") : "")) {
  const runs = [];
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    const [outcome, file] = [pairs[i], pairs[i + 1]];
    const ran = Boolean(outcome) && outcome !== "skipped";
    runs.push({ ran, cost: ran ? executionCost(read(file)) : null });
  }
  return runs;
}

function main() {
  const [ceilingText, ...pairs] = process.argv.slice(2);
  const ceiling = Number(ceilingText);
  if (!(ceiling >= 0)) {
    console.log("No ceiling was set, so no build ran.");
    setOutput("cost", "0");
    return;
  }
  const runs = runsFrom(pairs);
  const cost = buildCost(runs, ceiling);
  const unreported = runs.filter((r) => r.ran && r.cost === null).length;
  console.log(
    `The build cost ${dollars(cost)} over ${runs.filter((r) => r.ran).length} run(s)` +
      (unreported ? `, ${unreported} of them counted at the full ceiling of ${dollars(ceiling)}.` : "."),
  );
  setOutput("cost", cost.toFixed(4));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
