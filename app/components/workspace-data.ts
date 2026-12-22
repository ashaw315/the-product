import { getCustomers, getOrg, getRoadmapItems, getRuns, getSpec } from "@/lib/spine";
import type { Customer, Person, RoadmapItem, Run } from "@/lib/spine";
import type { Task } from "./Workspace";

// The app's data, read from the product's own work. A reading that can't be
// taken leaves its view empty rather than failing the page.

async function read<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

/** The roadmap's items, every sprint's run, newest first, and how many people
 * work on each team. */
export async function readWorkspace(): Promise<{ items: RoadmapItem[]; runs: Run[]; teams: Record<string, number> }> {
  const [items, runs, people] = await Promise.all([
    read(() => getRoadmapItems(), [] as RoadmapItem[]),
    read(() => getRuns(), [] as Run[]),
    read(() => getOrg(), [] as Person[]),
  ]);
  const teams: Record<string, number> = {};
  for (const p of Array.isArray(people) ? people : []) if (p.department) teams[p.department] = (teams[p.department] ?? 0) + 1;
  return { items, runs, teams };
}

/** One sprint's tasks, in plan order. */
export async function readTasks(sprint: number | null): Promise<Task[]> {
  if (sprint == null) return [];
  const spec = await read(() => getSpec(sprint), null);
  return ((spec?.tickets ?? []) as Task[]).map((t) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    estimate: t.estimate,
    kind: t.kind,
  }));
}

/** Who the product is built for now: the newest era's customer, or none yet. */
export async function readCustomer(): Promise<Customer | null> {
  const customers = await read(() => getCustomers(), [] as Customer[]);
  return customers.length ? customers[customers.length - 1] : null;
}
