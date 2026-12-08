import { Badge, PageHeader, Row, Rows, Section } from "@/design";
import { getSpec } from "@/lib/spine";
import { notFound } from "next/navigation";
import Mermaid from "../../_components/Mermaid";
import { plainLines, plainText, plainTicket, ticketCount, ticketNumber, ticketSize } from "../../../components/plain";

export const dynamic = "force-dynamic";

type Prd = {
  title: string;
  vision_statement: string | null;
  problem_statement: string | null;
  proposed_solution: string | null;
  success_metrics: string[] | null;
  non_goals: string[] | null;
  diagram: string | null;
  diagram_caption: string | null;
};

type Ticket = {
  id: string;
  title: string;
  description: string | null;
  acceptance_criteria: string[] | null;
  priority: string | null;
  estimate: string | null;
  kind?: string | null;
};

// One sprint's plan: the problem, what the sprint builds, how it will be
// measured, what it leaves out, and its tickets in order.
export default async function Spec({ params }: { params: Promise<{ sprint: string }> }) {
  const { sprint } = await params;
  const n = Number(sprint);
  if (!Number.isInteger(n)) notFound();

  const spec = (await getSpec(n)) as (Record<string, unknown> & { prd: Prd; tickets: Ticket[] }) | null;
  if (!spec) notFound();

  const prd = spec.prd;
  const metrics = plainLines(prd.success_metrics);
  const nonGoals = plainLines(prd.non_goals);
  const tickets = [...(spec.tickets ?? [])].sort((a, b) => ticketNumber(a.id) - ticketNumber(b.id));

  return (
    <main className="pad">
      <PageHeader
        eyebrow={`Sprint ${n}`}
        title={prd.title}
        lede={spec.pm_name ? `Planned by ${String(spec.pm_name)}${spec.pm_title ? `, ${String(spec.pm_title)}` : ""}.` : undefined}
      />
      {prd.problem_statement ? (
        <Section title="The problem">
          <p className="prose">{plainText(prd.problem_statement)}</p>
        </Section>
      ) : null}
      {prd.proposed_solution ? (
        <Section title="What this sprint builds">
          <p className="prose">{plainText(prd.proposed_solution)}</p>
        </Section>
      ) : null}
      {metrics.length ? (
        <Section title="How it will be measured">
          <div className="stack prose">
            {metrics.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
        </Section>
      ) : null}
      {nonGoals.length ? (
        <Section title="What it leaves out">
          <div className="stack prose">
            {nonGoals.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
        </Section>
      ) : null}
      {/* The section, its heading and its caption show only once the diagram
          has drawn, so a diagram that fails never leaves an empty heading. */}
      {prd.diagram ? <Mermaid title="How it fits together" chart={prd.diagram} caption={prd.diagram_caption} /> : null}
      {tickets.length ? (
        <Section title="Tickets" lede={`${ticketCount(tickets)}, in order.`}>
          <Rows>
            {tickets.map((t) => (
              <Row
                key={t.id}
                meta={t.kind === "update" ? `Ticket ${ticketNumber(t.id)} · Update` : `Ticket ${ticketNumber(t.id)}`}
                title={t.title}
                aside={<Badge>{ticketSize(t.priority, t.estimate)}</Badge>}
              >
                {plainTicket(t.description)}
              </Row>
            ))}
          </Rows>
        </Section>
      ) : null}
    </main>
  );
}
