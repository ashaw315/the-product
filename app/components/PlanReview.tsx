"use client";

import { useState } from "react";
import { Row, Rows, Empty } from "@/design";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";
import type { Ticket } from "./record";

// Review the plan before it runs: a founder marks the plan ready, or says what
// needs a change from a fixed list of reasons. Each mark is counted in the
// plan-review collection; the totals on the page are the stored counts.

export const READY = "Ready";
export const REASONS = ["Scope too big", "Wrong priority", "Unclear ticket", "Missing test"];

/** The choice a mark is counted as: Ready, or Needs change with its reason. */
export function markChoice(reason: string | null): string {
  return reason === null ? READY : `Needs change: ${reason}`;
}

/** Counts one mark, and gives back the new totals. */
export function markPlan(reason: string | null, sendFn: typeof send = send): Promise<Tally> {
  return sendFn("plan-review", { choice: markChoice(reason) });
}

/** The ready count, the needs-change count, and each reason's count, from the totals. */
export function reviewCounts(totals: Tally) {
  const reasons = REASONS.map((reason) => ({ reason, count: totals.choices?.[markChoice(reason)] ?? 0 }));
  return {
    ready: totals.choices?.[READY] ?? 0,
    needsChange: reasons.reduce((sum, r) => sum + r.count, 0),
    reasons,
  };
}

export function PlanReview({ plan, initial }: { plan: Ticket[]; initial: Tally }) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [failed, setFailed] = useState(false);
  const counts = reviewCounts(totals);

  async function mark(reason: string | null) {
    setFailed(false);
    try {
      setTotals(await markPlan(reason));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="cards">
      <div data-element="plan-review.plan">
        {plan.length ? (
          <Rows>
            {plan.map((t) => (
              <Row key={t.id} data-element={`plan-review.task-${t.id}`} meta={t.priority ?? undefined} title={t.title} aside={t.estimate ?? undefined}>
                {t.id}
              </Row>
            ))}
          </Rows>
        ) : (
          <Empty data-element="plan-review.empty" title="No plan is on record yet." />
        )}
      </div>
      <div data-element="plan-review.marks">
        <div className="plane" data-element="plan-review.ready">
          <button type="button" className="button" data-action="main" onClick={() => mark(null)}>
            Ready
          </button>
          <p className="figure-value">{counts.ready}</p>
        </div>
        <div className="plane" data-element="plan-review.needs-change">
          <p className="label">Needs a change</p>
          <p className="figure-value">{counts.needsChange}</p>
          <ol className="actions">
            {counts.reasons.map((r) => (
              <li key={r.reason}>
                <button type="button" className="button button-quiet" onClick={() => mark(r.reason)}>
                  {`${r.reason} (${r.count})`}
                </button>
              </li>
            ))}
          </ol>
        </div>
        {failed ? (
          <p className="lede" role="alert">
            That mark did not count. Try again.
          </p>
        ) : null}
      </div>
    </div>
  );
}
