#!/usr/bin/env node
// Closes the pilot, once: the sprints shipped before the count began again at
// Sprint 1. The pilot's whole record is copied into the pilot schema, then the
// live tables are cleared and Sprint 0 and the foundation seeded again, so
// Sprint 1 plans from the site as it stands and nothing the pilot planned.
//
//   node close-pilot.mjs database
//       Says what would move. Changes nothing.
//   node close-pilot.mjs database --confirm close-pilot
//       Runs db/close-pilot.sql, then the reset (org/lib/setup.mjs), in one
//       transaction: if any step fails, nothing changes. Needs DATABASE_URL
//       with the owner's role. Save a copy of the database first (a Neon
//       branch).
//
//   node close-pilot.mjs github --sprints 2
//       Says what would move on GitHub. Changes nothing.
//   node close-pilot.mjs github --sprints 2 --confirm close-pilot
//       Moves each pilot week's release from sprint-NNNN to pilot-NN, with all
//       its files, and names it "Pilot, week N"; renames its branch from
//       sprint-N-build to pilot-NN-build; and renames the board's project to
//       "The product: pilot" and closes it, so the next sync starts a new one.
//       Needs GITHUB_REPOSITORY and GITHUB_TOKEN (contents: write); the board
//       needs BOARD_TOKEN and is skipped without it. Safe to run again: what
//       has already moved is left as it is.
//
// The repository's own copies (ledger/pilot-NN.json and public/archive/pilot-NN)
// moved in the pull request that added this script.

import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { connect } from "./lib/db.mjs";
import { resetStatements } from "./lib/setup.mjs";
import { tagFor } from "./lib/release.mjs";
import { graphql } from "./loop/board.mjs";

export const CONFIRM = "close-pilot";
export const pilotTag = (n) => `pilot-${String(n).padStart(2, "0")}`;
export const pilotTitle = (n) => `Pilot, week ${n}`;
export const sprintBranch = (n) => `sprint-${n}-build`;
export const pilotBranch = (n) => `${pilotTag(n)}-build`;
export const PILOT_BOARD = "The product: pilot";

// The live tables and how many of their rows belong to the pilot (a sprint
// after Sprint 0), for the dry run.
export const PILOT_ROWS = {
  sprints: "number > 0",
  tickets: "sprint_number > 0",
  restatements: "sprint_number > 0",
  reversals: "sprint_number > 0",
  roadmap_items: "sprint_planned > 0",
  roadmap_events: "sprint_number > 0",
  elements: "made_sprint > 0",
  element_readings: "sprint_number > 0",
  captures: "sprint_number > 0",
  ledger: "sprint_number > 0",
  tests: "sprint_number > 0",
  announcements: "sprint_number > 0",
  design_moves: "sprint_number > 0",
  compositions: "sprint_number > 0",
  role_models: "sprint_number > 0",
  staff: "joined_sprint > 0",
  customers: "sprint_number > 0",
  campaigns: "sprint_number > 0",
  intranet_docs: "sprint_number > 0",
  loop_status: "true",
  "loop.posts": "true",
  "loop.spend": "sprint_number > 0",
};

async function database({ confirm }) {
  const db = connect();
  try {
    const [{ closed }] = await db.query(`select to_regnamespace('pilot') is not null as closed`);
    if (closed) {
      const [about] = await db.query(`select sprints, closed_at from pilot.about`);
      console.log(`The pilot is already closed: ${about.sprints} sprints, closed ${about.closed_at.toISOString()}.`);
      return;
    }
    const sprints = await db.query(`select number, shipped_at from sprints where number > 0 order by number`);
    console.log(`The pilot: ${sprints.length} sprints, ${sprints.map((s) => `Sprint ${s.number}${s.shipped_at ? "" : " (not shipped)"}`).join(", ")}.`);
    for (const [table, where] of Object.entries(PILOT_ROWS)) {
      const [exists] = await db.query(`select to_regclass($1) is not null as ok`, [table.includes(".") ? table : `public.${table}`]);
      if (!exists.ok) continue;
      const [{ count }] = await db.query(`select count(*)::int as count from ${table} where ${where}`);
      if (count) console.log(`  ${table}: ${count} rows from the pilot`);
    }
    if (confirm !== CONFIRM) {
      console.log(`Nothing changed. Run with --confirm ${CONFIRM} to close the pilot.`);
      return;
    }
    const sql = readFileSync(fileURLToPath(new URL("../db/close-pilot.sql", import.meta.url)), "utf8");
    await db.transaction(async (tx) => {
      await tx.query(sql);
      console.log("Copied the pilot's record into the pilot schema.");
      for (const { label, sql: step } of resetStatements()) {
        await tx.query(step);
        console.log(`Applied ${label}.`);
      }
    });
    const [after] = await db.query(`
      select (select sprints from pilot.about) as pilot,
             (select count(*)::int from sprints) as sprints,
             (select count(*)::int from elements) as elements,
             (select count(*)::int from roadmap_items) as roadmap,
             (select coalesce(sum(usd), 0)::numeric(10,2) from loop.spend) as spent`);
    console.log(
      `Closed the pilot: its ${after.pilot} sprints are kept in the pilot schema. ` +
        `Sprint 0 holds the foundation's ${after.elements} elements and ${after.roadmap} roadmap items; ` +
        `the run has spent $${after.spent}. The next sprint planned is Sprint 1.`,
    );
  } finally {
    await db.end();
  }
}

// What the GitHub move does, given what is there now.
//   n: the pilot's sprints, 1 to n
//   tags: names of the repository's tags; releases: [{ id, tag_name, name }]
//   branches: names of its branches
// Returns the steps in order, each { kind, ... }.
export function githubPlan({ n, tags, releases, branches }) {
  const steps = [];
  for (let s = 1; s <= n; s++) {
    const was = tagFor(s);
    const now = pilotTag(s);
    if (!tags.includes(now)) {
      if (tags.includes(was)) steps.push({ kind: "tag", from: was, to: now });
      else steps.push({ kind: "missing", what: `the tag ${was}` });
    }
    const release = releases.find((r) => r.tag_name === was) ?? releases.find((r) => r.tag_name === now);
    if (!release) steps.push({ kind: "missing", what: `the release ${was}` });
    else if (release.tag_name !== now || release.name !== pilotTitle(s)) steps.push({ kind: "release", id: release.id, from: release.tag_name, to: now, title: pilotTitle(s) });
    if (tags.includes(was)) steps.push({ kind: "untag", tag: was });
    if (branches.includes(sprintBranch(s)) && !branches.includes(pilotBranch(s))) steps.push({ kind: "branch", from: sprintBranch(s), to: pilotBranch(s) });
  }
  return steps;
}

export const describe = (step) =>
  ({
    tag: () => `Tag ${step.to} on the commit ${step.from} marks.`,
    release: () => `Move the release ${step.from} to ${step.to} and name it "${step.title}".`,
    untag: () => `Take the tag ${step.tag} off; its release now hangs on the pilot's tag.`,
    branch: () => `Rename the branch ${step.from} to ${step.to}.`,
    missing: () => `Nothing to move: ${step.what} is not there.`,
  })[step.kind]();

function rest({ repo, token, fetchImpl = fetch }) {
  const api = `https://api.github.com/repos/${repo}`;
  const headers = { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  return async function call(method, path, body) {
    const res = await fetchImpl(`${api}${path}`, {
      method,
      headers: body ? { ...headers, "content-type": "application/json" } : headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status} ${await res.text()}`);
    return res.status === 204 ? null : res.json();
  };
}

async function all(call, path) {
  const out = [];
  for (let page = 1; page <= 20; page++) {
    const list = await call("GET", `${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    out.push(...list);
    if (list.length < 100) break;
  }
  return out;
}

async function github({ n, confirm }) {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN are needed.");
  if (!(n >= 1)) throw new Error("Give the pilot's number of sprints with --sprints.");
  const call = rest({ repo, token });
  const tags = (await all(call, "/tags")).map((t) => t.name);
  const releases = await all(call, "/releases");
  const branches = (await all(call, "/branches")).map((b) => b.name);
  const open = await call("GET", `/pulls?state=open&per_page=100`);
  const holding = open.filter((p) => /^sprint-\d+-build$/.test(p.head.ref));
  if (holding.length) throw new Error(`A sprint's pull request is still open: #${holding.map((p) => p.number).join(", #")}. Close the pilot after it ships.`);

  const steps = githubPlan({ n, tags, releases, branches });
  for (const step of steps) console.log(`${confirm === CONFIRM ? "" : "Would: "}${describe(step)}`);
  if (!steps.length) console.log("Every pilot week has already moved.");

  const boardToken = process.env.BOARD_TOKEN;
  const boardTitle = process.env.BOARD_TITLE || "The product";
  if (!boardToken) console.log("No BOARD_TOKEN, so the board is left as it is.");
  else console.log(`${confirm === CONFIRM ? "" : "Would: "}Rename the project "${boardTitle}" to "${PILOT_BOARD}" and close it.`);

  if (confirm !== CONFIRM) {
    console.log(`Nothing changed. Run with --confirm ${CONFIRM} to move them.`);
    return;
  }
  if (steps.some((s) => s.kind === "missing")) throw new Error("Something to move is missing; nothing was moved.");

  for (const step of steps) {
    if (step.kind === "tag") {
      const ref = await call("GET", `/git/ref/tags/${step.from}`);
      await call("POST", "/git/refs", { ref: `refs/tags/${step.to}`, sha: ref.object.sha });
    } else if (step.kind === "release") {
      await call("PATCH", `/releases/${step.id}`, { tag_name: step.to, name: step.title });
    } else if (step.kind === "untag") {
      await call("DELETE", `/git/refs/tags/${step.tag}`);
    } else if (step.kind === "branch") {
      const ref = await call("GET", `/git/ref/heads/${step.from}`);
      await call("POST", "/git/refs", { ref: `refs/heads/${step.to}`, sha: ref.object.sha });
      await call("DELETE", `/git/refs/heads/${step.from}`);
    }
    console.log(`Done: ${describe(step)}`);
  }

  if (boardToken) {
    const q = graphql({ token: boardToken });
    const data = await q(`query { viewer { projectsV2(first: 100) { nodes { id title closed url } } } }`);
    const project = data.viewer.projectsV2.nodes.find((p) => p.title === boardTitle && !p.closed);
    if (!project) console.log(`There is no open project named "${boardTitle}"; the board is left as it is.`);
    else {
      await q(
        `mutation($id: ID!, $title: String!) { updateProjectV2(input: { projectId: $id, title: $title, closed: true }) { projectV2 { id } } }`,
        { id: project.id, title: PILOT_BOARD },
      );
      console.log(`Done: the project ${project.url} is now "${PILOT_BOARD}", closed. The next sync starts "${boardTitle}" again.`);
    }
  }
}

async function main() {
  const { values: args, positionals } = parseArgs({
    allowPositionals: true,
    options: { confirm: { type: "string" }, sprints: { type: "string" } },
  });
  const [what] = positionals;
  if (what === "database") await database({ confirm: args.confirm });
  else if (what === "github") await github({ n: Number(args.sprints), confirm: args.confirm });
  else throw new Error("Usage: node close-pilot.mjs <database|github> [--sprints N] [--confirm close-pilot]");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
