// What the company's people read before they plan: the founding set, the
// record and the latest documents on the intranet, as one text. Plans,
// reviews and the role model's nominations read it.
//
// Nothing here may stop a plan: readIntranet() returns null when anything
// fails, and the plan goes on without it, as it did before the intranet.

import { foundingSet } from "./founding.mjs";
import { readRecord, recordPages } from "./record.mjs";

export const DIGEST_WORDS = 9000;
export const KIND_NAMES = {
  panel: "panel feedback",
  research: "research note",
  study: "study",
  memo: "sprint memo",
  goals: "era goals",
  retro: "era retrospective",
};

const words = (text) => String(text ?? "").split(/\s+/).filter(Boolean).length;

// Every document a planner may read: not flagged, oldest first.
export async function readDocs(db) {
  return db.query(
    `select id, sprint_number, kind, department, author, title, body, status
       from intranet_docs where status <> 'flagged' order by sprint_number, id`,
  );
}

export async function readIntranet(db, { log = () => {} } = {}) {
  try {
    const [record, docs] = await Promise.all([readRecord(db), readDocs(db).catch(() => [])]);
    return { founding: foundingSet(), pages: recordPages(record), docs };
  } catch (error) {
    log(`The intranet was not read (${error.message}); the plan goes on without it.`);
    return null;
  }
}

const label = (d) => `Sprint ${d.sprint_number}, ${KIND_NAMES[d.kind] ?? d.kind} by ${d.author}`;
const full = (d) => `### ${d.title}\n(${label(d)})\n\n${d.body.trim()}`;

// The documents worth reading in full: everything from the latest sprint that
// has documents, the latest era goals and the latest retrospective. The rest
// are listed by title. When the whole is over the limit, full documents fall
// back to their titles, oldest first.
export function digestText(intranet, { limit = DIGEST_WORDS } = {}) {
  if (!intranet) return "";
  const { founding = [], pages = [], docs = [] } = intranet;
  const latestSprint = Math.max(0, ...docs.map((d) => d.sprint_number));
  const lastOf = (kind) => docs.filter((d) => d.kind === kind).at(-1);
  const featured = new Set(
    [...docs.filter((d) => d.sprint_number === latestSprint), lastOf("goals"), lastOf("retro")].filter(Boolean).map((d) => d.id),
  );

  const head = [
    "# The company's intranet",
    "",
    "The company's own documents: the founding set, the record as it stands at the start of this sprint, and what our people have written. Read it before you write. Numbers come only from the record below or from this message.",
    "",
    "## The founding set",
    "",
    ...founding.map((p) => p.text),
    "",
    "## The record",
    "",
    ...pages.map((p) => `### ${p.title}\n${p.text}`),
  ].join("\n\n");

  const build = (inFull) => {
    const shown = docs.filter((d) => inFull.has(d.id));
    const listed = docs.filter((d) => !inFull.has(d.id));
    if (!docs.length) return `${head}\n\n## Documents\n\nNo documents have been filed yet.`;
    return [
      head,
      "## Documents",
      ...shown.map(full),
      listed.length ? `### Earlier documents\n${listed.map((d) => `- ${label(d)}: ${d.title}`).join("\n")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  const inFull = new Set(featured);
  let text = build(inFull);
  for (const d of docs.filter((x) => inFull.has(x.id))) {
    if (words(text) <= limit) break;
    inFull.delete(d.id);
    text = build(inFull);
  }
  return text;
}
