import { test } from "node:test";
import assert from "node:assert/strict";

import { planSprint } from "../lib/planner.mjs";
import { rehearsalModel, searchSources, searchTool } from "../lib/model.mjs";
import { rehearse } from "../lib/rehearsal.mjs";
import { identityProblems, identityFor, roleModelFor, takenNames, IDENTITY_SCHEMA, HIRES } from "../lib/identity.mjs";
import { pickLead, hireNames, ROSTERS } from "../lib/roster.mjs";
import { callCost, SEARCH_PRICE } from "../lib/spend.mjs";
import { eraRequest } from "../lib/design-agent.mjs";
import { COMPANY, PRODUCT } from "../lib/prompts/company.mjs";
import { planMessage } from "../lib/prompts/plan.mjs";

const sprint0 = { number: 0, department: null, pm_name: null, vision: "Built for what comes next.", built_at: null };
const foundation = [
  { id: "home.line", route: "/", label: "The line", department: null, made_sprint: 0, first_screen: true, locked: true, ink: 0.3, reach: 0.4, era: 1, update_count: 0, last_updated: null },
  { id: "home.metrics", route: "/", label: "Metric tiles", department: null, made_sprint: 0, first_screen: true, locked: false, ink: 0.5, reach: 0.3, era: 1, update_count: 0, last_updated: null },
];
const fresh = () => ({ sprints: [sprint0], last: sprint0, vision: sprint0.vision, restatements: [], items: [], elements: foundation, updates: [], roleModels: [], staff: [] });

const nominations = ["Essence", "Growth", "Brand"].map((department, i) => ({ department, text: `${["Muji", "Wikipedia", "The Long Now Foundation"][i]}: a case.`, sources: [] }));
const good = () => rehearse("identity", { era: 1, pen: "Essence", nominations });

test("the first plan chooses the era's role model and hires two people in each department", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel() });
  const id = plan.identity;
  assert.ok(id, "a role model is chosen");
  assert.equal(id.era, 1);
  assert.equal(id.nominations.length, 3);
  assert.equal(id.hires.length, 3 * HIRES);
  assert.equal(new Set(id.hires.map((h) => h.name)).size, id.hires.length, "every hire has their own name");
  assert.ok(id.hires.every((h) => h.joined_sprint === 1 && /^Previously at /.test(h.bio)));
  assert.ok(!id.hires.some((h) => h.name === plan.lead.name), "a hire does not lead on the day they join");
  assert.match(plan.lead.bio, new RegExp(id.places.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")), "the lead comes from the role model's world");
});

test("a sprint whose era has its role model chooses none", async () => {
  const roleModels = [{ era: 1, sprint_number: 1, name: "Muji", mission: "We say more with less.", practices: ["A.", "B.", "C."], places: ["a public design archive"] }];
  const plan = await planSprint({ state: { ...fresh(), roleModels }, model: rehearsalModel() });
  assert.equal(plan.identity, null);
});

test("the next era chooses again, never an earlier era's role model", () => {
  const rms = [{ era: 1, name: "Muji" }, { era: 2, name: "Wikipedia" }];
  assert.equal(roleModelFor(4, rms).name, "Muji");
  assert.equal(roleModelFor(5, rms).name, "Wikipedia");
  assert.equal(roleModelFor(9, rms), null);
  assert.deepEqual(takenNames(3, rms), ["Muji", "Wikipedia"]);
  assert.deepEqual(takenNames(13, rms), ["Wikipedia"], "the last era may return to the first");
  const answer = good();
  assert.match(identityProblems(answer, { nominations, taken: ["Muji"] }).join(" "), /earlier era/);
});

test("a choice that breaks a rule is caught", () => {
  assert.deepEqual(identityProblems(good(), { nominations, taken: [] }), []);
  const off = { ...good(), choice: { name: "Somebody Else", nominated_by: "Growth", reason: "r" } };
  assert.match(identityProblems(off, { nominations, taken: [] }).join(" "), /one of the nominations/);
  const named = { ...good(), mission: `We learn from ${good().choice.name} every day.` };
  assert.match(identityProblems(named, { nominations, taken: [] }).join(" "), /names the role model/);
  const few = { ...good(), hires: good().hires.slice(1) };
  assert.match(identityProblems(few, { nominations, taken: [] }).join(" "), /must hire exactly 2/);
  const long = { ...good(), mission: Array(40).fill("word").join(" ") };
  assert.match(identityProblems(long, { nominations, taken: [] }).join(" "), /longer than 30 words/);
  assert.equal(IDENTITY_SCHEMA.additionalProperties, false);
});

test("nobody leaves: a hire who joined earlier takes the pen before anyone new is brought in", () => {
  const history = [{ number: 1, department: "Essence", pm_name: "E. Muller", pm_bio: "Previously at a SaaS company." }];
  const staff = [
    { name: "K. Holm", department: "Essence", title: "Editor", bio: "Previously at a national library.", joined_sprint: 1 },
    { name: "R. Tanaka", department: "Essence", title: "Head of Plain Language", bio: "Previously at a university press.", joined_sprint: 3 },
  ];
  // Sprint 4 is Essence's second. Seed it so the past lead does not return.
  for (let n = 4; n < 200; n += 3) {
    const lead = pickLead(n, "Essence", history, { staff, places: ["a museum of design"] });
    if (lead.name === "E. Muller") continue;
    assert.equal(lead.name, "K. Holm", "the longest-serving hire leads first");
    assert.equal(lead.bio, staff[0].bio);
    return;
  }
  assert.fail("no sprint gave a new lead");
});

test("hires get fresh names that no one in the company has", () => {
  const history = [{ number: 1, department: "Brand", pm_name: "A. Chen" }];
  const staff = [{ name: "B. Park", department: "Brand" }];
  const names = hireNames(3, "Brand", 2, history, staff);
  assert.equal(names.length, 2);
  for (const n of names) assert.ok(!["Chen", "Park"].includes(n.split(" ")[1]));
  const many = hireNames(3, "Brand", ROSTERS.Brand.length + 5, [], []);
  assert.equal(new Set(many).size, many.length, "names stay unique once the roster runs out");
});

test("web searches are counted in what a call costs, and their pages kept as sources", () => {
  const usage = { input_tokens: 50_000, output_tokens: 0, server_tool_use: { web_search_requests: 3 } };
  assert.equal(callCost("claude-haiku-5-5", usage).toFixed(4), (0.005 + 3 * SEARCH_PRICE).toFixed(4));
  assert.equal(searchTool(3, ["a.example"]).max_uses, 3);
  const content = [
    { type: "server_tool_use" },
    { type: "web_search_tool_result", content: [{ url: "https://a.example/" }, { url: "https://b.example/" }] },
    { type: "web_search_tool_result", content: [{ url: "https://a.example/" }] },
    { type: "text", text: "x" },
  ];
  assert.deepEqual(searchSources(content), ["https://a.example/", "https://b.example/"]);
});

test("the plan, the era design and the company frame carry the role model", () => {
  const rm = { era: 2, sprint_number: 5, name: "GOV.UK", mission: "We make every page useful.", practices: ["Start with needs.", "Do less.", "Be consistent."] };
  const ctx = {
    sprintNumber: 5, department: "Growth", lead: { name: "A. B", title: "T", bio: "B." }, previousLead: "C. D",
    hires: [{ name: "E. F", title: "Editor", department: "Essence" }], roleModel: rm, vision: "v", restatements: [], brandSaysYes: true,
    research: "r", roadmap: { open: [], recent: [], earlier: [] }, routes: ["/"], requiredNew: 1, candidates: [], previousTickets: [],
  };
  const msg = planMessage(ctx);
  assert.match(msg, /GOV\.UK/);
  assert.match(msg, /E\. F, Editor/);
  assert.match(eraRequest({ n: 2, sprint: 5, eras: [], draft: {}, next: null, views: [], roleModel: rm })[0].text, /learns from GOV\.UK/);
  assert.doesNotMatch(COMPANY, /software company/);
  assert.match(COMPANY, /everyone who has worked here still does/);
  assert.match(PRODUCT, /never introduces outside services/);
});
