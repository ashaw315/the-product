// This sprint's plan, in the order the tickets are planned. The features page
// lists each feature with its route and priority, and the tickets reader lists
// each ticket with its estimate.
export type PlanItem = {
  id: string;
  title: string;
  route: string;
  priority: "P0" | "P1" | "P2";
  estimate: "S" | "M" | "L";
};

export const PLAN: PlanItem[] = [
  { id: "PM-2-1", title: "Press section on home", route: "/", priority: "P0", estimate: "S" },
  { id: "PM-2-2", title: "Guide page for the press", route: "/guide", priority: "P0", estimate: "S" },
  { id: "PM-2-3", title: "Building stamp, larger and in plain words", route: "/", priority: "P0", estimate: "S" },
  { id: "PM-2-4", title: "Plain key on the homepage", route: "/", priority: "P1", estimate: "S" },
  { id: "PM-2-5", title: "Start here strip", route: "/", priority: "P1", estimate: "S" },
  { id: "PM-2-6", title: "Larger headline reach on the homepage", route: "/", priority: "P1", estimate: "S" },
  { id: "PM-2-7", title: "Glossary page", route: "/glossary", priority: "P1", estimate: "M" },
  { id: "PM-2-9", title: "Stamps legend page", route: "/stamps", priority: "P1", estimate: "M" },
  { id: "PM-2-11", title: "Reading order page", route: "/reading-order", priority: "P1", estimate: "M" },
  { id: "PM-2-13", title: "Numbers page", route: "/numbers", priority: "P1", estimate: "M" },
  { id: "PM-2-18", title: "Features list page", route: "/features", priority: "P1", estimate: "M" },
  { id: "PM-2-20", title: "First visit page", route: "/first-visit", priority: "P1", estimate: "S" },
  { id: "PM-2-23", title: "Navigation strip on the new pages", route: "/glossary", priority: "P1", estimate: "M" },
  { id: "PM-2-8", title: "Was this clear vote on the glossary", route: "/glossary", priority: "P2", estimate: "M" },
  { id: "PM-2-10", title: "Stamp reach table", route: "/stamps", priority: "P2", estimate: "S" },
  { id: "PM-2-12", title: "Where to go next section", route: "/reading-order", priority: "P2", estimate: "S" },
  { id: "PM-2-14", title: "Sprint count explained", route: "/numbers", priority: "P2", estimate: "S" },
  { id: "PM-2-15", title: "Users so far section", route: "/numbers", priority: "P2", estimate: "S" },
  { id: "PM-2-16", title: "Press highlight on the homepage", route: "/", priority: "P2", estimate: "S" },
  { id: "PM-2-17", title: "Press guide reading path", route: "/guide", priority: "P2", estimate: "S" },
  { id: "PM-2-19", title: "Tickets reader on the features page", route: "/features", priority: "P2", estimate: "S" },
  { id: "PM-2-21", title: "Was this clear vote on the first visit page", route: "/first-visit", priority: "P2", estimate: "M" },
  { id: "PM-2-22", title: "Clear answers vote on the homepage", route: "/", priority: "P2", estimate: "S" },
  { id: "PM-2-24", title: "Back to the start link on every new page", route: "/stamps", priority: "P2", estimate: "S" },
];
