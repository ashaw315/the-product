import { Empty, PageHeader, Row, Rows, Section } from "@/design";
import { getRoadmapItems, getRuns, type RoadmapItem } from "@/lib/spine";
import { safe, ticketsOf, type Ticket } from "../../../components/record";
import { ticketStatus, type TicketStatus } from "../../../components/shipped";

export const dynamic = "force-dynamic";

// Every planned ticket, grouped by priority: P0, then P1, then P2. Each shows its
// size, S, M or L, and whether it shipped, was carried or is planned, in words,
// counted from the roadmap the same way every page counts it.
type Listed = Ticket & { sprint: number; status: TicketStatus };

export default async function PriorityTasks() {
  const [runs, items] = await Promise.all([
    safe(() => getRuns(), []),
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
  ]);
  const shippedAt = new Map(runs.map((r) => [r.number, Boolean(r.shipped_at)]));

  const listed: Listed[] = (
    await Promise.all(
      runs.map(async (r) =>
        (await ticketsOf(r.number)).map((t) => ({
          ...t,
          sprint: r.number,
          status: ticketStatus(t, r.number, items, Boolean(shippedAt.get(r.number))),
        })),
      ),
    )
  ).flat();

  const groups: { key: string; title: string; priority: string }[] = [
    { key: "p0", title: "Urgent · P0", priority: "P0" },
    { key: "p1", title: "High · P1", priority: "P1" },
    { key: "p2", title: "Normal · P2", priority: "P2" },
  ];

  return (
    <main className="pad app-page" data-element="tasks-priority.page">
      <PageHeader data-element="tasks-priority.head" eyebrow="Tasks" title="Tasks by priority" />
      {groups.map((g) => {
        const rows = listed.filter((t) => t.priority === g.priority);
        return (
          <Section key={g.key} data-element={`tasks-priority.${g.key}`} title={g.title}>
            {rows.length ? (
              <Rows>
                {rows.map((t) => (
                  <Row key={t.id} data-element={`tasks-priority.${g.key}.${t.id}`} title={t.title} aside={t.estimate ?? undefined}>
                    {`Sprint ${t.sprint} · ${t.status}`}
                  </Row>
                ))}
              </Rows>
            ) : (
              <Empty title="No tasks at this priority yet." />
            )}
          </Section>
        );
      })}
    </main>
  );
}
