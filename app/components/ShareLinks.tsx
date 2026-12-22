"use client";

import { useState } from "react";
import { Row, Rows } from "@/design";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

export type SharePage = { href: string; title: string };

// The pages a founder can copy. Each one's copies are counted in the share
// collection by page, and the choices are declared with it, so this list is fixed.
export const SHARE_PAGES: SharePage[] = [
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
  { href: "/app", title: "The product" },
  { href: "/app/glance", title: "Glance" },
  { href: "/app/glossary", title: "Glossary" },
  { href: "/app/core", title: "Core" },
  { href: "/app/reuse", title: "Reuse" },
  { href: "/app/reuse/scoreboard", title: "Reuse scoreboard" },
  { href: "/app/sprints/timeline", title: "Sprint timeline" },
  { href: "/app/releases/latest", title: "Latest release" },
  { href: "/app/tests", title: "Tests" },
  { href: "/app/stages", title: "Stages" },
  { href: "/app/next", title: "Next" },
  { href: "/app/whats-new", title: "What is new" },
];

// One copy: the page's address goes to the clipboard, and the copy is counted by
// page. The count is sent even if the clipboard refuses, so a press is never lost.
export async function pressShare(
  press: (name: string, body: { choice: string }) => Promise<Tally>,
  copy: (text: string) => Promise<void>,
  origin: string,
  page: string,
): Promise<Tally> {
  try {
    await copy(`${origin}${page}`);
  } catch {
    // The copy did not reach the clipboard; the press still counts.
  }
  return press("share", { choice: page });
}

export function ShareLinks({ initial, "data-element": element }: { initial: Tally; "data-element"?: string }) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(page: string) {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const writer = (text: string) => navigator.clipboard.writeText(text);
    try {
      setTotals(await pressShare(send, writer, origin, page));
      setCopied(page);
    } catch {
      setCopied(null);
    }
  }

  return (
    <Rows data-element={element}>
      {SHARE_PAGES.map((p, i) => (
        <Row
          key={p.href}
          data-element={`share.page-${i + 1}`}
          title={p.title}
          aside={
            <span className="actions">
              <span className="mono">{totals.choices?.[p.href] ?? 0} copied</span>
              <button
                type="button"
                className="button button-quiet"
                data-action={i === 0 ? "main" : undefined}
                onClick={() => copy(p.href)}
              >
                Copy link
              </button>
            </span>
          }
        >
          {copied === p.href ? "Copied." : p.href}
        </Row>
      ))}
    </Rows>
  );
}
