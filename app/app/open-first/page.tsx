import { Empty, PageHeader } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { tally } from "@/lib/store";
import { OpenFirst } from "../../components/OpenFirst";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Open first: one large button to the newest work the product built. The
// newest built page is read from the roadmap, the latest sprint first.
export default async function OpenFirstPage() {
  const [items, initial] = await Promise.all([
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
    safe(() => tally("open-first"), { total: 0 }),
  ]);
  const newest =
    items
      .filter((i) => i.route && (i.state === "built" || i.state === "shipped"))
      .sort((a, b) => b.state_sprint - a.state_sprint)[0] ?? null;

  return (
    <main className="pad app-page" data-element="open-first.page">
      <PageHeader data-element="open-first.head" title="Open the newest work" lede="One press opens what the product built most recently." />
      <div className="plane" data-element="open-first.stage">
        {newest?.route ? (
          <OpenFirst data-element="open-first.press" href={newest.route} label={`Open ${newest.title}`} initial={initial} />
        ) : (
          <Empty data-element="open-first.empty" title="Nothing has been built yet." />
        )}
      </div>
    </main>
  );
}
