// The database's setup, in order: the schema, the Sprint 0 seed, every
// migration and the foundation's elements. Each file can be applied more than
// once. The reset adds the clearing step after the schema.

import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const file = (path) => ({ label: path, sql: readFileSync(root(path), "utf8") });

export function migrations() {
  return readdirSync(root("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => `db/migrations/${f}`);
}

export function setupStatements() {
  return ["db/schema.sql", "db/seed-sprint-0.sql", ...migrations(), "db/seed-foundation.sql"].map(file);
}

export function resetStatements() {
  const [schema, ...rest] = setupStatements();
  return [schema, file("db/reset-sprint-0.sql"), ...rest];
}
