// The founding set: the company's founding documents, in org/company/. Written
// once and changed only by hand, in a reviewed pull request.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const FOUNDING_PAGES = ["founding.md", "product.md", "customer.md", "how-we-work.md", "departments.md", "users.md", "measures.md"];

const dir = fileURLToPath(new URL("../../company/", import.meta.url));

// [{ name, text }], in reading order. A page that cannot be read is left out,
// so a missing file never stops a plan.
export function foundingSet(read = (name) => readFileSync(dir + name, "utf8")) {
  return FOUNDING_PAGES.flatMap((name) => {
    try {
      return [{ name, text: read(name).trim() }];
    } catch {
      return [];
    }
  });
}
