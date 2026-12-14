import { Badge, Empty, PageHeader, Row, Rows } from "@/design";
import { getCarriedItems, getEvidence, getRuns } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The composition record: for each sprint, how many checks it took to come into
// balance, and what moved on to the next sprint. Both are read from the record.
export default async function Checks() {
  const [runs, carried] = await Promise.all([
    safe(() => getRuns(), []),
    safe(() => getCarriedItems(), []),
  ]);
  const sprints = runs.filter((r) => r.number > 0).slice(0, 12);
  const latest = sprints[0]?.number ?? null;

  const rows = await Promise.all(
    sprints.map(async (r) => ({
      number: r.number,
      checks: (await safe(() => getEvidence(r.number), null))?.checks.length ?? 0,
      moved: carried.filter((c) => c.sprint_number === r.number).map((c) => c.title),
    })),
  );

  return (
    <main className="pad app-page" data-element="checks.page">
      <PageHeader data-element="checks.head" eyebrow="Composition" title="How each sprint came into balance" />
      {rows.length ? (
        <Rows data-element="checks.list">
          {rows.map((r) => (
            <Row
              key={r.number}
              data-element={`checks.sprint-${r.number}`}
              meta={String(r.checks)}
              title={`Sprint ${r.number}${r.number === latest ? " (current)" : ""}`}
              aside={
                <span className="plane">
                  {r.moved.length ? `Moved on: ${r.moved.join(", ")}` : "Nothing moved on"}
                  {r.number === latest ? <Badge tone="live">Current</Badge> : null}
                </span>
              }
            >
              {r.checks === 1 ? "1 check" : `${r.checks} checks`}
            </Row>
          ))}
        </Rows>
      ) : (
        <Empty data-element="checks.list" title="No sprints on record yet." />
      )}
    </main>
  );
}
