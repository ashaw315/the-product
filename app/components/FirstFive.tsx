"use client";

import Link from "next/link";
import { useState } from "react";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

export type Step = { title: string; sentence: string; href: string; link: string };

// One press on a step's Next step button: the step's number is counted in
// first-five, and the path moves on to the next step. If the press does not
// count, the path stays where it is and the visitor is told so.
export async function pressStep(
  press: (name: string, body: { choice: string }) => Promise<Tally>,
  step: number,
  total: number,
): Promise<number> {
  await press("first-five", { choice: String(step) });
  return Math.min(step + 1, total);
}

export function FirstFive({ steps, "data-element": element }: { steps: Step[]; "data-element"?: string }) {
  const [current, setCurrent] = useState(1);
  const [failed, setFailed] = useState(false);

  async function next(step: number) {
    setFailed(false);
    try {
      setCurrent(await pressStep(send, step, steps.length));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element={element}>
      {steps.map((s, i) => {
        const n = i + 1;
        const isCurrent = n === current;
        return (
          <div key={n} className="panel" data-element={`first-five.step-${n}`}>
            <p className="mono">{n}</p>
            <p className={isCurrent ? "heading" : "lede"}>{s.sentence}</p>
            <Link href={s.href} className="more">
              {s.link}
            </Link>
            <ol className="actions">
              <li>
                <button
                  type="button"
                  className={isCurrent ? "button" : "button button-quiet"}
                  data-action={n === 1 ? "main" : undefined}
                  onClick={() => next(n)}
                >
                  Next step
                </button>
              </li>
            </ol>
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
