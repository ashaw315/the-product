import Link from "next/link";

// The return path at the foot of each new page: one link back to the homepage,
// the last element on the page, set flush to the page's column.
export function BackToStart({ page }: { page: string }) {
  return (
    <p data-element={`${page}.back`} className="back">
      <Link href="/" className="more">
        Back to the start
      </Link>
    </p>
  );
}
