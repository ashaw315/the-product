"use client";

import { useState } from "react";
import type { Tally } from "@/lib/store";
import { send as sendPress } from "@/lib/store-client";

// The launch button: one press counts in the open-first collection, then the
// visitor goes on to the newest work. The press settles before the visitor
// moves, so the count is kept even on a slow connection.

export type SendPress = (name: string, body?: { choice?: string; value?: number }) => Promise<Tally>;

/** Adds one press to open-first and gives back the new totals. */
export function pressOpen(send: SendPress): Promise<Tally> {
  return send("open-first", {});
}

/** The count, in plain words. */
export function pressesSentence(total: number): string {
  return `${total} ${total === 1 ? "press" : "presses"} so far.`;
}

export function OpenFirst({
  href,
  label,
  initial,
  "data-element": element,
}: {
  href: string;
  label: string;
  initial: Tally;
  "data-element"?: string;
}) {
  const [total, setTotal] = useState(initial.total);

  function open(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    pressOpen(sendPress)
      .then((t) => setTotal(t.total))
      .catch(() => undefined)
      .finally(() => {
        window.location.assign(href);
      });
  }

  return (
    <div data-element={element}>
      <a className="button" href={href} data-action="main" onClick={open}>
        {label}
      </a>
      <p className="label">{pressesSentence(total)}</p>
    </div>
  );
}
