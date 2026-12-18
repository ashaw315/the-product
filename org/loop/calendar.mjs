// The sprint calendar and the loop's next step.
//
// The loop checks every hour and acts only when the calendar says a sprint is
// due. Sprint 1 starts on Sunday 2026-12-13 at 6 PM New York time, the week
// after the pilot closed, and each sprint lasts a week, to Sprint 53, the last
// (Sprint 52 the week of 2027-12-05, Sprint 53 the week of 2027-12-12).
// LOOP_EPOCH and LOOP_PERIOD_HOURS move the calendar, so a rehearsal can run
// several sprints in a day on a test database.

export const EPOCH = "2026-12-13T23:00:00Z";
export const PERIOD_HOURS = 24 * 7;
export const LAST_SPRINT = 53;
export const MISSING_AFTER_HOURS = 24;
// Composition checks before the fallback (see design.mjs).
export const MAX_CHECKS = 3;
// A scheduled check does not try again a step that failed for the same sprint
// within this many hours, so a failing step costs one try a day, not one an
// hour. A run started by hand always tries.
export const RETRY_AFTER_HOURS = 20;
// The commit that sets a fallback's update back too, after the fallback's own
// pull request failed its checks; the gate looks for it on the branch.
export const stripSubject = (n) => `Sprint ${n}: set the update back too`;

const HOUR = 3_600_000;

export function calendar(env = process.env) {
  const epoch = new Date(env.LOOP_EPOCH || EPOCH);
  const periodHours = Number(env.LOOP_PERIOD_HOURS || PERIOD_HOURS);
  if (Number.isNaN(epoch.getTime())) throw new Error(`LOOP_EPOCH is not a date: ${env.LOOP_EPOCH}`);
  if (!(periodHours > 0)) throw new Error(`LOOP_PERIOD_HOURS must be a positive number.`);
  return { epoch, periodHours };
}

// When sprint n starts.
export function sprintStart(n, { epoch, periodHours }) {
  return new Date(epoch.getTime() + (n - 1) * periodHours * HOUR);
}

// The latest sprint that has started by `now`: 0 before Sprint 1, never more
// than the last sprint.
export function dueSprint(now, cal) {
  const elapsed = now.getTime() - cal.epoch.getTime();
  if (elapsed < 0) return 0;
  return Math.min(LAST_SPRINT, Math.floor(elapsed / (cal.periodHours * HOUR)) + 1);
}

// state: {
//   planned: highest sprint number planned (0 when only Sprint 0 exists),
//   built:   highest sprint number with a finished build,
//   shipped: highest sprint number shipped,
//   pr:      the pull request of the sprint after `shipped`, if any:
//            { number, state: "OPEN" | "MERGED" | "CLOSED", ci, stripped },
//            where ci is the state of its "CI" status ("success", "failure",
//            "pending", or null before CI has run) and stripped is true once
//            the branch has set the update back too
//   check:   that sprint's latest composition check, if any:
//            { attempt, balanced, fallback }
// }
//
// Returns { action, sprint, due, missing }, where action is one of:
//   plan    plan sprint `sprint`, then build it
//   build   build sprint `sprint` (planned, and not yet built or without
//           a pull request)
//   wait    sprint `sprint`'s pull request is open and waiting on its checks
//   rebalance  the design director found sprint `sprint` out of balance;
//           the engineer rebalances it on the same branch
//   fallback   still out of balance after MAX_CHECKS checks: the sprint keeps
//           its update, carries its features and merges
//   strip   the fallback's pull request failed its checks: the update is set
//           back too, and the sprint merges with only its record
//   ship    sprint `sprint`'s pull request merged; record and announce it
//   blocked sprint `sprint`'s pull request was closed without merging, or
//           failed its checks even with only its record
// A balanced sprint whose pull request fails its checks goes to the fallback,
// so a sprint never waits on checks that won't pass.
//   idle    nothing is due
//   done    the last sprint has shipped
// and `missing` lists every due sprint that should have shipped by now.
// Holds back a scheduled retry of a step that failed recently. lastFailure is
// the latest failed status line for the sprint: { sprint, action, at }.
export function holdRetry(step, lastFailure, now, { scheduled }) {
  if (!scheduled || !lastFailure) return step;
  if (lastFailure.sprint !== step.sprint || lastFailure.action !== step.action) return step;
  if (now.getTime() - new Date(lastFailure.at).getTime() >= RETRY_AFTER_HOURS * HOUR) return step;
  return { ...step, action: "hold" };
}

export function nextStep(now, state, cal) {
  const due = dueSprint(now, cal);
  const missing = [];
  for (let n = state.shipped + 1; n <= due; n++) {
    const late = now.getTime() - sprintStart(n, cal).getTime() >= MISSING_AFTER_HOURS * HOUR;
    if (late) missing.push(n);
  }
  const step = (action, sprint) => ({ action, sprint, due, missing });

  if (state.shipped >= LAST_SPRINT) return step("done", LAST_SPRINT);

  const current = state.shipped + 1;
  if (state.built >= current) {
    if (!state.pr) return step("build", current);
    if (state.pr.state === "OPEN") {
      const c = state.check;
      if (state.pr.ci === "failure" && c && (c.balanced || c.fallback)) {
        if (!c.fallback) return step("fallback", current);
        return step(state.pr.stripped ? "blocked" : "strip", current);
      }
      if (!c || c.balanced || c.fallback) return step("wait", current);
      return step(c.attempt >= MAX_CHECKS ? "fallback" : "rebalance", current);
    }
    if (state.pr.state === "MERGED") return step("ship", current);
    return step("blocked", current);
  }
  if (state.planned >= current) return step("build", current);
  if (due >= current) return step("plan", current);
  return step("idle", current);
}
