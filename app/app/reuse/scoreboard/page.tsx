import Link from "next/link";
import { Empty, More, PageHeader, Row, Rows } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe } from "../../../components/record";
import { extensionsOf } from "../../../components/scoreboard";

export const dynamic = "force-dynamic";

// The reuse scoreboard: for each feature this sprint, the existing page it
// extended, so reuse is seen rather than rebuilt.
export default async function Scoreboard() {
  const items = await safe(() => getRoadmapItems(), [] as RoadmapItem[]);
  const { sprint, rows } = extensionsOf(items);
  const extended = rows.filter((r) => r.extended).length;

  return (
    <main className="pad app-page" data-element="reuse.scoreboard.page">
      <PageHeader
        data-element="reuse.scoreboard.head"
        eyebrow={sprint ? `Sprint ${sprint}` : "Reuse scoreboard"}
        title="What each feature extended"
        lede={
          rows.length
            ? `${extended} of ${rows.length} new ${rows.length === 1 ? "feature" : "features"} extended a page that already existed.`
            : undefined
        }
      >
        <More href="/app/reuse">The original reuse check</More>
      </PageHeader>
      {rows.length ? (
        <div className="plane" data-element="reuse.scoreboard.table">
          <Rows>
            {rows.map((r) => (
              <Row
                key={r.id}
                data-element={`reuse.scoreboard.${r.id.toLowerCase()}`}
                title={<span className="label">{r.title}</span>}
                aside={
                  r.live ? (
                    <Link href={r.route} className="mono">
                      {r.route}
                    </Link>
                  ) : (
                    <span className="mono">{r.route}</span>
                  )
                }
              />
            ))}
          </Rows>
        </div>
      ) : (
        <Empty data-element="reuse.scoreboard.table" title="No features are planned yet." />
      )}
    </main>
  );
}
