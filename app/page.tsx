import { getSprintCount } from "@/lib/product-metrics";
import { Deprecated, Layer, Line, Reveal, Reversal, Scaffold, Scene, eraForSprint } from "@/design";
import { PressSection } from "./components/PressSection";
import { readTally } from "./components/read-store";

export const dynamic = "force-dynamic";

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

// The homepage. The hero holds the line, and the product is still being built.
export default async function Home() {
  const [sprint, press] = await Promise.all([currentSprint(), readTally("press-count")]);
  const era = eraForSprint(sprint);

  return (
    <main className="pad">
      <Scene className="hero">
        <Layer depth={0.2}>
          <div data-element="home.line">
            <Line era={era} />
          </div>
        </Layer>
        <Reveal>
          {/* One compact card on the line's left edge: the update, the band that
              closes it, then the pill. Sized to its longest line, not the page. */}
          <div data-element="home.scaffold" className="home-scaffold reversal-snug">
            {/* The Essence update sits over the Sprint 0 stamp. The stamp is one
                line of plain text: no border, background or icon. The original
                stays beneath it as the record of the change. */}
            <div
              data-element="home.scaffold.update"
              style={{ display: "flex", flexDirection: "column", borderTop: "3px solid var(--era-accent)" }}
            >
              <Reversal sprint={1} department="Essence">
                <p
                  data-element="home.scaffold.stamp"
                  style={{
                    margin: 0,
                    fontSize: "0.85rem",
                    fontWeight: 400,
                    color: "var(--era-ink)",
                    whiteSpace: "nowrap",
                  }}
                >
                  Built, and still building.
                </p>
              </Reversal>
            </div>
            <div data-element="home.scaffold.record">
              <Deprecated era={era} sprint={1} />
              {/* The pill sits 24px clear of the Deprecated band above it. */}
              <div data-element="home.scaffold.building" style={{ marginTop: "24px" }}>
                <Scaffold label="Building" />
              </div>
            </div>
          </div>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <PressSection total={press.total} />
        </Reveal>
      </Scene>
    </main>
  );
}
