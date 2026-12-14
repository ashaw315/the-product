import { Badge, Empty, Figure, Figures, PageHeader, Row, Rows, Section, type BadgeTone } from "@/design";
import { getRoadmap, getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { pageName, shippedSummary } from "../../components/shipped";

export const dynamic = "force-dynamic";

type Initiative = { number: number; title: string; vision: string; shipped: boolean };

const STATE: Record<string, { label: string; tone: BadgeTone }> = {
  shipped: { label: "Shipped", tone: "done" },
  built: { label: "In review", tone: "live" },
  carried: { label: "Carried forward", tone: "warn" },
  planned: { label: "Planned", tone: "quiet" },
};

const stateOf = (item: RoadmapItem) => STATE[item.state] ?? STATE.planned;
// Only a built or shipped feature has a page to open; a planned or carried one
// is listed without a link.
const live = (item: RoadmapItem) => item.state === "built" || item.state === "shipped";

export default async function Roadmap() {
  const [initiatives, items] = await Promise.all([
    (getRoadmap() as Promise<Initiative[]>).catch(() => [] as Initiative[]),
    getRoadmapItems(),
  ]);
  const shipped = items.filter((it) => it.state === "shipped").length;
  const open = items.length - shipped;
  const sprints = [...new Set(items.map((it) => it.sprint_planned))].sort((a, b) => b - a);

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Roadmap"
        title="What we're building, and what's shipped."
        lede="Every item stays on the roadmap from the day it is planned. Nothing is taken off; what ships is marked shipped."
      />
      <Section aria-label="Where the roadmap stands">
        <Figures>
          <Figure value={items.length} label="On the roadmap" />
          <Figure value={shipped} label="Shipped" />
          <Figure value={open} label="In progress" />
          <Figure value={initiatives.length} label="Initiatives" note="One a sprint" />
        </Figures>
      </Section>
      {initiatives.length ? (
        <Section title="Initiatives" lede="Each sprint opens with one initiative. Once it ships, what it shipped is listed with it.">
          <Rows>
            {initiatives.map((it) => (
              <Row
                key={it.number}
                meta={`Sprint ${it.number}`}
                title={it.title}
                href={`/specs/${it.number}`}
                aside={<Badge tone={it.shipped ? "done" : "live"}>{it.shipped ? "Shipped" : "In progress"}</Badge>}
              >
                {it.shipped ? shippedSummary(items, it.number) : "Being built this week."}
              </Row>
            ))}
          </Rows>
        </Section>
      ) : null}
      {items.length === 0 ? (
        <Section title="Features">
          <Empty title="The first items are being planned">They arrive with the next sprint&apos;s plan.</Empty>
        </Section>
      ) : (
        sprints.map((n) => (
          <Section key={n} title={`Planned in Sprint ${n}`}>
            <Rows>
              {items
                .filter((it) => it.sprint_planned === n)
                .map((it) => (
                  <Row
                    key={it.id}
                    meta={pageName(it.route)}
                    title={it.title}
                    href={live(it) ? (it.route ?? undefined) : undefined}
                    aside={<Badge tone={stateOf(it).tone}>{stateOf(it).label}</Badge>}
                  >
                    {[it.department, it.state === "shipped" ? `Shipped in Sprint ${it.state_sprint}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </Row>
                ))}
            </Rows>
          </Section>
        ))
      )}
    </main>
  );
}
