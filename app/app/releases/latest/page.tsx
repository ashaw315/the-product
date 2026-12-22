import { Empty, More, PageHeader, Row, Rows } from "@/design";
import { getReleaseNotes, getRoadmapItems, type RoadmapItem } from "@/lib/spine";
import { shippedIn } from "../../../components/shipped";
import { safe } from "../../../components/record";
import { plainNotes } from "../../../components/plain";

export const dynamic = "force-dynamic";

// The latest release: its notes in full, what it shipped, and the evidence the
// sprint left on the record. Before any release, it says the first is coming.
export default async function LatestRelease() {
  const [releases, items] = await Promise.all([
    safe(() => getReleaseNotes(), [] as { number: number; title: string | null; vision: string | null; release_notes: string | null }[]),
    safe(() => getRoadmapItems(), [] as RoadmapItem[]),
  ]);
  const latest = releases[0] ?? null;

  if (!latest) {
    return (
      <main className="pad app-page" data-element="release.page">
        <PageHeader data-element="release.head" eyebrow="Latest release" title="The first release is coming." />
      </main>
    );
  }

  const shipped = shippedIn(items, latest.number);

  return (
    <main className="pad app-page" data-element="release.page">
      <PageHeader
        data-element="release.head"
        eyebrow={`Release ${latest.number}`}
        title={latest.title ?? `Sprint ${latest.number}`}
      />
      <div data-element="release.notes" className="prose">
        <p className="lede">{latest.release_notes ? plainNotes(latest.release_notes) : latest.vision ?? "The notes for this release are on the way."}</p>
      </div>
      <div className="plane" data-element="release.shipped">
        {shipped.length ? (
          <Rows>
            {shipped.map((it) => (
              <Row key={it.id} title={it.title} />
            ))}
          </Rows>
        ) : (
          <Empty title="Nothing shipped in this release." />
        )}
      </div>
      <p data-element="release.evidence">
        <More href={`/evidence/${latest.number}`}>See the evidence for this release</More>
      </p>
    </main>
  );
}
