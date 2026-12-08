// The words the product uses for its status, in plain words. The plain key on
// the homepage and the glossary both read this list, so a term is defined once.
export type Term = { slug: string; term: string; plain: string };

export const TERMS: Term[] = [
  { slug: "built", term: "Built", plain: "The product has shipped this, and it works on the live site." },
  { slug: "still-building", term: "Still building", plain: "Part of this has shipped, and the rest is in progress." },
  {
    slug: "deprecated",
    term: "Deprecated",
    plain: "A newer update has replaced this, and the original stays on the page as the record.",
  },
  { slug: "sprint", term: "Sprint", plain: "One week of planned and shipped work." },
  {
    slug: "update",
    term: "Update",
    plain: "A change that replaces earlier work, labelled with its sprint and the department that made it.",
  },
  { slug: "department", term: "Department", plain: "The team that made an update: Essence, Growth or Brand." },
  { slug: "reach", term: "Reach", plain: "How far a stamp travels across the pages of the product." },
  { slug: "stamp", term: "Stamp", plain: "A short label on a page that shows the status of the work beside it." },
];
