import { Empty, PageHeader, Row, Rows } from "@/design";
import { getReleaseNotes, getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe, ticketsOf, type Ticket } from "../../components/record";
import { shippedLater, ticketStatus } from "../../components/shipped";

export const dynamic = "force-dynamic";

// What is new: the tickets of the latest release, read from the record. Each is
// shipped or carried forward, counted from the roadmap the same way every page
// counts it. A carried ticket that a later sprint shipped says so, so nothing is
// hidden and nothing carried is called shipped.
export default async function WhatsNew() {
  const [releases, items] = await Promise.all([
    safe(() => getReleaseNotes(), [] as { number: number }[]),
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
  ]);
  const latest = releases[0]?.number ?? null;
  const tickets = latest ? await ticketsOf(latest) : [];
  const status = (t: Ticket) => ticketStatus(t, latest ?? 0, items, true);
  const shipped = tickets.filter((t) => status(t) === "Shipped");
  const carried = tickets.filter((t) => status(t) !== "Shipped");

  return (
    <main className="pad app-page" data-element="whats-new.page">
      <PageHeader
        data-element="whats-new.head"
        eyebrow={latest ? `Sprint ${latest}` : "What is new"}
        title="What shipped, and what was carried forward"
      />
      {latest ? (
        <>
          <div className="plane" data-element="whats-new.shipped">
            <p className="label">Shipped · {shipped.length}</p>
            {shipped.length ? (
              <Rows>
                {shipped.map((t) => (
                  <Row key={t.id} data-element={`whats-new.shipped-${t.id.toLowerCase()}`} title={t.title} />
                ))}
              </Rows>
            ) : (
              <Empty title="Nothing shipped in this sprint." />
            )}
          </div>
          <div className="panel" data-element="whats-new.carried">
            <p className="label">Carried forward · {carried.length}</p>
            {carried.length ? (
              <Rows>
                {carried.map((t) => (
                  <CarriedRow key={t.id} ticket={t} later={shippedLater(t, latest, items)} />
                ))}
              </Rows>
            ) : (
              <Empty title="Nothing was carried forward." />
            )}
          </div>
        </>
      ) : (
        <Empty data-element="whats-new.empty" title="The first release is coming." />
      )}
    </main>
  );
}

function CarriedRow({ ticket, later }: { ticket: Ticket; later: number | null }) {
  return (
    <Row data-element={`whats-new.carried-${ticket.id.toLowerCase()}`} title={ticket.title}>
      {later ? `Carried forward. Shipped in Sprint ${later}.` : "Carried forward."}
    </Row>
  );
}
