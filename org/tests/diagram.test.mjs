import { test } from "node:test";
import assert from "node:assert/strict";

import { diagramSource } from "../lib/diagram.mjs";

test("a diagram whose breaks arrive as backslash-n gets real line breaks back", () => {
  const stored = "flowchart TD\\nA[Visitor opens home]\\nB[Home shows the line]\\nA --> B";
  assert.equal(diagramSource(stored), "flowchart TD\nA[Visitor opens home]\nB[Home shows the line]\nA --> B");
});

test("a diagram that already has line breaks is left as written", () => {
  const written = "flowchart TD\n  A[The user] --> B[Homepage]";
  assert.equal(diagramSource(written), written);
});

test("no diagram is saved as none", () => {
  assert.equal(diagramSource(undefined), null);
  assert.equal(diagramSource("   "), null);
});
