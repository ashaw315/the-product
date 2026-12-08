// The roadmap: every feature the product has ever planned.
//
// Items are never edited. What happens to an item is an event: planned,
// built, shipped, carried or reversed. Each plan reads the roadmap first.
// Unbuilt items carry forward ahead of new ones; the plan then adds at least
// one more new feature than the sprint before; and every new feature names the
// feature or page it builds on.

// Routes the planning job and the build never change.
export const SPINE_ROUTES = ["/archive", "/changelog", "/eras", "/evolution", "/org", "/press", "/pricing", "/privacy", "/research", "/roadmap", "/specs", "/status", "/terms"];

// The record pages stay protected and recorded, but they are kept off the nav,
// so the planners are never told about them and no feature links to them.
export const RECORD_ROUTES = ["/archive", "/eras", "/evolution"];
export const PUBLIC_SPINE_ROUTES = SPINE_ROUTES.filter((r) => !RECORD_ROUTES.includes(r));

const ROUTE = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/;

export const formatId = (n) => `R-${String(n).padStart(4, "0")}`;

export function isSpineRoute(route) {
  return [...SPINE_ROUTES, "/api"].some((r) => route === r || route.startsWith(`${r}/`));
}

// items: roadmap_items rows; events: roadmap_events rows.
// Returns the items with `built` (true once built or shipped) and `carried`
// (the number of sprints it has been carried). Events come in order: a
// "carried" after "built" means the build was taken back before it merged
// (the composition fallback), so the item is open again.
export function isBuilt(mine) {
  let built = false;
  for (const e of mine) {
    if (e.event === "shipped") return true;
    if (e.event === "built") built = true;
    if (e.event === "carried") built = false;
  }
  return built;
}

export function withStatus(items, events) {
  return items.map((item) => {
    const mine = events.filter((e) => e.item_id === item.id);
    return {
      ...item,
      built: isBuilt(mine),
      shipped: mine.some((e) => e.event === "shipped"),
      carried: mine.filter((e) => e.event === "carried").length,
    };
  });
}

// New features a sprint's plan must hold. The product launched almost empty,
// so Sprint 2 is the build-out: the bulk of the product in one sprint, to give
// every later sprint something to build on and push against. After it, each
// sprint plans a steady number, on top of what it carries. (Sprint 1 planned
// one more than Sprint 0's none. After the pilot, Sprint 0 holds everything the
// pilot built, so Sprint 1 plans the steady number.)
export const BUILD_OUT_SPRINT = 2;
export const BUILD_OUT_FEATURES = 20;
export const STEADY_FEATURES = 8;

export function requiredNewFeatures(items, sprintNumber, { pilot = 0 } = {}) {
  if (sprintNumber === BUILD_OUT_SPRINT) return BUILD_OUT_FEATURES;
  if (sprintNumber > BUILD_OUT_SPRINT || pilot) return STEADY_FEATURES;
  return items.filter((i) => i.sprint_planned === sprintNumber - 1).length + 1;
}

// The roadmap as the plan reads it. Unbuilt items and items from the last
// two sprints come in full; older items as id and title only, so the
// planning call stays small as the roadmap grows.
export function roadmapForPlan(items, sprintNumber) {
  const recent = (i) => !i.built || i.sprint_planned >= sprintNumber - 2;
  return {
    open: items
      .filter((i) => !i.built)
      .map(({ id, title, description, route, builds_on, sprint_planned, department }) => ({
        id, title, description, route, builds_on, sprint_planned, department,
      })),
    recent: items
      .filter((i) => i.built && recent(i))
      .map(({ id, title, route, builds_on, sprint_planned }) => ({ id, title, route, builds_on, sprint_planned })),
    earlier: items.filter((i) => !recent(i)).map(({ id, title }) => ({ id, title })),
  };
}

// Every route the product has: the homepage, the spine, and each route an
// item has been planned on.
export function knownRoutes(items) {
  return [...new Set(["/", "/app", ...PUBLIC_SPINE_ROUTES, ...items.map((i) => i.route)])];
}

// features: the new features a plan proposes, in order, as
// { title, route, builds_on, ... }.
// Returns a list of problems; empty when the features are acceptable.
export function checkFeatures(features, { required, items }) {
  const problems = [];
  if (features.length < required) {
    problems.push(`The plan has ${features.length} new features; this sprint needs at least ${required}.`);
  }
  const ids = new Set(items.map((i) => i.id));
  const routes = new Set(knownRoutes(items));
  const titles = new Set(items.map((i) => i.title.toLowerCase()));

  features.forEach((f, index) => {
    const label = `Feature ${index + 1} ("${f.title}")`;
    if (!ROUTE.test(f.route)) problems.push(`${label}: "${f.route}" is not a valid route: use a fixed path of lowercase words, hyphens and slashes, with no parameters such as [id].`);
    else if (isSpineRoute(f.route)) problems.push(`${label}: ${f.route} is a documentation page and cannot hold a feature.`);
    if (titles.has(f.title.toLowerCase())) problems.push(`${label}: the roadmap already has a feature with this title.`);
    titles.add(f.title.toLowerCase());

    const earlier = features.slice(0, index).map((e) => e.route);
    if (!ids.has(f.builds_on) && !routes.has(f.builds_on) && !earlier.includes(f.builds_on)) {
      problems.push(`${label}: builds_on "${f.builds_on}" is neither a roadmap item nor an existing page.`);
    }
  });
  return problems;
}
