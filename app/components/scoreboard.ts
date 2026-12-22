import type { RoadmapItem } from "@/lib/spine";

// The reuse scoreboard's reading of the roadmap: this sprint's features, each
// with the existing route it builds on. A feature's plan says "builds on" a
// route; where it names none, the feature is listed on the page it lives on, so
// every row has a route.
export const BUILDS_ON = /builds on (\/[a-z0-9/-]*[a-z0-9])/;

export type Extension = { id: string; title: string; route: string; extended: boolean; live: boolean };

// A row links only to a page that exists: the page it extended, or its own
// page once the feature is built or shipped. A carried feature has no page yet.
const isLive = (it: RoadmapItem) => it.state === "built" || it.state === "shipped";

export function extensionsOf(items: RoadmapItem[]): { sprint: number | null; rows: Extension[] } {
  // The sprint under way or last shipped, and its features: those planned or
  // built in it and those it shipped, wherever they were first planned. A
  // feature set aside waits for the sprint that builds it.
  const sprint = items.reduce((max, it) => Math.max(max, it.state_sprint), 0) || null;
  const rows = items
    .filter((it) => it.state_sprint === sprint && it.state !== "carried" && it.route)
    .map((it) => {
      const named = BUILDS_ON.exec(it.description ?? "")?.[1];
      return { id: it.id, title: it.title, route: named ?? it.route!, extended: Boolean(named), live: Boolean(named) || isLive(it) };
    });
  return { sprint, rows };
}
