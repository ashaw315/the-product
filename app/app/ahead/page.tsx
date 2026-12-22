import { Badge, Card, Cards, Empty, More, PageHeader, Row, Rows } from "@/design";
import { getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// What is ahead and what is built: the planned items on one side, the built
// ones on the other, grouped as not yet built, built recently and earlier. Only
// work under way or done in the latest sprint is marked as this sprint's; an
// item set aside waits for a later plan.
const label = (state: string) => state.charAt(0).toUpperCase() + state.slice(1);

function listOf(items: RoadmapItem[], latest: number) {
  return items.map((it) => (
    <Row
      key={it.id}
      data-element={`ahead.${it.id}`}
      title={it.title}
      aside={it.state_sprint === latest && it.state !== "carried" ? <Badge tone="live">This sprint</Badge> : undefined}
    >
      {label(it.state)}
    </Row>
  ));
}

export default async function Ahead() {
  const items = await safe(() => getRoadmapItems(), [] as RoadmapItem[]);
  const latest = items.reduce((max, it) => Math.max(max, it.state_sprint), 0);

  const notBuilt = items.filter((it) => it.state === "planned" || it.state === "carried");
  const built = items.filter((it) => it.state === "built" || it.state === "shipped");
  const recent = built.filter((it) => it.state_sprint >= latest - 1);
  const earlier = built.filter((it) => it.state_sprint < latest - 1);

  return (
    <main className="pad app-page" data-element="ahead.page">
      <PageHeader data-element="ahead.head" eyebrow="Roadmap" title="What is ahead, and what is built" />
      <Cards data-element="ahead.columns">
        <Card data-element="ahead.planned" eyebrow="Ahead" title="Not yet built">
          {notBuilt.length ? <Rows>{listOf(notBuilt, latest)}</Rows> : <Empty title="Nothing planned." />}
        </Card>
        <Card data-element="ahead.built" eyebrow="Built" title="Built recently and earlier">
          <div data-element="ahead.recent">
            <p className="label">Built recently</p>
            {recent.length ? <Rows>{listOf(recent, latest)}</Rows> : <Empty title="Nothing built recently." />}
          </div>
          <div data-element="ahead.earlier">
            <p className="label">Earlier</p>
            {earlier.length ? <Rows>{listOf(earlier, latest)}</Rows> : <Empty title="Nothing built earlier." />}
          </div>
        </Card>
      </Cards>
      <p data-element="ahead.more">
        <More href="/roadmap">See the full roadmap</More>
      </p>
    </main>
  );
}
