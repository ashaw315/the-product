import type { RoadmapItem } from "@/lib/spine";

// The reuse scoreboard's reading of the roadmap: this sprint's features, each
// with the existing route it builds on. A feature's plan says "builds on" a
// route; where it names none, the feature is listed on the page it lives on, so
// every row has a route.
export const BUILDS_ON = /builds on (\/[a-z0-9/-]*[a-z0-9])/;

export type Extension = { id: string; title: string; route: string; extended: boolean };

export function extensionsOf(items: RoadmapItem[]): { sprint: number | null; rows: Extension[] } {
  const sprint = items.reduce((max, it) => Math.max(max, it.sprint_planned), 0) || null;
  const rows = items
    .filter((it) => it.sprint_planned === sprint && it.route)
    .map((it) => {
      const named = BUILDS_ON.exec(it.description ?? "")?.[1];
      return { id: it.id, title: it.title, route: named ?? it.route!, extended: Boolean(named) };
    });
  return { sprint, rows };
}
