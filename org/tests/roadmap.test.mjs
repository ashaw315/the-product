import { test } from "node:test";
import assert from "node:assert/strict";

import { withStatus, requiredNewFeatures, BUILD_OUT_FEATURES, STEADY_FEATURES, MIN_NEW_FEATURES, roadmapForPlan, checkFeatures, formatId, isSpineRoute, knownRoutes, RECORD_ROUTES } from "../lib/roadmap.mjs";
import { PRODUCT } from "../lib/prompts/company.mjs";
import { candidatesFor, confirmPick } from "../lib/targets.mjs";

const item = (id, sprint, extra = {}) => ({
  id, title: `Item ${id}`, description: "d", department: "Essence", sprint_planned: sprint, route: `/r${id}`, builds_on: "/", ...extra,
});

test("roadmap status comes from events, never from edits", () => {
  const items = withStatus([item("R-0001", 1), item("R-0002", 1)], [
    { item_id: "R-0001", event: "planned" },
    { item_id: "R-0001", event: "built" },
    { item_id: "R-0002", event: "planned" },
    { item_id: "R-0002", event: "carried" },
  ]);
  assert.equal(items[0].built, true);
  assert.equal(items[1].built, false);
  assert.equal(items[1].carried, 1);
});

test("Sprint 1 builds the product out, then each sprint holds a steady number, carried work included", () => {
  assert.equal(requiredNewFeatures([], 1), BUILD_OUT_FEATURES);
  assert.equal(BUILD_OUT_FEATURES, 20);
  assert.equal(STEADY_FEATURES, 12);
  assert.equal(requiredNewFeatures([item("R-0001", 1, { built: true }), item("R-0002", 1, { built: true })], 2), STEADY_FEATURES);
  assert.equal(requiredNewFeatures([], 40), STEADY_FEATURES);
  const carried = Array.from({ length: 3 }, (_, i) => item(`R-00${i + 10}`, 2, { built: false }));
  assert.equal(requiredNewFeatures(carried, 3), STEADY_FEATURES - 3, "carried work counts toward the sprint");
  const many = Array.from({ length: 11 }, (_, i) => item(`R-00${i + 20}`, 2, { built: false }));
  assert.equal(requiredNewFeatures(many, 3), MIN_NEW_FEATURES, "a sprint always plans a few new features");
  assert.equal(requiredNewFeatures([item("R-0030", 3, { built: false })], 3), STEADY_FEATURES, "this sprint's own items are not carried");
  assert.equal(formatId(7), "R-0007");
});

test("older built items reach the plan as id and title only", () => {
  const items = [
    { ...item("R-0001", 1), built: true },
    { ...item("R-0002", 9), built: true },
    { ...item("R-0003", 2), built: false },
  ];
  const view = roadmapForPlan(items, 10);
  assert.deepEqual(view.earlier, [{ id: "R-0001", title: "Item R-0001" }]);
  assert.equal(view.recent[0].id, "R-0002");
  assert.equal(view.open[0].id, "R-0003");
});

test("new features need the right count, real routes and something to build on", () => {
  const items = [item("R-0001", 1)];
  const ok = checkFeatures(
    [
      { title: "Tour", route: "/tour", builds_on: "/" },
      { title: "Tour step two", route: "/tour/two", builds_on: "/tour" },
      { title: "Compare", route: "/compare", builds_on: "R-0001" },
    ],
    { required: 3, items },
  );
  assert.deepEqual(ok, []);

  const bad = checkFeatures(
    [
      { title: "Item R-0001", route: "/changelog/extra", builds_on: "/nowhere" },
      { title: "Bad route", route: "Tour Page", builds_on: "/" },
    ],
    { required: 3, items },
  );
  assert.equal(bad.length, 5);
  assert.ok(isSpineRoute("/specs/4"));
  assert.equal(isSpineRoute("/specsheet"), false);
});

test("a route with a parameter is refused, and the planner is told why", async () => {
  const items = [item("R-0001", 1)];
  const problems = checkFeatures(
    [
      { title: "Sprint detail", route: "/sprints/[number]", builds_on: "/" },
      { title: "Feature detail", route: "/features/:id", builds_on: "/" },
    ],
    { required: 2, items },
  );
  assert.equal(problems.length, 2);
  for (const p of problems) assert.match(p, /no parameters such as \[id\]/);

  const { planSystem } = await import("../lib/prompts/plan.mjs");
  const system = planSystem("Essence");
  assert.match(system, /A route is a fixed path/);
  assert.match(system, /no parameters such as \/items\/\[id\]/);
});

const el = (id, extra = {}) => ({
  id, route: "/", label: id, department: null, made_sprint: 0, first_screen: false, locked: false,
  ink: 0.2, reach: 0.2, era: 1, update_count: 0, last_updated: null, ...extra,
});

test("only eligible elements are offered for the update", () => {
  const elements = [
    el("line", { locked: true }),
    el("mine", { department: "Essence" }),
    el("new", { made_sprint: 5 }),
    el("rested", { last_updated: 1, update_count: 1 }),
    el("tired", { update_count: 4 }),
    el("open"),
  ];
  const { candidates } = candidatesFor(5, "Essence", elements, [{ sprint_number: 1, element_id: "rested" }, { sprint_number: 3, element_id: "x" }]);
  assert.deepEqual(candidates.map((c) => c.id), ["open"]);
  const later = candidatesFor(14, "Essence", elements, []);
  assert.ok(later.candidates.some((c) => c.id === "rested"), "eligible again after 13 sprints");
});

test("each department orders candidates by its own reading", () => {
  const elements = [
    el("a", { ink: 0.9, reach: 0.5, era: 3, made_sprint: 2 }),
    el("b", { ink: 0.1, reach: 0.1, era: 2, made_sprint: 1 }),
    el("c", { ink: 0.5, reach: 0.9, era: 1, made_sprint: 3 }),
  ];
  assert.equal(candidatesFor(10, "Essence", elements, []).candidates[0].id, "a");
  assert.equal(candidatesFor(11, "Growth", elements, []).candidates[0].id, "b");
  assert.equal(candidatesFor(12, "Brand", elements, []).candidates[0].id, "c");
});

test("the first screen never goes four sprints without an update", () => {
  const elements = [el("hero", { first_screen: true, ink: 0.1 }), el("below", { ink: 0.9 })];
  const updates = [{ sprint_number: 4, element_id: "hero" }];
  assert.equal(candidatesFor(7, "Essence", elements, updates).firstScreenDue, false);
  const due = candidatesFor(8, "Essence", elements, updates);
  assert.equal(due.firstScreenDue, true);
  assert.deepEqual(due.candidates.map((c) => c.id), ["hero"]);
});

test("an invalid pick falls back to the oldest candidate", () => {
  const candidates = [el("b", { made_sprint: 3 }), el("a", { made_sprint: 1 })];
  assert.deepEqual(confirmPick("b", candidates), { element: candidates[0], fallback: false });
  assert.deepEqual(confirmPick("zzz", candidates), { element: candidates[1], fallback: true });
  assert.deepEqual(confirmPick("a", []), { element: null, fallback: false });
});

test("the record pages stay protected but are never offered to the planners", () => {
  const routes = knownRoutes([]);
  for (const r of RECORD_ROUTES) {
    assert.equal(isSpineRoute(r), true);
    assert.equal(routes.includes(r), false);
    assert.equal(PRODUCT.includes(r), false);
  }
  assert.ok(routes.includes("/changelog"));
  const problems = checkFeatures([{ title: "Gallery", route: "/gallery", builds_on: "/evolution" }], { required: 1, items: [] });
  assert.ok(problems.length > 0);
});
