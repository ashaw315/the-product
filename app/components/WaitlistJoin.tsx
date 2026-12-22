"use client";

import { useEffect, useState } from "react";
import { Figure, Figures } from "@/design";
import { send } from "@/lib/store-client";

// The waiting list's one control. A founder presses Join and gets a place in
// line: the count of visitors on the list once theirs is added. Nothing is
// asked and nothing is kept but the count; the place is remembered only in
// this browser, so a return visit shows it again instead of joining twice.

const KEY = "the-product:waitlist-place";

export function WaitlistJoin({ waiting, "data-element": element }: { waiting: number; "data-element"?: string }) {
  const [place, setPlace] = useState<number | null>(null);
  const [total, setTotal] = useState(waiting);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const kept = Number(window.localStorage.getItem(KEY));
    if (Number.isInteger(kept) && kept > 0) setPlace(kept);
  }, []);

  async function join() {
    setFailed(false);
    try {
      const tally = await send("waitlist");
      const mine = Math.max(tally.total, 1);
      setTotal(tally.total);
      setPlace(mine);
      window.localStorage.setItem(KEY, String(mine));
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element={element}>
      {place ? (
        <Figures>
          <Figure value={`No. ${place}`} label="Your place in line" note="Places open in order. Each one is announced on the changelog." />
        </Figures>
      ) : (
        <ol className="actions">
          <li>
            <button type="button" className="button" data-action="main" onClick={join}>
              Join the waiting list
            </button>
          </li>
        </ol>
      )}
      {!place && total > 0 ? (
        <p className="figure-note waitlist-count">{total === 1 ? "One founder is waiting." : `${total} founders are waiting.`}</p>
      ) : null}
      {failed ? (
        <p className="lede" role="alert">
          That did not go through. Try again.
        </p>
      ) : null}
    </div>
  );
}
