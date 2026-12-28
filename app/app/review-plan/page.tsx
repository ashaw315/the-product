import { PageHeader } from "@/design";
import { getRuns } from "@/lib/spine";
import { tally } from "@/lib/store";
import { PlanReview } from "../../components/PlanReview";
import { safe, ticketsOf } from "../../components/record";

export const dynamic = "force-dynamic";

// Review the plan before it runs: the latest sprint's tickets, read from the
// record, beside the marks a founder can make on the plan.
export default async function ReviewPlan() {
  const runs = await safe(() => getRuns(), []);
  const latest = runs.slice().sort((a, b) => b.number - a.number)[0] ?? null;
  const [plan, initial] = await Promise.all([
    latest ? ticketsOf(latest.number) : Promise.resolve([]),
    safe(() => tally("plan-review"), { total: 0, choices: {} }),
  ]);

  return (
    <main className="pad app-page" data-element="plan-review.page">
      <PageHeader
        data-element="plan-review.head"
        eyebrow="Review"
        title="Review the plan before it runs"
        lede={latest ? `Sprint ${latest.number}, as planned. Mark it ready, or say what needs a change.` : undefined}
      />
      <PlanReview plan={plan} initial={initial} />
    </main>
  );
}
