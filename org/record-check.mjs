#!/usr/bin/env node
// Checks a recorded sprint, and optionally the sprint after it recorded from
// the same build: every page has its archived copy, no copy runs a script,
// every file it points to is in the archive, every print file matches its
// checksum, and a page that didn't change is confirmed rather than copied.
//
//   node record-check.mjs <sprint> [<next sprint>] [--out record-out]

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { archiveFile, tagFor } from "./lib/record.mjs";

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", default: "record-out" },
    root: { type: "string", default: fileURLToPath(new URL("..", import.meta.url)) },
  },
});
const ROOT = resolve(args.root);
const problems = [];
const fail = (p) => problems.push(p);

function check(n) {
  const tag = tagFor(n);
  const ledger = JSON.parse(readFileSync(join(ROOT, "ledger", `${tag}.json`), "utf8"));
  if (ledger.sprint !== n) fail(`${tag}: the ledger is for Sprint ${ledger.sprint}`);
  if (!ledger.pages.some((p) => p.route === "/")) fail(`${tag}: the homepage is missing`);
  for (const p of ledger.pages) {
    const file = join(ROOT, archiveFile(tag, p.route));
    if (!existsSync(file)) {
      fail(`${tag} ${p.route}: no archived copy`);
      continue;
    }
    const html = readFileSync(file, "utf8");
    if (/<script\b/i.test(html)) fail(`${tag} ${p.route}: the archived copy runs a script`);
    for (const m of html.matchAll(/\/archive\/_assets\/([A-Za-z0-9.]+)/g)) {
      if (!existsSync(join(ROOT, "public/archive/_assets", m[1]))) fail(`${tag} ${p.route}: missing ${m[1]}`);
    }
    if (p.changed && !p.files.some((f) => f.kind === "png")) fail(`${tag} ${p.route}: changed but not captured`);
    if (!p.files.some((f) => f.kind === "view")) fail(`${tag} ${p.route}: no first-screen view`);
  }
  const sums = join(resolve(args.out), tag, "SHA256SUMS");
  for (const line of readFileSync(sums, "utf8").trim().split("\n")) {
    const [sum, name] = line.split(/\s+/);
    const data = readFileSync(join(resolve(args.out), tag, name));
    if (createHash("sha256").update(data).digest("hex") !== sum) fail(`${tag}: ${name} doesn't match its checksum`);
  }
  console.log(`${tag}: ${ledger.totals.routes} pages, ${ledger.totals.changed} changed, ${ledger.files.length} print files.`);
  return ledger;
}

const [first, second] = positionals.map(Number);
const a = check(first);
if (Number.isInteger(second)) {
  const b = check(second);
  if (b.totals.changed !== 0) {
    fail(`${tagFor(second)}: ${b.totals.changed} pages changed on the same build: ${b.pages.filter((p) => p.changed).map((p) => p.route).join(", ")}`);
  }
  for (const p of b.pages) {
    const was = a.pages.find((q) => q.route === p.route);
    if (was && p.archive !== was.archive) fail(`${tagFor(second)} ${p.route}: points to ${p.archive}, not ${was.archive}`);
  }
}
const manifest = JSON.parse(readFileSync(join(ROOT, "public/archive/manifest.json"), "utf8"));
if (!manifest.sprints.some((s) => s.sprint === first)) fail(`the manifest has no Sprint ${first}`);

if (problems.length) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
console.log("The record checks out.");
