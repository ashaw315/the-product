import { Badge, Empty, PageHeader, Row, Rows, Section, longDate } from "@/design";
import { getReleaseNotes, getRoadmapItems } from "@/lib/spine";
import { pageName, shippedIn, shippedSummary } from "../../components/shipped";

export const dynamic = "force-dynamic";

type Release = {
  number: number;
  title: string | null;
  vision: string | null;
  department: string | null;
  shipped_at: string | Date;
  release_notes: string | null;
};

// The changelog: every release, newest first. A release's notes are written
// with the next sprint's plan; until they are, the release is described by
// what it shipped, read from the roadmap.
export default async function Changelog() {
  const [notes, items] = await Promise.all([
    (getReleaseNotes() as Promise<Release[]>).catch(() => [] as Release[]),
    getRoadmapItems(),
  ]);
  const [latest, ...earlier] = notes;
  const about = (r: Release) => r.release_notes ?? shippedSummary(items, r.number);
  const shipped = latest ? shippedIn(items, latest.number) : [];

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
          <Section
            eyebrow={`Latest · Sprint ${latest.number}`}
            title={latest.title ?? `Sprint ${latest.number}`}
            lede={about(latest) ?? "Its notes are written with the next sprint's plan."}
          >
            <Rows>
              <Row meta="Released" title={longDate(latest.shipped_at)} />
              {latest.department ? <Row meta="Led by" title={latest.department} /> : null}
            </Rows>
          </Section>
          {shipped.length ? (
            <Section title="What shipped" lede="Every feature in this release, and the page it lives on.">
              <Rows>
                {shipped.map((it) => (
                  <Row key={it.id} meta={pageName(it.route)} title={it.title} href={it.route ?? undefined} />
                ))}
              </Rows>
            </Section>
          ) : null}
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
                    {about(n)}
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
