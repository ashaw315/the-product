import { Card, Cards, Empty, PageHeader, Row, Rows } from "@/design";
import { getRoadmapItems, getRuns, type RoadmapItem } from "@/lib/spine";
import { shippedIn } from "../../components/shipped";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The Friday read: a five-minute account for a founder. What shipped this
// week, what was carried and what is planned next, in three blocks, with the
// good news first.
export default async function Friday() {
  const [items, runs] = await Promise.all([safe(() => getRoadmapItems(), [] as RoadmapItem[]), safe(() => getRuns(), [])]);
  const latest = runs[0]?.number ?? null;

  const shipped = latest === null ? [] : shippedIn(items, latest);
  const carried = latest === null ? [] : items.filter((it) => it.state === "carried" && it.state_sprint === latest);
  const next = items.filter((it) => it.state === "planned").sort((a, b) => a.sprint_planned - b.sprint_planned);

  const blocks: { key: string; title: string; eyebrow: string; list: RoadmapItem[]; none: string }[] = [
    { key: "shipped", title: "Shipped", eyebrow: "This week", list: shipped, none: "Nothing shipped yet." },
    { key: "carried", title: "Carried", eyebrow: "Moved on", list: carried, none: "Nothing carried." },
    { key: "next", title: "Next", eyebrow: "Planned", list: next, none: "Nothing planned yet." },
  ];

  return (
    <main className="pad app-page" data-element="friday.page">
      <PageHeader
        data-element="friday.head"
        eyebrow="Friday read"
        title={latest === null ? "The week's work" : `Sprint ${latest}, read in five minutes`}
      />
      <Cards data-element="friday.blocks">
        {blocks.map((b) => (
          <Card key={b.key} data-element={`friday.${b.key}`} eyebrow={b.eyebrow} title={b.title}>
            {b.list.length ? (
              <Rows>
                {b.list.map((it) => (
                  <Row key={it.id} title={it.title} />
                ))}
              </Rows>
            ) : (
              <Empty title={b.none} />
            )}
          </Card>
        ))}
      </Cards>
    </main>
  );
}
