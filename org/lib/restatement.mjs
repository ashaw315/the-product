// Each sprint, every department restates the vision in its own way.
//
// Essence says it in at most 53 minus N words, never the same way twice.
// Growth keeps everything it has said before and adds to it, starting from
// the vision itself.
// Brand uses exactly ten words: a new name for the product, and a yes or no
// on whether it is still the product of the first day, alternating each time.

export const words = (text) => text.trim().split(/\s+/).filter(Boolean);
const normalize = (text) => words(text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "")).join(" ");

export function essenceLimit(sprintNumber) {
  return Math.max(1, 53 - sprintNumber);
}

// The answer Brand gives this sprint. The first Brand restatement says yes,
// and each one after gives the other answer from the one before.
export function brandAnswer(previous) {
  const last = previous.at(-1);
  if (!last || last.same_product === null || last.same_product === undefined) return true;
  return !last.same_product;
}

// previous: that department's earlier restatements, oldest first, as
// { statement, name, same_product }.
// draft: what the department wrote this sprint. Growth sends { addition };
// Essence sends { statement }; Brand sends { name, statement }.
// vision: the Sprint 0 vision, where Growth's statement begins.
// Returns { ok, restatement, problem }.
export function checkRestatement(department, sprintNumber, previous, draft, vision = "") {
  if (department === "Essence") {
    const statement = (draft.statement || "").trim();
    const limit = essenceLimit(sprintNumber);
    const count = words(statement).length;
    if (count === 0) return fail("The statement is empty.");
    if (count > limit) return fail(`The statement has ${count} words; the limit this sprint is ${limit}.`);
    if (previous.some((p) => normalize(p.statement) === normalize(statement))) {
      return fail("The statement repeats an earlier Essence statement word for word.");
    }
    return pass({ statement, word_count: count, name: null, same_product: null });
  }

  if (department === "Growth") {
    const addition = (draft.addition || "").trim();
    if (words(addition).length === 0) return fail("The addition is empty.");
    const before = (previous.at(-1)?.statement ?? vision).trim();
    const statement = before ? `${before} ${addition}` : addition;
    return pass({ statement, word_count: words(statement).length, name: null, same_product: null });
  }

  if (department === "Brand") {
    const statement = (draft.statement || "").trim();
    const name = (draft.name || "").trim();
    const list = words(statement);
    const lower = list.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
    const answer = brandAnswer(previous);
    if (!name) return fail("The name is empty.");
    if (list.length !== 10) {
      const counted = list.map((w, i) => `${i + 1} ${w}`).join(", ");
      return fail(`The statement has ${list.length} words; it must have exactly 10. Counted, split on spaces: ${counted}.`);
    }
    if (!normalize(statement).includes(normalize(name))) return fail(`The statement must include the name "${name}".`);
    if (previous.some((p) => p.name && normalize(p.name) === normalize(name))) {
      return fail(`"${name}" has been used before; the name must be new.`);
    }
    const yes = lower.includes("yes");
    const no = lower.includes("no");
    if (answer && (!yes || no)) return fail('This sprint the answer is yes: the statement must say "yes" and not "no".');
    if (!answer && (!no || yes)) return fail('This sprint the answer is no: the statement must say "no" and not "yes".');
    return pass({ statement, word_count: list.length, name, same_product: answer });
  }

  throw new Error(`Unknown department ${department}`);
}

const pass = (restatement) => ({ ok: true, restatement, problem: null });
const fail = (problem) => ({ ok: false, restatement: null, problem });
