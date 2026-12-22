import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { githubPlan, describe, pilotTag, pilotTitle, pilotBranch } from "../close-pilot.mjs";
import { mergeManifest } from "../lib/record.mjs";

test("the pilot's weeks are named pilot-01, pilot-02", () => {
  assert.equal(pilotTag(1), "pilot-01");
  assert.equal(pilotTag(12), "pilot-12");
  assert.equal(pilotTitle(2), "Pilot, week 2");
  assert.equal(pilotBranch(1), "pilot-01-build");
});

test("each pilot week's release moves to the pilot's tag, then the sprint tag comes off", () => {
  const steps = githubPlan({
    n: 2,
    tags: ["sprint-0001", "sprint-0002"],
    releases: [
      { id: 11, tag_name: "sprint-0001", name: "Sprint 1" },
      { id: 12, tag_name: "sprint-0002", name: "Sprint 2" },
    ],
    branches: ["main", "sprint-1-build", "sprint-2-build"],
  });
  assert.deepEqual(
    steps.map((s) => s.kind),
    ["tag", "release", "untag", "branch", "tag", "release", "untag", "branch"],
  );
  assert.deepEqual(steps[1], { kind: "release", id: 11, from: "sprint-0001", to: "pilot-01", title: "Pilot, week 1" });
  assert.match(describe(steps[3]), /sprint-1-build to pilot-01-build/);
});

test("a second run moves nothing that has already moved", () => {
  const steps = githubPlan({
    n: 2,
    tags: ["pilot-01", "pilot-02"],
    releases: [
      { id: 11, tag_name: "pilot-01", name: "Pilot, week 1" },
      { id: 12, tag_name: "pilot-02", name: "Pilot, week 2" },
    ],
    branches: ["main", "pilot-01-build", "pilot-02-build"],
  });
  assert.deepEqual(steps, []);
});

test("a run cut short picks up where it stopped", () => {
  const steps = githubPlan({
    n: 1,
    tags: ["sprint-0001", "pilot-01"],
    releases: [{ id: 11, tag_name: "pilot-01", name: "Pilot, week 1" }],
    branches: ["sprint-1-build"],
  });
  assert.deepEqual(steps.map((s) => s.kind), ["untag", "branch"]);
});

test("nothing is moved when a pilot week's release is missing", () => {
  const steps = githubPlan({ n: 1, tags: [], releases: [], branches: [] });
  assert.ok(steps.every((s) => s.kind === "missing"));
});

test("the archive keeps the pilot's weeks apart from the sprints", () => {
  const manifest = JSON.parse(readFileSync(new URL("../../public/archive/manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(manifest.pilot.map((p) => p.week), [1, 2]);
  assert.equal(manifest.pilot[0].routes["/"], "/archive/pilot-01");
  const merged = mergeManifest(manifest, { sprint: 1, era: 1, pages: [{ route: "/", archive: "/archive/sprint-0001" }] });
  assert.deepEqual(merged.pilot, manifest.pilot);
  assert.equal(merged.sprints.filter((s) => s.sprint === 1).length, 1);
  assert.equal(merged.sprints.length, Math.max(1, manifest.sprints.length));
});
