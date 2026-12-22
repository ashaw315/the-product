import Link from "next/link";
import { getSprintCount } from "@/lib/product-metrics";
import { Card, Cards, Deprecated, Layer, Line, More, Reversal, Reveal, Scene, Section, eraForSprint } from "@/design";
import { ReleaseList, RunView, SprintList, TaskList, ViewHead, Workspace } from "./components/Workspace";
import { readTasks, readWorkspace } from "./components/workspace-data";
import { getCampaigns } from "@/lib/spine";

export const dynamic = "force-dynamic";

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

// The category Brand has named for the product this era (its era's, else the
// latest before it), as it leads the hero; none before the first campaign.
async function category(era: number): Promise<string | null> {
  try {
    const named = (await getCampaigns()).filter((c) => c.era <= era).at(-1)?.category;
    return named ? named.charAt(0).toUpperCase() + named.slice(1) : null;
  } catch {
    return null;
  }
}

// The homepage: what the product is, who it is for, the product at work, and
// one way in. The hero holds the line, what the product is and the button that
// opens the app; this week's run follows in its window, live. Then who it is
// for, how it works, a stage at a time, its sprints and tasks, the latest
// releases, and the way in once more.
export default async function Home() {
  const [sprint, { items, runs }] = await Promise.all([currentSprint(), readWorkspace()]);
  const era = eraForSprint(sprint);
  const run = runs[0] ?? null;
  const [tasks, named] = await Promise.all([readTasks(run?.number ?? null), category(era.n)]);

  return (
    <main className="pad home">
      <Scene className="hero home-hero">
        <Layer depth={0.2}>
          {/* The category Brand names each era leads the hero, above the line. */}
          <p data-element="home.eyebrow" className="eyebrow">
            {named ? `${named} · Open beta` : "Open beta · Free to use"}
          </p>
          {/* The headline is the line itself, in the current ink. */}
          <h1 data-element="home.headline" className="declarative home-headline">
            <div data-element="home.line">
              <Line era={era} />
            </div>
          </h1>
          {/* The update from Sprint 1 sits over the original line, and the original stays beneath it as the record. */}
          <div className="section">
            <div className="home-lede-record">
              <Reversal sprint={1} department="Essence">
                <p data-element="home.lede.update" className="heading">
                  An autonomous product team for founders building alone. It plans, builds and ships every week, and shows every decision.
                </p>
              </Reversal>
              <div className="section">
                <Deprecated era={eraForSprint(1)} sprint={1} />
              </div>
              <p data-element="home.lede" className="lede home-lede">
                An autonomous product team, for founders building alone. It researches, plans, builds and ships software every week, on its own.
              </p>
            </div>
          </div>
          {/* Sprint 2's update sits over the first screen, directly above the way in, in large type. */}
          <div data-element="home.customer.update" className="section">
            <Reversal sprint={2} department="Growth">
              <p className="declarative home-customer-update">
                Built for <span className="eyebrow">founders building alone</span>. The product is the team you do not have to hire: every week it researches, plans, builds and ships, and it shows you every decision.
              </p>
            </Reversal>
          </div>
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
          {/* The app itself, live, in its window: this week's run. */}
          <figure data-element="home.preview" className="window">
            <div className="window-bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>The product · This week</span>
            </div>
            <Workspace view="week" items={items}>
              <ViewHead title={run ? `Sprint ${run.number}` : "This week"} meta={run?.title ?? undefined} />
              <RunView run={run} items={items} />
            </Workspace>
            <figcaption className="window-caption">
              This week&apos;s run, live. Its first project is its own product.
            </figcaption>
          </figure>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.customer"
            eyebrow="Who it's for"
            title="For founders building alone."
            lede="You started a company on your own. People already use what you built. Every week you spend building the rest is a week you are not selling it."
          >
            {/* The original stays beneath the update, marked as the earlier decision. */}
            <Deprecated era={eraForSprint(2)} sprint={2} />
            <Cards>
              <Card eyebrow="You have" title="Something that works.">
                A product with real users, and a list of what they need next that only grows.
              </Card>
              <Card eyebrow="You don't have" title="A team to build it.">
                Hiring takes months and money you would rather spend on the company. Building it yourself takes the weeks.
              </Card>
              <Card eyebrow="Now you do" title="A team that ships weekly.">
                The product plans on Sunday evening and ships by the end of the week, and every decision it makes is written down for you to read.
              </Card>
            </Cards>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.pillars"
            eyebrow="How it works"
            title="A whole product team, every week."
          >
            <Cards>
              <Card data-element="home.pillar.research" eyebrow="Research" title="It listens first.">
                Each week starts with what its users said and what they used, read in full before anything is planned.
              </Card>
              <Card data-element="home.pillar.plan" eyebrow="Plan" title="It decides what to build.">
                It chooses the week&apos;s goal, writes every task with its size and priority, and records why.
              </Card>
              <Card data-element="home.pillar.ship" eyebrow="Build and ship" title="It ships every week.">
                It builds the tasks, checks every page and releases with notes, without being asked.
              </Card>
            </Cards>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.feature.sprints"
            className="feature"
            eyebrow="Sprints"
            title="A release every week, on its own."
            lede="Every sprint has one goal, a team that leads it and a date it shipped. Open one to see its tasks."
          >
            <div className="feature-view">
              <SprintList runs={runs.slice(0, 4)} items={items} />
            </div>
          </Section>
        </Reveal>
      </Scene>
      <Scene>
        <Reveal>
          <Section
            data-element="home.feature.tasks"
            className="feature"
            eyebrow="Tasks"
            title="Every piece of work, written down."
            lede="Each task it plans has a size and a priority, so anyone can see what it chose to do first."
          >
            <div className="feature-view">
              <TaskList runs={runs} sprint={run?.number ?? null} tasks={tasks} limit={5} tabs={false} />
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
              <ReleaseList runs={runs} items={items} limit={3} />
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
            <h2 className="declarative closing-title">Watch it work.</h2>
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
