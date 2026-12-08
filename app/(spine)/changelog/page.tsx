import { Badge, Empty, PageHeader, Row, Rows, Section, longDate } from "@/design";
import { getReleaseNotes } from "@/lib/spine";

export const dynamic = "force-dynamic";

type Release = {
  number: number;
  title: string | null;
  vision: string | null;
  department: string | null;
  shipped_at: string | Date;
  release_notes: string | null;
};

export default async function Changelog() {
  const notes = await (getReleaseNotes() as Promise<Release[]>).catch(() => [] as Release[]);
  const [latest, ...earlier] = notes;

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Changelog"
        title="Every release, every week."
        lede="Each sprint ships a release. Here is what each one changed, newest first."
      />
      {!latest ? (
        <Section>
          <Empty title="No releases yet">The first release ships with Sprint 1.</Empty>
        </Section>
      ) : (
        <>
          <Section eyebrow={`Latest · Sprint ${latest.number}`} title={latest.title ?? `Sprint ${latest.number}`}>
            <div className="release">
              <p className="lede" style={{ maxWidth: "52ch" }}>
                {latest.release_notes ?? latest.vision}
              </p>
              <div className="rows">
                <div className="row" style={{ gridTemplateColumns: "1fr auto" }}>
                  <p className="label">Released</p>
                  <p className="mono">{longDate(latest.shipped_at)}</p>
                </div>
                {latest.department ? (
                  <div className="row" style={{ gridTemplateColumns: "1fr auto" }}>
                    <p className="label">Led by</p>
                    <p>{latest.department}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </Section>
          {earlier.length ? (
            <Section title="Earlier releases">
              <Rows>
                {earlier.map((n) => (
                  <Row
                    key={n.number}
                    meta={longDate(n.shipped_at)}
                    title={n.title ?? `Sprint ${n.number}`}
                    aside={<Badge tone="done">{`Sprint ${n.number}`}</Badge>}
                  >
                    {n.release_notes ?? n.vision}
                  </Row>
                ))}
              </Rows>
            </Section>
          ) : null}
        </>
      )}
    </main>
  );
}
