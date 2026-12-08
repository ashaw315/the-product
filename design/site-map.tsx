"use client";

// The site's one menu: the main links in the nav bar, and the full map in the
// footer. Every page the product has is reachable from here. The current page
// is marked with aria-current.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "./site-links";

function current(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="nav-links">
      {NAV_LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={current(pathname, l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </div>
  );
}
