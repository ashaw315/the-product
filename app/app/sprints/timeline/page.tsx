import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Badge, Empty, PageHeader, Row, Rows } from "@/design";
import { getRuns } from "@/lib/spine";
import { safe } from "../../../components/record";

export const dynamic = "force-dynamic";

// Every sprint, planned and shipped, in order, one line each; the pilot weeks
// follow, marked as the archive they are. Read from the sprint record and the
// pilot ledger.
type Pilot = { sprint: number; tag: string };

async function pilots(): Promise<Pilot[]> {
  try {
    const dir = path.join(process.cwd(), "ledger");
    const files = (await readdir(dir)).filter((f) => /^pilot-\d+\.json$/.test(f)).sort();
    const out: Pilot[] = [];
    for (const f of files) {
      const j = JSON.parse(await readFile(path.join(dir, f), "utf8")) as { sprint?: number; tag?: string };
      if (typeof j.sprint === "number" && typeof j.tag === "string") out.push({ sprint: j.sprint, tag: j.tag });
    }
    return out;
  } catch {
    return [];
  }
}

export default async function Timeline() {
  const [runs, archive] = await Promise.all([safe(() => getRuns(), []), pilots()]);
  const sprints = runs.filter((r) => r.number > 0).sort((a, b) => a.number - b.number);
  const latest = sprints.at(-1)?.number ?? 0;

  return (
    <main className="pad app-page" data-element="timeline.page">
      <PageHeader data-element="timeline.head" eyebrow="Timeline" title="Every sprint, in order" />
      {sprints.length || archive.length ? (
        <Rows data-element="timeline.list">
          {sprints.map((r) => {
            const status = r.shipped_at ? "Shipped" : r.number < latest ? "Carried" : "Planned";
            return (
              <Row
                key={r.number}
                data-element={`timeline.sprint-${r.number}`}
                meta={`Sprint ${r.number}`}
                title={r.title ?? `Sprint ${r.number}`}
                aside={
                  r.number === latest ? (
                    <Badge tone="live">{status}</Badge>
                  ) : (
                    <Badge tone={status === "Shipped" ? "done" : "quiet"}>{status}</Badge>
                  )
                }
              >
                {r.department ? `Led by ${r.lead ?? r.department}` : null}
              </Row>
            );
          })}
          {archive.map((p) => (
            <Row
              key={p.tag}
              data-element={`timeline.pilot-${p.tag}`}
              meta={`Pilot ${p.sprint}`}
              title={`Pilot week ${p.sprint}`}
              aside={<Badge tone="quiet">Archive</Badge>}
            />
          ))}
        </Rows>
      ) : (
        <Empty data-element="timeline.list" title="No sprints on record yet." />
      )}
    </main>
  );
}
