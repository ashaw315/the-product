import { Empty, PageHeader, Row, Rows, Section } from "@/design";
import { getSprintList } from "@/lib/spine";

export const dynamic = "force-dynamic";

// Every sprint's plan, newest first as the list reads them.
export default async function Specs() {
  const list = (await getSprintList()) as { number: number; title: string; pm_name: string | null }[];

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Specs"
        title="Every sprint, planned in the open."
        lede="Each sprint begins with a written plan: the problem, what it builds and how it will be measured."
      />
      <Section>
        {list.length ? (
          <Rows>
            {list.map((s) => (
              <Row key={s.number} meta={`Sprint ${s.number}`} title={s.title} href={`/specs/${s.number}`}>
                {s.pm_name ? `Planned by ${s.pm_name}.` : null}
              </Row>
            ))}
          </Rows>
        ) : (
          <Empty title="No plans yet">The first plan is written with Sprint 1.</Empty>
        )}
      </Section>
    </main>
  );
}
