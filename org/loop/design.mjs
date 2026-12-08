#!/usr/bin/env node
// The design director's steps in the daily loop.
//
//   node design.mjs plan <sprint> --out design.json [--rehearsal]
//       Before the build: on an era's first sprint, designs the era from the
//       site as it stands; then picks the visual moves for the sprint's
//       tickets. Writes nothing to the database; the loop scans the file first.
//   node design.mjs save design.json
//       Writes a plan made above: the era (designed, or its draft) and the moves.
//   node design.mjs era-file <sprint> [--file design/eras-designed.json]
//       Writes the eras designed so far to the era file, for the sprint's
//       branch. Prints whether the file changed.
//   node design.mjs compose <sprint> --dir <record-out> [--fallback] [--rehearsal]
//       Before the merge: the design director judges the first screens of
//       every page the sprint built (from <record-out>/built-files.txt), and
//       the homepage, and the check is written to the database. Outputs
//       balanced, attempt and notes.
//   node design.mjs fallback <sprint> [--strip]
//       After the last unbalanced check: sets back only the features on the
//       pages the check still flagged (and any feature sharing a file with
//       them) and keeps the rest. When that keeps nothing, or doesn't hold,
//       sets the branch back to main's pages and keeps the update and the
//       design director's rebalance fixes to the pages that stay, in new
//       commits. Outputs the carried tickets.
//       With --strip, after the fallback's own checks failed: sets the update
//       back too, so the sprint merges with only its record.
//   node design.mjs carry <sprint> --tickets PM-5-2,PM-5-3
//       Marks the features of those tickets carried: open again on the roadmap.
//   node design.mjs repair <sprint> --problems <record-out>/<tag>/problems.json
//       When the record finds a page that fails or a main action that won't
//       press, writes a failed check that names them, so the next run sends
//       the sprint back to its engineer, and after the last check to the
//       fallback, instead of stopping.
//
// Needs DATABASE_URL, ANTHROPIC_API_KEY (unless --rehearsal) and, to fetch an
// earlier sprint's views from its release, GITHUB_REPOSITORY.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { paceModel, rehearsalModel } from "../lib/model.mjs";
import { dollars, recordSpend } from "../lib/spend.mjs";
import {
  DESIGN_DIRECTOR,
  ERA_SCHEMA,
  JUDGE_SCHEMA,
  MOVES_SCHEMA,
  ask,
  eraRequest,
  judgeProblems,
  judgeRequest,
  movesProblems,
  movesRequest,
} from "../lib/design-agent.mjs";
import { eraOfSprint, eraProblems, eraStarts, resolveEras } from "../lib/era-rules.mjs";
import { tagFor } from "../lib/record.mjs";
import { loadTickets } from "./build-prompt.mjs";
import { ticketsInCommits } from "./finish-build.mjs";
import { MAX_CHECKS, stripSubject } from "./calendar.mjs";
import { arg, setOutput, summary } from "./lib.mjs";
import { PROTECTED } from "../../ci/guard.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const ERA_TRIES = 3;
// Checks before the fallback; the fallback's own check is the fourth.
export { MAX_CHECKS };
const MAX_VIEWS = 8;

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const drafts = () => readJson(join(ROOT, "design/eras.json")).eras;

// The pages to show: the homepage first, then the pages that changed most
// recently, at most MAX_VIEWS. Only pages whose view is kept.
export function pickViews(ledger, { routes = null, limit = MAX_VIEWS } = {}) {
  const pages = (ledger?.pages ?? []).filter((p) => p.files?.some((f) => f.kind === "view"));
  const want = routes ? pages.filter((p) => routes.includes(p.route)) : pages;
  const sorted = [...want].sort((a, b) => {
    if (a.route === "/") return -1;
    if (b.route === "/") return 1;
    const sa = a.files.find((f) => f.kind === "view").sprint ?? 0;
    const sb = b.files.find((f) => f.kind === "view").sprint ?? 0;
    return sb - sa || a.route.localeCompare(b.route);
  });
  return sorted.slice(0, limit).map((p) => {
    const f = p.files.find((x) => x.kind === "view");
    return { route: p.route, name: f.name, sprint: f.sprint ?? ledger.sprint, changed: p.changed };
  });
}

// Each view's JPEG: from the record's own folder when it is there, else from
// the release of the sprint that made it.
// The routes the sprint built, from the files its branch changed: a page is
// the sprint's when a file it may change (not a protected path) sits in that
// page's folder under app/. Route groups "(...)" are left out of the route,
// a folder starting "_" belongs to the page above it, and "[...]" matches any
// one segment. The homepage is always judged: every sprint's update lands
// there. Pages that changed only through the shared layout (its version line
// changes every page's HTML each sprint) are the foundation's, not the
// sprint's, and are not judged.
export function builtRoutes(files, routes) {
  const own = files.filter((f) => f.startsWith("app/") && !PROTECTED.some((re) => re.test(f)));
  const folders = own.map((f) => {
    const parts = [];
    for (const seg of f.split("/").slice(1, -1)) {
      if (seg.startsWith("_")) break;
      if (!(seg.startsWith("(") && seg.endsWith(")"))) parts.push(seg);
    }
    return parts;
  });
  const matches = (route, folder) => {
    const r = route.split("/").filter(Boolean);
    return r.length === folder.length && folder.every((seg, i) => /^\[.+\]$/.test(seg) || seg === r[i]);
  };
  return ["/", ...routes.filter((r) => r !== "/" && folders.some((f) => matches(r, f)))];
}

async function loadViews(views, dir) {
  const out = [];
  for (const v of views) {
    const local = dir && join(dir, tagFor(v.sprint), v.name);
    let data = null;
    if (local && existsSync(local)) data = readFileSync(local);
    else if (process.env.GITHUB_REPOSITORY) {
      const url = `https://github.com/${process.env.GITHUB_REPOSITORY}/releases/download/${tagFor(v.sprint)}/${v.name}`;
      const res = await fetch(url);
      if (res.ok) data = Buffer.from(await res.arrayBuffer());
      else console.log(`Skipping the view of ${v.route} (${res.status}).`);
    }
    if (data) out.push({ route: v.route, data, note: v.changed === false ? "unchanged this sprint" : null });
  }
  return out;
}

function previousLedgerOnMain(sprint) {
  for (let n = sprint - 1; n >= 0; n--) {
    const file = join(ROOT, "ledger", `${tagFor(n)}.json`);
    if (existsSync(file)) return readJson(file);
  }
  return null;
}

// The role model the departments chose for an era, when they have. Planning
// runs before the design, so an era's role model is there by its first sprint.
async function roleModelOf(db, n) {
  const [row] = await db.query(`select name, mission, practices from role_models where era = $1`, [n]).catch(() => []);
  return row ?? null;
}

async function erasNow(db) {
  const rows = await db.query(`select n, source, era from design_eras order by n`);
  return resolveEras(drafts(), rows);
}

// The era for an era's first sprint: up to ERA_TRIES designs, each checked
// against the table; the draft if none keeps the rules.
export async function designEra({ n, sprint, eras, ledger, views, model, roleModel = null }) {
  const all = drafts();
  const draft = all[n - 1];
  let problems = [];
  for (let tries = 1; tries <= ERA_TRIES; tries++) {
    const ctx = { n, sprint, eras, draft, next: all[n], ledger, views, problems, roleModel };
    const answer = await model
      .call({ task: "era", ctx, system: DESIGN_DIRECTOR, content: eraRequest(ctx), schema: ERA_SCHEMA, maxTokens: 4000 })
      .catch((e) => {
        problems = [e.message];
        return null;
      });
    if (!answer) continue;
    problems = eraProblems(answer.era, eras);
    if (!problems.length) return { n, sprint, source: "designed", era: answer.era, rationale: answer.rationale, tries, problems: [] };
  }
  return { n, sprint, source: "draft", era: null, rationale: null, tries: ERA_TRIES, problems };
}

async function plan(db, sprint, model) {
  const ledger = previousLedgerOnMain(sprint);
  const views = await loadViews(pickViews(ledger), null);
  let eras = await erasNow(db);
  const out = { sprint, era: null, moves: null };

  if (eraStarts(sprint)) {
    const n = eraOfSprint(sprint);
    const [done] = await db.query(`select n from design_eras where n = $1`, [n]);
    if (!done) {
      const roleModel = await roleModelOf(db, n);
      out.era = await designEra({ n, sprint, eras, ledger, views, model, roleModel });
      if (out.era.source === "designed") eras = eras.map((e) => (e.n === n ? out.era.era : e));
      console.log(
        out.era.source === "designed"
          ? `Era ${n} designed: ${out.era.era.name}, "${out.era.era.line}" (${out.era.tries} ${out.era.tries === 1 ? "try" : "tries"}).`
          : `Era ${n} keeps its draft after ${ERA_TRIES} tries: ${out.era.problems.join(" ")}`,
      );
    }
  }

  const era = eras[eraOfSprint(sprint) - 1];
  const [row] = await db.query(`select department from sprints where number = $1`, [sprint]);
  if (!row) throw new Error(`Sprint ${sprint} has not been planned.`);
  const { tickets } = await loadTickets(db, sprint);
  const ids = tickets.map((t) => t.id);
  const ctx = {
    sprint,
    era,
    pen: row.department,
    tickets: tickets.map(({ id, kind, title, description, element_id, route }) => ({ id, kind, title, description, element_id, route })),
    views,
  };
  const { answer, problems } = await ask(model, { task: "moves", ctx, content: movesRequest(ctx), schema: MOVES_SCHEMA, check: (a) => movesProblems(a, ids) });
  if (problems.length) console.log(`The design moves were left out: ${problems.join(" ")}`);
  else out.moves = answer;
  return out;
}

async function save(db, file) {
  const p = readJson(file);
  await db.transaction(async (tx) => {
    if (p.era) {
      await tx.query(
        `insert into design_eras (n, sprint_number, source, era, tries, problems)
         values ($1, $2, $3, $4, $5, $6) on conflict (n) do nothing`,
        [p.era.n, p.sprint, p.era.source, p.era.era ? JSON.stringify({ ...p.era.era, rationale: p.era.rationale }) : null, p.era.tries, JSON.stringify(p.era.problems)],
      );
    }
    if (p.moves) {
      await tx.query(`insert into design_moves (sprint_number, moves) values ($1, $2) on conflict (sprint_number) do nothing`, [
        p.sprint,
        JSON.stringify(p.moves),
      ]);
    }
  });
  console.log(`Saved the design for Sprint ${p.sprint}${p.era ? `: era ${p.era.n} ${p.era.source}` : ""}${p.moves ? `, ${p.moves.moves.length} moves` : ""}.`);
}

// The era file holds every era designed so far, in order. The rationale stays
// in the database; the file holds the row and where it came from.
export function eraFile(rows) {
  return {
    about: "Each era from 2 to 13 as the design director designed it on arrival, replacing its draft in eras.json. Written by the loop; never edited by hand.",
    version: 1,
    eras: rows.map((r) => {
      const era = r.era ? Object.fromEntries(Object.entries(r.era).filter(([k]) => k !== "rationale")) : undefined;
      return era ? { n: r.n, source: r.source, sprint: r.sprint_number, era } : { n: r.n, source: r.source, sprint: r.sprint_number };
    }),
  };
}

async function writeEraFile(db, sprint) {
  const file = arg("file", join(ROOT, "design/eras-designed.json"));
  const rows = await db.query(`select n, sprint_number, source, era from design_eras where sprint_number <= $1 order by n`, [sprint]);
  // Only an era's first sprint adds a row; any other sprint leaves the file alone.
  const latest = rows.at(-1);
  if (!latest || latest.sprint_number !== sprint) return setOutput("changed", "false");
  const text = `${JSON.stringify(eraFile(rows), null, 2)}\n`;
  const before = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (text === before) return setOutput("changed", "false");
  writeFileSync(file, text);
  setOutput("changed", "true");
  setOutput("message", latest.source === "designed" ? `Design era ${latest.n}: ${latest.era.name}` : `Era ${latest.n} keeps its draft`);
}

async function compose(db, sprint, model) {
  const dir = arg("dir", "record-out");
  const ledger = readJson(join(dir, tagFor(sprint), `${tagFor(sprint)}-ledger.json`));
  // The files the sprint's branch changed, listed by the record job. Without
  // that list (an older record), every page whose HTML changed is judged.
  const list = join(dir, "built-files.txt");
  const routes = existsSync(list)
    ? builtRoutes(readFileSync(list, "utf8").split("\n").filter(Boolean), ledger.pages.map((p) => p.route))
    : ["/", ...ledger.pages.filter((p) => p.changed && p.route !== "/").map((p) => p.route)];
  const views = await loadViews(pickViews(ledger, { routes, limit: 12 }), dir);
  const fallback = process.argv.includes("--fallback");
  if (fallback) {
    // The fallback is judged once. When its update is set back too, the check
    // already written stands, and the model is not asked again.
    const [done] = await db.query(`select balanced, notes from compositions where sprint_number = $1 and attempt = $2`, [sprint, MAX_CHECKS + 1]);
    if (done) {
      setOutput("balanced", String(done.balanced));
      setOutput("attempt", MAX_CHECKS + 1);
      setOutput("notes", done.notes.notes);
      const lines = [`Composition, check ${MAX_CHECKS + 1} (fallback): the update set back too; the sprint ships its record.`, done.notes.notes];
      writeFileSync(join(dir, "composition.md"), `${lines.join("\n")}\n`);
      summary(lines.join("\n"));
      return;
    }
  }
  const [last] = await db.query(`select coalesce(max(attempt), 0)::int as n from compositions where sprint_number = $1`, [sprint]);
  const attempt = fallback ? MAX_CHECKS + 1 : last.n + 1;
  if (attempt > MAX_CHECKS + 1) throw new Error(`Sprint ${sprint} has had every check it gets.`);
  const eras = await erasNow(db);
  const ctx = { sprint, era: eras[eraOfSprint(sprint) - 1], attempt, views };
  const shown = views.map((v) => v.route);
  const { answer, problems } = await ask(model, {
    task: "judge",
    ctx,
    content: judgeRequest(ctx),
    schema: JUDGE_SCHEMA,
    check: (a) => judgeProblems(a, shown),
  });
  const notes = problems.length ? { notes: `The check gave no usable answer: ${problems.join(" ")}`, rebalance: [] } : { notes: answer.notes, rebalance: answer.rebalance };
  const balanced = !problems.length && answer.balanced;
  await db.query(
    `insert into compositions (sprint_number, attempt, balanced, fallback, routes, notes) values ($1, $2, $3, $4, $5, $6)`,
    [sprint, attempt, balanced, fallback, shown, JSON.stringify(notes)],
  );
  setOutput("balanced", String(balanced));
  setOutput("attempt", attempt);
  setOutput("notes", notes.notes);
  const lines = [`Composition, check ${attempt}${fallback ? " (fallback)" : ""}: ${balanced ? "balanced" : "not balanced"}.`, notes.notes, ...notes.rebalance.map((r) => `- ${r.route}: ${r.instruction}`)];
  writeFileSync(join(dir, "composition.md"), `${lines.join("\n")}\n`);
  summary(lines.join("\n"));
}

const git = (args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();
const RECORD_PATHS = /^(public\/archive\/|ledger\/)/;

// Sets the branch back to main's pages and tests, keeping the record, in one
// commit; then lays each of the update ticket's commits back on top. If the
// update can't be laid back cleanly, the sprint keeps only the record.
async function fallback(db, sprint, { strip = false } = {}) {
  const { tickets } = await loadTickets(db, sprint);
  const update = tickets.find((t) => t.kind === "update");
  const changed = git(["diff", "--name-status", "--no-renames", "origin/main...HEAD"])
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split(/\s+/))
    .filter(([, f]) => !RECORD_PATHS.test(f));
  const subjects = sprintWork(git(["log", "--reverse", "--format=%H %s", "origin/main..HEAD"]).split("\n").filter(Boolean), sprint);
  const built = ticketsInCommits(subjects.map((l) => l.slice(41)), sprint);
  if (strip) {
    for (const [status, file] of changed) {
      if (status.startsWith("A")) git(["rm", "-q", "--", file]);
      else git(["checkout", "origin/main", "--", file]);
    }
    // The features carried when the fallback first ran; only the update goes now.
    git(["commit", "--allow-empty", "-m", stripSubject(sprint), "-m", "The sprint's checks did not pass with the update laid on main's pages. The update is set back too; the sprint ships its record."]);
    setOutput("carried", "");
    setOutput("kept", "");
    console.log(`Sprint ${sprint} sets its update back too and ships its record.`);
    return;
  }
  // First try to keep what was balanced: set back only the features on the
  // pages the last check still found out of balance. A big sprint then loses
  // only the work that failed, not everything it built.
  if (await partialFallback(db, sprint, { tickets, update, subjects })) return;
  for (const [status, file] of changed) {
    if (status.startsWith("A")) git(["rm", "-q", "--", file]);
    else git(["checkout", "origin/main", "--", file]);
  }
  git(["commit", "--allow-empty", "-m", `Sprint ${sprint}: set the pages back to main`, "-m", "The design director found the sprint out of balance after three checks. The update and the rebalance fixes are kept; the features carry to the next sprint."]);

  const setBack = git(["rev-parse", "HEAD"]);
  let kept = false;
  if (update) {
    const mine = subjects.filter((l) => l.slice(41).startsWith(`${update.id}`)).map((l) => l.slice(0, 40));
    try {
      for (const sha of mine) git(["cherry-pick", "-x", "-X", "theirs", "--allow-empty", sha]);
      const missing = missingImports(git(["diff", "--name-only", "--no-renames", setBack]).split("\n").filter(Boolean));
      if (missing.length) throw new Error(`The update imports what the pages no longer have: ${missing.join(", ")}`);
      kept = mine.length > 0;
    } catch {
      try {
        git(["cherry-pick", "--abort"]);
      } catch {}
      git(["reset", "--hard", setBack]);
      console.log(`The update ${update.id} could not be laid back on main's pages; the sprint keeps only its record.`);
    }
  }
  const fixes = keepFixes(subjects);
  const carried = built.filter((id) => tickets.find((t) => t.id === id)?.kind === "feature");
  setOutput("carried", carried.join(","));
  setOutput("kept", kept ? update.id : "");
  setOutput("fixes", fixes);
  console.log(`Sprint ${sprint} falls back: ${kept ? `${update.id} kept` : "no update kept"}, ${fixes} rebalance fixes kept, ${carried.length} features carried.`);
}

// The features to set back: those on the routes the last check flagged, and
// any other feature that changed a file one of them changed, so no file is
// left half built. byTicket: [{ id, kind, route, files }].
export function featuresToDrop(byTicket, flagged) {
  const features = byTicket.filter((t) => t.kind === "feature");
  const drop = new Set(features.filter((t) => flagged.includes(t.route)).map((t) => t.id));
  let grew = true;
  while (grew) {
    grew = false;
    const files = new Set(features.filter((t) => drop.has(t.id)).flatMap((t) => t.files));
    for (const t of features) {
      if (!drop.has(t.id) && t.files.some((f) => files.has(f))) {
        drop.add(t.id);
        grew = true;
      }
    }
  }
  return features.filter((t) => drop.has(t.id)).map((t) => t.id);
}

// Sets back only the features on the pages still out of balance, keeps the
// rest of the sprint, and lays the update back on top if it shared a file with
// them. Returns false, changing nothing, when that would keep no feature, set
// back none, or leave an import pointing at nothing; the whole sprint then
// falls back as before.
async function partialFallback(db, sprint, { tickets, update, subjects }) {
  const [check] = await db.query(
    `select notes from compositions where sprint_number = $1 and not fallback order by attempt desc limit 1`,
    [sprint],
  );
  const flagged = (check?.notes?.rebalance ?? []).map((r) => r.route);
  if (!flagged.length) return false;
  const commitsOf = (id) => subjects.filter((l) => new RegExp(`^${id}(?!\\d)`).test(l.slice(41))).map((l) => l.slice(0, 40));
  const filesOf = (shas) => [
    ...new Set(shas.flatMap((sha) => git(["diff-tree", "--no-commit-id", "--name-only", "--no-renames", "-r", sha]).split("\n").filter((f) => f && !RECORD_PATHS.test(f)))),
  ];
  const byTicket = tickets.map((t) => ({ id: t.id, kind: t.kind, route: t.route, files: filesOf(commitsOf(t.id)) }));
  const built = byTicket.filter((t) => t.kind === "feature" && t.files.length);
  const drop = featuresToDrop(built, flagged);
  if (!drop.length || drop.length === built.length) return false;

  const start = git(["rev-parse", "HEAD"]);
  const files = [...new Set(built.filter((t) => drop.includes(t.id)).flatMap((t) => t.files))];
  for (const file of files) {
    if (has("origin/main", file)) git(["checkout", "origin/main", "--", file]);
    else git(["rm", "-q", "--ignore-unmatch", "--", file]);
  }
  const kept = built.filter((t) => !drop.includes(t.id)).map((t) => t.id);
  git(["commit", "--allow-empty", "-m", `Sprint ${sprint}: set the pages back to main`, "-m", `The design director still found ${flagged.join(", ")} out of balance after three checks. The features there carry to the next sprint (${drop.join(", ")}); the rest of the sprint is kept (${kept.join(", ")}).`]);
  let keptUpdate = false;
  try {
    const shared = update && byTicket.find((t) => t.id === update.id).files.some((f) => files.includes(f));
    if (shared) {
      for (const sha of commitsOf(update.id)) git(["cherry-pick", "-x", "-X", "theirs", "--allow-empty", sha]);
    }
    keptUpdate = Boolean(update);
    const missing = missingImports(git(["diff", "--name-only", "--no-renames", "origin/main"]).split("\n").filter(Boolean));
    if (missing.length) throw new Error(`Imports point at nothing: ${missing.join(", ")}`);
  } catch (error) {
    try {
      git(["cherry-pick", "--abort"]);
    } catch {}
    git(["reset", "-q", "--hard", start]);
    console.log(`Setting back only the unbalanced pages did not hold (${error.message}); the whole sprint falls back.`);
    return false;
  }
  setOutput("carried", drop.join(","));
  setOutput("kept", keptUpdate ? update.id : "");
  setOutput("fixes", 0);
  console.log(`Sprint ${sprint} falls back on ${flagged.join(", ")} only: ${drop.length} features carried, ${kept.length} kept${keptUpdate ? `, ${update.id} kept` : ""}.`);
  return true;
}

// The record's problems, by route: "<route>: <what failed>" or "<path>: HTTP n".
export function repairItems(problems) {
  const byRoute = new Map();
  for (const p of problems) {
    const m = /^(\/[^\s:]*): (.+)$/.exec(p);
    if (!m) continue;
    byRoute.set(m[1], [...(byRoute.get(m[1]) ?? []), m[2]]);
  }
  return [...byRoute].map(([route, what]) => ({
    route,
    instruction: `Make this page and its main action work when the page first loads, as CLAUDE.md asks: the record found that ${what.map((w) => w.replace(/\.$/, "")).join("; ")}. Change nothing else.`,
  }));
}

async function repair(db, sprint) {
  const file = arg("problems", "");
  const problems = file && existsSync(file) ? readJson(file) : [];
  const items = repairItems(problems);
  if (!items.length) throw new Error("The record stopped without naming a page to repair.");
  const [last] = await db.query(`select coalesce(max(attempt), 0)::int as n from compositions where sprint_number = $1`, [sprint]);
  const attempt = last.n + 1;
  if (attempt > MAX_CHECKS) throw new Error(`Sprint ${sprint} has had every check it gets.`);
  const notes = { notes: "The record pressed every feature on the built site, and these did not work.", rebalance: items, repair: true };
  await db.query(
    `insert into compositions (sprint_number, attempt, balanced, fallback, routes, notes) values ($1, $2, false, false, $3, $4)`,
    [sprint, attempt, items.map((i) => i.route), JSON.stringify(notes)],
  );
  const lines = [`Check ${attempt}: the record found ${items.length === 1 ? "a page" : `${items.length} pages`} to repair.`, ...items.map((i) => `- ${i.route}: ${i.instruction}`)];
  summary(lines.join("\n"));
  console.log(lines.join("\n"));
}

// Lays the design director's rebalance fixes back on the pages that stay, in
// the order they were made, so the fallback keeps the layout it was steered
// toward and no page's debt grows from sprint to sprint. Each fix keeps only its
// changes to files the branch still has; a fix that touches only pages set back,
// that won't lay back cleanly, or that imports a file the branch no longer has,
// is left out. Returns how many were kept.
export function keepFixes(subjects) {
  let kept = 0;
  for (const line of subjects) {
    const sha = line.slice(0, 40);
    const subject = line.slice(41);
    if (!/^Rebalance\b/.test(subject)) continue;
    const before = git(["rev-parse", "HEAD"]);
    // No "-X theirs" here: a fix that conflicts with the pages that stay would
    // bring back the sprint's own lines around it, features included.
    try {
      git(["cherry-pick", "--no-commit", sha]);
    } catch {}
    const touched = git(["diff", "--cached", "--name-only", "--no-renames", before])
      .split("\n")
      .concat(git(["diff", "--name-only", "--diff-filter=U"]).split("\n"))
      .filter(Boolean);
    let clean = true;
    for (const file of new Set(touched)) {
      if (has(before, file)) continue;
      git(["rm", "-q", "-f", "--ignore-unmatch", "--", file]);
    }
    if (git(["diff", "--name-only", "--diff-filter=U"])) clean = false;
    if (clean && missingImports(git(["diff", "--cached", "--name-only", "--no-renames", before]).split("\n").filter(Boolean)).length) clean = false;
    const staged = clean && git(["diff", "--cached", "--name-only", before]);
    if (!staged) {
      try {
        git(["cherry-pick", "--quit"]);
      } catch {}
      git(["reset", "-q", "--hard", before]);
      continue;
    }
    try {
      git(["cherry-pick", "--quit"]);
    } catch {}
    git(["commit", "-q", "-m", `Keep the fix: ${subject}`, "-m", `The design director's rebalance, laid back on the pages that stay (from ${sha.slice(0, 7)}).`]);
    kept++;
  }
  return kept;
}

// The sprint's own commits, oldest first: everything before an earlier
// fallback's set-back, so a second fallback starts from the same work as the
// first and never lays back what the first one laid back.
export function sprintWork(subjects, sprint) {
  const i = subjects.findIndex((l) => l.slice(41) === `Sprint ${sprint}: set the pages back to main`);
  return i === -1 ? subjects : subjects.slice(0, i);
}

const isFile = (p) => existsSync(p) && statSync(p).isFile();
const CODE = /\.(m?[jt]sx?)$/;
const RESOLVE = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".json", ".css", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];

// The site's own imports, in these files as they stand in the working tree,
// that point at nothing: "@/..." from the repository root, "./..." and
// "../..." from the file. Read as text; nothing is run.
export function missingImports(files, root = process.cwd()) {
  const missing = [];
  for (const file of files) {
    if (!CODE.test(file)) continue;
    const path = join(root, file);
    if (!existsSync(path)) continue;
    const text = readFileSync(path, "utf8");
    for (const [, spec] of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
      let base;
      if (spec.startsWith("@/")) base = join(root, spec.slice(2));
      else if (spec.startsWith(".")) base = join(path, "..", spec);
      else continue;
      if (!RESOLVE.some((ext) => isFile(base + ext))) missing.push(`${file}: ${spec}`);
    }
  }
  return missing;
}

const has = (commit, file) => {
  try {
    execFileSync("git", ["cat-file", "-e", `${commit}:${file}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

async function carry(db, sprint) {
  const ids = (arg("tickets", "") || "").split(",").filter(Boolean);
  if (!ids.length) return console.log("Nothing to carry.");
  await db.transaction(async (tx) => {
    const items = await tx.query(
      `select t.roadmap_id from tickets t where t.sprint_number = $1 and t.kind = 'feature' and t.id = any($2) and t.roadmap_id is not null`,
      [sprint, ids],
    );
    for (const { roadmap_id } of items) {
      const [latest] = await tx.query(
        `select event from roadmap_events where item_id = $1 and event in ('built', 'carried', 'shipped') order by id desc limit 1`,
        [roadmap_id],
      );
      if (latest?.event === "built") {
        await tx.query(`insert into roadmap_events (item_id, sprint_number, event) values ($1, $2, 'carried')`, [roadmap_id, sprint]);
      }
    }
  });
  console.log(`Carried ${ids.length} features of Sprint ${sprint} to the next plan.`);
}

async function main() {
  const [command, target] = process.argv.slice(2);
  const rehearsal = process.argv.includes("--rehearsal");
  const db = connect();
  // The model the step used, so what its calls cost is recorded even when the
  // step fails partway.
  let used = null;
  try {
    if (command === "save") return await save(db, target);
    const sprint = Number(target);
    // Sprint 0's composition can be checked (CI does), nothing else of it.
    const lowest = command === "compose" ? 0 : 1;
    if (!Number.isInteger(sprint) || sprint < lowest) throw new Error("Usage: node design.mjs <plan|save|era-file|compose|fallback|carry|repair> <sprint>");
    const model = async () => (used = rehearsal ? rehearsalModel() : await paceModel(db, sprint));
    if (command === "plan") {
      const out = await plan(db, sprint, await model());
      writeFileSync(arg("out", "design.json"), JSON.stringify(out, null, 2));
    } else if (command === "era-file") await writeEraFile(db, sprint);
    else if (command === "compose") await compose(db, sprint, await model());
    else if (command === "fallback") await fallback(db, sprint, { strip: process.argv.includes("--strip") });
    else if (command === "carry") await carry(db, sprint);
    else if (command === "repair") await repair(db, sprint);
    else throw new Error(`Unknown step ${command}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    const usd = used?.usage.usd ?? 0;
    if (usd > 0) {
      const stage = command === "compose" ? "compose" : "design";
      try {
        await recordSpend(db, { sprint: Number(target), stage, usd });
        console.log(`Spent ${dollars(usd)} on the ${stage === "compose" ? "composition check" : "design"}.`);
      } catch (error) {
        console.log(`::warning::What the ${stage} step spent (${dollars(usd)}) was not recorded: ${error.message}`);
      }
    }
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
