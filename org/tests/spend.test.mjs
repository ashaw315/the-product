import { test } from "node:test";
import assert from "node:assert/strict";

import {
  applySpendStop,
  BEFORE_LEDGER,
  buildBudget,
  buildCost,
  callCost,
  executionCost,
  recordSpend,
  spentSoFar,
  SPEND_STOP,
  aheadOfPace,
  paceFor,
  PACE_MODEL,
  RUN_TARGET,
} from "../lib/spend.mjs";
import { runsFrom } from "../loop/build-cost.mjs";
import { needsAlert } from "../loop/status.mjs";

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
const step = (action) => ({ action, sprint: 9, due: 9, missing: [9] });

test("the run stops at $115", () => {
  assert.equal(SPEND_STOP, 115);
});

test("a call costs its model's rate, and more for a prompt over 100K tokens", () => {
  close(callCost("claude-haiku-5-5", { input_tokens: 50_000, output_tokens: 50_000 }), 0.03);
  close(callCost("claude-haiku-5-5", { input_tokens: 100_000, output_tokens: 0 }), 0.01);
  close(callCost("claude-haiku-5-5", { input_tokens: 100_001, output_tokens: 1000 }), (100_001 * 0.5 + 1000 * 2.5) / 1e6);
  close(callCost("claude-haiku-4-5", { input_tokens: 2000, output_tokens: 1000 }), 0.007);
  // Cached input counts as input, and an unknown model at a high rate.
  close(callCost("claude-haiku-5-5", { input_tokens: 10, cache_read_input_tokens: 90, output_tokens: 0 }), 100 * 0.1 / 1e6);
  close(callCost("some-new-model", { input_tokens: 1000, output_tokens: 1000 }), 0.03);
  assert.equal(callCost("claude-haiku-5-5", undefined), 0);
});

test("a build's execution file gives its last reported cost", () => {
  const file = JSON.stringify([
    { type: "system", subtype: "init" },
    { type: "assistant", message: { content: [] } },
    { type: "result", subtype: "success", total_cost_usd: 1.234, usage: {} },
  ]);
  assert.equal(executionCost(file), 1.234);
  const lines = [{ type: "result", total_cost_usd: 0.5 }, { type: "result", total_cost_usd: 0.75 }].map((o) => JSON.stringify(o)).join("\n");
  assert.equal(executionCost(lines), 0.75);
  assert.equal(executionCost(""), null);
  assert.equal(executionCost("not json"), null);
  assert.equal(executionCost(JSON.stringify([{ type: "result", subtype: "error_during_execution" }])), null);
});

test("a build counts each run that started, at its full ceiling when it reported nothing", () => {
  assert.equal(buildCost([{ ran: true, cost: 1.5 }, { ran: false, cost: null }], 5), 1.5);
  assert.equal(buildCost([{ ran: true, cost: null }, { ran: true, cost: 0.25 }], 5), 5.25);
  assert.equal(buildCost([{ ran: false }, { ran: false }], 5), 0);

  const files = { a: JSON.stringify([{ type: "result", total_cost_usd: 0.4 }]), b: "" };
  const runs = runsFrom(["failure", "a", "success", "b"], (f) => files[f] ?? "");
  assert.deepEqual(runs, [{ ran: true, cost: 0.4 }, { ran: true, cost: null }]);
  assert.deepEqual(runsFrom(["success", "a", "skipped", ""], (f) => files[f] ?? ""), [{ ran: true, cost: 0.4 }, { ran: false, cost: null }]);
  assert.deepEqual(runsFrom(["success", "a", "", ""], (f) => files[f] ?? ""), [{ ran: true, cost: 0.4 }, { ran: false, cost: null }]);
});

test("a build's ceiling is cut to what is left, and no build starts with almost nothing left", () => {
  assert.equal(buildBudget(1.85, 20), 1.85);
  assert.equal(buildBudget(5, 112.5), 2.5);
  assert.equal(buildBudget(1.85, 114.999), null);
  assert.equal(buildBudget(1.85, 115), null);
  assert.equal(buildBudget(1.85, 130), null);
  assert.equal(buildBudget(0.4, 114.9), 0.1);
});

test("at the stop, no plan or build; a rebalance goes to the fallback; the rest goes on", () => {
  for (const action of ["plan", "build", "rebalance", "wait", "fallback", "strip", "ship", "blocked", "idle", "done"]) {
    assert.deepEqual(applySpendStop(step(action), 114.99), step(action), `${action} under the stop`);
  }
  assert.deepEqual(applySpendStop(step("plan"), 115), { ...step("plan"), action: "stopped", missing: [] });
  assert.deepEqual(applySpendStop(step("build"), 200), { ...step("build"), action: "stopped", missing: [] });
  assert.equal(applySpendStop(step("rebalance"), 115).action, "fallback");
  for (const action of ["wait", "fallback", "strip", "ship", "blocked", "idle", "done"]) {
    assert.deepEqual(applySpendStop(step(action), 115), step(action), `${action} at the stop`);
  }
});

test("the total reads the ledger, or what came before it when the ledger is not there yet", async () => {
  assert.equal(await spentSoFar({ query: async () => [{ usd: 12.5 }] }), 12.5);
  const missing = Object.assign(new Error('relation "loop.spend" does not exist'), { code: "42P01" });
  assert.equal(await spentSoFar({ query: async () => { throw missing; } }), BEFORE_LEDGER);
  const other = Object.assign(new Error("connection refused"), { code: "ECONNREFUSED" });
  await assert.rejects(spentSoFar({ query: async () => { throw other; } }), /connection refused/);
});

test("spend is written in dollars, and nothing is written for a free step", async () => {
  const written = [];
  const db = { query: async (text, params) => written.push({ text, params }) };
  assert.equal(await recordSpend(db, { sprint: 2, stage: "build", usd: 1.23456 }), true);
  assert.equal(await recordSpend(db, { sprint: 2, stage: "plan", usd: 0 }), false);
  assert.equal(await recordSpend(db, { sprint: 0, stage: "compose", usd: Number.NaN }), false);
  assert.equal(written.length, 1);
  assert.match(written[0].text, /insert into loop\.spend/);
  assert.deepEqual(written[0].params, [2, "build", "1.2346", null]);
});

test("the first day at the stop sends the alert, and the days after it do not", () => {
  const day = { outcome: "skipped", missing: [], action: "stopped" };
  assert.equal(needsAlert({ ...day, firstStop: true }), true);
  assert.equal(needsAlert({ ...day, firstStop: false }), false);
  assert.equal(needsAlert(day), false);
});

test("planning falls back to the cheaper model only while the run is ahead of its pace", () => {
  assert.equal(PACE_MODEL, "claude-haiku-5-5");
  assert.equal(paceFor(53), RUN_TARGET + 5);
  assert.ok(RUN_TARGET + 5 < SPEND_STOP, "the pace reaches its end under the stop");
  // Sprint 1's build-out costs more than a steady week, and stays under pace.
  assert.equal(aheadOfPace(2, 1.85 + 0.15 + 5), false);
  assert.equal(aheadOfPace(10, 30), true);
  assert.equal(aheadOfPace(30, 55), false);
  assert.equal(aheadOfPace(52, 104), true);
});
