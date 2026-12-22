// The words an update placed, read from its ticket. A ticket says the words in
// quotes after "The update reads:" or, on the homepage, "It now reads:". Only
// those words are shown to a visitor: never the ticket's instructions, its page
// ids, or a note on how the words are set out.

const QUOTED = /(?:The update reads|It now reads): "([\s\S]+?)"(?=\s+(?:It is labeled|The homepage shows)|\s*$)/;

// A sentence about how words are set out, not what they say.
const LAYOUT = /\b(sits? in|set in|large type|accent|first screen|directly (?:above|below)|font|typeface|column|full width)\b/i;

export function updateWords(description: string | null | undefined): string | null {
  const quoted = description?.match(QUOTED)?.[1]?.trim();
  if (!quoted) return null;
  const sentences = quoted.match(/[^.!?]+[.!?]+["”’]?|[^.!?]+$/g) ?? [quoted];
  const kept = sentences.map((s) => s.trim()).filter((s) => s && !LAYOUT.test(s));
  return kept.length ? kept.join(" ") : null;
}
