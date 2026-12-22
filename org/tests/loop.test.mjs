import { test } from "node:test";
import assert from "node:assert/strict";

import { calendar, dueSprint, holdRetry, nextStep, sprintStart, stripSubject, LAST_SPRINT, RETRY_AFTER_HOURS } from "../loop/calendar.mjs";
import { brief, budgetFor, isEraStart, BUDGET, BUILD_OUT_BUDGET, ERA_SPRINT_BUDGET } from "../loop/build-prompt.mjs";
import { prBody, prTitle } from "../loop/pr-body.mjs";
import { ticketsInCommits } from "../loop/finish-build.mjs";
import { failsRun, needsAlert, statusLine, stillLate } from "../loop/status.mjs";
import { check, PROTECTED, elementIds, ratchetHolds, sprintOfBranch, collectionsHold, refs, pageUsesParts } from "../../ci/guard.mjs";
import { matches, wordsFrom } from "../../ci/word-scan.mjs";

const cal = calendar({});
const at = (iso) => new Date(iso);
const state = (planned, built, shipped, pr = null) => ({ planned, built, shipped, pr });

test("Sprint 1 starts on Sunday 13 December 2026 at 6 PM in New York, and each sprint lasts a week", () => {
  assert.equal(sprintStart(1, cal).toISOString(), "2026-12-13T23:00:00.000Z");
  assert.equal(sprintStart(2, cal).toISOString(), "2026-12-20T23:00:00.000Z");
  assert.equal(dueSprint(at("2026-12-13T22:59:00Z"), cal), 0);
  assert.equal(dueSprint(at("2026-12-13T23:00:00Z"), cal), 1);
  assert.equal(dueSprint(at("2026-12-20T22:59:00Z"), cal), 1);
  assert.equal(dueSprint(at("2026-12-20T23:00:00Z"), cal), 2);
  assert.equal(dueSprint(at("2028-06-01T00:00:00Z"), cal), LAST_SPRINT);
});

test("the run ends in the same late-December week a year on", () => {
  assert.equal(sprintStart(52, cal).toISOString(), "2027-12-05T23:00:00.000Z");
  assert.equal(sprintStart(LAST_SPRINT, cal).toISOString(), "2027-12-12T23:00:00.000Z");
});

test("the calendar can be moved for a rehearsal", () => {
  const fast = calendar({ LOOP_EPOCH: "2026-12-07T00:00:00Z", LOOP_PERIOD_HOURS: "2" });
  assert.equal(dueSprint(at("2026-12-07T05:00:00Z"), fast), 3);
  assert.throws(() => calendar({ LOOP_EPOCH: "soon" }));
  assert.throws(() => calendar({ LOOP_PERIOD_HOURS: "0" }));
});

test("before Sprint 1 is due, the loop does nothing", () => {
  const step = nextStep(at("2026-12-09T09:00:00Z"), state(0, 0, 0), cal);
  assert.equal(step.action, "idle");
  assert.deepEqual(step.missing, []);
});

test("a due sprint is planned, then built, then waits, then ships", () => {
  const monday = at("2026-12-14T09:17:00Z");
  assert.deepEqual(nextStep(monday, state(0, 0, 0), cal).action, "plan");
  assert.deepEqual(nextStep(monday, state(1, 0, 0), cal).action, "build");
  assert.deepEqual(nextStep(monday, state(1, 1, 0), cal).action, "build");
  assert.deepEqual(nextStep(monday, state(1, 1, 0, { number: 9, state: "OPEN" }), cal).action, "wait");
  assert.deepEqual(nextStep(monday, state(1, 1, 0, { number: 9, state: "MERGED" }), cal).action, "ship");
  assert.deepEqual(nextStep(monday, state(1, 1, 0, { number: 9, state: "CLOSED" }), cal).action, "blocked");
  assert.deepEqual(nextStep(monday, state(1, 1, 1), cal).action, "idle");
});

test("a pull request whose checks fail never waits: fallback, then strip, then blocked", () => {
  const monday = at("2026-12-14T09:17:00Z");
  const open = (pr, check) => ({ ...state(1, 1, 0, { number: 9, state: "OPEN", ...pr }), check });
  const balanced = { attempt: 1, balanced: true, fallback: false };
  const fell = { attempt: 4, balanced: false, fallback: true };
  assert.equal(nextStep(monday, open({ ci: "pending" }, balanced), cal).action, "wait");
  assert.equal(nextStep(monday, open({ ci: null }, fell), cal).action, "wait");
  assert.equal(nextStep(monday, open({ ci: "failure" }, balanced), cal).action, "fallback");
  assert.equal(nextStep(monday, open({ ci: "failure" }, fell), cal).action, "strip");
  assert.equal(nextStep(monday, open({ ci: "failure", stripped: true }, fell), cal).action, "blocked");
  // An unbalanced sprint is rebalanced whatever its checks say.
  assert.equal(nextStep(monday, open({ ci: "failure" }, { attempt: 1, balanced: false, fallback: false }), cal).action, "rebalance");
  assert.equal(stripSubject(6), "Sprint 6: set the update back too");
});

test("a sprint still unshipped a day after it started is late", () => {
  const tuesday = at("2026-12-15T09:17:00Z");
  assert.deepEqual(nextStep(tuesday, state(1, 1, 0, { number: 9, state: "OPEN" }), cal).missing, [1]);
  assert.deepEqual(nextStep(at("2026-12-14T20:00:00Z"), state(1, 1, 0), cal).missing, []);
  assert.deepEqual(nextStep(at("2026-12-21T08:00:00Z"), state(0, 0, 0), cal).missing, [1]);
  assert.deepEqual(nextStep(at("2026-12-21T23:00:00Z"), state(0, 0, 0), cal).missing, [1, 2]);
});

test("an hourly check tries a failed step again only after a day; a run by hand always tries", () => {
  const now = at("2026-12-21T02:17:00Z");
  const step = { action: "build", sprint: 2, due: 2, missing: [] };
  const failed = (hoursAgo, over = {}) => ({ sprint: 2, action: "build", at: new Date(now.getTime() - hoursAgo * 3_600_000), ...over });
  assert.equal(holdRetry(step, failed(1), now, { scheduled: true }).action, "hold");
  assert.equal(holdRetry(step, failed(RETRY_AFTER_HOURS), now, { scheduled: true }).action, "build");
  assert.equal(holdRetry(step, failed(1), now, { scheduled: false }).action, "build");
  assert.equal(holdRetry(step, failed(1, { action: "plan" }), now, { scheduled: true }).action, "build");
  assert.equal(holdRetry(step, failed(1, { sprint: 1 }), now, { scheduled: true }).action, "build");
  assert.equal(holdRetry(step, null, now, { scheduled: true }).action, "build");
});

test("a late sprint is still the next one built: sprints are never skipped", () => {
  const step = nextStep(at("2026-12-30T09:17:00Z"), state(0, 0, 0), cal);
  assert.equal(step.action, "plan");
  assert.equal(step.sprint, 1);
  assert.deepEqual(step.missing, [1, 2, 3]);
});

test("after the last sprint ships, the loop is done", () => {
  assert.equal(nextStep(at("2028-06-01T00:00:00Z"), state(53, 53, 53), cal).action, "done");
});

test("an era's first sprint has the lower spend ceiling", () => {
  assert.deepEqual([1, 2, 4, 5, 9, 49, 53].map(isEraStart), [false, false, false, true, true, true, false]);
  assert.equal(budgetFor(1), BUILD_OUT_BUDGET);
  assert.equal(budgetFor(2), BUDGET);
  assert.equal(budgetFor(3), BUDGET);
  assert.equal(budgetFor(4), BUDGET);
  assert.equal(budgetFor(5), ERA_SPRINT_BUDGET);
  assert.ok(ERA_SPRINT_BUDGET < BUDGET);
});

const tickets = [
  {
    id: "PM-3-1",
    title: "Update to the Building stamp",
    kind: "update",
    priority: "P1",
    estimate: "S",
    element_id: "home.scaffold",
    route: "/",
    department: "Brand",
    acceptance_criteria: ["The update sits over the stamp."],
  },
  { id: "PM-3-2", title: "Release index", kind: "feature", priority: "P1", estimate: "M", route: "/releases", acceptance_criteria: "[]" },
];

test("the brief gives the engineer the tickets and the rules, and nothing else", () => {
  const text = brief(3, tickets, [{ ticket_id: "PM-3-1", department: "Essence", property: "ink", note: "Less ink." }]);
  assert.match(text, /### PM-3-1: Update to the Building stamp/);
  assert.match(text, /Update to home\.scaffold on \/: rewrite the element in place/);
  assert.match(text, /no <Reversal>, no <Deprecated>, no update label/);
  assert.doesNotMatch(text, /<Reversal sprint=/);
  assert.match(text, /- Essence \(ink\): Less ink\./);
  assert.match(text, /CLAUDE\.md/);
  assert.match(text, /Commit once per ticket/);
  assert.match(text, /Do not push, open a pull request or merge/);
  assert.doesNotMatch(text, /vision/i);
});

test("an update off the homepage is laid over the original, which stays beneath it", () => {
  const off = [{ ...tickets[0], element_id: "pricing.plans", route: "/pricing" }];
  const text = brief(3, off, []);
  assert.match(text, /<Reversal sprint=\{3\} department="Brand">/);
  assert.match(text, /<Deprecated>/);
});

test("the pull request has a clean title and the standard sections", () => {
  assert.equal(prTitle(3, "  A release index. "), "Sprint 3: A release index");
  assert.equal(prTitle(3, ""), "Sprint 3: Weekly release");
  assert.equal(prTitle(3, "Sprint 3: Say more with less."), "Sprint 3: Say more with less");
  assert.equal(prTitle(12, "sprint 12 - The index"), "Sprint 12: The index");
  assert.equal(prTitle(3, "Sprint planning, done right"), "Sprint 3: Sprint planning, done right");
  const body = prBody({
    sprint: { number: 3, department: "Brand", pm_name: "R. Ito", pm_title: "Head of Brand", prd: { proposed_solution: "We add an index.", success_metrics: ["getFeatureCount() grows."] } },
    tickets,
    built: ["PM-3-1"],
  });
  for (const heading of ["## Summary", "## What changed", "## Carried forward", "## Success metrics", "## How it was tested", "## Notes"]) {
    assert.ok(body.includes(heading), heading);
  }
  assert.match(body, /\*\*PM-3-1\*\* Update to the Building stamp \(`\/`\)/);
  assert.match(body, /lead the plan for Sprint 4/);
});

test("built tickets are read from the commit subjects, in order, once each", () => {
  const subjects = ["PM-3-2: Add the index", "Merge branch", "PM-3-2: Fix the test", "PM-30-1: other sprint", "PM-3-1 wording"];
  assert.deepEqual(ticketsInCommits(subjects, 3), ["PM-3-2", "PM-3-1"]);
});

test("the status line is one line, and a failure or a late sprint raises an alert", () => {
  const s = { date: "2026-12-07", sprint: 1, action: "build", outcome: "success", note: "4 commits", missing: [] };
  assert.equal(statusLine(s), "2026-12-07 · Sprint 1 · build: success · 4 commits");
  assert.equal(needsAlert(s), false);
  assert.equal(needsAlert({ ...s, outcome: "failure" }), true);
  assert.equal(needsAlert({ ...s, action: "blocked" }), true);
  assert.equal(needsAlert({ ...s, missing: [1] }), true);
  assert.match(statusLine({ ...s, sprint: 0, action: "idle", note: "", missing: [1, 2] }), /No sprint due · idle: success · late: Sprint 1, 2/);
});

test("the guard holds every page it checks to the shared parts", () => {
  const parted = 'import { PageHeader } from "@/design";\nexport default () => <main><PageHeader title="T" /></main>;';
  assert.equal(pageUsesParts("app/releases/page.tsx", parted), true);
  assert.equal(pageUsesParts("app/(spine)/specs/[sprint]/page.tsx", parted), true);
  // No page head, or a page that styles itself, is turned away.
  assert.equal(pageUsesParts("app/releases/page.tsx", "export default () => <main><h1>T</h1></main>;"), false);
  assert.equal(pageUsesParts("app/releases/page.tsx", parted.replace("<main>", '<main style={{ color: "red" }}>')), false);
  // Components and the designed pages compose themselves.
  assert.equal(pageUsesParts("app/components/Thing.tsx", "<div style={{}} />"), true);
  assert.equal(pageUsesParts("app/page.tsx", "<div style={{}} />"), true);
});

test("the guard keeps builds off the foundation and keeps earlier work", () => {
  const size = (f) => (f === "app/empty.tsx" ? 0 : 100);
  const { protectedFiles, removed } = check(
    [
      { status: "M", file: "CLAUDE.md" },
      { status: "M", file: "package.json" },
      { status: "A", file: "app/releases/page.tsx" },
      { status: "D", file: "app/components/Old.tsx" },
      { status: "M", file: "app/empty.tsx" },
      { status: "M", file: "app/page.tsx" },
    ],
    size,
  );
  assert.deepEqual(protectedFiles, ["CLAUDE.md", "package.json"]);
  assert.deepEqual(removed, ["app/components/Old.tsx", "app/empty.tsx"]);
  for (const f of ["org/plan.mjs", "ci/guard.mjs", ".github/workflows/sprint.yml", "FRONTEND-DESIGN.md", "licenses/x.txt"]) {
    assert.ok(PROTECTED.some((p) => p.test(f)), f);
  }
});

test("elements stay, in their order, on every page", () => {
  const before = elementIds(`<div data-element="home.line" /><p data-element={"home.note"} /><i data-element='home.scaffold' />`);
  assert.deepEqual(before, ["home.line", "home.note", "home.scaffold"]);
  assert.ok(ratchetHolds(before, ["home.line", "new.one", "home.note", "home.scaffold"]));
  assert.ok(!ratchetHolds(before, ["home.line", "home.scaffold"]), "removed");
  assert.ok(!ratchetHolds(before, ["home.note", "home.line", "home.scaffold"]), "reordered");
  const votes = { collections: { votes: { kind: "choice", choices: ["a", "b"] } } };
  assert.ok(collectionsHold(votes, { collections: { ...votes.collections, presses: { kind: "count" } } }));
  assert.ok(!collectionsHold(votes, { collections: {} }));
  assert.ok(!collectionsHold(votes, { collections: { votes: { kind: "choice", choices: ["a"] } } }));
});

test("only the loop writes the record: a build adds its own sprint's files and nothing else", () => {
  const entries = [
    { status: "A", file: "public/archive/sprint-0003/index.html" },
    { status: "A", file: "public/archive/_assets/ab12.css" },
    { status: "M", file: "public/archive/manifest.json" },
    { status: "A", file: "ledger/sprint-0003.json" },
    { status: "A", file: "public/archive/sprint-0002/late.html" },
    { status: "M", file: "public/archive/sprint-0001/index.html" },
    { status: "M", file: "ledger/sprint-0001.json" },
  ];
  const size = () => 100;
  assert.deepEqual(check(entries, size, { sprint: 3 }).protectedFiles, [
    "public/archive/sprint-0002/late.html",
    "public/archive/sprint-0001/index.html",
    "ledger/sprint-0001.json",
  ]);
  assert.equal(check(entries, size, { sprint: 3, strict: true }).protectedFiles.length, entries.length);
  assert.equal(check(entries, size).protectedFiles.length, entries.length, "no sprint branch, no record");
  assert.equal(sprintOfBranch("sprint-3-build"), 3);
  assert.equal(sprintOfBranch("main"), null);
});

test("the word scan matches whole words in any case and reports only line numbers", () => {
  const words = wordsFrom("Alpha, beta\n\n gamma ");
  assert.deepEqual(words, ["alpha", "beta", "gamma"]);
  assert.deepEqual(matches("one\nan ALPHA here\nalphabet\nbeta.\nnot betamax", words), [2, 4]);
  assert.deepEqual(wordsFrom(undefined), []);
});

test("the loop names the guard's branches in its own variables", () => {
  const here = () => "sprint-3-build";
  // A rebalance: GitHub leaves its own variables empty outside a pull request.
  assert.deepEqual(refs({ GUARD_BASE: "sprint-3-build", GITHUB_BASE_REF: "" }, here), {
    base: "sprint-3-build",
    branch: "sprint-3-build",
  });
  assert.deepEqual(refs({ GUARD_HEAD: "sprint-4-build" }, here), { base: "main", branch: "sprint-4-build" });
  // A pull request in CI: GitHub's own are used.
  assert.deepEqual(refs({ GITHUB_BASE_REF: "main", GITHUB_HEAD_REF: "sprint-5-build" }, here), {
    base: "main",
    branch: "sprint-5-build",
  });
  assert.deepEqual(refs({}, here), { base: "main", branch: "sprint-3-build" });
});

test("a late sprint or a failed job warns, and only a blocked run or the first spend stop fails the status step", () => {
  assert.equal(failsRun({ action: "build" }), false);
  assert.equal(failsRun({ action: "hold" }), false);
  assert.equal(failsRun({ action: "blocked" }), true);
  assert.equal(failsRun({ action: "stopped", firstStop: true }), true);
  assert.equal(failsRun({ action: "stopped", firstStop: false }), false);
});

test("a sprint the run just shipped is no longer late", () => {
  assert.deepEqual(stillLate({ sprint: 2, action: "ship", outcome: "success", missing: [2] }), []);
  assert.deepEqual(stillLate({ sprint: 2, action: "ship", outcome: "failure", missing: [2] }), [2]);
  assert.deepEqual(stillLate({ sprint: 2, action: "hold", outcome: "skipped", missing: [2] }), [2]);
});
