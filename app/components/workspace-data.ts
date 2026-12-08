import { getReleaseNotes, getRoadmapItems, getSpec, getSprintList } from "@/lib/spine";
import type { RoadmapItem } from "@/lib/spine";
import type { Cycle, Issue } from "./Workspace";

// The workspace's data, read from the company's own plans. A reading that
// can't be taken leaves its view empty rather than failing the page.

async function read<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

type SprintRow = { number: number; title: string | null };
type ReleaseRow = {
  number: number;
  title: string | null;
  department: string | null;
  shipped_at: string | Date;
  release_notes: string | null;
};

/** The roadmap's items and every cycle, newest first. */
export async function readWorkspace(): Promise<{ items: RoadmapItem[]; cycles: Cycle[] }> {
  const [items, sprints, releases] = await Promise.all([
    read(() => getRoadmapItems(), [] as RoadmapItem[]),
    read(() => getSprintList() as Promise<SprintRow[]>, [] as SprintRow[]),
    read(() => getReleaseNotes() as Promise<ReleaseRow[]>, [] as ReleaseRow[]),
  ]);
  const shipped = new Map(releases.map((r) => [r.number, r]));
  const numbers = [...new Set([...sprints.map((s) => s.number), ...releases.map((r) => r.number)])].sort((a, b) => b - a);
  const cycles = numbers.map((n) => {
    const s = sprints.find((x) => x.number === n);
    const r = shipped.get(n);
    return {
      number: n,
      title: r?.title ?? s?.title ?? null,
      department: r?.department ?? null,
      shipped_at: r?.shipped_at ?? null,
      release_notes: r?.release_notes ?? null,
    };
  });
  return { items, cycles };
}

/** One cycle's issues, in plan order. */
export async function readIssues(cycle: number | null): Promise<Issue[]> {
  if (cycle == null) return [];
  const spec = await read(() => getSpec(cycle), null);
  return ((spec?.tickets ?? []) as Issue[]).map((t) => ({
    id: t.id,
    title: t.title,
    priority: t.priority,
    estimate: t.estimate,
    kind: t.kind,
  }));
}
