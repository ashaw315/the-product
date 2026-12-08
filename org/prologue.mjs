#!/usr/bin/env node
// The prologue: the work before Sprint 1, kept in the Sprint 0 release
// (sprint-0000) with the same files and checksums as any sprint.
//
//   run 1     its saved data, the captures it kept, and its last pages as the
//             live site still shows them (run this before the live reset)
//   eras      a specimen of each of the eras as designed before
//             Sprint 1, from design/eras.json
//   PRs       every pull request merged into main from #12 on: its title, its
//             description and a PDF of its GitHub page (the changed-files
//             PDFs earlier runs kept are taken out, with their checksums)
//   extra     any other files given with --extra (the design pass's
//             directions and motion demo, which live outside the repo)
//
//   node prologue.mjs [--data run-1-data.json] [--site https://…] [--from-pr 12]
//                     [--extra dir] [--out dir] [--no-upload] [--publish]
//
// Without --data, run 1's data is read from the release, where it was put
// once. The release stays a draft unless --publish is given. Needs
// GITHUB_REPOSITORY, and GITHUB_TOKEN to read the pull requests and upload.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { releaseStore, sha256, slugFor, tagFor } from "./lib/release.mjs";
import { isRetired, pdfName, printPages } from "./loop/pr-pdf.mjs";
import { arg } from "./loop/lib.mjs";
import { printWhole } from "./lib/print.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TAG = tagFor(0);
const DATA_NAME = `${TAG}-run1-data.json`;

// The pages run 1's site had, which its last capture keeps.
export const RUN1_ROUTES = ["/", "/changelog", "/evolution", "/org", "/research", "/roadmap", "/specs", "/status"];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const caseOf = (text, c) =>
  c === "upper" ? text.toUpperCase() : c === "lower" ? text.toLowerCase() : c === "title" ? text.replace(/\b\w/g, (m) => m.toUpperCase()) : text;

// One era's specimen: its line, its own heading, its palette and its nine
// columns, set in its face on its ground.
export function specimenHtml(era, house) {
  const p = era.palette;
  const font =
    era.family === "Newsreader"
      ? `"Newsreader", Georgia, serif`
      : `"Archivo", "Helvetica Neue", Arial, sans-serif`;
  const rows = house.columns
    .map((c) => {
      const v = c === "palette" ? Object.entries(p).map(([k, x]) => `${k} ${x}`).join(", ") : era[c];
      return `<tr><th>${esc(c)}</th><td>${esc(typeof v === "object" ? JSON.stringify(v) : v)}</td></tr>`;
    })
    .join("");
  const swatches = Object.entries(p)
    .map(([k, x]) => `<div class="sw"><i style="background:${esc(x)}"></i><span>${esc(k)}<br>${esc(x)}</span></div>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Era ${era.n}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Newsreader:opsz,wght@6..72,200..800&display=block">
<style>
@page { size: 1280px 900px; margin: 0 }
* { box-sizing: border-box; margin: 0 }
html, body { width: 1280px; height: 900px; background: ${p.ground}; color: ${p.ink}; }
body { font-family: ${font}; font-stretch: ${era.width}%; padding: 72px 88px; display: grid; grid-template-rows: auto 1fr auto; gap: 40px; text-align: ${era.align === "center" ? "center" : "left"}; }
header { display: flex; justify-content: space-between; font-size: 14px; letter-spacing: .08em; text-transform: uppercase; border-bottom: ${era.rule.includes("double") ? "4px double" : era.rule.includes("heavy") ? "6px solid" : "1px solid"} ${p.accent}; padding-bottom: 12px; }
.line { font-size: ${era.size}px; font-weight: ${era.weight}; letter-spacing: ${era.tracking}; line-height: 1.02; }
.line span { display: block }
h2 { font-size: 30px; font-weight: ${era.weight}; color: ${p.accent}; margin-top: 28px; letter-spacing: ${era.tracking}; }
footer { display: grid; grid-template-columns: 1fr 1.4fr; gap: 48px; align-items: end; text-align: left; }
.sws { display: flex; gap: 18px }
.sw i { display: block; width: 72px; height: 72px; border-radius: ${era.radius}; border: 1px solid ${p.ink}22 }
.sw span { display: block; font-size: 11px; margin-top: 6px; font-family: ui-monospace, monospace }
table { border-collapse: collapse; font-size: 12px; font-family: ui-monospace, monospace; width: 100% }
th, td { text-align: left; padding: 4px 8px 4px 0; border-top: 1px solid ${p.second}; vertical-align: top }
th { width: 90px; font-weight: 600 }
</style></head><body>
<header><span>Era ${era.n} of ${house.eras.length}</span><span>${esc(era.name)}</span><span>Sprints ${esc(era.sprints.join(" to "))}</span></header>
<main><p class="line">${house.line_break.map((l) => `<span>${esc(l)}</span>`).join("")}</p><h2>${esc(caseOf(era.line, era.case))}</h2></main>
<footer><div class="sws">${swatches}</div><table>${rows}</table></footer>
</body></html>`;
}

async function withBrowser(work) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    return await work(browser);
  } finally {
    await browser.close();
  }
}

async function eraSpecimens(browser) {
  const house = JSON.parse(readFileSync(join(ROOT, "design", "eras.json"), "utf8"));
  const out = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const era of house.eras) {
    await page.setContent(specimenHtml(era, house), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const n = String(era.n).padStart(2, "0");
    out.push({ name: `${TAG}-era-${n}.png`, data: await page.screenshot(), type: "image/png" });
    out.push({ name: `${TAG}-era-${n}.pdf`, data: await page.pdf({ width: "1280px", height: "900px", printBackground: true }), type: "application/pdf" });
  }
  return out;
}

async function lastPages(browser, site) {
  const out = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  for (const route of RUN1_ROUTES) {
    const page = await context.newPage();
    const res = await page.goto(`${site}${route}`, { waitUntil: "networkidle", timeout: 60_000 }).catch(() => null);
    if (!res || !res.ok()) {
      console.log(`${route}: not on the live site, skipped`);
      await page.close();
      continue;
    }
    await page.waitForTimeout(1500);
    const slug = slugFor(route);
    out.push({ name: `${TAG}-run1-last-${slug}.png`, data: await page.screenshot({ fullPage: true }), type: "image/png" });
    // One sheet cut to the page's own height, as the record prints.
    const pdf = await printWhole(page, { width: 1280, minHeight: 900 });
    out.push({ name: `${TAG}-run1-last-${slug}.pdf`, data: pdf, type: "application/pdf" });
    await page.close();
  }
  return out;
}

async function run1Captures(data) {
  const out = [];
  for (const c of data.captures ?? []) {
    const res = await fetch(c.image_url);
    if (!res.ok) {
      console.log(`Run 1's capture of ${c.page} (Sprint ${c.sprint_number}) is gone: HTTP ${res.status}`);
      continue;
    }
    out.push({
      name: `${TAG}-run1-sprint-${String(c.sprint_number).padStart(2, "0")}-${slugFor(c.page)}.png`,
      data: Buffer.from(await res.arrayBuffer()),
      type: "image/png",
    });
  }
  return out;
}

async function mergedPulls(repo, token, from) {
  const headers = { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" };
  const pulls = [];
  for (let page = 1; page <= 10; page++) {
    const res = await fetch(`https://api.github.com/repos/${repo}/pulls?state=closed&base=main&per_page=100&page=${page}`, { headers });
    if (!res.ok) throw new Error(`Listing pull requests: HTTP ${res.status}`);
    const list = await res.json();
    pulls.push(...list.filter((p) => p.merged_at && p.number >= from));
    if (list.length < 100) break;
  }
  return pulls
    .sort((a, b) => a.number - b.number)
    .map((p) => ({ number: p.number, title: p.title, body: p.body ?? "", merged_at: p.merged_at, url: p.html_url }));
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo) throw new Error("GITHUB_REPOSITORY is not set.");
  const upload = !process.argv.includes("--no-upload");
  const outDir = arg("out", null);
  const site = arg("site", null)?.replace(/\/$/, "");
  const from = Number(arg("from-pr", "12"));

  const store = upload ? releaseStore({ repo, token }) : null;
  let release = store ? await store.release(0, { draft: true }) : null;

  // Run 1's data: from --data, or the copy already in the release.
  let dataBuf = null;
  const dataPath = arg("data", null);
  if (dataPath) dataBuf = readFileSync(dataPath);
  else if (release) {
    const asset = (release.assets ?? []).find((a) => a.name === DATA_NAME);
    if (asset) {
      const res = await fetch(asset.url, { headers: { authorization: `Bearer ${token}`, accept: "application/octet-stream" } });
      if (res.ok) dataBuf = Buffer.from(await res.arrayBuffer());
    }
  }
  if (!dataBuf) throw new Error(`Run 1's data is needed: pass --data, or put ${DATA_NAME} in the ${TAG} release.`);
  const data = JSON.parse(dataBuf.toString("utf8"));

  const files = [{ name: DATA_NAME, data: dataBuf, type: "application/json" }];
  files.push(...(await run1Captures(data)));

  await withBrowser(async (browser) => {
    files.push(...(await eraSpecimens(browser)));
    if (site) files.push(...(await lastPages(browser, site)));
  });

  if (token) {
    const pulls = await mergedPulls(repo, token, from);
    files.push({ name: `${TAG}-prs.json`, data: Buffer.from(`${JSON.stringify(pulls, null, 2)}\n`), type: "application/json" });
    for (const { pr, pdf } of await printPages(repo, pulls.map((p) => p.number))) {
      files.push({ name: pdfName(0, pr), data: pdf, type: "application/pdf" });
    }
  }

  const extra = arg("extra", null);
  if (extra && existsSync(extra)) {
    for (const f of readdirSync(extra)) {
      const name = `${TAG}-design-${basename(f).replace(/[^A-Za-z0-9._-]/g, "-")}`;
      files.push({ name, data: readFileSync(join(extra, f)), type: "application/octet-stream" });
    }
  }

  // The checksums cover every file in the prologue, the earlier ones included.
  const sumsName = `${TAG}-SHA256SUMS`;
  const sums = new Map();
  if (release) {
    const asset = (release.assets ?? []).find((a) => a.name === sumsName);
    if (asset) {
      const res = await fetch(asset.url, { headers: { authorization: `Bearer ${token}`, accept: "application/octet-stream" } });
      if (res.ok) for (const line of (await res.text()).split("\n").filter(Boolean)) sums.set(line.split("  ")[1], line.split("  ")[0]);
    }
  }
  for (const name of [...sums.keys()]) if (isRetired(name)) sums.delete(name);
  if (store) {
    for (const { name } of (release.assets ?? []).filter((a) => isRetired(a.name))) {
      await store.remove(release, name);
      console.log(`${name}  taken out`);
    }
  }
  if (outDir) mkdirSync(outDir, { recursive: true });
  for (const f of files) {
    sums.set(f.name, sha256(f.data));
    if (outDir) writeFileSync(join(outDir, f.name), f.data);
    if (store) await store.upload(release, f.name, f.data, f.type);
    console.log(`${f.name}  ${(f.data.length / 1024).toFixed(0)} KB`);
  }
  const sumsText = `${[...sums].sort(([a], [b]) => a.localeCompare(b)).map(([n, h]) => `${h}  ${n}`).join("\n")}\n`;
  if (outDir) writeFileSync(join(outDir, sumsName), sumsText);
  if (store) await store.upload(release, sumsName, Buffer.from(sumsText), "text/plain");

  if (store && process.argv.includes("--publish")) {
    await store.publish(release);
    console.log(`${TAG} is published.`);
  } else if (store) {
    console.log(`${TAG} is kept as a draft.`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
