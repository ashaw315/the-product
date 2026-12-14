import { PageHeader, Row, Rows } from "@/design";
import { getAllMetrics } from "@/lib/product-metrics";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Every number the product reports, each beside its current value and one
// sentence on what it means, so a founder can read them without a glossary.
// Values come from getAllMetrics; nothing here is typed by hand.
export default async function Numbers() {
  const m = await safe(() => getAllMetrics(), {
    sprintCount: 0,
    featureCount: 0,
    velocity: 0,
    engagement: 0,
    northStar: 0,
    testsPassing: 0,
  });

  const rows: { key: string; label: string; value: string; meaning: string }[] = [
    {
      key: "north-star",
      label: "North star",
      value: String(m.northStar),
      meaning:
        "Sprints completed plus one, times features shipped plus one. It rises with every sprint and every feature the product ships.",
    },
    {
      key: "sprints",
      label: "Sprints completed",
      value: String(m.sprintCount),
      meaning: "Each sprint is one week of work: research, a plan, a build and a release.",
    },
    {
      key: "features",
      label: "Features shipped",
      value: String(m.featureCount),
      meaning: "Each feature is a piece of the roadmap that the product built and released.",
    },
    {
      key: "velocity",
      label: "Tickets per sprint",
      value: String(m.velocity),
      meaning: "The average number of tickets the product planned in each of its last four sprints.",
    },
    {
      key: "visits",
      label: "Visits",
      value: String(m.engagement),
      meaning: "Anonymous visits to the product's pages. No visitor is identified or stored.",
    },
    {
      key: "tests",
      label: "Tests passing",
      value: `${m.testsPassing}%`,
      meaning: "The share of the product's tests that pass on the latest build.",
    },
  ];

  return (
    <main className="pad app-page" data-element="numbers.page">
      <PageHeader data-element="numbers.head" eyebrow="Numbers" title="The numbers, in plain words" />
      <Rows data-element="numbers.rows">
        {rows.map((r) => (
          <Row key={r.key} data-element={`numbers.${r.key}`} meta={r.value} title={r.label}>
            {r.meaning}
          </Row>
        ))}
      </Rows>
    </main>
  );
}
