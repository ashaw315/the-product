import Link from "next/link";
import { getSprintCount } from "@/lib/product-metrics";
import { tally } from "@/lib/store";
import { PressButton } from "@/app/components/press-button";
import { Layer, Line, Reveal, Reversal, Scaffold, Scene, eraForSprint } from "@/design";

export const dynamic = "force-dynamic";

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

async function pressTotal(): Promise<number> {
  try {
    return (await tally("press-count")).total;
  } catch {
    return 0;
  }
}

// The homepage. The hero holds the line, and the product is still being built.
export default async function Home() {
  const era = eraForSprint(await currentSprint());
  const presses = await pressTotal();

  return (
    <main className="pad">
      <Scene className="hero">
        <Layer depth={0.2}>
          <div data-element="home.line">
            <Line era={era} />
          </div>
        </Layer>
        <Reveal>
          <div data-element="home.scaffold">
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
              {/* The superseded band: a solid tint of the patch's fill, its
                  text in the ink on its own element, and the patch's width. */}
              <div
                data-element="home.scaffold.band"
                className="deprecated"
                style={{
                  background: "var(--era-fill)",
                  color: "var(--era-ink)",
                  borderTopColor: "var(--ink-12)",
                }}
              >
                <span data-element="home.scaffold.band.text" style={{ color: "var(--era-ink)" }}>
                  Deprecated in Sprint 1
                </span>
              </div>
              {/* One grid unit of space separates the band from the pill below it. */}
              <div data-element="home.scaffold.building" style={{ marginTop: "var(--space)" }}>
                <Scaffold label="Building" />
              </div>
            </div>
          </div>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          {/* The press: the one action the product has, and its count. The
              section is one column, flush to the line's edge, with room above. */}
          <section
            data-element="home.press"
            className="plane"
            style={{
              marginTop: "calc(var(--space) * 4)",
              padding: "calc(var(--space) * 2)",
              display: "flex",
              flexDirection: "column",
              gap: "calc(var(--space) * 1.5)",
            }}
          >
            <h2 data-element="home.press.heading" style={{ margin: 0, fontSize: "1rem", fontWeight: 400 }}>
              Press the product
            </h2>
            <p data-element="home.press.sentence" style={{ margin: 0, fontSize: "1rem", fontWeight: 400 }}>
              Each press adds one to the count, so the product shows how many people have pressed it.
            </p>
            <PressButton initial={presses} />
            <Link
              data-element="home.press.guide"
              href="/guide"
              style={{ fontSize: "1rem", color: "var(--era-ink)" }}
            >
              What this does
            </Link>
          </section>
        </Reveal>
      </Scene>
    </main>
  );
}
