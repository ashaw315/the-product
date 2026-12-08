import { Empty, PageHeader, Row, Rows, Section } from "@/design";
import { getResearch } from "@/lib/spine";

export const dynamic = "force-dynamic";

export default async function Research() {
  const entries = await (getResearch() as Promise<{ number: number; user_research: string }[]>).catch(() => []);

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Research"
        title="The user, in their own words."
        lede="Every sprint starts by listening. Each session is kept here, in the order it happened."
      />
      <Section>
        {entries.length === 0 ? (
          <Empty title="No sessions yet">The first session runs with Sprint 1.</Empty>
        ) : (
          <Rows>
            {entries.map((e) => (
              <Row key={e.number} meta={`Sprint ${e.number}`} title={`Session ${e.number}`}>
                {e.user_research}
              </Row>
            ))}
          </Rows>
        )}
      </Section>
    </main>
  );
}
