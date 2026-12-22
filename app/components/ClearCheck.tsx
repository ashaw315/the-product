"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Cards } from "@/design";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

export type ClearPage = { href: string; title: string };
export type Answer = "Yes" | "No";

// The pages a visitor can answer on. Each one's Yes and No are declared in the
// clear collection, which holds at most 24 choices, so this list is fixed.
export const CLEAR_PAGES: ClearPage[] = [
  { href: "/app/answers", title: "Plain answers" },
  { href: "/app/start", title: "Start here" },
  { href: "/app/first-five", title: "First five minutes" },
  { href: "/app/open-first", title: "Open first" },
  { href: "/app/newest", title: "Newest work" },
  { href: "/app/pressed", title: "Most pressed" },
  { href: "/app/feedback", title: "Feedback" },
  { href: "/app/decisions", title: "Decisions" },
  { href: "/app/numbers", title: "Numbers" },
  { href: "/app/updates", title: "Updates" },
  { href: "/app/deprecated", title: "Deprecated" },
  { href: "/app/cuts", title: "What we cut" },
];

// One press on a page's Yes or No: counted in the clear collection as a count
// by page and answer, never as text. Returns the store's running totals.
export async function pressClear(
  press: (name: string, body: { choice: string }) => Promise<Tally>,
  page: string,
  answer: Answer,
): Promise<Tally> {
  return press("clear", { choice: `${page}:${answer}` });
}

export function ClearCheck({
  pages,
  initial,
  "data-element": element,
}: {
  pages: ClearPage[];
  initial: Tally;
  "data-element"?: string;
}) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [failed, setFailed] = useState(false);

  async function press(page: string, answer: Answer) {
    setFailed(false);
    try {
      setTotals(await pressClear(send, page, answer));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element={element}>
      <Cards>
        {pages.map((p, i) => {
          const yes = totals.choices?.[`${p.href}:Yes`] ?? 0;
          const no = totals.choices?.[`${p.href}:No`] ?? 0;
          return (
            <Card
              key={p.href}
              data-element={`clear.page-${i + 1}`}
              eyebrow={<Link href={p.href}>{p.title}</Link>}
              title={`Yes ${yes} · No ${no}`}
              foot={
                <ol className="actions">
                  <li>
                    <button
                      type="button"
                      className="button button-quiet"
                      data-action={i === 0 ? "main" : undefined}
                      onClick={() => press(p.href, "Yes")}
                    >
                      Yes
                    </button>
                  </li>
                  <li>
                    <button type="button" className="button button-quiet" onClick={() => press(p.href, "No")}>
                      No
                    </button>
                  </li>
                </ol>
              }
            />
          );
        })}
      </Cards>
      {failed ? (
        <p className="lede" role="alert">
          That press did not count. Try again.
        </p>
      ) : null}
    </div>
  );
}
