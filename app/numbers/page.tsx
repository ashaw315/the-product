import {
  getEngagement,
  getFeatureCount,
  getNorthStar,
  getSprintCount,
  getTestsPassing,
  getUser,
  getVelocity,
} from "@/lib/product-metrics";
import { PageHeader, Reveal, Scene, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { NewPagesNav } from "../components/NewPagesNav";

export const dynamic = "force-dynamic";

// A measure that can't be read shows zero rather than failing the page.
async function measure(read: () => Promise<number>): Promise<number> {
  try {
    return await read();
  } catch {
    return 0;
  }
}

// The product's own measures, each with a plain label. Every value is read by
// awaiting its metric function in this server component.
export default async function Numbers() {
  const [northStar, engagement, velocity, features, tests, sprints] = await Promise.all([
    measure(getNorthStar),
    measure(getEngagement),
    measure(getVelocity),
    measure(getFeatureCount),
    measure(getTestsPassing),
    measure(getSprintCount),
  ]);

  const users = getUser() ? 1 : 0;

  const rows: { key: string; label: string; value: string; note?: string }[] = [
    { key: "north-star", label: "North star", value: `${northStar}` },
    { key: "engagement", label: "Engagement", value: `${engagement}` },
    { key: "velocity", label: "Velocity", value: `${velocity}`, note: "Tickets a sprint" },
    { key: "features", label: "Feature count", value: `${features}`, note: "Features shipped" },
    { key: "tests", label: "Tests passing", value: `${tests}%` },
  ];

  return (
    <main className="pad" data-element="numbers.page">
      <NewPagesNav current="/numbers" page="numbers" />
      <PageHeader
        eyebrow="Numbers"
        title="The product, in figures."
        lede="Every figure is read live from the product's own record."
      />
      <Scene>
        <Reveal>
          <div className="figures">
            {/* The sprint count, set large, with one sentence on what a sprint is. */}
            <section data-element="numbers.sprints" aria-labelledby="numbers-sprints-count" className="figure">
              <p id="numbers-sprints-count" className="declarative" style={{ margin: 0, color: "var(--era-ink)" }}>
                {`${sprints}`}
              </p>
              <div>
                <p className="figure-label">Sprints shipped</p>
                <p className="figure-note">A sprint is one week of planned and shipped work.</p>
              </div>
            </section>
            {/* Every visitor is counted as the one user, so the count is the
                number of users getUser() returns: one. No visitor is identified. */}
            <section data-element="numbers.users" aria-labelledby="numbers-users-count" className="figure">
              <p id="numbers-users-count" className="figure-value">
                {`${users}`}
              </p>
              <div>
                <p className="figure-label">Users so far</p>
                <p className="figure-note">Every visitor is counted as the user, and no account is needed.</p>
              </div>
            </section>
          </div>
          <Section title="Measures" lede="How the product is doing, sprint over sprint.">
            <dl data-element="numbers.measures" className="figures">
              {rows.map((r) => (
                <div key={r.key} data-element={`numbers.${r.key}`} className="figure figure-measure">
                  <dt className="figure-label">{r.label}</dt>
                  <dd className="figure-value">{r.value}</dd>
                  {r.note ? <dd className="figure-note">{r.note}</dd> : null}
                </div>
              ))}
            </dl>
          </Section>
        </Reveal>
      </Scene>
      <BackToStart page="numbers" />
    </main>
  );
}
