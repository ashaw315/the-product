import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { eraProblems, eraStarts, resolveEras, rowProblems, tableProblems } from "../lib/era-rules.mjs";

const drafts = JSON.parse(readFileSync(new URL("../../design/eras.json", import.meta.url), "utf8")).eras;
const copy = (x) => JSON.parse(JSON.stringify(x));

test("every draft row and the whole draft table keep the rules", () => {
  for (const e of drafts) assert.deepEqual(rowProblems(e, e.n), [], `era ${e.n}`);
  assert.deepEqual(tableProblems(drafts), []);
});

test("an era's own draft passes as its designed row", () => {
  for (const e of drafts.slice(1)) assert.deepEqual(eraProblems(copy(e), drafts), [], `era ${e.n}`);
});

test("a designed row that breaks a rule is turned back with the reason", () => {
  const e = copy(drafts[1]);
  e.palette.ground = "#000000";
  e.palette.ink = "#ffffff";
  const problems = eraProblems(e, drafts);
  assert.ok(problems.some((p) => /must be light/.test(p)), problems.join("; "));

  const serif = copy(drafts[2]);
  serif.family = "Newsreader";
  serif.face = "Newsreader";
  serif.width = 100;
  assert.ok(eraProblems(serif, drafts).some((p) => /from era 7/.test(p)));

  const same = copy(drafts[3]);
  Object.assign(same, { face: drafts[2].face, width: drafts[2].width, weight: drafts[2].weight, density: drafts[2].density, ornament: drafts[2].ornament, motion: drafts[2].motion });
  assert.ok(eraProblems(same, drafts).some((p) => /changes \d columns from era 3/.test(p)));
});

test("a designed row must leave the next draft still fitting", () => {
  const e = copy(drafts[3]);
  e.palette.ground = drafts[4].palette.ground; // era 5's dark ground
  assert.ok(eraProblems(e, drafts).length > 0);
});

test("era 13 may change only the weight and a brighter cobalt", () => {
  const e = copy(drafts[12]);
  e.case = "upper";
  assert.ok(eraProblems(e, drafts).some((p) => /only the weight/.test(p)));
});

test("designed rows replace drafts; draft rows do not", () => {
  const row = copy(drafts[1]);
  row.name = "Considered";
  const eras = resolveEras(drafts, [{ n: 2, source: "designed", era: row }, { n: 3, source: "draft" }]);
  assert.equal(eras[1].name, "Considered");
  assert.equal(eras[2].name, drafts[2].name);
});

test("an era starts at sprints 5, 9 and on to 49", () => {
  assert.deepEqual(Array.from({ length: 53 }, (_, i) => i + 1).filter(eraStarts), [5, 9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49]);
});
