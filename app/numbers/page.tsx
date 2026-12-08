import {
  getEngagement,
  getFeatureCount,
  getNorthStar,
  getSprintCount,
  getTestsPassing,
  getUser,
  getVelocity,
} from "@/lib/product-metrics";
import { Reveal, Scene } from "@/design";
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

  const rows = [
    { key: "north-star", label: "North star", value: `${northStar}` },
    { key: "engagement", label: "Engagement", value: `${engagement}` },
    { key: "velocity", label: "Velocity", value: `${velocity} tickets a sprint` },
    { key: "features", label: "Feature count", value: `${features}` },
    { key: "tests", label: "Tests passing", value: `${tests}%` },
  ];

  return (
    <main className="pad" data-element="numbers.page">
      <NewPagesNav current="/numbers" page="numbers" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            Numbers
          </h1>
          {/* The sprint count, set large, with one sentence on what a sprint is. */}
          <section
            data-element="numbers.sprints"
            aria-labelledby="numbers-sprints-count"
            style={{ margin: "var(--space) 0 0", display: "grid", rowGap: "0.75rem" }}
          >
            <p id="numbers-sprints-count" className="declarative" style={{ margin: 0, color: "var(--era-ink)" }}>
              {`${sprints}`}
            </p>
            <p className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
              A sprint is one week of planned and shipped work.
            </p>
          </section>
          {/* Every visitor is counted as the one user, so the count is the
              number of users getUser() returns: one. No visitor is identified. */}
          <section
            data-element="numbers.users"
            aria-labelledby="numbers-users-count"
            style={{ margin: "var(--space) 0 0", display: "grid", rowGap: "0.5rem" }}
          >
            <p className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
              Users so far
            </p>
            <p id="numbers-users-count" style={{ margin: 0, color: "var(--era-ink)" }}>
              {`${users}`}
            </p>
            <p style={{ margin: 0, color: "var(--era-ink)" }}>
              Every visitor is counted as the user, and no account is needed.
            </p>
          </section>
          <dl
            data-element="numbers.measures"
            style={{
              display: "grid",
              gridTemplateColumns: "max-content minmax(0, 1fr)",
              columnGap: "1.5rem",
              rowGap: "0.75rem",
              margin: "var(--space) 0 0",
            }}
          >
            {rows.map((r) => (
              <div key={r.key} data-element={`numbers.${r.key}`} style={{ display: "contents" }}>
                <dt className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
                  {r.label}
                </dt>
                <dd style={{ margin: 0, color: "var(--era-ink)" }}>{r.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Scene>
      <BackToStart page="numbers" />
    </main>
  );
}
