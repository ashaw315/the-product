import { Empty, PageHeader, Row, Rows } from "@/design";
import { getCarriedItems } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What the sprint set aside: each item carried to a later sprint, read from the
// record, so the discipline behind the plan is visible.
export default async function Cuts() {
  const carried = await safe(() => getCarriedItems(), []);
  const latest = carried.reduce((max, c) => Math.max(max, c.sprint_number), 0);
  const cuts = carried.filter((c) => c.sprint_number === latest);

  return (
    <main className="pad app-page" data-element="cuts.page">
      <PageHeader data-element="cuts.head" eyebrow="What we cut" title="Set aside, and why" />
      {cuts.length ? (
        <>
          <div className="plane" data-element="cuts.count">
            <p className="figure-value">{cuts.length}</p>
            <p className="label">{cuts.length === 1 ? "Item" : "Items"} set aside in Sprint {latest}</p>
          </div>
          <Rows data-element="cuts.list">
            {cuts.map((c, i) => (
              <Row
                key={`${c.sprint_number}-${c.title}-${i}`}
                data-element={`cuts.item-${i + 1}`}
                title={c.title}
                aside={<span className="mono">{c.department}</span>}
              >
                {`Set aside in Sprint ${c.sprint_number} to be picked up in a later sprint.`}
              </Row>
            ))}
          </Rows>
        </>
      ) : (
        <Empty data-element="cuts.list" title="Nothing cut yet" />
      )}
    </main>
  );
}
