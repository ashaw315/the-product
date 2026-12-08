"use client";

import { useState } from "react";
import { send } from "@/lib/store-client";

// The press control: each press adds one entry to press-count, and the count
// shown is the total the store returns, so it always matches the record.
export function PressCounter({ initial }: { initial: number }) {
  const [total, setTotal] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);

  async function press() {
    try {
      const next = await send("press-count");
      setTotal(next.total);
      setProblem(null);
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  return (
    <div data-element="home.press.control" className="press-control">
      <p className="figure-value" aria-live="polite">
        <span className="visually-hidden">{`Presses so far: ${total}`}</span>
        <span aria-hidden="true">{total}</span>
      </p>
      <button type="button" data-action="main" onClick={press} className="button">
        Press
      </button>
      {problem ? (
        <p role="alert" className="vote-note">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
