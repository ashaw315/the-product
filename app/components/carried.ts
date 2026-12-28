import type { RoadmapItem } from "@/lib/spine";

// What carried forward means on the page: work set aside or moved to a later
// sprint, and where that work stands now.

export type CarriedStatus = "Shipped" | "Moved again" | "Waiting";

/** Where a carried item stands: shipped, moved again in a later sprint, or waiting. */
export function carriedStatus(item: RoadmapItem): CarriedStatus {
  if (item.state === "shipped") return "Shipped";
  if (item.state === "carried") return "Moved again";
  return "Waiting";
}

/** The items that moved: set aside, or planned for one sprint and worked on in a later one. */
export function carriedItems(items: RoadmapItem[]): RoadmapItem[] {
  return items
    .filter((i) => i.state === "carried" || i.state_sprint > i.sprint_planned)
    .sort((a, b) => a.sprint_planned - b.sprint_planned || a.title.localeCompare(b.title));
}
