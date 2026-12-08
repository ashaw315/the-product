// The plan's own words, made plain for the public pages. A sprint's plan is
// written for the people who build it: it names measures by their function,
// tickets by their code, and files by their path. The record keeps every word
// as written; the pages show it in the words a visitor uses.

const MEASURES: Record<string, string> = {
  NorthStar: "North star",
  Engagement: "Engagement",
  Velocity: "Velocity",
  FeatureCount: "Feature count",
  TestsPassing: "Tests passing",
  SprintCount: "Sprint count",
  User: "User count",
};

/** A measure's plain name in place of its function: "getNorthStar()" reads "North star". */
export function plainMeasures(text: string): string {
  return text.replace(/\bget([A-Z]\w*)\(\)(:?)/g, (_m, name: string, colon: string, at: number) => {
    const label = MEASURES[name] ?? name.replace(/([a-z])([A-Z])/g, "$1 $2");
    const plain = at === 0 ? label.charAt(0).toUpperCase() + label.slice(1).toLowerCase() : `the ${label.toLowerCase()}`;
    return `${plain}${colon}`;
  });
}

/** Whether a line speaks about the code itself, by naming a file or a folder of it. */
export function citesCode(text: string): boolean {
  return /(^|[\s(])(lib|tests|app|db|ci|org|design)\/|\.(ts|tsx|mjs|json)\b/.test(text);
}

/** The lines of a list a visitor should read: in plain words, without the ones about the code. */
export function plainLines(lines: string[] | null | undefined): string[] {
  return (lines ?? []).filter((line) => !citesCode(line)).map(plainMeasures);
}

// An element's code, like "home.scaffold.building": a page's name, then one or
// more dotted words.
const PAGES = "home|guide|glossary|stamps|numbers|features|first-visit|reading-order|changelog|roadmap|press|org|status|research";
const ELEMENT = new RegExp(`\\b(?:${PAGES})(?:\\.[a-z0-9-]+)+\\b`, "g");
const ELEMENT_ASIDE = new RegExp(`\\s*\\((?:${PAGES})(?:\\.[a-z0-9-]+)+\\)`, "g");

/** A ticket's description in plain words: no element codes, roadmap codes or
 * "Lives at / builds on" bookkeeping, and the homepage by name. */
export function plainTicket(text: string | null | undefined): string {
  if (!text) return "";
  return plainMeasures(text)
    .replace(/\s*Lives at [^.;]*(?:;\s*builds on [^.]*)?\.\s*$/, "")
    .replace(ELEMENT_ASIDE, "")
    .replace(ELEMENT, (id) => `the ${id.split(".").pop()!.replace(/-/g, " ")} section`)
    .replace(/\bR-\d{4}\b/g, "earlier work")
    .replace(/ (on|to|at) \/([.,;]| )/g, " $1 the homepage$2")
    .trim();
}

const PRIORITY: Record<string, string> = { P0: "Highest priority", P1: "High priority", P2: "Standard priority" };
const SIZE: Record<string, string> = { S: "Small", M: "Medium", L: "Large" };

/** A ticket's priority and size in words: "Small · High priority". */
export function ticketSize(priority: string | null, estimate: string | null): string {
  return [estimate ? SIZE[estimate] ?? estimate : null, priority ? PRIORITY[priority] ?? priority : null]
    .filter(Boolean)
    .join(" · ");
}

/** The number at the end of a ticket's code, for ordering: "PM-2-10" is 10. */
export function ticketNumber(id: string): number {
  const n = Number(id.split("-").pop());
  return Number.isFinite(n) ? n : 0;
}
