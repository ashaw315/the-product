// The plan's own words, made plain for the public pages. A sprint's plan is
// written for the people who build it: it names measures by their function,
// tickets by their code, and files by their path. The record keeps every word
// as written; the pages show it in the words a visitor uses.

import { pageName } from "./shipped";
import { updateWords } from "./updates";

const MEASURES: Record<string, string> = {
  NorthStar: "North star",
  Engagement: "Engagement",
  Velocity: "Velocity",
  FeatureCount: "Feature count",
  TestsPassing: "Tests passing",
  SprintCount: "Sprint count",
  User: "User count",
};

/** A measure's plain name in place of its function: "getNorthStar()" or
 * "getNorthStar" reads "North star". */
export function plainMeasures(text: string): string {
  return text.replace(/\bget([A-Z]\w*)(?:\(\))?(:?)/g, (_m, name: string, colon: string, at: number) => {
    const label = MEASURES[name] ?? name.replace(/([a-z])([A-Z])/g, "$1 $2");
    const plain = at === 0 ? label.charAt(0).toUpperCase() + label.slice(1).toLowerCase() : `the ${label.toLowerCase()}`;
    return `${plain}${colon}`;
  });
}

/** Whether a line speaks about the code itself, by naming a file or a folder of it. */
export function citesCode(text: string): boolean {
  return /(^|[\s(])(lib|tests|app|db|ci|org|design)\/|\.(ts|tsx|mjs|json)\b/.test(text);
}

// A page's address, like "/reading-order": a slash, then lowercase words. Not
// part of a word or a fraction ("and/or", "1/2").
const ROUTE = "(?<![\\w/])\\/([a-z][a-z0-9-]*)";

/** Pages by name in place of their addresses, and the plan's own bookkeeping
 * words in a visitor's: "A vote on /glossary" reads "A vote on the Glossary
 * page"; "landing on /" reads "landing on the homepage". */
export function plainRoutes(text: string): string {
  const name = (slug: string) => pageName(`/${slug}`);
  return text
    .replace(/\b(on|to|at|from) \/(?=$|[\s.,;:)])/g, "$1 the homepage")
    .replace(new RegExp(`\\b([Aa]) new page at ${ROUTE}`, "g"), (_m, a: string, slug: string) => `${a} new ${name(slug)} page`)
    .replace(new RegExp(`\\b(on|to|at|from) ${ROUTE}`, "g"), (_m, w: string, slug: string) => `${w} the ${name(slug)} page`)
    .replace(new RegExp(ROUTE, "g"), (_m, slug: string) => name(slug))
    .replace(/\bthe feature store\b/g, "the product's own record")
    .replace(/\broutes\b/g, "pages")
    .replace(/\broute\b/g, "page");
}

/** The lines of a list a visitor should read: in plain words, without the ones about the code. */
export function plainLines(lines: string[] | null | undefined): string[] {
  return (lines ?? []).filter((line) => !citesCode(line)).map((line) => plainRoutes(plainMeasures(line)));
}

/** A paragraph of the plan in plain words: measures and pages by name, no
 * roadmap codes, and quotes as a reader sees them rather than escaped. */
export function plainText(text: string): string {
  return plainRoutes(plainMeasures(text.replace(/\\"/g, '"').replace(/\bR-\d{4}\s+(?=[A-Z])/g, "")));
}

// A sentence about how the work was checked or merged, which is the builders'
// business, not a reader's.
const BOOKKEEPING = /\b(fallback|design checks?|composition checks? (?:ran|passed)|retr(?:y|ies)|re-?runs?)\b/i;

/** Release notes in plain words, without sentences on how the work was checked or merged. */
export function plainNotes(text: string): string {
  const sentences = plainText(text).match(/[^.!?]+[.!?]+["”’]?|[^.!?]+$/g) ?? [text];
  return sentences
    .map((s) => s.trim())
    .filter((s) => s && !BOOKKEEPING.test(s))
    .join(" ");
}

/** A recorded check in plain words: no ticket codes, and a page by its
 * address rather than its file. "the parts rule app/app/answers/page.tsx is
 * built from the shared parts (PM-2-1)" reads "/app/answers is built from the
 * shared parts". */
export function plainCheck(name: string): string {
  return name
    .replace(/\s*\(PM-\d+-\d+\)/g, "")
    .replace(/^the parts rule\s+/i, "")
    .replace(/\bapp\/page\.tsx\b/g, "The homepage")
    .replace(/\bapp\/(?:\([a-z-]+\)\/)?((?:[a-z0-9\[\]-]+\/)*?)page\.tsx\b/g, (_m, dir: string) => `/${dir.replace(/\/$/, "")}`)
    .trim();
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
  const update = plainUpdate(text);
  if (update) return update;
  const kept = plainMeasures(text)
    .replace(/\s*Lives at [^.;]*(?:;\s*builds on [^.]*)?\.\s*$/, "")
    .replace(ELEMENT_ASIDE, "")
    .replace(ELEMENT, (id) => `the ${id.split(".").pop()!.replace(/-/g, " ")} section`)
    .replace(/\bR-\d{4}\b/g, "earlier work");
  return plainRoutes(kept).trim();
}

/** An update ticket as a reader would say it: whose update, to what, and the
 * words it places. "Growth's update to Who it is for on the homepage. It reads:
 * "Built for founders building alone."" */
function plainUpdate(text: string): string | null {
  const words = updateWords(text);
  if (!words) return null;
  const over = text.match(/^Place (.+?)'s update over (.+?)(?:\s*\([^)]*\))? on (\/\S*?)\.\s/);
  const rewrite = text.match(/^Rewrite (.+?)(?:\s*\([^)]*\))? on (\/\S*?) in place with (.+?)'s update\./);
  const [pen, label, route] = over ? [over[1], over[2], over[3]] : rewrite ? [rewrite[3], rewrite[1], rewrite[2]] : [null, null, null];
  if (!pen) return `It reads: "${words}"`;
  return `${pen}'s update to ${label} ${plainRoutes(`on ${route}`)}. It reads: "${words}"`;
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

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number, one: string, many: string) => `${n <= 10 ? NUMBERS[n] : n} ${n === 1 ? one : many}`;

/** A sprint's tickets counted the way the roadmap counts them: features, and
 * the update that sprint placed. "23 features and one update". */
export function ticketCount(tickets: { kind?: string | null }[]): string {
  const updates = tickets.filter((t) => t.kind === "update").length;
  const features = tickets.length - updates;
  if (!updates) return count(features, "feature", "features").replace(/^./, (c) => c.toUpperCase());
  const text = `${count(features, "feature", "features")} and ${count(updates, "update", "updates")}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
