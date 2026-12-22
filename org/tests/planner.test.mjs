import { test } from "node:test";
import assert from "node:assert/strict";

import { planSprint } from "../lib/planner.mjs";
import { rehearsalModel } from "../lib/model.mjs";
import { rehearse } from "../lib/rehearsal.mjs";
import { BUILD_OUT_FEATURES, STEADY_FEATURES, withStatus } from "../lib/roadmap.mjs";
import { planSchema } from "../lib/schemas.mjs";
import { releaseStore, tagFor, slugFor } from "../lib/release.mjs";

const sprint0 = { number: 0, department: null, pm_name: null, vision: "Built for what comes next.", built_at: null };
const foundation = [
  { id: "home.line", route: "/", label: "The line", department: null, made_sprint: 0, first_screen: true, locked: true, ink: 0.3, reach: 0.4, era: 1, update_count: 0, last_updated: null },
  { id: "home.metrics", route: "/", label: "Metric tiles", department: null, made_sprint: 0, first_screen: true, locked: false, ink: 0.5, reach: 0.3, era: 1, update_count: 0, last_updated: null },
];

const fresh = () => ({ sprints: [sprint0], last: sprint0, vision: sprint0.vision, restatements: [], items: [], elements: foundation, updates: [] });

test("Sprint 1 is planned by Essence: the build-out, with an update and two reviews", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel() });
  assert.equal(plan.sprintNumber, 1);
  assert.equal(plan.department, "Essence");
  assert.equal(plan.prd.vision_statement, "Built for what comes next.");
  assert.deepEqual(plan.tickets.map((t) => t.kind), ["update", ...Array(BUILD_OUT_FEATURES).fill("feature")]);
  assert.equal(plan.update.element_id, "home.metrics", "the line is never a target");
  assert.equal(plan.newItems.length, BUILD_OUT_FEATURES, "Sprint 1 is the build-out");
  assert.equal(plan.newItems[0].id, "R-0001");
  assert.equal(plan.requirements.length, plan.tickets.length * 2);
  assert.deepEqual(new Set(plan.requirements.map((r) => r.department)), new Set(["Growth", "Brand"]));
  assert.deepEqual(plan.restatements.map((r) => r.department), ["Essence", "Growth", "Brand"]);
  assert.equal(plan.restatements[2].same_product, true);
  assert.equal(plan.release_notes_previous, null);
});

test("unbuilt roadmap items carry forward ahead of the update and new work", async () => {
  const s1 = { number: 1, department: "Essence", pm_name: "K. Sato", pm_bio: "Previously at a developer platform.", built_at: "2026-12-21" };
  const state = {
    ...fresh(),
    sprints: [sprint0, s1],
    last: s1,
    items: withStatus(
      [{ id: "R-0001", title: "Insights overview", description: "A page.", department: "Essence", sprint_planned: 1, route: "/insights", builds_on: "/" }],
      [{ item_id: "R-0001", event: "planned" }],
    ),
    updates: [{ sprint_number: 1, element_id: "home.metrics" }],
    elements: foundation.map((e) => (e.id === "home.metrics" ? { ...e, update_count: 1, last_updated: 1 } : e)),
  };
  const plan = await planSprint({ state, model: rehearsalModel() });
  assert.equal(plan.department, "Growth");
  assert.equal(plan.tickets[0].roadmap_id, "R-0001");
  assert.equal(plan.tickets[0].priority, "P0");
  assert.match(plan.tickets[0].description, /^Carried forward from Sprint 1\./);
  assert.equal(plan.newItems.length, STEADY_FEATURES - 1, "every sprint after the build-out holds the steady number, its carried item included");
  assert.deepEqual(plan.carried, ["R-0001"]);
  assert.equal(plan.update, null, "no eligible element: the only one was updated last sprint");
});

test("a sprint is not planned while the one before it is unbuilt", async () => {
  const s1 = { number: 1, department: "Essence", pm_name: "K. Sato", built_at: null };
  await assert.rejects(planSprint({ state: { ...fresh(), sprints: [sprint0, s1], last: s1 }, model: rehearsalModel() }), /has not been built yet/);
});

test("an answer that breaks a rule is sent back once, then the sprint is not planned", async () => {
  let calls = 0;
  const model = {
    usage: {},
    async call({ task, ctx }) {
      if (task === "research") return "It's fine.";
      if (task === "nominate" || task === "identity" || task === "campaign") return rehearse(task, ctx);
      calls += 1;
      return { prd: {}, restatement: { statement: "" }, features: [], update: { element_id: ctx.candidates[0].id } };
    },
  };
  await assert.rejects(planSprint({ state: fresh(), model }), /could not be accepted/);
  assert.equal(calls, 2);
});

test("the plan schema offers only eligible elements", () => {
  assert.deepEqual(planSchema("Essence", ["a", "b"]).properties.update.properties.element_id.enum, ["a", "b"]);
  assert.equal(planSchema("Essence", []).properties.update, undefined);
  assert.deepEqual(Object.keys(planSchema("Brand", []).properties.restatement.properties), ["name", "statement"]);
});

test("book files go to the sprint's release", async () => {
  assert.equal(tagFor(7), "sprint-0007");
  assert.equal(slugFor("/"), "home");
  assert.equal(slugFor("/specs/4"), "specs_4");

  const calls = [];
  const fakeFetch = async (url, init = {}) => {
    calls.push([init.method ?? "GET", url]);
    if (url.includes("/releases?per_page=100")) return Response.json([{ id: 9, tag_name: "sprint-0006" }]);
    if (url.endsWith("/releases/1")) return Response.json({ id: 1, draft: false, tag_name: "sprint-0007" });
    if (url.endsWith("/releases")) {
      return Response.json({ id: 1, assets: [], upload_url: "https://uploads.github.com/repos/o/r/releases/1/assets{?name,label}" }, { status: 201 });
    }
    return Response.json({ browser_download_url: "https://github.com/o/r/releases/download/sprint-0007/x.png" }, { status: 201 });
  };
  const store = releaseStore({ repo: "o/r", token: "t", fetchImpl: fakeFetch });
  const release = await store.release(7, { draft: true });
  const url = await store.upload(release, "x.png", Buffer.from("png"), "image/png");
  assert.equal(url, "https://github.com/o/r/releases/download/sprint-0007/x.png");
  assert.deepEqual(calls.map((c) => c[0]), ["GET", "POST", "POST"]);
  assert.equal(calls[2][1], "https://uploads.github.com/repos/o/r/releases/1/assets?name=x.png");
  const published = await store.publish({ ...release, draft: true, tag_name: "sprint-0007" }, "abc123");
  assert.equal(published.draft, false);
  assert.equal(calls[3][0], "PATCH");
});
