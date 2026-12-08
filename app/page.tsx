import { getFeatureCount, getSprintCount } from "@/lib/product-metrics";
import { getOrg, getReleaseNotes, getRoadmapItems, getTestNames } from "@/lib/spine";
import {
  Card,
  Cards,
  Deprecated,
  Figure,
  Figures,
  Layer,
  Line,
  More,
  Reveal,
  Reversal,
  Scene,
  Section,
  eraForSprint,
  longDate,
} from "@/design";
import { ClearVote } from "./components/ClearVote";
import { PlainKey } from "./components/PlainKey";
import { PressHighlight } from "./components/PressHighlight";
import { StartHere } from "./components/StartHere";
import { PressSection } from "./components/PressSection";
import { readTally } from "./components/read-store";
import { shippedSummary } from "./components/shipped";

export const dynamic = "force-dynamic";

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

// A reading that can't be taken shows its fallback rather than failing the page.
async function read<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

type Release = { number: number; title: string | null; vision: string | null; shipped_at: string | Date; release_notes: string | null };

// The homepage. The hero holds the line, the plain key sits directly below it,
// then the product as it stands today, and the product is still being built.
export default async function Home() {
  const [sprint, press, keyClear, features, releases, people, checks, roadmap] = await Promise.all([
    currentSprint(),
    readTally("press-count"),
    readTally("home-key-clear"),
    read(() => getFeatureCount(), 0),
    read(() => getReleaseNotes() as Promise<Release[]>, [] as Release[]),
    read(() => getOrg(), []),
    read(() => getTestNames() as Promise<unknown[]>, [] as unknown[]),
    read(() => getRoadmapItems(), []),
  ]);
  const latest = releases[0];
  const next = roadmap.find((it) => it.state !== "shipped");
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
          <div className="home-vote">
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
          {/* The product as it stands today: four live figures, then the latest
              release, what is next and who builds it. */}
          <Section
            data-element="home.product"
            eyebrow="The product"
            title="Shipped every week."
            lede="Every sprint plans, builds and ships a release. This is where the product stands today."
          >
            <Figures data-element="home.product.figures">
              <Figure value={releases.length} label="Releases shipped" />
              <Figure value={features} label="Features shipped" />
              <Figure value={people.length} label="People on the team" />
              <Figure value={checks.length} label="Checks passing" />
            </Figures>
          </Section>
          <Section data-element="home.release" aria-label="Latest release">
            <Cards>
              <Card
                eyebrow={latest ? `Latest release · ${longDate(latest.shipped_at)}` : "Latest release"}
                title={latest ? latest.title ?? `Sprint ${latest.number}` : "The first release is on its way"}
                foot={<More href="/changelog">Read the changelog</More>}
              >
                {latest
                  ? latest.release_notes ??
                    shippedSummary(roadmap, latest.number) ??
                    "Its notes are written with the next sprint's plan."
                  : "It ships with Sprint 1."}
              </Card>
              <Card
                eyebrow="Next on the roadmap"
                title={next ? next.title : "Planning the next sprint"}
                foot={<More href="/roadmap">See the roadmap</More>}
              >
                {next ? `Planned for Sprint ${next.sprint_planned}.` : "The next items arrive with the next sprint's plan."}
              </Card>
              <Card eyebrow="The company" title="Essence, Growth and Brand" foot={<More href="/org">Meet the company</More>}>
                Three departments plan the product, each owning one quality of it.
              </Card>
            </Cards>
          </Section>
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
