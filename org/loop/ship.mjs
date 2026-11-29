#!/usr/bin/env node
// Records a merged sprint as shipped: the time, its pull request, and the
// roadmap's "shipped" events for every feature it built and kept (a feature
// taken back by the composition fallback is carried, not shipped).
//
//   node ship.mjs <sprint> --pr 41

import { connect } from "../lib/db.mjs";
import { arg } from "./lib.mjs";

const n = Number(process.argv[2]);
const pr = Number(arg("pr", "")) || null;
if (!Number.isInteger(n) || n < 1) {
  console.error("Usage: node ship.mjs <sprint> --pr <number>");
  process.exit(1);
}

const db = connect();
try {
  await db.transaction(async (tx) => {
    const [sprint] = await tx.query(`select built_at, shipped_at from sprints where number = $1`, [n]);
    if (!sprint?.built_at) throw new Error(`Sprint ${n} has not been built.`);
    if (sprint.shipped_at) return console.log(`Sprint ${n} is already shipped.`);
    await tx.query(
      `insert into roadmap_events (item_id, sprint_number, event)
       select b.item_id, $1, 'shipped' from roadmap_events b
        where b.event = 'built' and b.sprint_number = $1
          and not exists (select 1 from roadmap_events s where s.item_id = b.item_id and s.event = 'shipped')
          and not exists (select 1 from roadmap_events c where c.item_id = b.item_id and c.event = 'carried' and c.id > b.id)`,
      [n],
    );
    await tx.query(`update sprints set shipped_at = now(), pr_number = coalesce($2, pr_number) where number = $1`, [n, pr]);
    console.log(`Sprint ${n} shipped.`);
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
