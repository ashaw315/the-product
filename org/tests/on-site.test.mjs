import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onSite } from "../lib/targets.mjs";

// Only the elements still written in the app can be updated.
test("an element taken off the site is no longer offered", () => {
  const app = mkdtempSync(join(tmpdir(), "app-"));
  mkdirSync(join(app, "app"), { recursive: true });
  writeFileSync(join(app, "app", "page.tsx"), 'const a = <div data-element="home.hero" />;\nconst b = (id) => `features.feature.${id}`;\n');
  const els = [{ id: "home.hero" }, { id: "home.key" }, { id: "features.feature.PM-2-1" }, { id: "glossary.page" }];
  assert.deepEqual(onSite(els, join(app, "app")).map((e) => e.id), ["home.hero", "features.feature.PM-2-1"]);
});

test("without an app folder every element is kept", () => {
  const els = [{ id: "home.key" }];
  assert.deepEqual(onSite(els, join(tmpdir(), "no-such-app-folder")), els);
});
