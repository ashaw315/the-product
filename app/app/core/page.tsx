import { PageHeader, Row, Rows, Empty } from "@/design";
import { sprintRecord, ticketsOf } from "../../components/record";

export const dynamic = "force-dynamic";

// The core of the week: the one sentence that names what the current sprint is
// for, and the tickets that serve it. Read from the sprint record.
export default async function Core() {
  const sprints = await sprintRecord();
  const latest = sprints[0] ?? null;
  const core = latest ? (latest.vision ?? latest.title) : null;
  const tickets = latest ? await ticketsOf(latest.number) : [];

  return (
    <main className="pad app-page" data-element="core.page">
      <PageHeader
        data-element="core.head"
        eyebrow={latest ? `Sprint ${latest.number}` : "Core"}
        title={core ?? "No sprint is on record yet."}
      />
      {tickets.length ? (
        <Rows data-element="core.tickets">
          {tickets.map((t) => (
            <Row key={t.id} title={t.title} />
          ))}
        </Rows>
      ) : latest ? (
        <Empty data-element="core.tickets" title="No tickets yet" />
      ) : null}
    </main>
  );
}
