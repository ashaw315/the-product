#!/usr/bin/env node
// The team's board, from the record.
//
//   node board.mjs sync
//       Mirrors every sprint's tickets onto the GitHub project as cards, one
//       per ticket, in the columns Planned, Built, Shipped and Dropped. Makes
//       the project and its fields if they are missing. Runs at the end of
//       every loop run; needs BOARD_TOKEN (a token that can write the owner's
//       projects), GITHUB_REPOSITORY and DATABASE_URL. Without BOARD_TOKEN it
//       does nothing. BOARD_TITLE names the project (default "The product").
//
//   node board.mjs snapshot <sprint> [--dir out] [--no-upload]
//       Draws that sprint's board as it stands (at ship: as it shipped) and
//       keeps it in the sprint's release for the book: a PNG, a PDF, the
//       cards as JSON, and their checksums. Needs GITHUB_TOKEN to upload.
//
// The board reads the record and never writes to it. Neither command calls a
// model.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { FIELDS, STAGES, STAGE_COLORS, STAGE_NOTES, cardsFor, snapshotHtml, syncPlan } from "../lib/board.mjs";
import { releaseStore, sha256, tagFor } from "../lib/release.mjs";
import { arg } from "./lib.mjs";

export const DEFAULT_TITLE = "The product";
// The project's own Status field is its board's column, with the four stages
// as its options. If GitHub won't change Status's options, a Stage field of
// its own holds them instead, and the board is set to columns by Stage.
export const COLUMN_FIELDS = ["Status", "Stage"];

export const boardNames = (sprint) => {
  const tag = tagFor(sprint);
  return { png: `${tag}-board.png`, pdf: `${tag}-board.pdf`, json: `${tag}-board.json`, sums: `${tag}-board-SHA256SUMS` };
};

async function readRecord(db) {
  const [tickets, events, sprints] = await Promise.all([
    db.query(`select * from tickets`),
    db.query(`select id, item_id, sprint_number, event from roadmap_events order by id`),
    db.query(`select number, built_at, shipped_at, pr_number from sprints`),
  ]);
  return { tickets, events, sprints };
}

/* ---- GitHub's project API ---- */

export function graphql({ token, fetchImpl = fetch, pause = 250 }) {
  let last = 0;
  return async function call(query, variables = {}) {
    // Writes are spaced out, so a first sync of many cards stays inside
    // GitHub's limits.
    if (/^\s*mutation/.test(query)) {
      const wait = last + pause - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
    }
    const res = await fetchImpl("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.errors?.length) {
      throw new Error(`GitHub answered ${res.status}: ${(json.errors ?? []).map((e) => e.message).join("; ") || JSON.stringify(json)}`);
    }
    return json.data;
  };
}

const FIELD_PARTS = `... on ProjectV2FieldCommon { id name dataType } ... on ProjectV2SingleSelectField { options { id name } }`;

async function findProject(call, { title, repo }) {
  const [owner, name] = repo.split("/");
  const data = await call(
    `query($owner: String!, $name: String!) {
      viewer { id login projectsV2(first: 100) { nodes { id number title url closed } } }
      repository(owner: $owner, name: $name) { id }
    }`,
    { owner, name },
  );
  const found = data.viewer.projectsV2.nodes.find((p) => p.title === title && !p.closed);
  if (found) return found;
  const made = await call(
    `mutation($owner: ID!, $title: String!, $repo: ID!) {
      createProjectV2(input: { ownerId: $owner, title: $title, repositoryId: $repo }) { projectV2 { id number title url } }
    }`,
    { owner: data.viewer.id, title, repo: data.repository.id },
  );
  const project = made.createProjectV2.projectV2;
  await call(
    `mutation($id: ID!, $about: String!, $readme: String!) {
      updateProjectV2(input: { projectId: $id, shortDescription: $about, readme: $readme }) { projectV2 { id } }
    }`,
    {
      id: project.id,
      about: "Every sprint's tickets, from plan to ship.",
      readme: STAGES.map((s) => `**${s}:** ${STAGE_NOTES[s]}`).join("\n\n"),
    },
  );
  console.log(`Made the project ${project.url}.`);
  return project;
}

const optionsInput = () => STAGES.map((name) => ({ name, color: STAGE_COLORS[name], description: STAGE_NOTES[name] }));

const hasStages = (field) => field && STAGES.every((s) => (field.options ?? []).some((o) => o.name === s));

// The project's fields by name, made or set up where missing. Returns
// { column, fields }, where column names the field that holds the stages and
// fields maps { Stage, Sprint, Ticket, ... } to { id, options? }.
async function ensureFields(call, projectId) {
  const read = async () =>
    (await call(`query($id: ID!) { node(id: $id) { ... on ProjectV2 { fields(first: 50) { nodes { ${FIELD_PARTS} } } } } }`, { id: projectId })).node.fields.nodes;
  let nodes = await read();
  const byName = (n) => nodes.find((f) => f.name === n);

  let column = COLUMN_FIELDS.find((n) => hasStages(byName(n)));
  if (!column && byName("Status")) {
    try {
      await call(
        `mutation($id: ID!, $options: [ProjectV2SingleSelectFieldOptionInput!]) {
          updateProjectV2Field(input: { fieldId: $id, singleSelectOptions: $options }) { projectV2Field { ${FIELD_PARTS} } }
        }`,
        { id: byName("Status").id, options: optionsInput() },
      );
      column = "Status";
    } catch (error) {
      console.log(`Status keeps its own columns (${error.message}); the stages go in a Stage field.`);
    }
  }
  if (!column) {
    if (!byName("Stage")) {
      await call(
        `mutation($id: ID!, $options: [ProjectV2SingleSelectFieldOptionInput!]) {
          createProjectV2Field(input: { projectId: $id, name: "Stage", dataType: SINGLE_SELECT, singleSelectOptions: $options }) { projectV2Field { ${FIELD_PARTS} } }
        }`,
        { id: projectId, options: optionsInput() },
      );
    }
    column = "Stage";
  }
  for (const f of FIELDS.filter((f) => f.name !== "Stage")) {
    if (byName(f.name)) continue;
    await call(
      `mutation($id: ID!, $name: String!, $type: ProjectV2CustomFieldType!) {
        createProjectV2Field(input: { projectId: $id, name: $name, dataType: $type }) { projectV2Field { ${FIELD_PARTS} } }
      }`,
      { id: projectId, name: f.name, type: f.type },
    );
  }
  nodes = await read();
  const fields = {};
  for (const f of FIELDS) {
    const node = byName(f.name === "Stage" ? column : f.name);
    if (!node) continue;
    fields[f.name] = { id: node.id, ...(node.options ? { options: Object.fromEntries(node.options.map((o) => [o.name, o.id])) } : {}) };
  }
  if (!hasStages(byName(column))) throw new Error(`The project's ${column} field lacks the columns ${STAGES.join(", ")}.`);
  return { column, fields };
}

// Every item on the project, with its field values by the cards' names.
async function readItems(call, projectId, column) {
  const value = (v) => v.text ?? v.number ?? v.name;
  const items = [];
  let after = null;
  for (let page = 0; page < 50; page++) {
    const data = await call(
      `query($id: ID!, $after: String) { node(id: $id) { ... on ProjectV2 { items(first: 100, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes { id fieldValues(first: 20) { nodes {
          ... on ProjectV2ItemFieldTextValue { text field { ... on ProjectV2FieldCommon { name } } }
          ... on ProjectV2ItemFieldNumberValue { number field { ... on ProjectV2FieldCommon { name } } }
          ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2FieldCommon { name } } }
        } } }
      } } } }`,
      { id: projectId, after },
    );
    const conn = data.node.items;
    for (const node of conn.nodes) {
      const values = {};
      for (const v of node.fieldValues.nodes) {
        if (!v?.field?.name) continue;
        if (v.field.name === "Stage" && column !== "Stage") continue;
        values[v.field.name === column ? "Stage" : v.field.name] = value(v);
      }
      items.push({ itemId: node.id, ticket: values.Ticket ?? null, values });
    }
    if (!conn.pageInfo.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }
  return items;
}

export async function sync({ db, call, repo, title = DEFAULT_TITLE }) {
  const { tickets, events, sprints } = await readRecord(db);
  const cards = cardsFor(tickets, events, sprints);
  const project = await findProject(call, { title, repo });
  const { column, fields } = await ensureFields(call, project.id);
  const existing = await readItems(call, project.id, column);
  const plan = syncPlan(cards, existing, fields);

  const ids = new Map(existing.map((e) => [e.ticket, e.itemId]));
  for (const card of plan.add) {
    const made = await call(
      `mutation($id: ID!, $title: String!, $body: String!) {
        addProjectV2DraftIssue(input: { projectId: $id, title: $title, body: $body }) { projectItem { id } }
      }`,
      { id: project.id, title: card.title, body: card.body },
    );
    ids.set(card.ticket, made.addProjectV2DraftIssue.projectItem.id);
  }
  for (const s of plan.set) {
    await call(
      `mutation($project: ID!, $item: ID!, $field: ID!, $value: ProjectV2FieldValue!) {
        updateProjectV2ItemFieldValue(input: { projectId: $project, itemId: $item, fieldId: $field, value: $value }) { projectV2Item { id } }
      }`,
      { project: project.id, item: s.itemId ?? ids.get(s.ticket), field: s.fieldId, value: s.value },
    );
  }
  const counts = STAGES.map((s) => `${s} ${cards.filter((c) => c.stage === s).length}`).join(", ");
  console.log(`The board at ${project.url}: ${cards.length} cards (${counts}), in columns by ${column}; ${plan.add.length} added, ${plan.set.length} values set.`);
  return { project, column, plan, cards };
}

/* ---- the snapshot ---- */

export async function snapshot({ db, sprint }) {
  const record = await readRecord(db);
  const cards = cardsFor(record.tickets, record.events, record.sprints);
  const row = record.sprints.find((s) => Number(s.number) === sprint);
  const html = snapshotHtml({ sprint, cards, at: row?.shipped_at ?? new Date(), pr: row?.pr_number });
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
    await page.setContent(html, { waitUntil: "load" });
    const png = await page.screenshot({ fullPage: true });
    const pdf = await page.pdf({ width: "1400px", height: `${await page.evaluate(() => document.body.scrollHeight)}px`, printBackground: true });
    const json = Buffer.from(`${JSON.stringify({ sprint, shipped_at: row?.shipped_at ?? null, pr: row?.pr_number ?? null, cards: cards.filter((c) => c.sprint === sprint) }, null, 2)}\n`);
    return { png, pdf, json };
  } finally {
    await browser.close();
  }
}

async function main() {
  const [command, sprintArg] = process.argv.slice(2);
  if (command === "sync") {
    const token = process.env.BOARD_TOKEN;
    if (!token) return console.log("No BOARD_TOKEN, so the board is left as it is.");
    const repo = process.env.GITHUB_REPOSITORY;
    if (!repo) throw new Error("GITHUB_REPOSITORY is not set.");
    const db = connect();
    try {
      await sync({ db, call: graphql({ token }), repo, title: process.env.BOARD_TITLE || DEFAULT_TITLE });
    } finally {
      await db.end();
    }
    return;
  }
  if (command === "snapshot") {
    const sprint = Number(sprintArg);
    if (!Number.isInteger(sprint) || sprint < 1) throw new Error("Usage: node board.mjs snapshot <sprint> [--dir out] [--no-upload]");
    const db = connect();
    let files;
    try {
      files = await snapshot({ db, sprint });
    } finally {
      await db.end();
    }
    const names = boardNames(sprint);
    const out = [
      [names.png, files.png, "image/png"],
      [names.pdf, files.pdf, "application/pdf"],
      [names.json, files.json, "application/json"],
    ];
    const sums = `${out.map(([name, data]) => `${sha256(data)}  ${name}`).join("\n")}\n`;
    out.push([names.sums, Buffer.from(sums), "text/plain"]);
    const dir = arg("dir", null);
    if (dir) {
      mkdirSync(dir, { recursive: true });
      for (const [name, data] of out) writeFileSync(join(dir, name), data);
    }
    if (!process.argv.includes("--no-upload")) {
      const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
      const release = await store.release(sprint);
      for (const [name, data, type] of out) await store.upload(release, name, data, type);
    }
    for (const [name, data] of out) console.log(`${name}  ${(data.length / 1024).toFixed(0)} KB`);
    return;
  }
  throw new Error("Usage: node board.mjs sync | snapshot <sprint>");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
