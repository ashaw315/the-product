import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CAMPAIGN_SCHEMA,
  PLACEMENTS,
  campaignFor,
  campaignProblems,
  campaignRecord,
  categoryBlock,
  categoryFor,
  placementFor,
  posterUrl,
} from "../lib/campaign.mjs";
import { campaignMessage, campaignSystem } from "../lib/prompts/campaign.mjs";
import { planSprint } from "../lib/planner.mjs";
import { rehearsalModel } from "../lib/model.mjs";
import { rehearse } from "../lib/rehearsal.mjs";
import { recordPages } from "../lib/intranet/record.mjs";
import { SPINE_ROUTES, PUBLIC_SPINE_ROUTES } from "../lib/roadmap.mjs";

const sprint0 = { number: 0, department: null, pm_name: null, vision: "Built for what comes next.", built_at: null };
const foundation = [
  { id: "home.line", route: "/", label: "The line", department: null, made_sprint: 0, first_screen: true, locked: true, ink: 0.3, reach: 0.4, era: 1, update_count: 0, last_updated: null },
];
const fresh = () => ({ sprints: [sprint0], last: sprint0, vision: sprint0.vision, restatements: [], items: [], elements: foundation, updates: [], roleModels: [], staff: [], customers: [], campaigns: [] });

const ok = {
  category: "autonomous product teams",
  category_reason: "It names what the product does for founders building alone.",
  headline: "Ships every week.",
  line: "An autonomous product team that researches, plans, builds and ships software.",
};

test("Brand answers in the campaign's shape: a category, its reason, and the poster's headline and line", () => {
  assert.deepEqual(CAMPAIGN_SCHEMA.required, ["category", "category_reason", "headline", "line"]);
  assert.match(campaignSystem(), /category/);
  assert.match(campaignSystem(), /Write no address/);
  const message = campaignMessage({ era: 2, sprintNumber: 5, vision: "v", line: "l", campaigns: [{ era: 1, category: "autonomous product teams", headline: "Ships every week" }] });
  assert.match(message, /Era 1: autonomous product teams/);
});

test("a campaign that breaks a rule is caught", () => {
  assert.deepEqual(campaignProblems(ok), []);
  const earlier = [{ era: 1, category: "autonomous product teams", headline: "Ships every week" }];
  assert.match(campaignProblems(ok, { campaigns: earlier }).join(" "), /era 1; each era names a new one/);
  assert.match(campaignProblems(ok, { campaigns: earlier }).join(" "), /headline ran in an earlier era/);
  assert.match(campaignProblems({ ...ok, category: "teams" }).join(" "), /needs 2 to 5/);
  assert.match(campaignProblems({ ...ok, category: "the product for every founder" }).join(" "), /names the market/);
  assert.match(campaignProblems({ ...ok, headline: "Ten thousand sprints and counting, every single week, without fail" }).join(" "), /at most 8/);
  assert.match(campaignProblems({ ...ok, line: "Shipped 52 times." }).join(" "), /figure/);
  assert.match(campaignProblems({ ...ok, line: "Visit theproduct.com today." }).join(" "), /address/);
  assert.match(campaignProblems(undefined).join(" "), /missing/);
});

test("the poster's code opens the homepage with the era's tags, and its setting turns with the eras", () => {
  const url = new URL(posterUrl(3, "https://example.org"));
  assert.equal(url.origin + url.pathname, "https://example.org/");
  assert.equal(url.searchParams.get("utm_source"), "poster");
  assert.equal(url.searchParams.get("utm_medium"), "ooh");
  assert.equal(url.searchParams.get("utm_campaign"), "era-3");
  assert.equal(url.searchParams.get("utm_content"), "station-entrance");
  assert.deepEqual([1, 2, 3, 4].map(placementFor), [...PLACEMENTS, PLACEMENTS[0]]);
  for (let era = 1; era <= 13; era++) assert.ok(posterUrl(era).length <= 150, "the code stays small enough to read from a distance");
});

test("the saved campaign is Brand's, dated with its era and sprint, with the category in lowercase", () => {
  const r = campaignRecord({ ...ok, category: "Autonomous Product Teams", headline: '"Ships every week."' }, { era: 1, sprintNumber: 1, site: "https://example.org" });
  assert.deepEqual([r.era, r.sprint_number, r.department, r.placement], [1, 1, "Brand", "Platform"]);
  assert.equal(r.category, "autonomous product teams");
  assert.equal(r.headline, "Ships every week");
  assert.match(r.url, /^https:\/\/example\.org\/\?utm_source=poster/);
});

test("a sprint reads its era's category, or the latest before it", () => {
  const campaigns = [{ era: 1, category: "a b" }, { era: 2, category: "c d" }];
  assert.equal(categoryFor(1, campaigns), "a b");
  assert.equal(categoryFor(5, campaigns), "c d");
  assert.equal(categoryFor(1, []), null);
  assert.equal(campaignFor(2, campaigns).category, "c d");
  assert.equal(campaignFor(3, campaigns), null);
});

test("the first plan writes the era's campaign, and the plan is written as the category's leader", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel() });
  const c = plan.campaign;
  assert.equal(c.era, 1);
  assert.equal(c.sprint_number, 1);
  assert.deepEqual(campaignProblems(c), []);
  assert.match(categoryBlock(c, [c]), new RegExp(c.category));
});

test("the second sprint of an era plans with the campaign already written, and writes none", async () => {
  const state = fresh();
  const first = await planSprint({ state, model: rehearsalModel() });
  const s1 = { number: 1, department: first.department, pm_name: first.lead.name, built_at: new Date() };
  const next = {
    ...state,
    sprints: [sprint0, s1],
    last: s1,
    roleModels: [{ era: 1, sprint_number: 1, ...first.identity }],
    staff: first.identity.hires,
    customers: [first.identity.customer],
    campaigns: [first.campaign],
  };
  const calls = [];
  const model = rehearsalModel();
  const watched = { ...model, call: (args) => (calls.push(args.task), model.call(args)) };
  const plan = await planSprint({ state: next, model: watched });
  assert.equal(plan.campaign, null);
  assert.ok(!calls.includes("campaign"));
});

test("over thirteen eras Brand names thirteen categories and writes thirteen posters, and every one is kept", () => {
  let campaigns = [];
  for (let era = 1; era <= 13; era++) {
    const answer = rehearse("campaign", { era, campaigns });
    assert.deepEqual(campaignProblems(answer, { campaigns }), [], `era ${era}`);
    campaigns = [...campaigns, campaignRecord(answer, { era, sprintNumber: (era - 1) * 4 + 1 })];
  }
  assert.equal(new Set(campaigns.map((c) => c.category)).size, 13);
  const block = categoryBlock(campaigns.at(-1), campaigns);
  for (const c of campaigns.slice(0, -1)) assert.ok(block.includes(c.category), `era ${c.era}'s category is still read`);
  const page = recordPages({ campaigns }).find((p) => p.title === "Our category and campaigns");
  assert.ok(page);
  assert.equal(page.text.split("\n").filter((l) => l.startsWith("- Era")).length, 13);
});

test("the campaigns, evidence and partners pages are the company's own pages", () => {
  for (const route of ["/campaigns", "/evidence", "/partners"]) {
    assert.ok(SPINE_ROUTES.includes(route));
    assert.ok(PUBLIC_SPINE_ROUTES.includes(route));
  }
});
