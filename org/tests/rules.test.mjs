import { test } from "node:test";
import assert from "node:assert/strict";

import { penFor, reviewersFor, DEPARTMENTS } from "../lib/departments.mjs";
import { TITLES, titleFor, pickLead } from "../lib/roster.mjs";
import { checkRestatement, essenceLimit, brandAnswer, words } from "../lib/restatement.mjs";

test("the pen rotates Essence, Growth, Brand from Sprint 1", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 52].map(penFor), ["Essence", "Growth", "Brand", "Essence", "Growth", "Essence"]);
  assert.deepEqual(reviewersFor(1), ["Growth", "Brand"]);
  assert.deepEqual(reviewersFor(3), ["Essence", "Growth"]);
  assert.throws(() => penFor(0));
});

test("each department owns two properties, and no property is shared", () => {
  const all = Object.values(DEPARTMENTS).flatMap((d) => d.properties);
  assert.equal(all.length, 6);
  assert.equal(new Set(all).size, 6);
});

test("Essence titles get shorter until one word, then hold", () => {
  const counts = TITLES.Essence.map((t) => words(t).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] < counts[i - 1], TITLES.Essence[i]);
  assert.equal(counts.at(-1), 1);
  assert.equal(titleFor("Essence", 40), TITLES.Essence.at(-1));
});

test("Growth titles get longer every time", () => {
  const counts = TITLES.Growth.map((t) => words(t).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], TITLES.Growth[i]);
  assert.ok(TITLES.Growth.length >= 18, "enough titles for a year of Growth sprints");
});

test("Brand titles keep the same rank and never repeat", () => {
  assert.ok(TITLES.Brand.every((t) => t.startsWith("Director of ")));
  assert.equal(new Set(TITLES.Brand).size, TITLES.Brand.length);
  assert.ok(TITLES.Brand.length >= 18);
});

test("the lead is reproducible and carries the department's title", () => {
  const a = pickLead(4, "Essence", [{ number: 1, department: "Essence", pm_name: "K. Sato", pm_bio: "Previously at a developer platform." }]);
  const b = pickLead(4, "Essence", [{ number: 1, department: "Essence", pm_name: "K. Sato", pm_bio: "Previously at a developer platform." }]);
  assert.deepEqual(a, b);
  assert.equal(a.title, TITLES.Essence[1]);
  assert.match(a.name, /^[A-Z]\. \S+/);
});

test("Essence restates in at most 53 minus N words, never repeating", () => {
  assert.equal(essenceLimit(1), 52);
  assert.equal(essenceLimit(52), 1);
  assert.equal(essenceLimit(60), 1);
  assert.ok(checkRestatement("Essence", 50, [], { statement: "Built for next." }).ok);
  assert.equal(checkRestatement("Essence", 51, [], { statement: "Built for next." }).ok, false);
  const earlier = [{ statement: "Built for what comes next." }];
  assert.equal(checkRestatement("Essence", 4, earlier, { statement: "built for what comes next" }).ok, false);
});

test("Growth starts from the vision, keeps every earlier statement and adds to it", () => {
  const vision = "Built for what comes next.";
  const first = checkRestatement("Growth", 1, [], { addition: "And for everyone who comes with it." }, vision);
  assert.equal(first.restatement.statement, "Built for what comes next. And for everyone who comes with it.");
  const second = checkRestatement("Growth", 4, [first.restatement], { addition: "On every page." }, vision);
  assert.equal(second.restatement.statement, "Built for what comes next. And for everyone who comes with it. On every page.");
  assert.equal(second.restatement.word_count, 15);
  assert.equal(checkRestatement("Growth", 5, [first.restatement], { addition: " " }).ok, false);
});

test("Brand uses ten words, a new name, and alternates yes and no", () => {
  assert.equal(brandAnswer([]), true);
  assert.equal(brandAnswer([{ same_product: true }]), false);
  const yes = checkRestatement("Brand", 3, [], { name: "Meridian", statement: "Is Meridian the product of day one? Yes, it is." });
  assert.ok(yes.ok, yes.problem);
  assert.equal(yes.restatement.same_product, true);

  const before = [yes.restatement];
  assert.equal(checkRestatement("Brand", 6, before, { name: "Meridian", statement: "Is Meridian the product of day one? No, it's new." }).ok, false, "name reused");
  assert.equal(checkRestatement("Brand", 6, before, { name: "Lumen", statement: "Is Lumen the product of day one? Yes, it is." }).ok, false, "answer must flip");
  assert.equal(checkRestatement("Brand", 6, before, { name: "Lumen", statement: "Lumen is new." }).ok, false, "ten words");
  assert.ok(checkRestatement("Brand", 6, before, { name: "Lumen", statement: "Is Lumen the product of day one? No, it's new." }).ok);
});

test("a Brand statement of the wrong length is sent back with its words counted", () => {
  const r = checkRestatement("Brand", 2, [], { name: "Nexa", statement: "Nexa is yes the product it was on day one today" });
  assert.equal(r.ok, false);
  assert.match(r.problem, /has 11 words; it must have exactly 10\. Counted, split on spaces: 1 Nexa, 2 is,/);
  assert.match(r.problem, /11 today\.$/);
});
