#!/usr/bin/env node
// Once a sprint has shipped: writes the product's test results to the record,
// for the status page. Reads Vitest's JSON report.
//
//   node record-tests.mjs <sprint> --results <report.json>
//
// Needs DATABASE_URL.

import { readFileSync } from "node:fs";
import { connect } from "../lib/db.mjs";
import { testResults, recordTests } from "../lib/test-record.mjs";
import { arg } from "./lib.mjs";

const n = Number(process.argv[2]);
const file = arg("results", "");
if (!Number.isInteger(n) || n < 1 || !file) {
  console.error("Usage: node record-tests.mjs <sprint> --results <report.json>");
  process.exit(1);
}

const results = testResults(JSON.parse(readFileSync(file, "utf8")));
if (!results.length) {
  console.error("The report holds no test results.");
  process.exit(1);
}

const db = connect();
try {
  const added = await recordTests(db, n, results);
  const failing = results.filter((r) => !r.passing).length;
  console.log(`Sprint ${n}: ${results.length} tests ran, ${failing} failing; ${added} new on the record.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
