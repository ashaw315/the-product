import { Empty, PageHeader, Row, Rows } from "@/design";
import { safe, sprintRecord, type SprintRecord } from "../../../components/record";

export const dynamic = "force-dynamic";

// The history of the core: each sprint's one sentence for what it was for, read
// from the sprint record, newest first. The newest is set largest; each sprint
// is labelled in a fixed column and links to its place on the timeline.
export default async function CoreHistory() {
  const sprints = (await safe(() => sprintRecord(), [] as SprintRecord[]))
    .slice()
    .sort((a, b) => b.number - a.number);

  return (
    <main className="pad app-page" data-element="core.history.page">
      <PageHeader data-element="core.history.head" eyebrow="Core history" title="What each sprint was for" />
      {sprints.length ? (
        <Rows data-element="core.history.list">
          {sprints.map((s, i) => (
            <Row
              key={s.number}
              data-element={`core.history.sprint-${s.number}`}
              meta={`Sprint ${s.number}`}
              href="/app/sprints/timeline"
              title={<span className={i === 0 ? "declarative" : "heading"}>{s.vision ?? s.title ?? `Sprint ${s.number}`}</span>}
            />
          ))}
        </Rows>
      ) : (
        <Empty data-element="core.history.list" title="No sprint is on record yet." />
      )}
    </main>
  );
}
