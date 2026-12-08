import { Badge, Empty, Figure, Figures, PageHeader, Row, Rows, Section, type BadgeTone } from "@/design";
import { getRoadmapItems } from "@/lib/spine";
import { BackToStart } from "../components/BackToStart";
import { pageName, pagesOf } from "../components/shipped";

export const dynamic = "force-dynamic";

const STATE: Record<string, { label: string; tone: BadgeTone }> = {
  built: { label: "In review", tone: "live" },
  carried: { label: "Carried forward", tone: "warn" },
  planned: { label: "Planned", tone: "quiet" },
};

// The features page: every feature that has shipped, read live from the
// roadmap, with the page it lives on and the sprint it shipped in. Beneath it,
// the features still being built.
export default async function Features() {
  const items = await getRoadmapItems();
  const byPlan = [...items].sort(
    (a, b) => a.sprint_planned - b.sprint_planned || a.id.localeCompare(b.id, "en", { numeric: true }),
  );
  const shipped = byPlan.filter((it) => it.state === "shipped");
  const open = byPlan.filter((it) => it.state !== "shipped");

  return (
    <main className="pad" data-element="features.page">
      <PageHeader
        eyebrow="Features"
        title="Everything the product does."
        lede="Every feature that has shipped, and the page it lives on. Each one is on the roadmap from the day it is planned."
      />
      <Section aria-label="Features in figures">
        <Figures>
          <Figure value={shipped.length} label="Features shipped" />
          <Figure value={pagesOf(shipped).length} label="Pages with features" />
          <Figure value={open.length} label="In progress" />
        </Figures>
      </Section>
      <Section title="Shipped" lede="Newest work last, in the order it was planned.">
        {shipped.length ? (
          <Rows data-element="features.list">
            {shipped.map((f) => (
              <Row
                key={f.id}
                data-element={`features.feature.${f.id}`}
                meta={pageName(f.route)}
                title={f.title}
                href={f.route ?? undefined}
                aside={<Badge tone="done">{`Sprint ${f.state_sprint}`}</Badge>}
              />
            ))}
          </Rows>
        ) : (
          <Empty data-element="features.list" title="The first features are on their way">
            They are listed here as soon as they ship.
          </Empty>
        )}
      </Section>
      <Section data-element="features.tickets" title="In progress" lede="What is planned and being built now.">
        {open.length ? (
          <Rows>
            {open.map((t) => (
              <Row
                key={t.id}
                data-element={`features.ticket.${t.id}`}
                meta={pageName(t.route)}
                title={t.title}
                aside={<Badge tone={(STATE[t.state] ?? STATE.planned).tone}>{(STATE[t.state] ?? STATE.planned).label}</Badge>}
              >
                {`Planned for Sprint ${t.sprint_planned}.`}
              </Row>
            ))}
          </Rows>
        ) : (
          <Empty title="Nothing in progress right now">The next sprint&apos;s plan adds the next features.</Empty>
        )}
      </Section>
      <BackToStart page="features" />
    </main>
  );
}
