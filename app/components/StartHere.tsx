import Link from "next/link";

// The start here strip: the one next step for a new visitor. The main link is a
// solid chip in the ink color, which passes 7:1 on the ground. The other links
// sit beside it as plain text.
export function StartHere() {
  return (
    <section
      data-element="home.start"
      aria-labelledby="home-start-heading"
      style={{
        margin: 0,
        padding: "calc(var(--space) * 1.25) 0",
        borderRadius: 0,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "1rem 1.5rem",
        color: "var(--era-ink)",
      }}
    >
      <h2 id="home-start-heading" className="label" style={{ margin: 0, color: "var(--era-ink)" }}>
        Start here
      </h2>
      <Link
        href="/reading-order"
        data-action="start"
        style={{
          background: "var(--era-ink)",
          color: "var(--era-ground)",
          padding: "0.5rem 1rem",
          borderRadius: 0,
          textDecoration: "none",
        }}
      >
        Read the reading order
      </Link>
      <Link href="/glossary" style={{ color: "var(--era-ink)" }}>
        Open the glossary
      </Link>
      <Link href="/first-visit" style={{ color: "var(--era-ink)" }}>
        What the product is
      </Link>
    </section>
  );
}
