import { Badge, Empty, PageHeader, Reversal, Row, Rows, Section, longDate } from "@/design";
import type { Department } from "@/design";
import { getReleaseNotes, getRoadmapItems, getUpdates } from "@/lib/spine";
import type { Update } from "@/lib/spine";
import { pageName, shippedIn, shippedSummary } from "../../components/shipped";
import { updateWords as wordsOf } from "../../components/updates";
import { plainNotes } from "../../components/plain";

export const dynamic = "force-dynamic";

type Release = {
  number: number;
  title: string | null;
  vision: string | null;
  department: string | null;
  shipped_at: string | Date;
  release_notes: string | null;
};

// The words an update placed, from its ticket, without its instructions.
const updateWords = (u: Update) => wordsOf(u.description);

// The changelog: every release, newest first. A release's notes are written
// with the next sprint's plan; until they are, the release is described by
// what it shipped, read from the roadmap.
export default async function Changelog() {
  const [notes, items, updates] = await Promise.all([
    (getReleaseNotes() as Promise<Release[]>).catch(() => [] as Release[]),
    getRoadmapItems(),
    getUpdates(),
  ]);
  const [latest, ...earlier] = notes;
  const about = (r: Release) => (r.release_notes ? plainNotes(r.release_notes) : shippedSummary(items, r.number));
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
      {updates.length ? (
        <Section
          data-element="changelog.updates"
          title="Changes to earlier work"
          lede="Each release can place an update over something already built. The update is kept here with the release that placed it."
        >
          <Rows>
            {updates.map((u) => (
              <Row key={`${u.sprint_number}-${u.element_id}`} meta={`Sprint ${u.sprint_number}`} title={u.title ?? "An update"}>
                {updateWords(u) ? (
                  <Reversal sprint={u.sprint_number} department={u.department as Department}>
                    <p>{updateWords(u)}</p>
                  </Reversal>
                ) : null}
              </Row>
            ))}
          </Rows>
        </Section>
      ) : null}
    </main>
  );
}
