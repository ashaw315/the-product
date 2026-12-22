import { PageHeader, Empty } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { tally } from "@/lib/store";
import { OpenFirst } from "../../components/OpenFirst";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Open first: the newest piece of work the product shipped, one large button to
// go to it. Its presses are counted in open-first and shown in the lede.
export default async function OpenFirstPage() {
  const [items, presses] = await Promise.all([
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
    safe(() => tally("open-first"), { total: 0 }),
  ]);
  const newest = items
    .filter((it) => it.state === "shipped" && it.route)
    .sort((a, b) => b.state_sprint - a.state_sprint || b.sprint_planned - a.sprint_planned)[0];
  const count = presses.total;

  return (
    <main className="pad app-page" data-element="open-first.page">
      <PageHeader
        data-element="open-first.head"
        eyebrow="Open first"
        title="Start with what shipped last"
        lede={`Pressed ${count} ${count === 1 ? "time" : "times"} so far.`}
      />
      {newest ? (
        <OpenFirst data-element="open-first.action" href={newest.route!} label={`Open ${newest.title}`} />
      ) : (
        <Empty data-element="open-first.action" title="Nothing has shipped yet." />
      )}
    </main>
  );
}
