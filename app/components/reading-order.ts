// The pages in the order a new visitor should read them, each with one plain
// sentence. The reading order page and the next-page links both read this list.
export type ReadingStep = { href: string; label: string; sentence: string };

export const READING_ORDER: ReadingStep[] = [
  { href: "/", label: "Home", sentence: "The line, the status of the work, and what is still being built." },
  { href: "/glossary", label: "Glossary", sentence: "Every word the product uses for its status, in plain words." },
  { href: "/stamps", label: "Stamps", sentence: "Each stamp on the homepage, what it means, and how far it reaches." },
  { href: "/numbers", label: "Numbers", sentence: "Measures of the product itself, from the north star to the tests passing." },
  { href: "/roadmap", label: "Roadmap", sentence: "What the product plans to build next." },
  { href: "/changelog", label: "Changelog", sentence: "Every release, in the order it shipped." },
  { href: "/press", label: "Press", sentence: "The company releases, newest first." },
];
