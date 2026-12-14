import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGES, cardsFor, snapshotHtml, stageOf, syncPlan } from "../lib/board.mjs";
import { boardNames, sync } from "../loop/board.mjs";

// Sprint 1 as the record holds it: the update shipped, and the fallback took
// both features back after they were built.
const sprint1 = { number: 1, built_at: "2026-12-07T21:35:28Z", shipped_at: "2026-12-07T22:53:11Z", pr_number: 40 };
const tickets = [
  { id: "PM-1-2", sprint_number: 1, title: "Press section on home", description: "A press section.", acceptance_criteria: ["Shows three quotes"], priority: "P1", estimate: "S", kind: "feature", department: "Essence", roadmap_id: "R-0001" },
  { id: "PM-1-1", sprint_number: 1, title: "Building stamp, quieter", description: "Quieter.", acceptance_criteria: [], priority: "P0", estimate: "S", kind: "update", department: "Essence", roadmap_id: null },
  { id: "PM-1-3", sprint_number: 1, title: "Guide page for the press", description: "A guide.", acceptance_criteria: [], priority: "P2", estimate: "S", kind: "feature", department: "Essence", roadmap_id: "R-0002" },
];
const events = [
  { id: 1, item_id: "R-0001", sprint_number: 1, event: "planned" },
  { id: 2, item_id: "R-0002", sprint_number: 1, event: "planned" },
  { id: 3, item_id: "R-0001", sprint_number: 1, event: "built" },
  { id: 4, item_id: "R-0002", sprint_number: 1, event: "built" },
  { id: 5, item_id: "R-0001", sprint_number: 1, event: "carried" },
  { id: 6, item_id: "R-0002", sprint_number: 1, event: "carried" },
];

test("Sprint 1's board: the update shipped, the two features were dropped", () => {
  const cards = cardsFor(tickets, events, [sprint1]);
  assert.deepEqual(cards.map((c) => [c.ticket, c.stage]), [["PM-1-1", "Shipped"], ["PM-1-2", "Dropped"], ["PM-1-3", "Dropped"]]);
  assert.match(cards[1].body, /- \[ \] Shows three quotes/);
  assert.equal(cards[1].fields.Sprint, 1);
});

test("a feature moves from Planned to Built to Shipped", () => {
  const t = { id: "PM-2-1", sprint_number: 2, roadmap_id: "R-0003" };
  const planned = [{ id: 7, item_id: "R-0003", sprint_number: 2, event: "planned" }];
  assert.equal(stageOf(t, planned, { number: 2 }), "Planned");
  const built = [...planned, { id: 8, item_id: "R-0003", sprint_number: 2, event: "built" }];
  assert.equal(stageOf(t, built, { number: 2, built_at: "x" }), "Built");
  const shipped = [...built, { id: 9, item_id: "R-0003", sprint_number: 2, event: "shipped" }];
  assert.equal(stageOf(t, shipped, { number: 2, built_at: "x", shipped_at: "y" }), "Shipped");
});

test("a feature carried into a sprint at planning is still planned there", () => {
  const t = { id: "PM-2-4", sprint_number: 2, roadmap_id: "R-0001" };
  const carriedIn = [...events, { id: 10, item_id: "R-0001", sprint_number: 2, event: "carried" }];
  assert.equal(stageOf(t, carriedIn, { number: 2 }), "Planned");
  assert.equal(stageOf(t, carriedIn, { number: 2, built_at: "x" }), "Dropped", "the build finished without it");
});

test("a sync adds missing cards and sets only the values that changed", () => {
  const cards = cardsFor(tickets, events, [sprint1]);
  const fields = {
    Stage: { id: "F-stage", options: Object.fromEntries(STAGES.map((s) => [s, `O-${s}`])) },
    Sprint: { id: "F-sprint" },
    Ticket: { id: "F-ticket" },
    Department: { id: "F-dept" },
  };
  const existing = [{ itemId: "I-1", ticket: "PM-1-1", values: { Stage: "Built", Sprint: 1, Ticket: "PM-1-1", Department: "Essence" } }];
  const plan = syncPlan(cards, existing, fields);
  assert.deepEqual(plan.add.map((c) => c.ticket), ["PM-1-2", "PM-1-3"]);
  const forOld = plan.set.filter((s) => s.itemId === "I-1");
  assert.deepEqual(forOld, [{ itemId: "I-1", ticket: "PM-1-1", fieldId: "F-stage", field: "Stage", value: { singleSelectOptionId: "O-Shipped" } }]);
  assert.ok(plan.set.some((s) => s.ticket === "PM-1-2" && s.field === "Sprint" && s.value.number === 1));
});

test("the snapshot shows the sprint's cards in their columns", () => {
  const html = snapshotHtml({ sprint: 1, cards: cardsFor(tickets, events, [sprint1]), at: sprint1.shipped_at, pr: 40 });
  for (const s of STAGES) assert.ok(html.includes(`<h2>${s}</h2>`));
  assert.ok(html.includes("3 tickets · pull request #40 · shipped 2026-12-07"));
  assert.equal(html.match(/class="card"/g).length, 3);
  assert.deepEqual(boardNames(1), { png: "sprint-0001-board.png", pdf: "sprint-0001-board.pdf", json: "sprint-0001-board.json", sums: "sprint-0001-board-SHA256SUMS" });
});

test("a first sync makes the project, puts the stages in Status and adds every card", async () => {
  const db = {
    query: async (sql) => (sql.includes("from tickets") ? tickets : sql.includes("roadmap_events") ? events : [sprint1]),
  };
  let fields = [{ id: "F-status", name: "Status", dataType: "SINGLE_SELECT", options: [{ id: "a", name: "Todo" }, { id: "b", name: "Done" }] }, { id: "F-title", name: "Title", dataType: "TITLE" }];
  const calls = [];
  let n = 0;
  const call = async (query, vars) => {
    calls.push(query.trim().split(/[\s({]/)[0] + " " + (query.match(/\b(createProjectV2Field|createProjectV2|updateProjectV2Field|updateProjectV2ItemFieldValue|updateProjectV2|addProjectV2DraftIssue)\b/)?.[1] ?? ""));
    if (query.includes("viewer")) return { viewer: { id: "U", login: "owner", projectsV2: { nodes: [] } }, repository: { id: "R" } };
    if (query.includes("createProjectV2(")) return { createProjectV2: { projectV2: { id: "P", number: 1, title: vars.title, url: "https://github.com/users/owner/projects/1" } } };
    if (query.includes("updateProjectV2(")) return { updateProjectV2: { projectV2: { id: "P" } } };
    if (query.includes("fields(first")) return { node: { fields: { nodes: fields } } };
    if (query.includes("updateProjectV2Field")) {
      fields = fields.map((f) => (f.name === "Status" ? { ...f, options: vars.options.map((o, i) => ({ id: `S${i}`, name: o.name })) } : f));
      return { updateProjectV2Field: { projectV2Field: {} } };
    }
    if (query.includes("createProjectV2Field")) {
      fields = [...fields, { id: `F-${vars.name}`, name: vars.name, dataType: vars.type }];
      return { createProjectV2Field: { projectV2Field: {} } };
    }
    if (query.includes("items(first")) return { node: { items: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [] } } };
    if (query.includes("addProjectV2DraftIssue")) return { addProjectV2DraftIssue: { projectItem: { id: `I-${++n}` } } };
    if (query.includes("updateProjectV2ItemFieldValue")) return { updateProjectV2ItemFieldValue: { projectV2Item: { id: vars.item } } };
    throw new Error(`unexpected query: ${query.slice(0, 60)}`);
  };
  const out = await sync({ db, call, repo: "owner/the-product" });
  assert.equal(out.column, "Status");
  assert.equal(out.plan.add.length, 3);
  assert.ok(calls.some((c) => c.endsWith("createProjectV2")));
  assert.equal(calls.filter((c) => c.endsWith("addProjectV2DraftIssue")).length, 3);
  assert.ok(out.plan.set.every((s) => s.fieldId));
});

test("the board is updated even when the day's status step fails", async () => {
  const { readFileSync } = await import("node:fs");
  const workflow = readFileSync(new URL("../../.github/workflows/sprint.yml", import.meta.url), "utf8");
  const step = workflow.split("- name: Update the board")[1].split("\n      - ")[0];
  assert.match(step, /^\s+if: always\(\)( && .*)?$/m);
  assert.match(step, /action != 'idle'/);
  assert.match(step, /action != 'hold'/);
});
