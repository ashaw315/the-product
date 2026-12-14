import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/design";

export const dynamic = "force-dynamic";

// The product's own words, in alphabetical order, each in one sentence. A word
// that appears inside another definition links to its own entry, so a reader
// can always look a word up.
const TERMS: { term: string; meaning: string }[] = [
  { term: "Carried", meaning: "A piece of work planned for one sprint that moved on to a later sprint." },
  { term: "Department", meaning: "One of the teams that plan and build: Essence, Growth or Brand." },
  { term: "Era", meaning: "A run of four sprints that share one look, one voice and one set of colours." },
  { term: "Evidence", meaning: "What a sprint leaves on the record: its run, its features, its checks and its screens." },
  { term: "North star", meaning: "The one number that rises with every sprint and every feature shipped." },
  { term: "Pilot week", meaning: "An early week of the product's work, kept in the archive as it was." },
  { term: "Release", meaning: "A week's shipped work, with its notes, published on the changelog." },
  { term: "Roadmap", meaning: "Every feature the product has planned and built, listed by sprint." },
  { term: "Sprint", meaning: "One week of work, from research to release, with one goal." },
  { term: "Task", meaning: "One piece of work the product plans for a sprint, with its size and priority." },
  { term: "Update", meaning: "A change placed over an earlier decision, with the original kept beneath it." },
];

const slug = (term: string) => term.toLowerCase().replace(/\s+/g, "-");
// A term, with its plural, as a whole word.
const PATTERN = new RegExp(`\\b(${TERMS.map((t) => t.term).join("|")})s?\\b`, "gi");

// The definition, with every mention of a term in the glossary linked to it.
function linked(meaning: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of meaning.matchAll(PATTERN)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(meaning.slice(last, at));
    const hit = TERMS.find((t) => t.term.toLowerCase() === m[1].toLowerCase())!;
    parts.push(
      <Link key={at} href={`#${slug(hit.term)}`}>
        {m[0]}
      </Link>,
    );
    last = at + m[0].length;
  }
  if (last < meaning.length) parts.push(meaning.slice(last));
  return parts;
}

export default function Glossary() {
  return (
    <main className="pad app-page" data-element="glossary.page">
      <PageHeader data-element="glossary.head" eyebrow="Glossary" title="The product's own words" />
      <dl className="key-terms" data-element="glossary.terms">
        {TERMS.map((t) => (
          <div key={t.term} id={slug(t.term)} data-element={`glossary.${slug(t.term)}`}>
            <dt>{t.term}</dt>
            <dd>{linked(t.meaning)}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
