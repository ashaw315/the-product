import { getRoadmap, getRuns, getSpec } from "@/lib/spine";

// The sprint record, read for the app's own pages. Every read is safe: with no
// database, or no record yet, a page gets an empty answer and says so, rather
// than failing.

/** Runs a read and gives its fallback if the record cannot be read. */
export async function safe<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch {
    return fallback;
  }
}

export type Ticket = {
  id: string;
  title: string;
  priority: string | null;
  estimate: string | null;
  kind: string | null;
  roadmap_id?: string | null;
};

/** The tickets a sprint planned, in ticket order. */
export async function ticketsOf(sprint: number): Promise<Ticket[]> {
  const spec = await safe(() => getSpec(sprint), null);
  return ((spec?.tickets ?? []) as Ticket[]).slice();
}

export type SprintRecord = {
  number: number;
  title: string | null;
  vision: string | null;
  department: string | null;
  shipped: boolean;
  shippedAt: string | Date | null;
};

/** Every sprint on the record, newest first: its title, its vision, who led it and whether it shipped. */
export async function sprintRecord(): Promise<SprintRecord[]> {
  const [roadmap, runs] = await Promise.all([
    safe(() => getRoadmap(), [] as { number: number; title: string | null; vision: string | null; shipped: boolean }[]),
    safe(() => getRuns(), []),
  ]);
  const runOf = new Map(runs.map((r) => [r.number, r]));
  return roadmap.map((s) => ({
    number: s.number,
    title: s.title ?? null,
    vision: s.vision ?? null,
    department: runOf.get(s.number)?.department ?? null,
    shipped: Boolean(s.shipped),
    shippedAt: runOf.get(s.number)?.shipped_at ?? null,
  }));
}

/** Where a sprint's work stands: shipped, carried (not shipped, with a later sprint begun) or planned. */
export function statusOf(sprint: SprintRecord, latest: number): "Shipped" | "Carried" | "Planned" {
  if (sprint.shipped) return "Shipped";
  return sprint.number < latest ? "Carried" : "Planned";
}
