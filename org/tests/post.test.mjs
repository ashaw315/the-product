import { test } from "node:test";
import assert from "node:assert/strict";
import { newestPage, noteFor } from "../loop/post.mjs";

const page = (route, depth) => ({ route, depth, files: [] });

test("the newest page is the highest page the sprint added", () => {
  const ledger = { pages: [page("/", 0), page("/plans", 1), page("/plans/compare", 2), page("/about", 1)] };
  const previous = { pages: [page("/", 0), page("/plans", 1)] };
  assert.equal(newestPage(ledger, previous).route, "/about");
});

test("with no new page, the newest page is the homepage", () => {
  const ledger = { pages: [page("/plans", 1), page("/", 0)] };
  assert.equal(newestPage(ledger, { pages: ledger.pages }).route, "/");
});

test("the note names the sprint, what shipped and where to see it", () => {
  const text = noteFor({ sprint: 4, title: "Onboarding", features: ["A welcome", "A tour"], route: "/welcome" });
  assert.match(text, /^Sprint 4: Onboarding\./);
  assert.match(text, /New: A welcome, A tour\./);
  assert.match(text, /\/welcome$/);
});

test("the note stays under Threads' 500 characters", () => {
  const features = Array.from({ length: 60 }, (_, i) => `Feature number ${i}`);
  const text = noteFor({ sprint: 9, title: "Everything", features, route: "/" });
  assert.ok(text.length <= 480, `${text.length} characters`);
});
