#!/usr/bin/env node
// Protected paths. Builds may change the product's surfaces under app/ and add
// tests; they may not change the foundation, the build rules, the tooling or
// the planning job, and they may not take away what earlier sprints built.
// This guard fails CI if a diff does either; such changes go through an
// owner-reviewed PR.
//
// CI and the daily loop always run main's copy of this file, so a build can't
// change the guard that checks it.
import { execSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";

export const PROTECTED = [
  /^app\/\(spine\)\//,
  /^app\/globals\.css$/,
  /^app\/layout\.tsx$/,
  /^lib\//,
  /^db\//,
  /^ci\//,
  /^\.github\//,
  /^design\//,
  /^org\//,
  /^licenses\//,
  /^DESIGN\.md$/,
  /^CLAUDE\.md$/,
  /^FRONTEND-DESIGN\.md$/,
  /^README\.md$/,
  /^package(-lock)?\.json$/,
  /^tsconfig\.json$/,
  /^next\.config\.mjs$/,
  /^vitest\.config\.ts$/,
  /^\.eslintrc\.json$/,
];

// Everything earlier sprints built stays: no page, component or test may be
// deleted or emptied. Changes are made on top, as the design book says.
export const KEPT = [/^app\//, /^tests\//];

export function check(entries, sizeOf) {
  const protectedFiles = entries.filter(({ file }) => PROTECTED.some((p) => p.test(file))).map(({ file }) => file);
  const removed = entries
    .filter(({ file }) => KEPT.some((p) => p.test(file)))
    .filter(({ status, file }) => status === "D" || (status !== "A" && sizeOf(file) === 0))
    .map(({ file }) => file);
  return { protectedFiles, removed };
}

function diff(base) {
  try {
    execSync(`git fetch origin ${base} --depth=1`, { stdio: "ignore" });
    return execSync(`git diff --name-status --no-renames origin/${base}...HEAD`, { encoding: "utf8" });
  } catch {
    return execSync(`git diff --name-status --no-renames ${base}...HEAD`, { encoding: "utf8" });
  }
}

function main() {
  const base = process.env.GITHUB_BASE_REF || "main";
  const entries = diff(base)
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(([status, file]) => status && file)
    .map(([status, file]) => ({ status: status[0], file }));
  const sizeOf = (file) => (existsSync(file) ? statSync(file).size : 0);
  const { protectedFiles, removed } = check(entries, sizeOf);

  if (protectedFiles.length) {
    console.error("Protected paths were modified. These need an owner-reviewed PR:");
    for (const f of protectedFiles) console.error("  " + f);
  }
  if (removed.length) {
    console.error("Earlier work was deleted or emptied. Pages, components and tests stay; build on top of them:");
    for (const f of removed) console.error("  " + f);
  }
  if (protectedFiles.length || removed.length) process.exit(1);
  console.log(`Protected paths unchanged and nothing removed. ${entries.length} files changed.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
