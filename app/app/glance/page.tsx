import { PageHeader } from "@/design";
import { getEngagement, getFeatureCount, getSprintCount, getTestsPassing, getVelocity } from "@/lib/product-metrics";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The product at work in five lines: the first screen a visitor reads. Each
// value is awaited from the metrics library in this server component.
export default async function Glance() {
  const [sprints, features, velocity, visits, tests] = await Promise.all([
    safe(() => getSprintCount(), 0),
    safe(() => getFeatureCount(), 0),
    safe(() => getVelocity(), 0),
    safe(() => getEngagement(), 0),
    safe(() => getTestsPassing(), 0),
  ]);

  return (
    <main className="pad app-page" data-element="glance.page">
      <PageHeader data-element="glance.head" title="At a glance" />
      <dl className="stack" data-element="glance.lines">
        <div data-element="glance.sprints">
          <dt className="label">Sprints completed</dt>
          <dd className="declarative">{sprints}</dd>
        </div>
        <div data-element="glance.features">
          <dt className="label">Features shipped</dt>
          <dd className="declarative">{features}</dd>
        </div>
        <div data-element="glance.velocity">
          <dt className="label">Tickets per sprint</dt>
          <dd className="declarative">{velocity}</dd>
        </div>
        <div data-element="glance.visits">
          <dt className="label">Visits</dt>
          <dd className="declarative">{visits}</dd>
        </div>
        <div data-element="glance.tests" className="metric">
          <dt className="label">Tests passing</dt>
          <dd className="declarative value">{tests}%</dd>
        </div>
      </dl>
    </main>
  );
}
