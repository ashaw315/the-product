#!/usr/bin/env node
// Brings a database up to date: applies every migration in db/migrations, in
// order, in one transaction. Each migration can be run more than once, so a
// database that already has them is left as it is.
//
//   node migrate.mjs
//
// The daily loop runs it before each plan, so a migration added after the
// last reset reaches the database before anything needs it. Needs
// DATABASE_URL.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { connect } from "./lib/db.mjs";
import { migrations } from "./lib/setup.mjs";

const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const db = connect();
try {
  await db.transaction(async (tx) => {
    for (const path of migrations()) {
      await tx.query(readFileSync(root(path), "utf8"));
      console.log(`Applied ${path}.`);
    }
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
