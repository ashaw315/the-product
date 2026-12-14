import { Empty, PageHeader, Row, Rows, Section } from "@/design";
import { getRuns } from "@/lib/spine";
import { safe, ticketsOf, type Ticket } from "../../../components/record";

export const dynamic = "force-dynamic";

// Every planned ticket, grouped by priority: P1 then P2. Each shows its size,
// S, M or L, and whether it shipped, was carried or is planned, in words.
type Listed = Ticket & { sprint: number; status: "Shipped" | "Carried" | "Planned" };

export default async function PriorityTasks() {
  const runs = await safe(() => getRuns(), []);
  const latest = runs.reduce((max, r) => Math.max(max, r.number), 0);
  const shippedAt = new Map(runs.map((r) => [r.number, Boolean(r.shipped_at)]));

  const listed: Listed[] = (
    await Promise.all(
      runs.map(async (r) =>
        (await ticketsOf(r.number)).map((t) => ({
          ...t,
          sprint: r.number,
          status: shippedAt.get(r.number) ? ("Shipped" as const) : r.number < latest ? ("Carried" as const) : ("Planned" as const),
        })),
      ),
    )
  ).flat();

  const groups: { key: string; title: string; priority: string }[] = [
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
