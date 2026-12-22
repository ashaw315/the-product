import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { rehearse } from "../lib/rehearsal.mjs";
import { eraProblems, eraStarts, eraOfSprint } from "../lib/era-rules.mjs";
import { ERA_SCHEMA, JUDGE_SCHEMA, MOVES_SCHEMA, judgeProblems, movesProblems, eraRequest, judgeRequest, movesRequest, DESIGN_DIRECTOR } from "../lib/design-agent.mjs";
import { eraFile, pickViews, builtRoutes, designEra, repairItems, keepFixes, missingImports, sprintWork } from "../loop/design.mjs";

import { brief, rebalanceBrief } from "../loop/build-prompt.mjs";
import { calendar, nextStep, MAX_CHECKS } from "../loop/calendar.mjs";
import { withStatus } from "../lib/roadmap.mjs";
import { check, eraFileHolds, ERA_FILE } from "../../ci/guard.mjs";

const drafts = JSON.parse(readFileSync(new URL("../../design/eras.json", import.meta.url), "utf8")).eras;

test("the design director's rehearsal era keeps every rule of the table", () => {
  for (let n = 2; n <= 13; n++) {
    const { era } = rehearse("era", { n, sprint: n * 4 - 3, draft: drafts[n - 1] });
    assert.deepEqual(eraProblems(era, drafts), [], `era ${n}`);
  }
});

test("an era that breaks the table's rules is caught, and the draft stands after three tries", async () => {
  const broken = { ...drafts[4], palette: { ...drafts[4].palette, ground: "#ffffff" } };
  assert.ok(eraProblems(broken, drafts).length > 0);
  let calls = 0;
  const model = { call: async () => (calls++, { era: broken, rationale: "" }) };
  const out = await designEra({ n: 5, sprint: 17, eras: drafts, ledger: null, views: [], model });
  assert.equal(out.source, "draft");
  assert.equal(out.tries, 3);
  assert.equal(calls, 3);
  const good = await designEra({ n: 5, sprint: 17, eras: drafts, ledger: null, views: [], model: { call: async ({ ctx }) => rehearse("era", ctx) } });
  assert.equal(good.source, "designed");
  assert.equal(good.tries, 1);
});

test("eras are designed on an era's first sprint, from 5 to 49", () => {
  const starts = Array.from({ length: 53 }, (_, i) => i + 1).filter(eraStarts);
  assert.deepEqual(starts, [5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49]);
  assert.deepEqual(starts.map(eraOfSprint), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
});

test("the design director's moves are checked against the sprint's tickets", () => {
  const tickets = [
    { id: "PM-6-1", kind: "update", element_id: "home.line", route: "/" },
    { id: "PM-6-2", kind: "feature", route: "/digest" },
  ];
  const answer = rehearse("moves", { sprint: 6, tickets });
  assert.deepEqual(movesProblems(answer, tickets.map((t) => t.id)), []);
  assert.ok(movesProblems({ ...answer, moves: answer.moves.slice(1) }, ["PM-6-1", "PM-6-2"]).some((p) => p.includes("PM-6-1")));
});

test("the judgment names only pages it was shown, and an unbalanced one says what to change", () => {
  const views = [{ route: "/" }, { route: "/digest" }];
  assert.deepEqual(judgeProblems(rehearse("judge", { attempt: 1, views }), ["/", "/digest"]), []);
  assert.ok(judgeProblems({ balanced: false, notes: "", rebalance: [] }, ["/"]).length);
  assert.ok(judgeProblems({ balanced: false, notes: "", rebalance: [{ route: "/x", instruction: "" }] }, ["/"]).length);
  process.env.REHEARSAL_JUDGE = "unbalanced";
  try {
    const off = rehearse("judge", { attempt: 2, views });
    assert.equal(off.balanced, false);
    assert.deepEqual(judgeProblems(off, ["/", "/digest"]), []);
  } finally {
    delete process.env.REHEARSAL_JUDGE;
  }
});

test("the requests are sincere and carry the line as written", () => {
  for (const schema of [ERA_SCHEMA, MOVES_SCHEMA, JUDGE_SCHEMA]) assert.equal(schema.additionalProperties, false);
  assert.match(DESIGN_DIRECTOR, /Built for what comes next\./);
  assert.match(DESIGN_DIRECTOR, /solid, opaque patch/);
  const words = [eraRequest({ n: 5, sprint: 17, eras: drafts, draft: drafts[4], next: drafts[5], views: [] })[0].text, judgeRequest({ sprint: 6, era: drafts[1], attempt: 2, views: [] })[0].text, DESIGN_DIRECTOR].join(" ");
  assert.doesNotMatch(words, /parod|absurd|satir|joke|ironic/i);
});

test("the design director holds every page square and high-end", () => {
  assert.match(DESIGN_DIRECTOR, /never tilted|Nothing is ever tilted/);
  assert.match(DESIGN_DIRECTOR, /slick, high-end and exact/);
  assert.match(DESIGN_DIRECTOR, /launch page for a flagship product: one idea per screen/);
  assert.equal(MOVES_SCHEMA.properties.patch, undefined);
  const tickets = [{ id: "PM-6-1", kind: "update", element_id: "home.line", route: "/" }];
  const ask = movesRequest({ sprint: 6, era: drafts[1], pen: "Growth", tickets, views: [] })[0].text;
  assert.doesNotMatch(ask, /rotation in degrees|between -3 and 3/);
  assert.match(judgeRequest({ sprint: 6, era: drafts[1], attempt: 1, views: [] })[0].text, /no card overlapping another/);
});

test("the views are the homepage first, then the newest pages", () => {
  const ledger = {
    sprint: 7,
    pages: [
      { route: "/old", changed: false, files: [{ kind: "view", name: "sprint-0002-old-view.jpg", sprint: 2 }] },
      { route: "/new", changed: true, files: [{ kind: "png", name: "x.png" }, { kind: "view", name: "sprint-0007-new-view.jpg", sprint: 7 }] },
      { route: "/", changed: false, files: [{ kind: "view", name: "sprint-0005-home-view.jpg", sprint: 5 }] },
      { route: "/none", changed: true, files: [] },
    ],
  };
  assert.deepEqual(pickViews(ledger).map((v) => v.route), ["/", "/new", "/old"]);
  assert.deepEqual(pickViews(ledger, { routes: ["/", "/new"] }).map((v) => v.name), ["sprint-0005-home-view.jpg", "sprint-0007-new-view.jpg"]);
});

test("the check judges the pages the sprint built, and the homepage", () => {
  const routes = ["/", "/changelog", "/eras", "/guide", "/press", "/specs", "/specs/1", "/status"];
  // Sprint 1: the update on the homepage and a new /guide. The layout's version
  // line changed every page's HTML, but only these two are the sprint's.
  assert.deepEqual(builtRoutes(["app/page.tsx", "app/guide/page.tsx", "tests/guide.test.tsx", "ledger/sprint-0001.json"], routes), ["/", "/guide"]);
  // The homepage is judged even when the sprint changed nothing there.
  assert.deepEqual(builtRoutes([], routes), ["/"]);
  // Protected pages are the foundation's; a folder starting "_" belongs to its page.
  assert.deepEqual(builtRoutes(["app/(spine)/press/page.tsx", "app/globals.css", "app/guide/_parts/Card.tsx"], routes), ["/", "/guide"]);
  // A route group is left out of the route, and "[...]" matches one segment.
  assert.deepEqual(builtRoutes(["app/(product)/specs/[n]/page.tsx"], routes), ["/", "/specs/1"]);
});

test("the era file holds each era as designed, without its rationale", () => {
  const file = eraFile([
    { n: 2, sprint_number: 5, source: "designed", era: { ...drafts[1], rationale: "Because." } },
    { n: 3, sprint_number: 9, source: "draft", era: null },
  ]);
  assert.equal(file.eras.length, 2);
  assert.equal(file.eras[0].era.rationale, undefined);
  assert.equal(file.eras[0].sprint, 5);
  assert.deepEqual(file.eras[1], { n: 3, source: "draft", sprint: 9 });
});

test("a sprint branch may add its own era's row to the era file, and nothing else", () => {
  const before = { eras: [{ n: 2, source: "designed", sprint: 5, era: drafts[1] }] };
  const row = { n: 3, source: "designed", sprint: 9, era: drafts[2] };
  assert.ok(eraFileHolds(before, { eras: [...before.eras, row] }, 9));
  assert.ok(!eraFileHolds(before, { eras: [...before.eras, row] }, 10), "not an era's first sprint");
  assert.ok(!eraFileHolds(before, { eras: [...before.eras, { ...row, n: 4 }] }, 9), "another era");
  assert.ok(!eraFileHolds(before, { eras: [{ ...before.eras[0], source: "draft" }, row] }, 9), "an earlier row changed");
  assert.ok(!eraFileHolds(before, { eras: [...before.eras, row, row] }, 9), "two rows");
  const entries = [{ status: "M", file: ERA_FILE }];
  const size = () => 100;
  assert.deepEqual(check(entries, size, { sprint: 9, eraFileOk: true }).protectedFiles, []);
  assert.deepEqual(check(entries, size, { sprint: 9, eraFileOk: false }).protectedFiles, [ERA_FILE]);
  assert.deepEqual(check(entries, size, { sprint: 9, eraFileOk: true, strict: true }).protectedFiles, [ERA_FILE]);
});

test("the brief carries the design director's moves, and a rebalance only its notes", () => {
  const tickets = [
    { id: "PM-6-1", title: "Update to the plans", kind: "update", element_id: "pricing.plans", route: "/pricing", department: "Growth", acceptance_criteria: [] },
    { id: "PM-6-2", title: "Digest", kind: "feature", route: "/digest", acceptance_criteria: [] },
  ];
  const moves = { moves: [{ ticket_id: "PM-6-2", move: "Set the digest in one column." }] };
  const text = brief(6, tickets, [], { moves });
  assert.match(text, /<Reversal sprint=\{6\} department="Growth">, square to the grid/);
  assert.match(text, /never describe the card, the slot or the layout/);
  assert.match(text, /Design: Set the digest in one column\./);
  const plain = brief(6, tickets, []);
  assert.match(plain, /<Reversal sprint=\{6\} department="Growth">/);
  assert.doesNotMatch(plain, /Design:/);

  const re = rebalanceBrief(6, { attempt: 1, routes: ["/", "/digest"], notes: { notes: "The top is crowded.", rebalance: [{ route: "/digest", instruction: "Give the heading its full width." }] } });
  assert.match(re, /check 1/);
  assert.match(re, /### \/digest\nGive the heading its full width\./);
  assert.match(re, /Change only placement, scale and color/);
  assert.match(re, /starts with "Rebalance"/);
  assert.doesNotMatch(re, /PM-6-2/);
});

test("an open sprint out of balance is rebalanced, then falls back after the third check", () => {
  const cal = calendar({});
  const monday = new Date("2026-12-14T09:30:00Z");
  const open = { planned: 1, built: 1, shipped: 0, pr: { number: 9, state: "OPEN" } };
  assert.equal(nextStep(monday, { ...open, check: null }, cal).action, "wait");
  assert.equal(nextStep(monday, { ...open, check: { attempt: 1, balanced: true, fallback: false } }, cal).action, "wait");
  assert.equal(nextStep(monday, { ...open, check: { attempt: 1, balanced: false, fallback: false } }, cal).action, "rebalance");
  assert.equal(nextStep(monday, { ...open, check: { attempt: MAX_CHECKS - 1, balanced: false, fallback: false } }, cal).action, "rebalance");
  assert.equal(nextStep(monday, { ...open, check: { attempt: MAX_CHECKS, balanced: false, fallback: false } }, cal).action, "fallback");
  assert.equal(nextStep(monday, { ...open, check: { attempt: MAX_CHECKS + 1, balanced: false, fallback: true } }, cal).action, "wait");
  assert.equal(nextStep(monday, { ...open, pr: { number: 9, state: "MERGED" }, check: { attempt: 2, balanced: false, fallback: false } }, cal).action, "ship");
});

test("a feature taken back by the fallback is open on the roadmap again", () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const events = [
    { item_id: 1, event: "planned" },
    { item_id: 1, event: "built" },
    { item_id: 2, event: "planned" },
    { item_id: 2, event: "built" },
    { item_id: 2, event: "carried" },
    { item_id: 3, event: "built" },
    { item_id: 3, event: "shipped" },
  ];
  assert.deepEqual(withStatus(items, events).map((i) => i.built), [true, false, true]);
  const rebuilt = withStatus(items, [...events, { item_id: 2, event: "built" }]);
  assert.equal(rebuilt[1].built, true);
});

test("a feature the record couldn't press goes back to the engineer as a repair", () => {
  const items = repairItems([
    "/reach/choose: its main action failed: locator.click: Timeout 10000ms exceeded.",
    "/reach/choose: HTTP 500",
    "/reach/first: its main action failed: locator.click: Timeout 10000ms exceeded.",
    "not a route",
  ]);
  assert.deepEqual(items.map((i) => i.route), ["/reach/choose", "/reach/first"]);
  assert.match(items[0].instruction, /its main action failed: locator\.click: Timeout 10000ms exceeded; HTTP 500\. Change nothing else\./);
  assert.match(items[0].instruction, /when the page first loads/);

  const re = rebalanceBrief(5, { attempt: 1, routes: ["/reach/choose"], notes: { notes: "The record pressed every feature on the built site, and these did not work.", rebalance: items, repair: true } });
  assert.match(re, /You are repairing Sprint 5/);
  assert.match(re, /### \/reach\/first\n/);
  assert.doesNotMatch(re, /Change only placement, scale and color/);
  assert.match(re, /starts with "Rebalance"/);
});

test("the fallback keeps the rebalance fixes to the pages that stay, and leaves out the rest", () => {
  const dir = mkdtempSync(join(tmpdir(), "keep-fixes-"));
  const home = process.cwd();
  const sh = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  const put = (file, text) => {
    mkdirSync(join(dir, file, ".."), { recursive: true });
    writeFileSync(join(dir, file), text);
  };
  try {
    sh("init", "-q", "-b", "main");
    sh("config", "user.email", "t@example.com");
    sh("config", "user.name", "t");
    put("app/page.tsx", "card A tilt 6\ncard B wide\nfooter\n");
    sh("add", "-A");
    sh("commit", "-q", "-m", "main");
    sh("switch", "-q", "-c", "sprint");
    put("app/feature/page.tsx", "feature v1\n");
    sh("add", "-A");
    sh("commit", "-q", "-m", "PM-7-2: Add a feature");
    put("app/page.tsx", "card A tilt 6\ncard B wide\ncard C update\nfooter\n");
    sh("commit", "-qam", "PM-7-1: Place the update");
    put("app/page.tsx", "card A tilt 2\ncard B wide\ncard C update\nfooter\n");
    put("app/feature/page.tsx", "feature v2\n");
    sh("commit", "-qam", "Rebalance /: Ease card A's tilt");
    put("app/feature/page.tsx", "feature v3\n");
    sh("commit", "-qam", "Rebalance /feature: Centre it");
    const subjects = sh("log", "--reverse", "--format=%H %s", "main..HEAD").split("\n");
    // The fallback's first steps: the pages go back to main's, the update is laid back.
    sh("rm", "-q", "app/feature/page.tsx");
    sh("checkout", "main", "--", "app/page.tsx");
    sh("commit", "-q", "-m", "Sprint 7: set the pages back to main");
    sh("cherry-pick", "-X", "theirs", subjects[1].slice(0, 40));
    process.chdir(dir);
    assert.equal(keepFixes(subjects), 1);
    assert.equal(readFileSync(join(dir, "app/page.tsx"), "utf8"), "card A tilt 2\ncard B wide\ncard C update\nfooter\n");
    assert.equal(sh("ls-files", "app/feature/page.tsx"), "");
    assert.equal(sh("log", "-1", "--format=%s"), "Keep the fix: Rebalance /: Ease card A's tilt");
    assert.equal(sh("status", "--porcelain"), "");
  } finally {
    process.chdir(home);
  }
});

test("the fallback leaves out a fix that would bring back a feature it set back", () => {
  const dir = mkdtempSync(join(tmpdir(), "keep-fixes-"));
  const home = process.cwd();
  const sh = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  const put = (file, text) => {
    mkdirSync(join(dir, file, ".."), { recursive: true });
    writeFileSync(join(dir, file), text);
  };
  try {
    sh("init", "-q", "-b", "main");
    sh("config", "user.email", "t@example.com");
    sh("config", "user.name", "t");
    put("app/page.tsx", 'import { Band } from "@/app/band";\n<Band />\n<Pill gap="24" />\nfooter\n');
    put("app/band.tsx", "export const Band = () => null;\n");
    sh("add", "-A");
    sh("commit", "-q", "-m", "main");
    sh("switch", "-q", "-c", "sprint");
    put("app/press.tsx", "export const Press = () => null;\n");
    put("app/page.tsx", 'import { Band } from "@/app/band";\nimport { Press } from "@/app/press";\n<Band />\n<Press />\n<Pill gap="24" />\nfooter\n');
    sh("add", "-A");
    sh("commit", "-q", "-m", "PM-8-2: Add the press");
    // A fix written over the press: the band and the pill around it change.
    put("app/page.tsx", 'import { Press } from "@/app/press";\n<div className="band" />\n<Press />\n<Pill gap="8" />\nfooter\n');
    sh("commit", "-qam", "Rebalance /: Solid band, pill one unit below");
    const subjects = sh("log", "--reverse", "--format=%H %s", "main..HEAD").split("\n");
    sh("rm", "-q", "app/press.tsx");
    sh("checkout", "main", "--", "app/page.tsx");
    sh("commit", "-q", "-m", "Sprint 8: set the pages back to main");
    process.chdir(dir);
    assert.equal(keepFixes(subjects), 0);
    assert.deepEqual(missingImports(["app/page.tsx"]), []);
    assert.equal(sh("log", "-1", "--format=%s"), "Sprint 8: set the pages back to main");
    assert.equal(sh("status", "--porcelain"), "");
  } finally {
    process.chdir(home);
  }
});

test("missing imports are the site's own, resolved from the root or the file", () => {
  const dir = mkdtempSync(join(tmpdir(), "imports-"));
  mkdirSync(join(dir, "app/components"), { recursive: true });
  mkdirSync(join(dir, "design"), { recursive: true });
  writeFileSync(join(dir, "design/index.ts"), "");
  writeFileSync(join(dir, "app/components/pill.tsx"), "");
  writeFileSync(
    join(dir, "app/page.tsx"),
    'import React from "react";\nimport { Pill } from "./components/pill";\nimport { Layer } from "@/design";\nimport { PressButton } from "@/app/components/press-button";\nimport "./gone.css";\n',
  );
  assert.deepEqual(missingImports(["app/page.tsx", "README.md", "app/absent.tsx"], dir), [
    "app/page.tsx: @/app/components/press-button",
    "app/page.tsx: ./gone.css",
  ]);
});

test("a second fallback starts from the sprint's own work", () => {
  const line = (n, s) => `${String(n).repeat(40)} ${s}`;
  const subjects = [line(1, "PM-1-1: Update"), line(2, "Rebalance /: Fix"), line(3, "Sprint 1: set the pages back to main"), line(4, "PM-1-1: Update"), line(5, "Keep the fix: Rebalance /: Fix")];
  assert.deepEqual(sprintWork(subjects, 1), subjects.slice(0, 2));
  assert.deepEqual(sprintWork(subjects.slice(0, 2), 1), subjects.slice(0, 2));
});
