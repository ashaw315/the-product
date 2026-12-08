#!/usr/bin/env node
// Law 8's word scan. The words the product must never use are kept in the
// WORD_SCAN_LIST secret (one per line or comma-separated), not in the
// repository, so nothing the builders read contains them.
//
//   node ci/word-scan.mjs                 scan the files the builders and
//                                         planners read, and the product
//   node ci/word-scan.mjs plan.json ...   also scan these files
//
// A match prints only its file and line, never the word, and fails the check.
// Without the secret the scan is skipped with a notice.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

export const SCANNED = [
  /^app\//,
  /^tests\//,
  /^design\//,
  /^db\/seed[^/]*\.sql$/,
  /^org\/lib\/prompts\//,
  /^org\/lib\/intranet\//,
  /^org\/company\//,
  /^CLAUDE\.md$/,
  /^DESIGN\.md$/,
  /^FRONTEND-DESIGN\.md$/,
  /^README\.md$/,
];

export function wordsFrom(secret) {
  return (secret || "")
    .split(/[\n,]/)
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean);
}

export function matches(text, words) {
  const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(^|[^\\p{L}])(${words.map(escape).join("|")})(?=$|[^\\p{L}])`, "iu");
  return text
    .split("\n")
    .map((line, i) => (pattern.test(line) ? i + 1 : 0))
    .filter(Boolean);
}

function main() {
  const words = wordsFrom(process.env.WORD_SCAN_LIST);
  if (!words.length) {
    console.log("::notice::The word scan was skipped: the WORD_SCAN_LIST secret is not set.");
    return;
  }
  const tracked = execSync("git ls-files", { encoding: "utf8" })
    .split("\n")
    .filter((f) => SCANNED.some((p) => p.test(f)));
  const files = [...tracked, ...process.argv.slice(2)].filter((f) => existsSync(f));
  let found = 0;
  for (const file of files) {
    for (const line of matches(readFileSync(file, "utf8"), words)) {
      console.error(`${file}:${line}`);
      found++;
    }
  }
  if (found) {
    console.error(`The word scan found ${found} line(s) using a word from the list.`);
    process.exit(1);
  }
  console.log(`The word scan passed: ${files.length} files.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
