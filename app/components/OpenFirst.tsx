"use client";

import Link from "next/link";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// The launch button: one press counts in the open-first collection, then the
// visitor goes on to the page. The press is sent before the page changes, so
// it is never lost to the navigation. A press that fails still goes on.
export async function pressOpenFirst(
  press: (name: string) => Promise<Tally>,
  href: string,
  go: (to: string) => void,
): Promise<void> {
  try {
    await press("open-first");
  } finally {
    go(href);
  }
}

export function OpenFirst({
  href,
  label,
  "data-element": element,
}: {
  href: string;
  label: string;
  "data-element"?: string;
}) {
  return (
    <div data-element={element}>
      <ol className="actions">
        <li>
          <Link
            href={href}
            className="button"
            data-action="main"
            onClick={(e) => {
              e.preventDefault();
              void pressOpenFirst(send, href, (to) => window.location.assign(to));
            }}
          >
            {label}
          </Link>
        </li>
      </ol>
    </div>
  );
}
