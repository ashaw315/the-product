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
    <div
      data-element="home.press.control"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1rem", marginTop: "1rem" }}
    >
      <p className="label" aria-live="polite" style={{ margin: 0, color: "var(--era-ink)" }}>
        {`Presses so far: ${total}`}
      </p>
      <button
        type="button"
        data-action="main"
        onClick={press}
        style={{
          background: "var(--era-second)",
          color: "var(--era-ink)",
          border: "1px solid var(--ink-12)",
          borderRadius: 0,
          padding: "0.5rem 1rem",
          font: "inherit",
          cursor: "pointer",
        }}
      >
        Press
      </button>
      {problem ? (
        <p role="alert" className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
          {problem}
        </p>
      ) : null}
    </div>
  );
}
