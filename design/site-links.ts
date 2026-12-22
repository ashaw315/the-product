// The site's links: the main links in the nav bar and the full map in the
// footer. Kept apart from the nav's client component, so the layout can read
// them on the server. The app itself is reached by the nav's one button,
// "Open the app", which the layout sets beside these links.
export const NAV_LINKS = [
  { href: "/", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/changelog", label: "Changelog" },
  { href: "/org", label: "Company" },
];

export const SITE_MAP: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/", label: "Overview" },
      { href: "/app", label: "Open the app" },
      { href: "/pricing", label: "Pricing" },
      { href: "/waitlist", label: "Waiting list" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/evidence", label: "Evidence" },
      { href: "/partners", label: "Partners" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/org", label: "About" },
      { href: "/research", label: "Research" },
      { href: "/campaigns", label: "Campaigns" },
      { href: "/status", label: "Status" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];
