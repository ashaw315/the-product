#!/usr/bin/env node
// Puts a recorded sprint's print files (PNGs, PDFs, the line crop, the views, the ledger
// and SHA256SUMS) in the sprint's release, as a draft: private and untagged
// until the sprint merges and ship publishes it.
//
//   node store-record.mjs <sprint> --dir <record-out>
//
// Needs GITHUB_TOKEN and GITHUB_REPOSITORY.

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { releaseStore, tagFor } from "../lib/release.mjs";
import { arg } from "./lib.mjs";

const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".pdf": "application/pdf", ".json": "application/json" };

const n = Number(process.argv[2]);
const dir = join(arg("dir", "record-out"), tagFor(n));
if (!Number.isInteger(n) || n < 0) {
  console.error("Usage: node store-record.mjs <sprint> --dir <record-out>");
  process.exit(1);
}

try {
  const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
  let release = await store.release(n, { draft: true });
  for (const name of readdirSync(dir).sort()) {
    const ext = name.slice(name.lastIndexOf("."));
    await store.upload(release, name, readFileSync(join(dir, name)), TYPES[ext] ?? "text/plain");
    release = (await store.find(n)) ?? release;
  }
  console.log(`Kept ${readdirSync(dir).length} files in ${tagFor(n)}${release.draft ? " (draft)" : ""}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
