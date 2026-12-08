// What the run spends on Claude, and where it stops.
//
// Every model call and every build is written to loop.spend, in dollars. Once
// the total reaches SPEND_STOP the loop plans and builds nothing more: a
// sprint already built still merges and ships, and a rebalance goes to the
// fallback instead of building again. Each build's ceiling is also cut to
// what is left, so the last build cannot carry the total past the stop.
//
// This file imports nothing, so the build job can run a copy of it kept aside
// before the engineer works.

export const SPEND_STOP = 115;

// Spent before the ledger existed (Sprint 1 and the launch), counted high.
// The migration writes the same amount as the ledger's first row.
export const BEFORE_LEDGER = 1;

// The run's pace. Planning runs on the planning model (PLAN_MODEL) while the
// run is on pace to spend about RUN_TARGET by its last sprint; a sprint that
// starts ahead of that pace, by more than PACE_SLACK, is planned on
// PACE_MODEL instead, so the run still reaches its last sprint under the stop.
export const RUN_TARGET = 100;
export const PACE_SLACK = 5;
export const PACE_MODEL = "claude-haiku-5-5";

// What the run may have spent by the start of a sprint and stay on pace.
export const paceFor = (sprint, lastSprint = 53) => (RUN_TARGET * sprint) / lastSprint + PACE_SLACK;
export const aheadOfPace = (sprint, spent, lastSprint = 53) => spent > paceFor(sprint, lastSprint);

// The smallest ceiling worth starting a build with.
export const MIN_BUILD = 0.05;

// Dollars per million tokens. Claude Haiku 5.5's rate rises for a prompt over
// 100K tokens.
export const PRICES = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, long: { after: 100_000, input: 0.5, output: 2.5 } },
  "claude-haiku-4-5": { input: 1, output: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
};
// A model missing from the table is counted at a high rate, so the stop errs
// early rather than late.
export const UNKNOWN_PRICE = { input: 5, output: 25 };

// Dollars per web search: $10 per thousand, on top of the tokens its results add.
export const SEARCH_PRICE = 0.01;

// The cost of one call, from the model asked for and the response's usage.
export function callCost(model, usage = {}) {
  const price = PRICES[model] ?? UNKNOWN_PRICE;
  const input =
    (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
  const rate = price.long && input > price.long.after ? price.long : price;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  return (input * rate.input + (usage.output_tokens ?? 0) * rate.output) / 1e6 + searches * SEARCH_PRICE;
}

// The cost a build reported, from the engineer's execution file (JSON, or
// one JSON object per line): the last total_cost_usd in it, or null when it
// holds none.
export function executionCost(text) {
  if (!text?.trim()) return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text.split("\n").flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
  }
  let last = null;
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      if (typeof value.total_cost_usd === "number" && Number.isFinite(value.total_cost_usd)) last = value.total_cost_usd;
      Object.values(value).forEach(walk);
    }
  };
  walk(data);
  return last;
}

// What a build cost: each run of the engineer that started counts what it
// reported, or its whole ceiling when it reported nothing.
export const buildCost = (runs, ceiling) =>
  runs.reduce((sum, run) => sum + (run.ran ? (run.cost ?? ceiling) : 0), 0);

// The ceiling for a build: its own, cut to what is left before the stop.
// Null when too little is left to build.
export function buildBudget(ceiling, spent, stop = SPEND_STOP) {
  // Whole cents, down; the small nudge keeps 115 - 114.9 from reading $0.09.
  const left = Math.floor((stop - spent) * 100 + 1e-6) / 100;
  if (left < MIN_BUILD) return null;
  return Math.min(ceiling, left);
}

// The day's step once the run has reached its stop: no plan and no build. A
// rebalance goes to the fallback, so the sprint already built can still merge
// and ship. Everything else goes on as it was.
export function applySpendStop(step, spent, stop = SPEND_STOP) {
  if (spent < stop) return step;
  if (step.action === "plan" || step.action === "build") return { ...step, action: "stopped", missing: [] };
  if (step.action === "rebalance") return { ...step, action: "fallback" };
  return step;
}

export const dollars = (usd) => `$${usd.toFixed(2)}`;

// The run's total so far. Before the migration has made the ledger, only
// what was spent before it.
export async function spentSoFar(db) {
  try {
    const [row] = await db.query(`select coalesce(sum(usd), 0)::float8 as usd from loop.spend`);
    return row.usd;
  } catch (error) {
    if (error.code === "42P01" || error.code === "3F000") return BEFORE_LEDGER;
    throw error;
  }
}

// stage: plan, design, compose or build.
export async function recordSpend(db, { sprint, stage, usd, note = null }) {
  if (!(usd > 0)) return false;
  await db.query(`insert into loop.spend (sprint_number, stage, usd, note) values ($1, $2, $3, $4)`, [
    sprint || null,
    stage,
    usd.toFixed(4),
    note,
  ]);
  return true;
}
