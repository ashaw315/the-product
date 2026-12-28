import { Empty, PageHeader, Row, Rows } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { carriedItems, carriedStatus } from "../../components/carried";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Carried forward: the work that did not ship in the sprint it was planned for.
// Each row names its sprint, its title, where it stands now, and why it moved,
// read from the roadmap. Nothing is hidden: work that ships later stays listed.

export default async function Carried() {
  const items = carriedItems(await safe(() => getRoadmapItems(), [] as RoadmapItem[]));

  return (
    <main className="pad app-page" data-element="carried.page">
      <PageHeader
        data-element="carried.head"
        eyebrow="Carried forward"
        title="Work that moved, and where it stands"
        lede="Carried work is not thrown away. It moves to a later sprint and stays on the record until it ships."
      />
      {items.length ? (
        <Rows data-element="carried.list">
          {items.map((item) => (
            <Row
              key={item.id}
              data-element={`carried.item-${item.id}`}
              meta={`Sprint ${item.sprint_planned}`}
              title={item.title}
              href={item.route ?? undefined}
              aside={<span className="label">{carriedStatus(item)}</span>}
            >
              {`Planned for Sprint ${item.sprint_planned}, and moved in Sprint ${item.state_sprint}.`}
            </Row>
          ))}
        </Rows>
      ) : (
        <Empty data-element="carried.list" title="Nothing has been carried forward." />
      )}
    </main>
  );
}
