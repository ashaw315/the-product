import { Empty, More, PageHeader, Row, Rows } from "@/design";
import { getUpdates, type Update } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What Deprecated means: the one sentence a visitor needs to read the strip on
// the homepage, then each decision it marked, read from the updates record,
// with the sprint that marked it and what replaced it.

// The page a replaced element sits on, named the way a visitor knows it.
function pageOf(elementId: string): string {
  const head = elementId.split(".")[0];
  if (head === "home") return "the homepage";
  if (head === "app") return "The product";
  return head.charAt(0).toUpperCase() + head.slice(1);
}

export default async function Deprecated() {
  const updates = (await safe(() => getUpdates(), [] as Update[])).slice().sort((a, b) => b.sprint_number - a.sprint_number);

  return (
    <main className="pad app-page" data-element="deprecated.page">
      <PageHeader
        data-element="deprecated.head"
        title="Deprecated means a decision was replaced by a newer one, and the old one stays on the record."
      >
        <More href="/">Back to the homepage</More>
        <More href="/app/updates">All updates</More>
      </PageHeader>
      <div className="plane" data-element="deprecated.tile">
        <p className="label">Replaced decisions</p>
      </div>
      {updates.length ? (
        <Rows data-element="deprecated.list">
          {updates.map((u, i) => (
            <Row
              key={`${u.sprint_number}-${u.element_id}-${i}`}
              data-element={`deprecated.item-${i + 1}`}
              meta={`Sprint ${u.sprint_number}`}
              title={`Replaced on ${pageOf(u.element_id)}`}
            >
              {`Replaced by: ${u.title ?? "An update"}`}
            </Row>
          ))}
        </Rows>
      ) : (
        <Empty data-element="deprecated.list" title="Nothing has been deprecated yet." />
      )}
    </main>
  );
}
