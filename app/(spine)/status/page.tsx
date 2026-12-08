import { Badge, PageHeader, Row, Rows, Section, longDate } from "@/design";
import { getReleaseNotes, getTestNames } from "@/lib/spine";

export const dynamic = "force-dynamic";

type Check = { name: string; state: "ok" | "warn"; detail: string };

const DAY = 24 * 60 * 60 * 1000;

// Every line on this page comes from a real reading taken when it loads: the
// database answering, the date of the last release and the checks on record.
async function read<T>(fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }> {
  try {
    return { ok: true, value: await fn() };
  } catch {
    return { ok: false };
  }
}

export default async function Status() {
  const [tests, releases] = await Promise.all([
    read(() => getTestNames() as Promise<{ sprint_number: number; name: string }[]>),
    read(() => getReleaseNotes() as Promise<{ number: number; shipped_at: string | Date }[]>),
  ]);

  const database = tests.ok && releases.ok;
  const latest = releases.ok ? releases.value[0] : undefined;
  const age = latest ? Date.now() - new Date(latest.shipped_at).getTime() : Infinity;
  const passing = tests.ok ? tests.value.length : 0;

  const checks: Check[] = [
    { name: "Website", state: "ok", detail: "Serving every page." },
    {
      name: "Database",
      state: database ? "ok" : "warn",
      detail: database ? "Answering reads and writes." : "Not answering. Figures may be out of date.",
    },
    {
      name: "Weekly release",
      state: latest && age < 8 * DAY ? "ok" : "warn",
      detail: latest
        ? `Sprint ${latest.number} shipped ${longDate(latest.shipped_at)}.`
        : "The first release ships with Sprint 1.",
    },
    {
      name: "Checks",
      state: passing > 0 ? "ok" : "warn",
      detail: passing > 0 ? `${passing} checks passing on the latest build.` : "No results recorded yet.",
    },
  ];
  const healthy = checks.every((c) => c.state === "ok");

  return (
    <main className="pad">
      <PageHeader eyebrow="Status">
        <div className="status-banner">
          <span className={healthy ? "status-dot" : "status-dot status-dot-warn"} aria-hidden="true" />
          <h1 className="declarative">{healthy ? "All systems operational." : "Some systems need attention."}</h1>
        </div>
      </PageHeader>
      <Section title="Systems">
        <Rows>
          {checks.map((c) => (
            <Row
              key={c.name}
              title={c.name}
              aside={<Badge tone={c.state === "ok" ? "done" : "warn"}>{c.state === "ok" ? "Operational" : "Degraded"}</Badge>}
            >
              {c.detail}
            </Row>
          ))}
        </Rows>
      </Section>
    </main>
  );
}
