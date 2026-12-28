"use client";

import { useState } from "react";
import declared from "@/app/collections.json";
import type { Tally } from "@/lib/store";
import { send } from "@/lib/store-client";

// Approve the release: one press counts an approval in the release-approval
// collection. The count never passes the collection's cap; once it is reached,
// the page says so plainly.

export const APPROVAL_CAP: number =
  (declared as { collections: Record<string, { cap?: number }> }).collections["release-approval"]?.cap ?? 5000;

/** Adds one approval, and gives back the new totals. */
export function approve(sendFn: typeof send = send): Promise<Tally> {
  return sendFn("release-approval", {});
}

/** The approval count, in plain words. */
export function approvalsSentence(total: number, cap = APPROVAL_CAP): string {
  if (total >= cap) return `This release has reached its limit of ${cap} approvals.`;
  return `${total} ${total === 1 ? "approval" : "approvals"} so far.`;
}

export function ApproveRelease({ initial, cap = APPROVAL_CAP }: { initial: Tally; cap?: number }) {
  const [total, setTotal] = useState(initial.total);
  const [failed, setFailed] = useState(false);

  async function press() {
    setFailed(false);
    try {
      setTotal((await approve()).total);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="cards" data-element="approve.action">
      <div className="plane" data-element="approve.count">
        <p className="figure-value">{total}</p>
        <p className="label">{approvalsSentence(total, cap)}</p>
      </div>
      <div>
        <button type="button" className="button" data-action="main" onClick={press}>
          Approve
        </button>
        {failed ? (
          <p className="lede" role="alert">
            That approval did not count. Try again.
          </p>
        ) : null}
      </div>
    </div>
  );
}
