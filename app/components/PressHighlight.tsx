import Link from "next/link";

// The press highlight: a solid band on the first screen that brings the press
// section forward. It links to the section by its anchor on the homepage.
export function PressHighlight() {
  return (
    <section
      data-element="home.press.highlight"
      aria-label="The press"
      style={{
        margin: 0,
        padding: "calc(var(--space) * 1.25) 1rem",
        borderRadius: 0,
        background: "var(--era-second)",
        color: "var(--era-ink)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "0.75rem 1.5rem",
      }}
    >
      <p className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
        Press to count, and see what a press adds.
      </p>
      <Link href="#press" style={{ color: "var(--era-ink)" }}>
        Go to the press
      </Link>
    </section>
  );
}
