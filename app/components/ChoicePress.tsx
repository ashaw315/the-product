"use client";

import { useState } from "react";
import { Figure, Figures } from "@/design";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// One press, one count. A visitor presses one of the choices; the press is
// added to the collection in the feature store, and the running totals come
// back and show beneath the choices. The first choice is the feature's main
// control, so the release can press it on the built site: it is never disabled.

export function ChoicePress({
  collection,
  choices,
  initial,
  spaced = false,
  "data-element": element,
}: {
  collection: string;
  choices: string[];
  initial: Tally;
  // Sets the totals in a section, so a section's space separates them from the choices.
  spaced?: boolean;
  "data-element"?: string;
}) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function press(choice: string) {
    setFailed(false);
    try {
      setTotals(await send(collection, { choice }));
      setPicked(choice);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div data-element={element}>
      <ol className="actions">
        {choices.map((choice, i) => (
          <li key={choice}>
            <button
              type="button"
              className={picked === choice ? "button" : "button button-quiet"}
              data-action={i === 0 ? "main" : undefined}
              aria-pressed={picked === choice}
              onClick={() => press(choice)}
            >
              {choice}
            </button>
          </li>
        ))}
      </ol>
      {spaced ? (
        <div className="section">
          <Figures>
            {choices.map((choice) => (
              <Figure key={choice} value={totals.choices?.[choice] ?? 0} label={choice} />
            ))}
          </Figures>
        </div>
      ) : (
        <Figures>
          {choices.map((choice) => (
            <Figure key={choice} value={totals.choices?.[choice] ?? 0} label={choice} />
          ))}
        </Figures>
      )}
      {failed ? (
        <p className="lede" role="alert">
          That press did not count. Try again.
        </p>
      ) : null}
    </div>
  );
}
