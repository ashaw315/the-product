import { Badge, Empty, PageHeader, Row, Rows, Section, longDate } from "@/design";
import { getRuns, type Run } from "@/lib/spine";

export const dynamic = "force-dynamic";

async function runs(): Promise<Run[]> {
  try {
    return await getRuns();
  } catch {
    return [];
  }
}

const state = (r: Run) =>
  r.shipped_at ? <Badge tone="done">Shipped</Badge> : r.built_at ? <Badge tone="live">Built</Badge> : <Badge>Planned</Badge>;

// Every sprint's evidence, the newest first: one page each, with what it
// shipped, the screens it captured, the checks it ran and the log of its run.
export default async function EvidenceIndex() {
  const all = await runs();

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Evidence"
        title="Proof of every sprint."
        lede="Each sprint publishes its evidence: what shipped, the screens it captured, the checks it ran and the log of its run."
      />
      <Section>
        {all.length ? (
          <Rows>
            {all.map((r) => (
              <Row
                key={r.number}
                meta={`Sprint ${r.number}`}
                title={r.title ?? `Sprint ${r.number}`}
                href={`/evidence/${r.number}`}
                aside={state(r)}
              >
                {r.shipped_at ? `Shipped ${longDate(r.shipped_at)}.` : r.planned_at ? `Planned ${longDate(r.planned_at)}.` : null}
              </Row>
            ))}
          </Rows>
        ) : (
          <Empty title="No evidence yet.">The first evidence is published with Sprint 1.</Empty>
        )}
      </Section>
    </main>
  );
}
