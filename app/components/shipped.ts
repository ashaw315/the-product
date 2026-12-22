import { SITE_MAP } from "@/design/site-links";
import type { RoadmapItem } from "@/lib/spine";

// What shipped, in plain words. A release that has no notes yet is described
// by the features it shipped and the pages they are on, read from the roadmap.

const NAMES = new Map<string, string>([["/", "Home"]]);
for (const group of SITE_MAP) for (const link of group.links) if (!NAMES.has(link.href)) NAMES.set(link.href, link.label);

/** The plain name of a page, from its route: "/reading-order" is "Reading order". */
export function pageName(route: string | null | undefined): string {
  if (!route) return "Across the product";
  const known = NAMES.get(route);
  if (known) return known;
  const word = route.replace(/^\//, "").split("/")[0].replace(/-/g, " ");
  return word ? word.charAt(0).toUpperCase() + word.slice(1) : "Home";
}

/** The items shipped in one sprint, in the order they were planned. */
export function shippedIn(items: RoadmapItem[], sprint: number): RoadmapItem[] {
  return items
    .filter((it) => it.state === "shipped" && it.state_sprint === sprint)
    .sort((a, b) => a.sprint_planned - b.sprint_planned || a.id.localeCompare(b.id, "en", { numeric: true }));
}

/** The pages a set of items is on, each named once, in order of first appearance. */
export function pagesOf(items: RoadmapItem[]): string[] {
  return [...new Set(items.map((it) => pageName(it.route)))];
}

const list = (words: string[]) =>
  words.length <= 1 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;

/** One sentence on what a sprint shipped, or null when the roadmap records nothing for it. */
export function shippedSummary(items: RoadmapItem[], sprint: number): string | null {
  const shipped = shippedIn(items, sprint);
  if (shipped.length === 0) return null;
  const pages = pagesOf(shipped);
  const features = shipped.length === 1 ? "One feature" : `${shipped.length} features`;
  const where = pages.length === 1 ? `on ${pages[0]}` : `across ${pages.length} pages: ${list(pages)}`;
  return `${features} shipped ${where}.`;
}

export type TicketStatus = "Shipped" | "Carried" | "Planned";

/** Where one sprint's ticket stands, read from the roadmap, so every page counts it the same way.
 *  A feature is shipped when its roadmap item shipped in that sprint, and carried when it shipped
 *  later or was set aside. An update has no roadmap item; it ships with its sprint. */
export function ticketStatus(
  ticket: { title: string; kind?: string | null; roadmap_id?: string | null },
  sprint: number,
  items: RoadmapItem[],
  sprintShipped: boolean,
): TicketStatus {
  const item = itemOf(ticket, items);
  if (!item) return sprintShipped ? "Shipped" : "Planned";
  if (item.state === "shipped" && item.state_sprint === sprint) return "Shipped";
  if (item.state_sprint > sprint) return "Carried";
  if (item.state === "carried" && sprintShipped) return "Carried";
  return sprintShipped ? "Carried" : "Planned";
}

/** The roadmap item a ticket builds, by its roadmap id, or by its title where the id is missing. */
export function itemOf(
  ticket: { title: string; kind?: string | null; roadmap_id?: string | null },
  items: RoadmapItem[],
): RoadmapItem | undefined {
  if (ticket.roadmap_id) return items.find((it) => it.id === ticket.roadmap_id);
  if (ticket.kind && ticket.kind !== "feature") return undefined;
  return items.find((it) => it.title === ticket.title);
}

/** The sprint a carried feature later shipped in, if it has. */
export function shippedLater(ticket: { title: string; kind?: string | null; roadmap_id?: string | null }, sprint: number, items: RoadmapItem[]): number | null {
  const item = itemOf(ticket, items);
  return item && item.state === "shipped" && item.state_sprint > sprint ? item.state_sprint : null;
}

/** The features a sprint built: built or shipped in it, not taken back. */
export function builtIn(items: RoadmapItem[], sprint: number): RoadmapItem[] {
  return items.filter((it) => it.state_sprint === sprint && (it.state === "built" || it.state === "shipped"));
}
