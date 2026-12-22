import { Figure, Figures, PageHeader } from "@/design";
import { getEngagement, getFeatureCount, getSprintCount, getTestsPassing } from "@/lib/product-metrics";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Sprint against sprint: the four numbers that compare the sprints, each read
// from its metric function, each with its label and one sentence on what it
// means. The feature count is set in the largest type.
export default async function Compare() {
  const [sprints, features, tests, visits] = await Promise.all([
    safe(() => getSprintCount(), 0),
    safe(() => getFeatureCount(), 0),
    safe(() => getTestsPassing(), 0),
    safe(() => getEngagement(), 0),
  ]);

  return (
    <main className="pad app-page" data-element="compare.page">
      <PageHeader
        data-element="compare.head"
        eyebrow="Sprint against sprint"
        title="The sprints, in numbers"
        lede="Each sprint is one week of work. These are the numbers the sprints add up to."
      />
      <Figures data-element="compare.figures">
        <Figure
          data-element="compare.sprints"
          value={sprints}
          label="Sprints completed"
          note="Each sprint is one week of work: a plan, a build and a release."
        />
        <Figure
          data-element="compare.features"
          value={<span className="declarative">{features}</span>}
          label="Features shipped"
          note="Each feature is a piece of the roadmap that the product built and released."
        />
        <Figure
          data-element="compare.tests"
          value={`${tests}%`}
          label="Tests passing"
          note="The share of the product's tests that pass on the latest build."
        />
        <Figure
          data-element="compare.visits"
          value={visits}
          label="Visits"
          note="Anonymous visits to the product's pages. No visitor is identified."
        />
      </Figures>
    </main>
  );
}
