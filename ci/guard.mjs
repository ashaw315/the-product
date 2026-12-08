#!/usr/bin/env node
// Protected paths. Builds may change the product's surfaces under app/ and add
// tests; they may not change the foundation, the build rules, the tooling or
// the planning job, and they may not take away what earlier sprints built.
// This guard fails CI if a diff does either; such changes go through an
// owner-reviewed PR.
//
// The ratchets run on every page: no route is removed, no element (a
// data-element id) is removed from any file under app/, and the elements a
// file holds keep their order.
//
// The record (public/archive/ and ledger/) is written by the loop, never by a
// build: a sprint's branch may only add its own sprint's files there, plus new
// shared assets and the archive's manifest.
//
// The era file (design/eras-designed.json) is written by the loop too: on an
// era's first sprint, the sprint's branch may add that one era's row, and
// change nothing else in it.
//
// CI and the daily loop always run main's copy of this file, so a build can't
// change the guard that checks it. The loop runs it with GUARD_STRICT=1, which
// allows no change to the record at all.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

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

// The element ids a file renders, in source order.
export function elementIds(source) {
  return [...source.matchAll(/data-element=\{?\s*["'`]([A-Za-z0-9._-]+)["'`]/g)].map((m) => m[1]);
}

// Every id in `before` is still in `after`, in the same order.
export function ratchetHolds(before, after) {
  let i = 0;
  for (const id of after) if (id === before[i]) i++;
  return i === before.length;
}

// The record's own paths, and what a sprint's branch may do there.
export const RECORD = [/^public\/archive\//, /^ledger\//];
export function recordAllowed({ status, file }, sprint) {
  if (!sprint) return false;
  const tag = `sprint-${String(sprint).padStart(4, "0")}`;
  if (file === "public/archive/manifest.json") return status === "M" || status === "A";
  if (status !== "A") return false;
  return (
    file.startsWith(`public/archive/${tag}/`) ||
    file.startsWith("public/archive/_assets/") ||
    file === `ledger/${tag}.json`
  );
}

// The era file. Kept here, not imported, because CI runs this file on its own.
export const ERA_FILE = "design/eras-designed.json";
const eraStarts = (sprint) => sprint >= 5 && (sprint - 1) % 4 === 0 && sprint <= 49;
const eraOfSprint = (sprint) => Math.min(13, Math.max(1, Math.ceil(sprint / 4)));

// On an era's first sprint, the era file gains exactly that era's row, after
// every row main has, which stay as they were.
export function eraFileHolds(before, after, sprint) {
  if (!sprint || !eraStarts(sprint)) return false;
  const b = before?.eras ?? [];
  const a = after?.eras ?? [];
  if (a.length !== b.length + 1) return false;
  if (!b.every((row, i) => JSON.stringify(row) === JSON.stringify(a[i]))) return false;
  const row = a.at(-1);
  return row.n === eraOfSprint(sprint) && row.sprint === sprint && ["designed", "draft"].includes(row.source);
}

// A shipped collection keeps its name and its declaration.
export function collectionsHold(before, after) {
  const b = before?.collections ?? {};
  const a = after?.collections ?? {};
  return Object.keys(b).every((name) => JSON.stringify(a[name]) === JSON.stringify(b[name]));
}

// The parts: every page is built from the shared parts in design/parts.tsx.
// A page that a change adds or edits opens with the PageHeader and sets no
// inline styles; its look comes from the parts and the era, never from the
// page. The designed pages below compose the marks themselves and keep their
// own layout.
export const DESIGNED_PAGES = ["app/page.tsx", "app/(spine)/eras/page.tsx", "app/(spine)/evolution/page.tsx"];
export function pageUsesParts(file, source) {
  if (!/^app\/(.*\/)?page\.tsx$/.test(file) || DESIGNED_PAGES.includes(file)) return true;
  return /\bPageHeader\b/.test(source) && !/\bstyle=\{/.test(source);
}

export function check(entries, sizeOf, { sprint = null, strict = false, eraFileOk = false } = {}) {
  const protectedFiles = entries
    .filter(({ file }) => PROTECTED.some((p) => p.test(file)))
    .filter(({ status, file }) => !(file === ERA_FILE && status === "M" && eraFileOk && !strict))
    .concat(entries.filter((e) => RECORD.some((p) => p.test(e.file)) && (strict || !recordAllowed(e, sprint))))
    .map(({ file }) => file);
  const removed = entries
    .filter(({ file }) => KEPT.some((p) => p.test(file)))
    .filter(({ status, file }) => status === "D" || (status !== "A" && sizeOf(file) === 0))
    .map(({ file }) => file);
  return { protectedFiles, removed };
}

// A shallow fetch into a full clone makes the clone shallow at that commit.
// The loop's rebalance checks the branch twice (against the sprint's branch,
// then against main), and after the first shallow fetch main was no longer
// reachable: "no merge base". So a full clone fetches in full.
function diff(base) {
  try {
    const shallow = execSync("git rev-parse --is-shallow-repository", { encoding: "utf8" }).trim() === "true";
    execSync(`git fetch origin ${base}${shallow ? " --depth=1" : ""}`, { stdio: "ignore" });
    return execSync(`git diff --name-status --no-renames origin/${base}...HEAD`, { encoding: "utf8" });
  } catch {
    return execSync(`git diff --name-status --no-renames ${base}...HEAD`, { encoding: "utf8" });
  }
}

export function sprintOfBranch(branch) {
  const m = /^sprint-(\d+)-build$/.exec(branch || "");
  return m ? Number(m[1]) : null;
}

// GitHub sets GITHUB_BASE_REF and GITHUB_HEAD_REF itself and ignores a
// workflow's own values for them, so the loop names its branches in
// GUARD_BASE and GUARD_HEAD. On a pull request, GitHub's own are used.
export function refs(env, currentBranch) {
  return {
    base: env.GUARD_BASE || env.GITHUB_BASE_REF || "main",
    branch: env.GUARD_HEAD || env.GITHUB_HEAD_REF || currentBranch(),
  };
}

function main() {
  const { base, branch } = refs(process.env, () =>
    execSync("git rev-parse --abbrev-ref HEAD", { encoding: "utf8" }).trim(),
  );
  const entries = diff(base)
    .split("\n")
    .map((line) => line.trim().split(/\s+/))
    .filter(([status, file]) => status && file)
    .map(([status, file]) => ({ status: status[0], file }));
  const sizeOf = (file) => (existsSync(file) ? statSync(file).size : 0);
  const ref = execSync(`git rev-parse --verify -q origin/${base} || git rev-parse --verify -q ${base}`, {
    encoding: "utf8",
    shell: "/bin/bash",
  })
    .trim()
    .split("\n")[0];
  const sprint = sprintOfBranch(branch);
  let eraFileOk = false;
  if (entries.some(({ status, file }) => status === "M" && file === ERA_FILE)) {
    try {
      const before = JSON.parse(execSync(`git show ${ref}:${ERA_FILE}`, { encoding: "utf8" }));
      eraFileOk = eraFileHolds(before, JSON.parse(readFileSync(ERA_FILE, "utf8")), sprint);
    } catch {
      eraFileOk = false;
    }
  }
  const { protectedFiles, removed } = check(entries, sizeOf, {
    sprint,
    strict: process.env.GUARD_STRICT === "1",
    eraFileOk,
  });

  const reordered = entries
    .filter(({ status, file }) => status === "M" && /^app\/.*\.(tsx|jsx|ts|js|mdx)$/.test(file))
    .filter(({ file }) => {
      const before = elementIds(execSync(`git show ${ref}:"${file}"`, { encoding: "utf8" }));
      return !ratchetHolds(before, elementIds(readFileSync(file, "utf8")));
    })
    .map(({ file }) => file);

  if (protectedFiles.length) {
    console.error("Protected paths were modified. These need an owner-reviewed PR:");
    for (const f of protectedFiles) console.error("  " + f);
  }
  if (removed.length) {
    console.error("Earlier work was deleted or emptied. Pages, components and tests stay; build on top of them:");
    for (const f of removed) console.error("  " + f);
  }
  if (entries.some(({ status, file }) => status === "M" && file === "app/collections.json")) {
    const before = JSON.parse(execSync(`git show ${ref}:app/collections.json`, { encoding: "utf8" }));
    if (!collectionsHold(before, JSON.parse(readFileSync("app/collections.json", "utf8")))) {
      reordered.push("app/collections.json (a shipped collection was changed or removed)");
    }
  }
  if (reordered.length) {
    console.error("Elements were removed or reordered. Every element stays, in its order; place changes over it:");
    for (const f of reordered) console.error("  " + f);
  }
  const unparted = entries
    .filter(({ status, file }) => (status === "A" || status === "M") && existsSync(file))
    .filter(({ file }) => !pageUsesParts(file, readFileSync(file, "utf8")))
    .map(({ file }) => file);
  if (unparted.length) {
    console.error("Pages are built from the shared parts. Open with <PageHeader> and set no inline styles (design/parts.tsx):");
    for (const f of unparted) console.error("  " + f);
  }
  if (protectedFiles.length || removed.length || reordered.length || unparted.length) process.exit(1);
  console.log(`Protected paths unchanged and nothing removed. ${entries.length} files changed.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
