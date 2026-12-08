import Link from "next/link";

// The shared strip linking the get-started pages. It sits at the top of each of
// them as one quiet segmented control on a solid fill, with no accent color.
// The page the visitor is on is marked with aria-current.
export const NEW_PAGES = [
  { href: "/glossary", label: "Glossary" },
  { href: "/stamps", label: "Stamps" },
  { href: "/reading-order", label: "Reading order" },
  { href: "/numbers", label: "Numbers" },
  { href: "/features", label: "Features" },
  { href: "/first-visit", label: "First visit" },
];

export function NewPagesNav({ current, page }: { current: string; page: string }) {
  return (
    <nav aria-label="New pages" data-element={`${page}.nav`} className="subnav">
      {NEW_PAGES.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={p.href === current ? "page" : undefined}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
