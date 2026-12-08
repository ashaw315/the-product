import Link from "next/link";

// The shared strip linking the new pages. It sits at the top of each of them,
// on one solid fill with plain text links and no accent color. The page the
// visitor is on is marked with aria-current.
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
    <nav
      aria-label="New pages"
      data-element={`${page}.nav`}
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "0.5rem 1.25rem",
        background: "var(--era-second)",
        color: "var(--era-ink)",
        padding: "0.75rem 1rem",
        borderRadius: 0,
        margin: "0 0 var(--space) 0",
      }}
    >
      {NEW_PAGES.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={p.href === current ? "page" : undefined}
          style={{ color: "var(--era-ink)" }}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
