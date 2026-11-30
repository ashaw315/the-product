import { test } from "node:test";
import assert from "node:assert/strict";
import { isRetired, pdfName, prPages } from "../loop/pr-pdf.mjs";
import { releaseStore } from "../lib/release.mjs";

test("a pull request keeps one page for the book: its description and conversation", () => {
  assert.deepEqual(prPages("o/r", 14), [{ part: "conversation", url: "https://github.com/o/r/pull/14" }]);
  assert.equal(pdfName(0, 14), "sprint-0000-pr-14.pdf");
  assert.equal(pdfName(7, 31), "sprint-0007-pr-31.pdf");
});

test("only the earlier changed-files PDFs are taken out of the record", () => {
  assert.ok(isRetired("sprint-0000-pr-14-files.pdf"));
  assert.ok(isRetired("sprint-0012-pr-40-files.pdf"));
  for (const kept of ["sprint-0000-pr-14.pdf", "sprint-0000-prs.json", "sprint-0000-SHA256SUMS", "sprint-0000-era-01.pdf"]) {
    assert.ok(!isRetired(kept), kept);
  }
});

test("removing a file deletes its asset and forgets it, and a missing file is left alone", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push([init.method ?? "GET", url]);
    return { ok: true, status: 204, json: async () => null, text: async () => "" };
  };
  const store = releaseStore({ repo: "o/r", token: "t", fetchImpl });
  const release = { assets: [{ id: 5, name: "sprint-0000-pr-14-files.pdf" }, { id: 6, name: "sprint-0000-pr-14.pdf" }] };
  assert.equal(await store.remove(release, "sprint-0000-pr-14-files.pdf"), true);
  assert.equal(await store.remove(release, "sprint-0000-pr-99-files.pdf"), false);
  assert.deepEqual(release.assets.map((a) => a.name), ["sprint-0000-pr-14.pdf"]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "DELETE");
  assert.match(calls[0][1], /\/releases\/assets\/5$/);
});
