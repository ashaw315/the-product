// Writes a merged sprint's ledger to the database: the ledger row, a capture
// row for every page (its files, or its checksum where it didn't change), new
// elements and their first readings, and fresh readings for every element on
// a page that changed. Safe to run more than once.

import { eraForSprint } from "./record.mjs";

// urls: Map from a release file's name to its public address.
export async function saveLedger(tx, ledger, urls = new Map()) {
  const n = ledger.sprint;
  const era = eraForSprint(n);
  const t = ledger.totals;
  await tx.query(
    `insert into ledger (sprint_number, routes, depth, features, flows, elements, ink, data)
     values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (sprint_number) do nothing`,
    [n, t.routes, t.depth, t.features, t.flows, t.elements, t.ink, JSON.stringify(ledger)],
  );

  const capture = (page, kind, url, sha, bytes, changed) =>
    tx.query(
      `insert into captures (sprint_number, page, image_url, kind, sha256, bytes, changed)
       select $1, $2, $3, $4, $5, $6, $7
        where not exists (select 1 from captures where sprint_number = $1 and page = $2 and kind = $4)`,
      [n, page, url, kind, sha, bytes, changed],
    );

  let elements = 0;
  let readings = 0;
  for (const page of ledger.pages) {
    await capture(page.route, "html", page.archive, page.html_sha256, null, page.changed);
    for (const f of page.files ?? []) {
      if (f.sprint !== n) continue;
      await capture(page.route, f.kind, urls.get(f.name) ?? f.name, f.sha256, f.bytes, true);
    }
    if (!page.changed) continue;

    for (const e of page.elements) {
      const [ticket] = await tx.query(
        `select department, roadmap_id from tickets where element_id = $1 order by sprint_number limit 1`,
        [e.id],
      );
      const added = await tx.query(
        `insert into elements (id, route, label, department, made_sprint, first_screen, locked, roadmap_id)
         values ($1, $2, $3, $4, $5, $6, false, $7) on conflict (id) do nothing returning id`,
        [e.id, page.route, e.label ?? e.id, ticket?.department ?? null, n, !!e.first_screen, ticket?.roadmap_id ?? null],
      );
      elements += added.length;

      // An element keeps the era it was last made or updated in.
      const [last] = await tx.query(
        `select era from element_readings where element_id = $1 and sprint_number < $2 order by sprint_number desc limit 1`,
        [e.id, n],
      );
      const [updated] = await tx.query(`select 1 from reversals where element_id = $1 and sprint_number = $2`, [e.id, n]);
      const added2 = await tx.query(
        `insert into element_readings (sprint_number, element_id, ink, reach, era)
         values ($1, $2, $3, $4, $5) on conflict do nothing returning element_id`,
        [n, e.id, e.ink, e.reach, last && !updated ? last.era : era],
      );
      readings += added2.length;
    }
  }
  return { elements, readings };
}
