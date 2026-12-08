import Link from "next/link";
import { SITE_MAP } from "@/design/site-links";

// The Get started pages, linked from each of them as one quiet segmented
// control above the page head. The pages are the footer's Get started group,
// so the two never disagree. The page the visitor is on is marked with
// aria-current.
export const NEW_PAGES: { href: string; label: string }[] =
  SITE_MAP.find((group) => group.title === "Get started")?.links ?? [];

export function NewPagesNav({ current, page }: { current: string; page: string }) {
  return (
    <nav aria-label="Get started" data-element={`${page}.nav`} className="subnav">
      {NEW_PAGES.map((p) => (
        <Link key={p.href} href={p.href} aria-current={p.href === current ? "page" : undefined}>
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
