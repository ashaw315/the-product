#!/usr/bin/env node
// The company's intranet: what its people write each sprint, after the plan.
//
//   node intranet.mjs write <sprint> --out intranet.json [--rehearsal]
//       Writes the sprint's documents (org/lib/intranet/writers.mjs) and has
//       the records review read them against the record. Writes nothing to
//       the database; the loop scans the file first.
//   node intranet.mjs save intranet.json
//       Files the documents written above.
//
// Every document is optional. A call that fails leaves that document out and
// the rest go on; a run that fails altogether files nothing, and the sprint
// is planned, built and shipped exactly as it would be without the intranet.
// The next sprint's plan reads what was filed (org/lib/intranet/digest.mjs).
//
// Needs DATABASE_URL, and ANTHROPIC_API_KEY unless --rehearsal is given.

import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { connect } from "./lib/db.mjs";
import { readState, recentHomepageCaptures } from "./lib/context.mjs";
import { paceModel, rehearsalModel } from "./lib/model.mjs";
import { screensFrom } from "./lib/screens.mjs";
import { SPEND_STOP, dollars, recordSpend, spentSoFar } from "./lib/spend.mjs";
import { roleModelFor } from "./lib/identity.mjs";
import { readIntranet, digestText } from "./lib/intranet/digest.mjs";
import {
  schedule,
  panelSystem,
  panelMessage,
  writerSystem,
  writerMessage,
  studyDoc,
  RECORDS_REVIEW,
  checkMessage,
  docProblems,
  applyReview,
  DOC_SCHEMA,
  CHECK_SCHEMA,
  STUDY_SEARCHES,
  PANEL_MEMORY,
  authorFor,
} from "./lib/intranet/writers.mjs";

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string" },
    rehearsal: { type: "boolean", default: false },
  },
});

const log = (line) => console.log(line);

async function sprintRow(db, n) {
  const [sprint] = await db.query(
    `select number, department, pm_name, pm_title, prd->>'title' as title, prd->>'problem_statement' as problem,
            prd->>'proposed_solution' as solution, user_research
       from sprints where number = $1`,
    [n],
  );
  return sprint ?? null;
}

async function write(db, n, spent) {
  const state = await readState(db);
  if (state.last.number !== n) throw new Error(`Sprint ${n} is not the latest sprint (Sprint ${state.last.number} is).`);
  const spentBefore = await spentSoFar(db);
  if (spentBefore >= SPEND_STOP) {
    log(`The run has spent ${dollars(spentBefore)}, at the ${dollars(SPEND_STOP)} stop: no documents this sprint.`);
    return [];
  }
  const model = args.rehearsal ? rehearsalModel() : await paceModel(db, n, { log });
  Object.assign(spent, { sprint: n, model });

  const sprint = await sprintRow(db, n);
  const tickets = await db.query(`select id, kind, title, description from tickets where sprint_number = $1 order by id`, [n]);
  const filed = await db.query(`select kind, author from intranet_docs where sprint_number = $1`, [n]).catch(() => []);
  const already = new Set(filed.map((d) => `${d.kind}/${d.author}`));
  const intranet = await readIntranet(db, { log });
  const digest = digestText(intranet);
  const roleModel = roleModelFor(n, state.roleModels);
  const roleModelChosen = state.roleModels.some((r) => r.sprint_number === n);
  const people = [...new Set([...state.sprints.map((s) => s.pm_name).filter(Boolean), ...(state.staff ?? []).map((p) => p.name)])];

  const captures = await recentHomepageCaptures(db).catch(() => []);
  const screens = args.rehearsal ? captures.map(() => ({})) : await screensFrom(captures, { log });

  const docs = [];
  const panel = [];
  for (const job of schedule(n, { roleModelChosen })) {
    const author = job.author ?? authorFor(job.department, state);
    if (already.has(`${job.kind}/${author}`)) {
      log(`The ${job.kind} by ${author} is already filed.`);
      continue;
    }
    try {
      let doc;
      if (job.kind === "panel") {
        const past = (intranet?.docs ?? []).filter((d) => d.kind === "panel" && d.author === author).map((d) => d.body);
        const text = await model.call({
          task: "intranet-panel",
          ctx: { sprintNumber: n, member: job.member, past: past.slice(-PANEL_MEMORY), screens: screens.length },
          system: panelSystem(job.member),
          content: panelMessage({ past, screens }),
          maxTokens: 800,
        });
        doc = { title: `${author}, Sprint ${n}`, body: String(text).trim(), sources: [] };
        panel.push({ author, body: doc.body });
      } else {
        const ctx = { kind: job.kind, sprint, tickets, department: job.department, digest, roleModel, panel, sprintNumber: n };
        const call = { task: `intranet-${job.kind}`, ctx, system: writerSystem(job.kind, job.department), content: writerMessage(job.kind, ctx) };
        if (job.kind === "study") {
          const { text, sources } = await model.call({ ...call, search: STUDY_SEARCHES, maxTokens: 4000 });
          doc = { ...studyDoc(text), sources: sources.slice(0, 5) };
        } else {
          doc = { ...(await model.call({ ...call, schema: DOC_SCHEMA, maxTokens: 3000 })), sources: [] };
        }
      }
      doc = { sprint_number: n, kind: job.kind, department: job.department ?? null, author, ...doc };
      const problems = docProblems(doc);
      if (problems.length) {
        log(`The ${job.kind} by ${author} is left out: ${problems.join(" ")}`);
        continue;
      }
      docs.push(doc);
      log(`${author} wrote the ${job.kind}: "${doc.title}"`);
    } catch (error) {
      log(`The ${job.kind} by ${author} was not written (${error.message}); the sprint goes on without it.`);
    }
  }

  // The records review. If it fails, the documents are filed unchecked and
  // the planners still read them.
  let review = null;
  const forReview = docs.filter((d) => d.kind !== "panel");
  if (forReview.length) {
    try {
      review = await model.call({
        task: "intranet-check",
        ctx: { docs: forReview },
        system: RECORDS_REVIEW,
        content: checkMessage({ digest, docs: forReview }),
        schema: CHECK_SCHEMA,
        maxTokens: 3000,
      });
    } catch (error) {
      log(`The records review did not run (${error.message}); the documents are filed unchecked.`);
    }
  }
  const reviewed = applyReview(forReview, review, people);
  const panelChecked = applyReview(docs.filter((d) => d.kind === "panel"), null, people);
  const out = [...panelChecked, ...reviewed];
  for (const d of out.filter((x) => x.status === "flagged")) {
    log(`Flagged: the ${d.kind} by ${d.author}. ${d.flags.map((f) => `"${f.claim}": ${f.record}`).join(" ")}`);
  }
  return out;
}

async function save(db, path) {
  const docs = JSON.parse(readFileSync(path, "utf8"));
  let filed = 0;
  for (const d of docs) {
    const rows = await db.query(
      `insert into intranet_docs (sprint_number, kind, department, author, title, body, sources, status, flags)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict (sprint_number, kind, author) do nothing returning id`,
      [d.sprint_number, d.kind, d.department, d.author, d.title, d.body, JSON.stringify(d.sources ?? []), d.status, JSON.stringify(d.flags ?? [])],
    );
    filed += rows.length;
  }
  log(`Filed ${filed} of ${docs.length} documents on the intranet.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, arg] = positionals;
  const db = connect();
  const spent = {};
  try {
    if (command === "write") {
      const n = Number(arg);
      if (!Number.isInteger(n) || n < 1) throw new Error("Usage: node intranet.mjs write <sprint> --out intranet.json");
      const docs = await write(db, n, spent);
      writeFileSync(args.out ?? "intranet.json", JSON.stringify(docs, null, 2));
      log(`${docs.length} documents written for Sprint ${n}.`);
    } else if (command === "save") {
      await save(db, arg ?? "intranet.json");
    } else {
      throw new Error("Usage: node intranet.mjs write <sprint> --out intranet.json | save intranet.json");
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    const usd = spent.model?.usage.usd ?? 0;
    if (usd > 0) {
      try {
        await recordSpend(db, { sprint: spent.sprint, stage: "plan", usd, note: "intranet" });
        log(`Spent ${dollars(usd)} on the intranet.`);
      } catch (error) {
        console.log(`::warning::What the intranet spent (${dollars(usd)}) was not recorded: ${error.message}`);
      }
    }
    await db.end();
  }
}
