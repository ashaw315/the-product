import { test } from "node:test";
import assert from "node:assert/strict";

import {
  FOUNDING_CUSTOMER,
  PANEL_NAMES,
  directionFor,
  setterFor,
  customerFor,
  customerProblems,
  customerRecord,
  customerBlock,
  customerSystem,
} from "../lib/customer.mjs";
import { identityProblems, identitySchema, identityFor, IDENTITY_SCHEMA } from "../lib/identity.mjs";
import { planSprint } from "../lib/planner.mjs";
import { rehearsalModel } from "../lib/model.mjs";
import { rehearse } from "../lib/rehearsal.mjs";
import { recordPages } from "../lib/intranet/record.mjs";
import { foundingSet } from "../lib/intranet/founding.mjs";

const sprint0 = { number: 0, department: null, pm_name: null, vision: "Built for what comes next.", built_at: null };
const foundation = [
  { id: "home.line", route: "/", label: "The line", department: null, made_sprint: 0, first_screen: true, locked: true, ink: 0.3, reach: 0.4, era: 1, update_count: 0, last_updated: null },
];
const fresh = () => ({ sprints: [sprint0], last: sprint0, vision: sprint0.vision, restatements: [], items: [], elements: foundation, updates: [], roleModels: [], staff: [], customers: [] });
const nominations = ["Essence", "Growth", "Brand"].map((department, i) => ({ department, text: `${["Muji", "Wikipedia", "Pentagram"][i]}: a case.`, sources: [] }));

test("the founding customer is solo founders, with one named person, their work and their problem", () => {
  assert.equal(FOUNDING_CUSTOMER.segment, "Solo founders");
  assert.ok(FOUNDING_CUSTOMER.name && FOUNDING_CUSTOMER.role.includes(FOUNDING_CUSTOMER.name));
  assert.ok(FOUNDING_CUSTOMER.problem.length > 20);
  assert.ok(!PANEL_NAMES.includes(FOUNDING_CUSTOMER.name));
  assert.ok(foundingSet().some((p) => p.name === "customer.md" && p.text.includes(FOUNDING_CUSTOMER.name)));
});

test("each era's customer is set by the pen as the era begins: Growth widens, Brand reframes, Essence returns", () => {
  assert.equal(directionFor(1), "founding");
  const directions = Array.from({ length: 12 }, (_, i) => directionFor(i + 2));
  assert.deepEqual(directions.slice(0, 3), ["widen", "reframe", "return"]);
  assert.equal(directionFor(13), "return", "the last era returns to the founders");
  for (let era = 2; era <= 13; era++) {
    assert.equal({ Growth: "widen", Brand: "reframe", Essence: "return" }[setterFor(era)], directionFor(era));
  }
  assert.equal(customerSystem("founding"), "");
  assert.match(customerSystem("widen"), /not served before/);
  assert.match(customerSystem("return"), /solo founders/);
});

test("a sprint plans for its era's customer, or the latest before it", () => {
  assert.equal(customerFor(1, []).segment, "Solo founders");
  const customers = [{ era: 1, segment: "Solo founders" }, { era: 2, segment: "Small product teams" }];
  assert.equal(customerFor(4, customers).segment, "Solo founders");
  assert.equal(customerFor(5, customers).segment, "Small product teams");
  assert.equal(customerFor(12, customers).segment, "Small product teams");
});

test("a customer that breaks the era's rule is caught", () => {
  const ok = { segment: "Small product teams", name: "Ravi", role: "Ravi runs product at a team of six.", problem: "The roadmap outgrows the team.", reason: "The largest segment we have not served." };
  const customers = [{ era: 1, ...FOUNDING_CUSTOMER }];
  assert.deepEqual(customerProblems(ok, { direction: "widen", customers }), []);
  assert.match(customerProblems({ ...ok, segment: "Solo founders" }, { direction: "widen", customers }).join(" "), /not served before/);
  assert.match(customerProblems({ ...ok, name: "Ines" }, { direction: "widen", customers }).join(" "), /new person/);
  assert.match(customerProblems({ ...ok, name: "Nadia" }, { direction: "widen", customers }).join(" "), /new person/);
  assert.match(customerProblems({ ...ok, name: "Ravi" }, { direction: "widen", customers, taken: ["Ravi"] }).join(" "), /new person/);
  assert.match(customerProblems({ ...ok, segment: "Solo founders" }, { direction: "reframe", customers }).join(" "), /anew/);
  assert.match(customerProblems(ok, { direction: "return", customers }).join(" "), /founders/);
  assert.match(customerProblems({ ...ok, problem: Array(50).fill("word").join(" ") }, { direction: "widen", customers }).join(" "), /longer than 40/);
  assert.match(customerProblems(undefined, { direction: "widen", customers }).join(" "), /missing/);
});

test("from the second era on, the identity meeting must write the customer", () => {
  assert.equal(identitySchema(1), IDENTITY_SCHEMA);
  assert.ok(identitySchema(2).required.includes("customer"));
  const answer = rehearse("identity", { era: 2, pen: "Growth", nominations, direction: "widen", customers: [{ era: 1, ...FOUNDING_CUSTOMER }] });
  const customer = { direction: "widen", customers: [{ era: 1, ...FOUNDING_CUSTOMER }], taken: [] };
  assert.deepEqual(identityProblems(answer, { nominations, taken: [], customer }), []);
  const missing = { ...answer, customer: undefined };
  assert.match(identityProblems(missing, { nominations, taken: [], customer }).join(" "), /customer is missing/);
});

test("the first plan records the founding customer, and the plan is written for them", async () => {
  const plan = await planSprint({ state: fresh(), model: rehearsalModel() });
  const c = plan.identity.customer;
  assert.equal(c.era, 1);
  assert.equal(c.direction, "founding");
  assert.equal(c.segment, "Solo founders");
  assert.equal(c.name, FOUNDING_CUSTOMER.name);
  assert.match(customerBlock(c, [c]), /Solo founders/);
});

test("over thirteen eras the customer widens, reframes and returns, and every profile is kept", () => {
  let customers = [];
  const taken = [];
  for (let era = 1; era <= 13; era++) {
    const direction = directionFor(era);
    const answer = rehearse("identity", { era, pen: setterFor(era), nominations, direction, customers });
    const check = { direction, customers, taken };
    if (direction !== "founding") assert.deepEqual(customerProblems(answer.customer, check), [], `era ${era}`);
    const id = identityFor(answer, { era, sprintNumber: (era - 1) * 4 + 1, nominations, history: [], staff: [], direction });
    customers = [...customers, id.customer];
  }
  assert.equal(customers.length, 13);
  assert.equal(new Set(customers.map((c) => c.name)).size, 13, "every era has its own person");
  assert.match(customers.at(-1).segment, /founder/i, "the run ends with the founders");
  const widened = customers.filter((c) => c.direction === "widen").map((c) => c.segment);
  assert.equal(new Set(widened).size, widened.length, "Growth never widens to the same segment twice");
  const block = customerBlock(customers.at(-1), customers);
  for (const c of customers.slice(0, -1)) assert.ok(block.includes(c.segment), `era ${c.era} is still read`);
  const page = recordPages({ customers: customers.map((c) => ({ ...c, sprint_number: c.sprint_number })) }).find((p) => p.title === "Who we build for");
  assert.ok(page, "the record has a page for every customer");
  assert.equal(page.text.split("\n").filter((l) => l.startsWith("- Era")).length, 13);
});

test("a saved profile is dated with its era and sprint", () => {
  const r = customerRecord(undefined, { era: 1, sprintNumber: 1, direction: "founding" });
  assert.deepEqual([r.era, r.sprint_number, r.set_by, r.direction], [1, 1, "Essence", "founding"]);
});
