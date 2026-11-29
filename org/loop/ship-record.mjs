#!/usr/bin/env node
// Once a sprint has merged: publishes its release and writes its ledger to the
// database (see lib/record-db.mjs). Reads ledger/sprint-NNNN.json from main.
//
//   node ship-record.mjs <sprint> [--commit <sha>] [--no-release]
//
// Needs DATABASE_URL, and for the release GITHUB_TOKEN and GITHUB_REPOSITORY.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { connect } from "../lib/db.mjs";
import { releaseStore, tagFor } from "../lib/release.mjs";
import { saveLedger } from "../lib/record-db.mjs";
import { arg } from "./lib.mjs";

const n = Number(process.argv[2]);
if (!Number.isInteger(n) || n < 0) {
  console.error("Usage: node ship-record.mjs <sprint> [--commit <sha>]");
  process.exit(1);
}
const ledger = JSON.parse(readFileSync(fileURLToPath(new URL(`../../ledger/${tagFor(n)}.json`, import.meta.url)), "utf8"));

const urls = new Map();
if (!process.argv.includes("--no-release")) {
  const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
  const draft = await store.find(n);
  if (!draft) throw new Error(`There is no release for Sprint ${n}.`);
  const release = await store.publish(draft, arg("commit", "") || undefined);
  for (const a of release.assets ?? []) urls.set(a.name, a.browser_download_url);
  console.log(`Published ${tagFor(n)} with ${urls.size} files.`);
}

const db = connect();
try {
  const { elements, readings } = await db.transaction((tx) => saveLedger(tx, ledger, urls));
  console.log(`Recorded Sprint ${n}: ${ledger.totals.routes} pages, ${elements} new elements, ${readings} readings.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
