import Link from "next/link";
import { Deprecated, Empty, More, PageHeader, eraForSprint } from "@/design";
import { getUpdates, type Update } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What Deprecated means: the strip a visitor meets on the homepage. Each item
// below is read from the updates record: the sprint that marked it, the earlier
// decision it marks, and the update that replaced it.
const DEFINITION = "Deprecated means a later sprint replaced this decision, and the old one stays on the record, marked, not removed.";

// The page a replaced element sits on, named the way a visitor knows it.
function pageOf(elementId: string): string {
  const head = elementId.split(".")[0];
  if (head === "home") return "the homepage";
  if (head === "app") return "the product";
  return head;
}

export default async function DeprecatedPage() {
  const updates = (await safe(() => getUpdates(), [] as Update[]))
    .slice()
    .sort((a, b) => b.sprint_number - a.sprint_number);

  return (
    <main className="pad app-page" data-element="deprecated.page">
      <PageHeader data-element="deprecated.head" title={DEFINITION} />
      <ol data-element="deprecated.links" className="actions">
        <li>
          <Link href="/" className="button button-quiet">
            Back to the homepage
          </Link>
        </li>
        <li>
          <More href="/app/updates">See every update</More>
        </li>
      </ol>
      <div className="section">
        <div data-element="deprecated.meaning" className="panel">
          <p className="label">What it means</p>
          <p className="lede">The strip says the decision below it was superseded. The newer text is what the product does now.</p>
        </div>
      </div>
      {updates.length ? (
        <div data-element="deprecated.list">
          {updates.map((u, i) => (
            <div key={`${u.sprint_number}-${u.element_id}-${i}`} data-element={`deprecated.item-${i + 1}`} className="plane">
              <Deprecated era={eraForSprint(u.sprint_number)} sprint={u.sprint_number} />
              <p className="label">The decision it marks: the earlier text on {pageOf(u.element_id)}</p>
              <p className="heading">It was replaced by: {u.title ?? "an update"}</p>
            </div>
          ))}
        </div>
      ) : (
        <Empty data-element="deprecated.list" title="Nothing is deprecated yet." />
      )}
    </main>
  );
}
