import { getSprintCount } from "@/lib/product-metrics";
import { Deprecated, Layer, Line, Reveal, Reversal, Scene, eraForSprint } from "@/design";
import { ClearVote } from "./components/ClearVote";
import { PlainKey } from "./components/PlainKey";
import { PressHighlight } from "./components/PressHighlight";
import { StartHere } from "./components/StartHere";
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

// The homepage. The hero holds the line, the plain key sits directly below it,
// and the product is still being built.
export default async function Home() {
  const [sprint, press, keyClear] = await Promise.all([
    currentSprint(),
    readTally("press-count"),
    readTally("home-key-clear"),
  ]);
  const era = eraForSprint(sprint);

  return (
    <main className="pad">
      <Scene className="hero">
        <Layer depth={0.2}>
          {/* The headline is the line itself. The heading carries the words in
              the current ink; the line keeps its own size and copy. */}
          <h1 data-element="home.headline" className="declarative" style={{ margin: 0, color: "var(--era-ink)" }}>
            <div data-element="home.line">
              <Line era={era} />
            </div>
          </h1>
        </Layer>
      </Scene>
      <Scene>
        <Reveal>
          <PlainKey />
          <div style={{ maxWidth: "40rem", paddingBottom: "calc(var(--space) * 1.5)" }}>
            <ClearVote
              collection="home-key-clear"
              question="Did the key make this page clear?"
              initial={keyClear}
              element="home.key.vote"
            />
          </div>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <StartHere />
          <PressHighlight />
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          {/* One compact card: the update, the band that closes it, then the pill. */}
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
              {/* Growth's update sits over the original stamp, square to the
                  grid at the width of its column. The original stays beneath
                  it, marked as deprecated, with no accent color. */}
              <div data-element="home.scaffold.building" style={{ marginTop: "24px" }}>
                <Reversal sprint={2} department="Growth">
                  <p
                    data-element="home.scaffold.building.update"
                    style={{ margin: 0, color: "var(--era-ink)", whiteSpace: "normal" }}
                  >
                    Built, and still being built: the product&apos;s shipped work, and what is still in progress.
                  </p>
                </Reversal>
                <Deprecated era={era} sprint={2} />
                <span
                  data-element="home.scaffold.building.original"
                  className="scaffold"
                  style={{ background: "var(--era-second)", color: "var(--era-ink)" }}
                >
                  Building
                </span>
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
