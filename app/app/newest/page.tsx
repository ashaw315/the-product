import { Badge, PageHeader, Row, Rows, Empty } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Newest work: everything on the roadmap, newest first. The newest item is set
// largest; each older one steps down. Shipped and planned are marked plainly,
// and no item is hidden.
export default async function Newest() {
  const items = (await safe(() => getRoadmapItems(), [] as RoadmapItem[]))
    .slice()
    .sort((a, b) => b.sprint_planned - a.sprint_planned || b.id.localeCompare(a.id, "en", { numeric: true }));

  return (
    <main className="pad app-page" data-element="newest.page">
      <PageHeader data-element="newest.head" eyebrow="Newest work" title="Everything the product built, newest first" />
      {items.length ? (
        <Rows data-element="newest.list">
          {items.map((it, i) => {
            const shipped = it.state === "shipped";
            return (
              <Row
                key={it.id}
                data-element={`newest.item-${i + 1}`}
                meta={it.id}
                href={it.route ?? undefined}
                title={<span className={i === 0 ? "declarative" : "heading"}>{it.title}</span>}
                aside={<Badge tone={shipped ? "done" : "quiet"}>{shipped ? "Shipped" : "Planned"}</Badge>}
              >
                {i === 0 ? <span className="eyebrow">Newest</span> : null}
              </Row>
            );
          })}
        </Rows>
      ) : (
        <Empty data-element="newest.list" title="Nothing on the roadmap yet." />
      )}
    </main>
  );
}
