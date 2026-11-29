#!/usr/bin/env node
// Resets a database to Sprint 0 and seeds the foundation, in one transaction:
// the schema, then db/reset-sprint-0.sql (clears every earlier row), the
// Sprint 0 seed, every migration and the foundation's elements.
//
//   node reset.mjs                          print what would be cleared
//   node reset.mjs --confirm reset-to-sprint-0
//
// Save the database's data before resetting it. Without --confirm nothing is
// changed.

import { parseArgs } from "node:util";
import { connect } from "./lib/db.mjs";
import { resetStatements } from "./lib/setup.mjs";

const { values: args } = parseArgs({ options: { confirm: { type: "string" } } });

const db = connect();
try {
  const tables = await db.query(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_name in ('sprints', 'tickets', 'features', 'hits', 'tests', 'captures')`,
  );
  for (const { table_name } of tables) {
    const [{ count }] = await db.query(`select count(*)::int as count from ${table_name}`);
    console.log(`${table_name}: ${count} rows`);
  }
  if (args.confirm !== "reset-to-sprint-0") {
    console.log("Nothing changed. Run with --confirm reset-to-sprint-0 to clear these rows and re-seed Sprint 0.");
  } else {
    await db.transaction(async (tx) => {
      for (const { label, sql } of resetStatements()) {
        await tx.query(sql);
        console.log(`Applied ${label}.`);
      }
    });
    const [{ sprints, elements }] = await db.query(
      `select (select count(*)::int from sprints) as sprints, (select count(*)::int from elements) as elements`,
    );
    console.log(`Reset to Sprint 0: ${sprints} sprint, ${elements} foundation elements.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
