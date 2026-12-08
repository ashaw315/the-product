import { test } from "node:test";
import assert from "node:assert/strict";

import { testResults, recordTests } from "../lib/test-record.mjs";

const report = {
  testResults: [
    {
      name: "tests/press.test.tsx",
      assertionResults: [
        { fullName: "the press page is empty before the first release", title: "is empty before the first release", ancestorTitles: ["the press page"], status: "passed" },
        { title: "sets the release", ancestorTitles: ["the press page"], status: "passed" },
        { fullName: "the press page is skipped", status: "skipped" },
      ],
    },
    {
      name: "tests/home.test.tsx",
      assertionResults: [
        { fullName: "the homepage holds the line", status: "failed" },
        { fullName: "the press page is empty before the first release", status: "passed" },
      ],
    },
  ],
};

test("reads each test that ran once, with whether it passed", () => {
  assert.deepEqual(testResults(report), [
    { name: "the press page is empty before the first release", passing: true },
    { name: "the press page sets the release", passing: true },
    { name: "the homepage holds the line", passing: false },
  ]);
});

test("an empty or missing report holds no results", () => {
  assert.deepEqual(testResults({}), []);
  assert.deepEqual(testResults(null), []);
});

test("records only tests not already on the record, under the sprint that ships", async () => {
  const rows = [{ sprint_number: 1, name: "the homepage holds the line", passing: true }];
  const tx = {
    async query(text, [sprint, name, passing]) {
      if (rows.some((r) => r.name === name)) return [];
      rows.push({ sprint_number: sprint, name, passing });
      return [{ id: rows.length }];
    },
  };
  const db = { transaction: (work) => work(tx) };
  const added = await recordTests(db, 2, testResults(report));
  assert.equal(added, 2);
  assert.deepEqual(rows.map((r) => [r.sprint_number, r.name]), [
    [1, "the homepage holds the line"],
    [2, "the press page is empty before the first release"],
    [2, "the press page sets the release"],
  ]);
});
