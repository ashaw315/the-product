// The sprint's diagram, as it is saved with the plan.
//
// The plan comes back as JSON, and the PM sometimes escapes its line breaks
// twice, so the diagram arrives as one line with a backslash and an "n" where
// each break belongs. Mermaid reads that as a single statement and fails to
// draw. A diagram with no real line break gets its breaks back; one that
// already has them is left as written.

export function diagramSource(diagram) {
  if (typeof diagram !== "string") return null;
  const text = diagram.trim();
  if (!text) return null;
  return text.includes("\n") ? text : text.replace(/\\n/g, "\n").trim();
}
