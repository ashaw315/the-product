import { Badge, Empty, More, PageHeader, Row, Rows } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Newest work first: every roadmap item, the latest sprint at the top. The
// newest is set large; the older items follow, smaller, and stay on the page.
// An item not yet shipped is marked as planned, never as shipped.

function statusOf(item: RoadmapItem): "Shipped" | "Planned" {
  return item.state === "shipped" ? "Shipped" : "Planned";
}

export default async function Newest() {
  const items = (await safe(() => getRoadmapItems(), [] as RoadmapItem[]))
    .slice()
    .sort((a, b) => b.sprint_planned - a.sprint_planned);
  const [first, ...older] = items;

  return (
    <main className="pad app-page" data-element="newest.page">
      <PageHeader data-element="newest.head" eyebrow="Newest first" title="Everything the product built, newest first" />
      {first ? (
        <div className="plane" data-element="newest.first">
          <p className="label">{`Sprint ${first.sprint_planned} · ${statusOf(first)} · ${first.id}`}</p>
          <p className="hero">{first.title}</p>
          {first.route ? <More href={first.route}>{`Open ${first.title}`}</More> : null}
        </div>
      ) : (
        <Empty data-element="newest.empty" title="No work is on the roadmap yet." />
      )}
      {older.length ? (
        <Rows data-element="newest.older">
          {older.map((item) => (
            <Row
              key={item.id}
              data-element={`newest.item-${item.id}`}
              meta={`Sprint ${item.sprint_planned}`}
              title={item.title}
              href={item.route ?? undefined}
              aside={<Badge tone={item.state === "shipped" ? "done" : "quiet"}>{statusOf(item)}</Badge>}
            >
              {item.id}
            </Row>
          ))}
        </Rows>
      ) : null}
    </main>
  );
}
