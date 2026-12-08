// The test record: the product's test results, written when a sprint ships.
//
// The ship job runs the product's tests with Vitest's JSON reporter. Each test
// is recorded once, by name, in the sprint it first passed in, so the status
// page lists every test the product has and which sprint added it.

// Vitest's JSON report: { testResults: [{ assertionResults: [{ fullName,
// title, ancestorTitles, status }] }] }. Returns [{ name, passing }] for every
// test that ran (skipped and todo tests are left out), in file order, each
// name once.
export function testResults(report) {
  const seen = new Set();
  const results = [];
  for (const file of report?.testResults ?? []) {
    for (const t of file.assertionResults ?? []) {
      if (t.status !== "passed" && t.status !== "failed") continue;
      const name = String(t.fullName || [...(t.ancestorTitles ?? []), t.title].join(" ")).replace(/\s+/g, " ").trim();
      if (!name || seen.has(name)) continue;
      seen.add(name);
      results.push({ name, passing: t.status === "passed" });
    }
  }
  return results;
}

// Writes the tests not yet on the record under this sprint. Earlier rows are
// never changed or removed. Returns how many were added.
export async function recordTests(db, sprintNumber, results) {
  let added = 0;
  await db.transaction(async (tx) => {
    for (const { name, passing } of results) {
      const rows = await tx.query(
        `insert into tests (sprint_number, name, passing)
         select $1, $2, $3
          where not exists (select 1 from tests where name = $2)
         returning id`,
        [sprintNumber, name, passing],
      );
      added += rows.length;
    }
  });
  return added;
}
