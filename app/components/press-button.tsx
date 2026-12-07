"use client";

import { useState } from "react";
import { send } from "@/lib/store-client";

// The press: the homepage's one main control. Each press adds one entry to the
// press-count collection and shows the new total, without a page reload. The
// button is never disabled on load; it is only held while a press is in flight.
export function PressButton({ initial }: { initial: number }) {
  const [total, setTotal] = useState(initial);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function press() {
    setPending(true);
    setProblem(null);
    try {
      const next = await send("press-count", {});
      setTotal(next.total);
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      data-element="home.press.control"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "calc(var(--space) * 1)" }}
    >
      <button
        type="button"
        data-action="main"
        onClick={press}
        disabled={pending}
        style={{
          font: "inherit",
          fontSize: "1rem",
          fontWeight: 400,
          padding: "0.75rem 1.25rem",
          border: 0,
          borderRadius: "var(--era-radius)",
          background: "var(--era-ink)",
          color: "var(--era-ground)",
          cursor: "pointer",
        }}
      >
        Press
      </button>
      <p
        data-element="home.press.count"
        aria-live="polite"
        style={{ margin: 0, fontSize: "1rem", fontWeight: 400, color: "var(--era-ink)" }}
      >
        {total.toLocaleString("en-US")} presses so far
      </p>
      {problem ? (
        <p role="alert" style={{ margin: 0, fontSize: "0.85rem", color: "var(--era-ink)" }}>
          {problem}
        </p>
      ) : null}
    </div>
  );
}
