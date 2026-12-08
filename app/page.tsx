import Link from "next/link";
import { getSprintCount } from "@/lib/product-metrics";
import { Card, Cards, Layer, Line, More, Reveal, Scene, Section, eraForSprint } from "@/design";
import { Board, CycleList, IssueList, ReleaseList, Workspace } from "./components/Workspace";
import { readIssues, readWorkspace } from "./components/workspace-data";

export const dynamic = "force-dynamic";

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

// The homepage: what the product is, the app itself, and one way in. The hero
// holds the line, what the product is and the button that opens the app; the
// app follows in its window, live. Then what it does, a view at a time, the
// latest releases, and the way in once more.
export default async function Home() {
  const [sprint, { items, cycles }] = await Promise.all([currentSprint(), readWorkspace()]);
  const era = eraForSprint(sprint);
  const latest = cycles[0]?.number ?? null;
  const issues = await readIssues(latest);

  return (
    <main className="pad home">
      <Scene className="hero home-hero">
        <Layer depth={0.2}>
          <p data-element="home.eyebrow" className="eyebrow">
            Open beta · Free to use
          </p>
          {/* The headline is the line itself, in the current ink. */}
          <h1 data-element="home.headline" className="declarative home-headline">
            <div data-element="home.line">
              <Line era={era} />
            </div>
          </h1>
          <p data-element="home.lede" className="lede home-lede">
            The planning tool for product teams. Your roadmap, your cycles of work and your releases, in one place.
          </p>
          <ol data-element="home.actions" className="actions">
            <li>
              <Link href="/app" className="button">
                Open the app
              </Link>
            </li>
            <li>
              <Link href="/changelog" className="button button-quiet">
                See what&apos;s new
              </Link>
            </li>
          </ol>
          <p data-element="home.note" className="home-note">
            Free during beta. Nothing to sign up for.
          </p>
        </Layer>
      </Scene>
      <Scene>
        <Reveal>
          {/* The app itself, live, in its window: the company's own workspace. */}
          <figure data-element="home.preview" className="window">
            <div className="window-bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>The product · Roadmap</span>
            </div>
            <Workspace view="roadmap" items={items}>
              <Board items={items} limit={3} />
            </Workspace>
            <figcaption className="window-caption">
              Our own workspace, as it stands right now. We plan the product in the product.
            </figcaption>
          </figure>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.pillars"
            eyebrow="Why teams use it"
            title="One place for the plan, the work and what shipped."
          >
            <Cards>
              <Card data-element="home.pillar.plan" eyebrow="Plan" title="One roadmap, always current.">
                Every item has a team and a cycle, and moves from planned to shipped where everyone can see it.
              </Card>
              <Card data-element="home.pillar.cycles" eyebrow="Build" title="Work in weekly cycles.">
                Each cycle is planned, built and shipped in a week, and keeps its issues with it.
              </Card>
              <Card data-element="home.pillar.release" eyebrow="Ship" title="Every release on the record.">
                Each release keeps its notes and what it shipped, so anyone can see what changed and when.
              </Card>
            </Cards>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.feature.cycles"
            className="feature"
            eyebrow="Cycles"
            title="A steady rhythm, one week at a time."
            lede="Every cycle has one goal, a team that leads it and a date it shipped. Open one to see its issues."
          >
            <div className="feature-view">
              <CycleList cycles={cycles.slice(0, 4)} items={items} />
            </div>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.feature.issues"
            className="feature"
            eyebrow="Issues"
            title="Every piece of work, sized and ranked."
            lede="Each issue belongs to a cycle, with its size and its priority, so the team knows what comes first."
          >
            <div className="feature-view">
              <IssueList cycles={cycles} cycle={latest} issues={issues} limit={5} tabs={false} />
            </div>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.releases"
            className="feature"
            eyebrow="Releases"
            title="What shipped, in plain words."
            lede="The latest releases, straight from the changelog."
          >
            <div className="feature-view">
              <ReleaseList cycles={cycles} items={items} limit={3} />
            </div>
            <p className="feature-more">
              <More href="/changelog">Read the changelog</More>
            </p>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <section data-element="home.cta" className="closing">
            <h2 className="declarative closing-title">See it working.</h2>
            <p className="lede">Free during beta, with nothing to sign up for.</p>
            <ol className="actions">
              <li>
                <Link href="/app" className="button">
                  Open the app
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="button button-quiet">
                  See pricing
                </Link>
              </li>
            </ol>
          </section>
        </Reveal>
      </Scene>
    </main>
  );
}
