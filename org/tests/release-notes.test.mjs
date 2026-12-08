import { test } from "node:test";
import assert from "node:assert/strict";

import { planMessage, planSystem } from "../lib/prompts/plan.mjs";
import { PREVIOUS_TICKETS_SQL } from "../lib/context.mjs";

const ctx = (previousTickets) => ({
  sprintNumber: 2, department: "Growth", lead: { name: "A. B", title: "T", bio: "B." }, previousLead: "C. D",
  hires: [], roleModel: null, vision: "v", restatements: [], brandSaysYes: true,
  research: "r", roadmap: { open: [], recent: [], earlier: [] }, routes: ["/"], requiredNew: 1, candidates: [], previousTickets,
});

test("the plan sees which of last sprint's tickets shipped and which were carried", () => {
  const msg = planMessage(ctx([
    { id: "PM-1-1", title: "Building stamp, quieter", shipped: true },
    { id: "PM-1-2", title: "Press section on home", shipped: false },
  ]));
  assert.match(msg, /PM-1-1: Building stamp, quieter \(shipped\)/);
  assert.match(msg, /PM-1-2: Press section on home \(carried, did not ship\)/);
});

test("release notes credit only shipped work", () => {
  const sys = planSystem("Growth");
  assert.match(sys, /Name only tickets marked shipped as delivered/);
  assert.match(sys, /carried forward/);
  assert.doesNotMatch(sys, /Announce what it delivered, in the present tense/);
});

test("a roadmap ticket ships only with a shipped event in its own sprint", () => {
  assert.match(PREVIOUS_TICKETS_SQL, /e\.event = 'shipped' and e\.sprint_number = t\.sprint_number/);
  assert.match(PREVIOUS_TICKETS_SQL, /t\.roadmap_id is null/);
});
