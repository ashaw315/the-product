import { Badge, Empty, More, PageHeader, type BadgeTone } from "@/design";
import { getCarriedItems, getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Carried forward: work that did not ship in its sprint. Each item is listed with
// its sprint, its title, why it moved and where it stands now, read from the
// record. Carried work is not thrown away: it stays on the record until it ships.
const STATE: Record<string, { label: string; tone: BadgeTone }> = {
  shipped: { label: "Shipped", tone: "done" },
  built: { label: "Built", tone: "live" },
  planned: { label: "Planned", tone: "quiet" },
  carried: { label: "Carried", tone: "warn" },
};

export default async function Carried() {
  const [carried, items] = await Promise.all([
    safe(() => getCarriedItems(), [] as { sprint_number: number; title: string; department: string }[]),
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
  ]);
  const byTitle = new Map(items.map((it) => [it.title, it]));

  return (
    <main className="pad app-page" data-element="carried.page">
      <PageHeader
        data-element="carried.head"
        eyebrow="Carried forward"
        title="Work that did not ship"
        lede="Carried work is not thrown away. It stays on the record until it ships."
      />
      {carried.length ? (
        <div data-element="carried.list">
          {carried.map((c, i) => {
            const item = byTitle.get(c.title);
            const state = STATE[item?.state ?? "carried"] ?? STATE.carried;
            return (
              <div key={`${c.sprint_number}-${c.title}-${i}`} className="panel" data-element={`carried.item-${i + 1}`}>
                <p className="label">Sprint {c.sprint_number}</p>
                <p className="heading">{c.title}</p>
                <p className="lede">Set aside in Sprint {c.sprint_number} to be picked up in a later sprint.</p>
                <Badge tone={state.tone}>{state.label}</Badge>
                {item?.route ? <More href={item.route}>Open the page</More> : null}
              </div>
            );
          })}
        </div>
      ) : (
        <Empty data-element="carried.list" title="Nothing was carried forward." />
      )}
    </main>
  );
}
