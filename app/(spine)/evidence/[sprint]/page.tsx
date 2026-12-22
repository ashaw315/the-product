import { notFound } from "next/navigation";
import { Badge, Empty, Figure, Figures, More, PageHeader, Row, Rows, Section, longDate } from "@/design";
import { getEvidence, type Evidence } from "@/lib/spine";
import { plainCheck } from "../../../components/plain";

export const dynamic = "force-dynamic";

const SCREENS = 12;
const CHECKS = 24;

const isPublicUrl = (u: string) => /^https?:\/\//i.test(u);

const time = (at: string | Date) =>
  new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });

async function read(n: number): Promise<Evidence | null> {
  try {
    return await getEvidence(n);
  } catch {
    return null;
  }
}

// One sprint's evidence, as the record holds it: when it was planned, built
// and shipped, what it shipped, the site as the recorder measured it, the
// screens it captured, the checks it ran and the loop's own log of the run.
export default async function SprintEvidence({ params }: { params: Promise<{ sprint: string }> }) {
  const { sprint } = await params;
  const n = Number(sprint);
  if (!Number.isInteger(n) || n < 1) notFound();
  const evidence = await read(n);
  if (!evidence) notFound();
  const { run, shipped, site, captures, checks, log } = evidence;
  const passing = checks.filter((c) => c.passing).length;
  const screens = captures.filter((c) => isPublicUrl(c.image_url));

  const lede = [
    run.lead ? `Led by ${run.lead}${run.department ? `, ${run.department}` : ""}.` : null,
    run.shipped_at ? `Shipped ${longDate(run.shipped_at)}.` : run.built_at ? `Built ${longDate(run.built_at)}.` : run.planned_at ? `Planned ${longDate(run.planned_at)}.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className="pad">
      <PageHeader eyebrow={`Evidence · Sprint ${n}`} title={run.title ?? `Sprint ${n}`} lede={lede || undefined} />

      <Section>
        <Figures>
          <Figure value={shipped.length} label="Features shipped" />
          <Figure value={checks.length ? `${passing} of ${checks.length}` : 0} label="Checks passing" />
          <Figure value={site?.routes ?? 0} label="Pages recorded" />
          <Figure value={captures.length} label="Screens captured" />
        </Figures>
      </Section>

      <Section title="What shipped">
        {shipped.length ? (
          <Rows>
            {shipped.map((f) => (
              <Row key={f.id} meta={f.id} title={f.title}>
                <span className="mono">{f.route}</span>
              </Row>
            ))}
          </Rows>
        ) : (
          <Empty title={run.shipped_at ? "No new features." : "Nothing has shipped yet."}>
            {run.shipped_at ? "This sprint shipped its update and the work carried from earlier sprints." : "The features are listed when the sprint ships."}
          </Empty>
        )}
      </Section>

      <Section title="Screens" lede={screens.length > SCREENS ? `${SCREENS} of the ${screens.length} screens recorded this sprint.` : undefined}>
        {screens.length ? (
          <div className="evidence-screens">
            {screens.slice(0, SCREENS).map((c) => (
              <figure key={c.page} className="evidence-screen">
                <a href={c.image_url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image_url} alt={`${c.page} in Sprint ${n}`} loading="lazy" />
                </a>
                <figcaption className="mono">{c.page}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <Empty title="No screens yet.">The recorder captures every page when the sprint ships.</Empty>
        )}
      </Section>

      <Section title="Checks">
        {checks.length ? (
          <Rows>
            {checks.slice(0, CHECKS).map((c, i) => (
              <Row key={`${c.name}-${i}`} title={plainCheck(c.name)} aside={<Badge tone={c.passing ? "done" : "warn"}>{c.passing ? "Passing" : "Failing"}</Badge>} />
            ))}
          </Rows>
        ) : (
          <Empty title="No checks recorded yet.">Every check the build runs is recorded when it merges.</Empty>
        )}
        {checks.length > CHECKS ? <p className="figure-note">{checks.length - CHECKS} more checks are on the record.</p> : null}
      </Section>

      <Section title="Run log">
        {log.length ? (
          <ol className="evidence-log mono">
            {log.map((l, i) => (
              <li key={i}>
                <time dateTime={new Date(l.created_at).toISOString()}>{time(l.created_at)}</time>
                <span>
                  {l.run_url && isPublicUrl(l.run_url) ? (
                    <a href={l.run_url} target="_blank" rel="noreferrer">
                      {l.line}
                    </a>
                  ) : (
                    l.line
                  )}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty title="No log lines yet.">The loop writes a line at every step of the run.</Empty>
        )}
      </Section>

      <Section>
        <More href={`/specs/${n}`}>The plan for Sprint {n}</More>
      </Section>
    </main>
  );
}
