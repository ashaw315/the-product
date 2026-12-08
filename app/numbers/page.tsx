import {
  getEngagement,
  getFeatureCount,
  getNorthStar,
  getTestsPassing,
  getVelocity,
} from "@/lib/product-metrics";
import { Reveal, Scene } from "@/design";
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
  const [northStar, engagement, velocity, features, tests] = await Promise.all([
    measure(getNorthStar),
    measure(getEngagement),
    measure(getVelocity),
    measure(getFeatureCount),
    measure(getTestsPassing),
  ]);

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
    </main>
  );
}
