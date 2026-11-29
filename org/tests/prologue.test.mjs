import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { specimenHtml } from "../prologue.mjs";

const house = JSON.parse(readFileSync(new URL("../../design/eras.json", import.meta.url), "utf8"));

test("every era's specimen sets the line as written, on its own ground", () => {
  for (const era of house.eras) {
    const html = specimenHtml(era, house);
    for (const part of house.line_break) assert.ok(html.includes(`<span>${part}</span>`), `era ${era.n}`);
    assert.ok(html.includes(`background: ${era.palette.ground}`), `era ${era.n}`);
    assert.ok(!/<script/i.test(html), `era ${era.n}`);
  }
});

test("an era's case applies to its heading, never to the line", () => {
  const era = house.eras.find((e) => e.case === "upper");
  const html = specimenHtml(era, house);
  assert.ok(html.includes(`<h2>${era.line.toUpperCase()}</h2>`));
  assert.ok(html.includes(`<span>${house.line_break[0]}</span>`));
});
