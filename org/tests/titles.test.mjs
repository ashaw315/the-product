import { test } from "node:test";
import assert from "node:assert/strict";
import { bareTitle } from "../lib/titles.mjs";

test("a sprint's number comes off the front of its title, once", () => {
  assert.equal(bareTitle("Sprint 1: Say more with less at the front door"), "Say more with less at the front door");
  assert.equal(bareTitle("  SPRINT #7 — A quieter index "), "A quieter index");
  assert.equal(bareTitle("Sprint 2. Fewer words"), "Fewer words");
  assert.equal(bareTitle("Sprint 3: Sprint 3: Twice"), "Sprint 3: Twice");
});

test("a title that only mentions a sprint keeps its words", () => {
  assert.equal(bareTitle("Sprint planning, done right"), "Sprint planning, done right");
  assert.equal(bareTitle("The index after Sprint 4"), "The index after Sprint 4");
  assert.equal(bareTitle(""), "");
  assert.equal(bareTitle(undefined), "");
});
