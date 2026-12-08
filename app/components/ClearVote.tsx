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
    <section data-element={element} aria-labelledby={`${element}-question`} className="vote">
      <h2 id={`${element}-question`} className="vote-question">
        {question}
      </h2>
      <div className="vote-controls">
        <fieldset className="choices">
          <legend className="visually-hidden">Your answer</legend>
          {VOTE_CHOICES.map((c) => (
            <label key={c}>
              <input type="radio" name={`${element}-choice`} value={c} checked={choice === c} onChange={() => setChoice(c)} />
              {c}
            </label>
          ))}
        </fieldset>
        <button type="button" data-action="main" onClick={answer} className="button">
          Send my answer
        </button>
      </div>
      <dl aria-live="polite" className="tally">
        <div>
          <dt>Yes</dt>
          <dd>{counts.Yes}</dd>
        </div>
        <div>
          <dt>No</dt>
          <dd>{counts.No}</dd>
        </div>
      </dl>
      {sent ? <p className="vote-note">Thanks, your answer is counted.</p> : null}
      {problem ? (
        <p role="alert" className="vote-note">
          {problem}
        </p>
      ) : null}
    </section>
  );
}
