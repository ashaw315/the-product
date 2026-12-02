// A sprint's title as the planner writes it can open with "Sprint 3:". The
// sprint's number is already set beside every title (the pull request, the
// spec page's label), so the number is taken off the front, once, here.

export function bareTitle(title) {
  return String(title ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^sprint\s*#?\s*\d+\s*[:.\-–—]\s*/i, "")
    .trim();
}
