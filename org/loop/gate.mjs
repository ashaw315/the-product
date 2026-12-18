#!/usr/bin/env node
// The loop's first step, every day: reads where the sprints stand and decides
// what, if anything, to do today.
//
// Outputs: action (plan | build | wait | rebalance | fallback | strip | ship |
// blocked | idle | done | stopped | hold),
// sprint, due, missing (comma-separated sprint numbers that should have
// shipped by now), and pr (the pull request number, when there is one).
//
// Once the run has spent its stop (lib/spend.mjs), a plan or a build becomes
// "stopped" and a rebalance becomes the fallback; a sprint already built
// still merges and ships.
//
// The loop checks every hour. A scheduled check holds back a step that failed
// for the same sprint within RETRY_AFTER_HOURS ("hold"), so a failing step is
// tried once a day; a run started by hand always tries.
//
// Needs DATABASE_URL and, for the pull request's state, GH_TOKEN and
// GITHUB_REPOSITORY.

import { connect } from "../lib/db.mjs";
import { calendar, holdRetry, nextStep, stripSubject } from "./calendar.mjs";
import { gh, setOutput, summary } from "./lib.mjs";
import { applySpendStop, dollars, spentSoFar, SPEND_STOP } from "../lib/spend.mjs";

const db = connect();
try {
  const [row] = await db.query(`
    select coalesce(max(number), 0)::int as planned,
           coalesce(max(number) filter (where built_at is not null), 0)::int as built,
           coalesce(max(number) filter (where shipped_at is not null), 0)::int as shipped
      from sprints`);
  const current = row.shipped + 1;

  // The sprint's own pull request, by the number its build recorded. Never by
  // branch name: pull requests from the first run still carry the same names.
  let pr = null;
  if (row.built >= current) {
    const [built] = await db.query(`select pr_number from sprints where number = $1`, [current]);
    if (built?.pr_number) {
      pr = gh(["pr", "view", String(built.pr_number), "--json", "number,state"], { json: true });
    }
  }

  let check = null;
  if (pr?.state === "OPEN") {
    // The pull request's own checks, read from the "CI" status on its head, and
    // whether the branch has already set its update back.
    const view = gh(["pr", "view", String(pr.number), "--json", "headRefOid,commits"], { json: true });
    const status = gh(["api", `repos/${process.env.GITHUB_REPOSITORY}/commits/${view.headRefOid}/status`], { json: true });
    const ci = status?.statuses?.find((s) => s.context === "CI")?.state ?? null;
    pr = {
      ...pr,
      ci: ci === "error" ? "failure" : ci,
      stripped: (view.commits ?? []).some((c) => c.messageHeadline === stripSubject(current)),
    };
    [check] = await db.query(
      `select attempt, balanced, fallback from compositions where sprint_number = $1 order by attempt desc limit 1`,
      [current],
    );
  }

  const spent = await spentSoFar(db);
  const now = new Date(process.env.LOOP_NOW || Date.now());
  const due = nextStep(now, { ...row, pr, check }, calendar());
  const [failed] = await db.query(
    `select sprint_number as sprint, action, created_at as at from loop_status
      where sprint_number = $1 and outcome = 'failure' order by id desc limit 1`,
    [due.sprint],
  );
  const scheduled = process.env.GITHUB_EVENT_NAME === "schedule";
  const step = holdRetry(applySpendStop(due, spent), failed ?? null, now, { scheduled });
  setOutput("action", step.action);
  setOutput("sprint", step.sprint);
  setOutput("due", step.due);
  setOutput("missing", step.missing.join(","));
  setOutput("pr", pr?.number ?? "");
  summary(
    `Calendar: Sprint ${step.due} is due. Planned ${row.planned}, built ${row.built}, shipped ${row.shipped}. ` +
      (check ? `Composition: check ${check.attempt}, ${check.balanced ? "balanced" : "not balanced"}. ` : "") +
      (pr?.ci ? `Checks: ${pr.ci}. ` : "") +
      `Spent ${dollars(spent)} of the ${dollars(SPEND_STOP)} stop${step.action === due.action ? "" : `, so ${due.action} becomes ${step.action}`}. ` +
      `Today: ${step.action}${["idle", "done", "stopped"].includes(step.action) ? "" : ` Sprint ${step.sprint}`}.` +
      (step.action === "hold" ? ` ${due.action} failed in the last day; it tries again after a day, or now if started by hand.` : "") +
      (step.missing.length ? ` Late: Sprint ${step.missing.join(", ")}.` : ""),
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
