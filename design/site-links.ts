// The site's links: the main links in the nav bar and the full map in the
// footer. Kept apart from the nav's client component, so the layout can read
// them on the server.
export const NAV_LINKS = [
  { href: "/features", label: "Features" },
  { href: "/numbers", label: "Numbers" },
  { href: "/changelog", label: "Changelog" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/research", label: "Research" },
  { href: "/org", label: "Company" },
  { href: "/status", label: "Status" },
];

export const SITE_MAP: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/", label: "Overview" },
      { href: "/features", label: "Features" },
      { href: "/numbers", label: "Numbers" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
    ],
  },
  {
    title: "Get started",
    links: [
      { href: "/first-visit", label: "First visit" },
      { href: "/reading-order", label: "Reading order" },
      { href: "/guide", label: "Guide" },
      { href: "/glossary", label: "Glossary" },
      { href: "/stamps", label: "Stamps" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/org", label: "Company" },
      { href: "/research", label: "Research" },
      { href: "/status", label: "Status" },
    ],
  },
];
