"use client";

import { useState } from "react";
import { RECORDED_PAGES, type AppPage } from "./app-pages";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// Was this page clear? A yes or no for each recorded page. A press is counted in
// the clear collection as one choice, the page's slug and the answer, never as
// words. The totals come back with each press and show on the page.

export type Answer = "Yes" | "No";

/** The choice a press of this answer on this page is counted as. */
export function choiceFor(slug: string, answer: Answer): string {
  return `${slug}:${answer}`;
}

/** Counts one answer on one page, and gives back the new totals. */
export function pressAnswer(slug: string, answer: Answer, sendFn: typeof send = send): Promise<Tally> {
  return sendFn("clear", { choice: choiceFor(slug, answer) });
}

/** The Yes and No counts for one page, from the totals. */
export function countsOf(totals: Tally, slug: string): Record<Answer, number> {
  return {
    Yes: totals.choices?.[choiceFor(slug, "Yes")] ?? 0,
    No: totals.choices?.[choiceFor(slug, "No")] ?? 0,
  };
}

export function ClearPages({ initial, pages = RECORDED_PAGES }: { initial: Tally; pages?: AppPage[] }) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [picked, setPicked] = useState<Record<string, Answer>>({});
  const [failed, setFailed] = useState(false);

  async function answer(slug: string, a: Answer) {
    setFailed(false);
    try {
      setTotals(await pressAnswer(slug, a));
      setPicked((p) => ({ ...p, [slug]: a }));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element="clear.pages">
      {pages.map((page, i) => {
        const counts = countsOf(totals, page.slug);
        return (
          <div key={page.slug} className="plane" data-element={`clear.page-${page.slug}`}>
            <p className="heading">{page.title}</p>
            <ol className="actions">
              {(["Yes", "No"] as Answer[]).map((a) => (
                <li key={a}>
                  <button
                    type="button"
                    className={picked[page.slug] === a ? "button" : "button button-quiet"}
                    data-action={i === 0 && a === "Yes" ? "main" : undefined}
                    aria-pressed={picked[page.slug] === a}
                    onClick={() => answer(page.slug, a)}
                  >
                    {a}
                  </button>
                </li>
              ))}
            </ol>
            <p className="figure-value">{`Yes ${counts.Yes} · No ${counts.No}`}</p>
          </div>
        );
      })}
      {failed ? (
        <p className="lede" role="alert">
          That answer did not count. Try again.
        </p>
      ) : null}
    </div>
  );
}
