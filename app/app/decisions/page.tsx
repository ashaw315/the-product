import { Empty, PageHeader, Row, Rows } from "@/design";
import { sprintRecord } from "../../components/record";

export const dynamic = "force-dynamic";

// Every decision the product has made: each sprint's direction, the department
// that led it and the reasoning on the record, newest first, so nothing it does
// is hidden.
export default async function Decisions() {
  const decisions = (await sprintRecord())
    .filter((s) => s.title || s.vision)
    .sort((a, b) => b.number - a.number);

  return (
    <main className="pad app-page" data-element="decisions.page">
      <PageHeader data-element="decisions.head" eyebrow="Decisions" title="What it decided, and why" />
      {decisions.length ? (
        <Rows data-element="decisions.list">
          {decisions.map((d) => (
            <Row
              key={d.number}
              data-element={`decisions.sprint-${d.number}`}
              meta={`Sprint ${d.number}`}
              title={d.title ?? `Sprint ${d.number}`}
              aside={d.department ? <span className="mono">{d.department}</span> : undefined}
            >
              {d.vision ?? null}
            </Row>
          ))}
        </Rows>
      ) : (
        <Empty data-element="decisions.list" title="No decisions on record yet." />
      )}
    </main>
  );
}
