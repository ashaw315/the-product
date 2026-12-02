// The product's line, as the design system sets it (design/eras.json).

import { readFileSync } from "node:fs";

export const LINE = JSON.parse(readFileSync(new URL("../../design/eras.json", import.meta.url), "utf8")).line;
