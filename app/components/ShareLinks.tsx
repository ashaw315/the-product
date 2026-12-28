"use client";

import { useState } from "react";
import { RECORDED_PAGES, type AppPage } from "./app-pages";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// Copy the address of a page so a founder can show it to someone else. The
// copy stays on the device: the browser's clipboard, then one count of the
// page in the share collection. No outside service is called.

export type Clipboard = { writeText(text: string): Promise<void> };

/** Copies a page's path to the clipboard, then counts the copy. */
export async function copyPath(page: AppPage, clipboard: Clipboard | undefined, sendFn: typeof send = send): Promise<Tally> {
  if (!clipboard) throw new Error("no clipboard");
  await clipboard.writeText(page.href);
  return sendFn("share", { choice: page.slug });
}

/** How many times a page has been copied, from the totals. */
export function copiesOf(totals: Tally, slug: string): number {
  return totals.choices?.[slug] ?? 0;
}

export function ShareLinks({ initial, pages = RECORDED_PAGES }: { initial: Tally; pages?: AppPage[] }) {
  const [totals, setTotals] = useState<Tally>(initial);
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function copy(page: AppPage) {
    setFailed(false);
    try {
      const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard;
      setTotals(await copyPath(page, clipboard));
      setCopied(page.slug);
    } catch {
      setCopied(null);
      setFailed(true);
    }
  }

  return (
    <div data-element="share.pages">
      {pages.map((page, i) => (
        <div key={page.slug} className="plane" data-element={`share.page-${page.slug}`}>
          <p className="heading">{page.title}</p>
          <p className="mono">{page.href}</p>
          <ol className="actions">
            <li>
              <button
                type="button"
                className="button"
                data-action={i === 0 ? "main" : undefined}
                onClick={() => copy(page)}
              >
                {copied === page.slug ? <strong>Link copied</strong> : "Copy link"}
              </button>
            </li>
          </ol>
          <p className="label">{`${copiesOf(totals, page.slug)} ${copiesOf(totals, page.slug) === 1 ? "copy" : "copies"}`}</p>
        </div>
      ))}
      {failed ? (
        <p className="lede" role="alert">
          The link did not copy. Select the address and copy it by hand.
        </p>
      ) : null}
    </div>
  );
}
