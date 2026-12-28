"use client";

import Link from "next/link";
import { useState } from "react";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// The five-step path. Each step has a Next step button; a press is counted in
// the first-five collection under its step number, and the path moves on to the
// step after it. The current step is set larger, with its button filled.

export type Step = { href: string; sentence: string };

export const STEP_CHOICES = ["Step 1", "Step 2", "Step 3", "Step 4", "Step 5"];

/** Counts one press of a step's Next step button, and gives back the totals. */
export function pressStep(step: number): Promise<Tally> {
  return send("first-five", { choice: `Step ${step}` });
}

/** The step that comes after the one pressed, staying on the last step. */
export function stepAfter(step: number): number {
  return Math.min(step + 1, STEP_CHOICES.length);
}

export function FirstFive({ steps, initial }: { steps: Step[]; initial: Tally }) {
  const [current, setCurrent] = useState(1);
  const [totals, setTotals] = useState<Tally>(initial);
  const [failed, setFailed] = useState(false);

  async function next(step: number) {
    setFailed(false);
    try {
      setTotals(await pressStep(step));
      setCurrent(stepAfter(step));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element="first-five.steps">
      {steps.map((s, i) => {
        const n = i + 1;
        const isCurrent = n === current;
        return (
          <div key={s.href} className="plane" data-element={`first-five.step-${n}`} aria-current={isCurrent ? "step" : undefined}>
            <p className="label">{`Step ${n}`}</p>
            <p className={isCurrent ? "heading" : "lede"}>
              <Link href={s.href}>{s.sentence}</Link>
            </p>
            <button
              type="button"
              className={isCurrent ? "button" : "button button-quiet"}
              data-action={n === 1 ? "main" : undefined}
              onClick={() => next(n)}
            >
              Next step
            </button>
            <span className="mono">{totals.choices?.[`Step ${n}`] ?? 0}</span>
          </div>
        );
      })}
      {failed ? (
        <p className="lede" role="alert">
          That press did not count. Try again.
        </p>
      ) : null}
    </div>
  );
}
