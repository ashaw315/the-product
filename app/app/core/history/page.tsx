import Link from "next/link";
import { Empty, PageHeader, Row, Rows } from "@/design";
import { sprintRecord } from "../../../components/record";

export const dynamic = "force-dynamic";

// The core of every week: each sprint's one sentence, newest first, read from
// the sprint record. The newest is set large; each links to its sprint on the
// timeline.
export default async function CoreHistory() {
  const sprints = (await sprintRecord())
    .slice()
    .sort((a, b) => b.number - a.number)
    .map((s) => ({ ...s, core: s.vision ?? s.title ?? "No core is on record for this sprint." }));
  const [first, ...older] = sprints;

  return (
    <main className="pad app-page" data-element="core-history.page">
      <PageHeader
        data-element="core-history.head"
        eyebrow="Core history"
        title="The core of every week"
        lede="One sentence per sprint, newest first. Each one links to its sprint on the timeline."
      />
      {first ? (
        <div className="plane" data-element="core-history.latest">
          <p className="label">{`Sprint ${first.number}`}</p>
          <p className="hero">
            <Link href={`/app/sprints/timeline#sprint-${first.number}`}>{first.core}</Link>
          </p>
        </div>
      ) : (
        <Empty data-element="core-history.empty" title="No sprint is on record yet." />
      )}
      {older.length ? (
        <Rows data-element="core-history.list">
          {older.map((s) => (
            <Row
              key={s.number}
              data-element={`core-history.sprint-${s.number}`}
              meta={`Sprint ${s.number}`}
              title={s.core}
              href={`/app/sprints/timeline#sprint-${s.number}`}
            />
          ))}
        </Rows>
      ) : null}
    </main>
  );
}
