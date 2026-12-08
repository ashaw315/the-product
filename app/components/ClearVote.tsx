"use client";

import { useState } from "react";
import { send } from "@/lib/store-client";
import type { Tally } from "@/lib/store";

export const VOTE_CHOICES = ["Yes", "No"] as const;

// A yes-or-no vote. Each answer is one entry in a choice collection, so the
// store keeps counts only and never a visitor's words. One answer is picked
// from the start, so the main action is never disabled on load.
export function ClearVote({
  collection,
  question,
  initial,
  element,
}: {
  collection: string;
  question: string;
  initial: Tally;
  element: string;
}) {
  const [choice, setChoice] = useState<string>(VOTE_CHOICES[0]);
  const [counts, setCounts] = useState<Record<string, number>>(() => ({
    Yes: initial.choices?.Yes ?? 0,
    No: initial.choices?.No ?? 0,
  }));
  const [problem, setProblem] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function answer() {
    try {
      const next = await send(collection, { choice });
      setCounts({ Yes: next.choices?.Yes ?? 0, No: next.choices?.No ?? 0 });
      setSent(true);
      setProblem(null);
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  return (
    <section data-element={element} aria-labelledby={`${element}-question`} style={{ margin: 0, color: "var(--era-ink)" }}>
      <h2 id={`${element}-question`} className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
        {question}
      </h2>
      <fieldset style={{ border: 0, margin: "0.75rem 0 0", padding: 0, display: "flex", flexWrap: "wrap", gap: "0.5rem 1.25rem" }}>
        <legend style={{ padding: 0, marginBottom: "0.5rem" }} className="label">
          Your answer
        </legend>
        {VOTE_CHOICES.map((c) => (
          <label key={c} style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center", color: "var(--era-ink)" }}>
            <input type="radio" name={`${element}-choice`} value={c} checked={choice === c} onChange={() => setChoice(c)} />
            {c}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        data-action="main"
        onClick={answer}
        style={{
          marginTop: "0.75rem",
          background: "var(--era-second)",
          color: "var(--era-ink)",
          border: "1px solid var(--ink-12)",
          borderRadius: 0,
          padding: "0.5rem 1rem",
          font: "inherit",
          cursor: "pointer",
        }}
      >
        Send my answer
      </button>
      <dl aria-live="polite" style={{ display: "grid", gridTemplateColumns: "max-content max-content", columnGap: "1rem", margin: "0.75rem 0 0" }}>
        <dt className="label" style={{ margin: 0, color: "var(--era-ink)" }}>Yes</dt>
        <dd style={{ margin: 0, color: "var(--era-ink)" }}>{counts.Yes}</dd>
        <dt className="label" style={{ margin: 0, color: "var(--era-ink)" }}>No</dt>
        <dd style={{ margin: 0, color: "var(--era-ink)" }}>{counts.No}</dd>
      </dl>
      {sent ? (
        <p className="label" style={{ margin: "0.25rem 0 0", color: "var(--era-ink)" }}>
          Thanks, your answer is counted.
        </p>
      ) : null}
      {problem ? (
        <p role="alert" className="label" style={{ margin: "0.25rem 0 0", color: "var(--era-ink)" }}>
          {problem}
        </p>
      ) : null}
    </section>
  );
}
