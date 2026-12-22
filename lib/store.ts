import { createHash } from "node:crypto";
import declared from "@/app/collections.json";
import { sql } from "./db";

// The feature store. A feature that needs shared data declares a collection in
// app/collections.json and calls record() and tally() here, or posts to
// /api/store/<name> from the browser. Entries are structured values only:
//   count   the fact of the entry (a press, a vote, a visit)
//   choice  one of the collection's choices
//   number  a number between the collection's min and max
// Entries are never changed or removed. Each collection has a cap, and each
// visitor may add 30 entries in ten minutes.

export type Collection = {
  kind: "count" | "choice" | "number";
  label?: string;
  choices?: string[];
  min?: number;
  max?: number;
  cap?: number;
};

export type Entry = { choice?: string; value?: number };

export type Tally = { total: number; choices?: Record<string, number>; mean?: number | null };

export type RecordResult =
  | { ok: true; tally: Tally }
  | { ok: false; status: 400 | 404 | 409 | 429; reason: string };

const NAME = /^[a-z][a-z0-9-]{1,47}$/;
const COLLECTIONS = (declared as { collections: Record<string, Collection> }).collections;

export function collection(name: string): Collection | null {
  if (!NAME.test(name) || !Object.hasOwn(COLLECTIONS, name)) return null;
  return COLLECTIONS[name];
}

// Checks a collection's declaration. Returns the problem, or null.
export function declarationProblem(name: string, c: Collection): string | null {
  if (!NAME.test(name)) return `${name}: names are lowercase letters, digits and hyphens`;
  if (c.cap !== undefined && !(Number.isInteger(c.cap) && c.cap >= 1 && c.cap <= 20000)) return `${name}: cap is 1 to 20000`;
  if (c.kind === "count") return c.choices || c.min !== undefined || c.max !== undefined ? `${name}: a count has no values` : null;
  if (c.kind === "choice") {
    const ok = Array.isArray(c.choices) && c.choices.length >= 1 && c.choices.length <= 24;
    if (!ok || new Set(c.choices).size !== c.choices!.length) return `${name}: a choice lists 1 to 24 different choices`;
    return c.choices!.every((x) => typeof x === "string" && x.length >= 1 && x.length <= 40) ? null : `${name}: each choice is 1 to 40 characters`;
  }
  if (c.kind === "number") {
    return typeof c.min === "number" && typeof c.max === "number" && c.min < c.max ? null : `${name}: a number needs min below max`;
  }
  return `${name}: kind is count, choice or number`;
}

// The entry, reduced to what its collection allows, or null if it doesn't fit.
export function entryFor(c: Collection, body: unknown): Entry | null {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const keys = Object.keys(b);
  if (c.kind === "count") return keys.length === 0 ? {} : null;
  if (c.kind === "choice") {
    return keys.length === 1 && typeof b.choice === "string" && c.choices!.includes(b.choice) ? { choice: b.choice } : null;
  }
  const v = b.value;
  return keys.length === 1 && typeof v === "number" && Number.isFinite(v) && v >= c.min! && v <= c.max! ? { value: v } : null;
}

// A salted hash of the visitor's address and the day, so the rate limit can
// count entries without keeping the address.
export function visitorKey(address: string, day = new Date().toISOString().slice(0, 10)): string {
  const salt = process.env.STORE_SALT ?? "the-product";
  return createHash("sha256").update(`${salt}:${day}:${address}`).digest("hex").slice(0, 16);
}

async function register(name: string, c: Collection) {
  await sql`
    insert into store.collections (name, kind, choices, min_value, max_value, cap)
    values (${name}, ${c.kind}, ${c.choices ?? null}, ${c.min ?? null}, ${c.max ?? null}, ${c.cap ?? 5000})
    on conflict (name) do nothing
  `;
}

// Counts visitors' entries only. The loop's own presses before a merge, kept
// as source "record", and test entries are on the record but never counted as
// people.
export async function tally(name: string): Promise<Tally> {
  const c = collection(name);
  if (!c) throw new Error(`No collection named ${name} in app/collections.json`);
  const rows = (await sql`
    select choice, count(*)::int as n, avg(value)::float as mean
      from store.entries where collection = ${name} and source = 'visitor'
     group by choice
  `) as { choice: string | null; n: number; mean: number | null }[];
  const total = rows.reduce((sum, r) => sum + r.n, 0);
  if (c.kind === "choice") {
    const choices = Object.fromEntries(c.choices!.map((x) => [x, 0]));
    for (const r of rows) if (r.choice) choices[r.choice] = r.n;
    return { total, choices };
  }
  if (c.kind === "number") return { total, mean: rows[0]?.mean ?? null };
  return { total };
}

// Adds one entry. source is "record" when the loop presses a feature before a
// merge, so the record's own presses are kept apart from visitors'.
export async function record(
  name: string,
  body: unknown,
  { visitor = null, source = "visitor" }: { visitor?: string | null; source?: "visitor" | "record" | "test" } = {},
): Promise<RecordResult> {
  const c = collection(name);
  if (!c) return { ok: false, status: 404, reason: "no such collection" };
  const entry = entryFor(c, body);
  if (!entry) return { ok: false, status: 400, reason: "that value doesn't fit this collection" };
  await register(name, c);
  try {
    await sql`
      insert into store.entries (collection, choice, value, source, visitor)
      values (${name}, ${entry.choice ?? null}, ${entry.value ?? null}, ${source}, ${source === "visitor" ? visitor : null})
    `;
  } catch (error) {
    const hint = (error as { hint?: string }).hint;
    const message = (error as Error).message ?? "";
    if (hint === "rate" || /too many entries/.test(message)) return { ok: false, status: 429, reason: "too many entries; try again soon" };
    if (hint === "full" || /is full/.test(message)) return { ok: false, status: 409, reason: "this collection is full" };
    throw error;
  }
  return { ok: true, tally: await tally(name) };
}
