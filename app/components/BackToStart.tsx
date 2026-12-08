import Link from "next/link";

// The return path at the foot of each new page: one link back to the homepage,
// the last element on the page, set flush to the page's column.
export function BackToStart({ page }: { page: string }) {
  return (
    <p data-element={`${page}.back`} style={{ margin: "calc(var(--space) * 1.5) 0 0", color: "var(--era-ink)" }}>
      <Link href="/" style={{ color: "var(--era-ink)" }}>
        Back to the start
      </Link>
    </p>
  );
}
