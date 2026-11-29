"use client";

import type { Tally } from "./store";

// For a feature's browser code: adds one entry to a collection and returns the
// new tally, or throws with the store's reason.
export async function send(name: string, body: { choice?: string; value?: number } = {}): Promise<Tally> {
  const res = await fetch(`/api/store/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as Tally;
}

export async function read(name: string): Promise<Tally> {
  const res = await fetch(`/api/store/${encodeURIComponent(name)}`, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
  return data as Tally;
}
