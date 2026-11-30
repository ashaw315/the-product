#!/usr/bin/env node
// Keeps each pull request's GitHub page for the book: its description and
// conversation, printed to a PDF in the sprint's release, with its checksum.
// The changed files are not printed: GitHub's files page loads large diffs
// lazily, so a print of it held only part of the change.
//
//   node pr-pdf.mjs <sprint> <pr> [<pr> ...]          print and upload
//   node pr-pdf.mjs <sprint> <pr> --dir out --no-upload   print only
//
// The repository is public, so the pages are read as anyone sees them, with no
// sign-in. Needs GITHUB_REPOSITORY, and GITHUB_TOKEN to upload.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { releaseStore, sha256, tagFor } from "../lib/release.mjs";
import { arg } from "./lib.mjs";

export const pdfName = (sprint, pr) => `${tagFor(sprint)}-pr-${pr}.pdf`;

// The changed-files PDFs that earlier runs kept, now taken out of the record.
export const RETIRED = /-pr-\d+-files\.pdf$/;
export const isRetired = (name) => RETIRED.test(name);

export function prPages(repo, pr) {
  return [{ part: "conversation", url: `https://github.com/${repo}/pull/${pr}` }];
}

export async function printPages(repo, prs) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const out = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light", locale: "en-US" });
    for (const pr of prs) {
      for (const { part, url } of prPages(repo, pr)) {
        const page = await context.newPage();
        const res = await page.goto(url, { waitUntil: "load", timeout: 60_000 });
        if (!res || !res.ok()) throw new Error(`${url} answered ${res ? res.status() : "nothing"}.`);
        // Let lazily loaded diffs and comments arrive, then print.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 800) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 120));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(1500);
        const pdf = await page.pdf({ format: "Letter", printBackground: true, margin: { top: "0.4in", bottom: "0.4in", left: "0.4in", right: "0.4in" } });
        out.push({ pr, part, url, pdf });
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  return out;
}

async function main() {
  const [sprintArg, ...rest] = process.argv.slice(2);
  const sprint = Number(sprintArg);
  const prs = rest.filter((a) => /^\d+$/.test(a)).map(Number);
  if (!Number.isInteger(sprint) || sprint < 0 || !prs.length) {
    console.error("Usage: node pr-pdf.mjs <sprint> <pr> [<pr> ...] [--dir out] [--no-upload]");
    process.exit(1);
  }
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new Error("GITHUB_REPOSITORY is not set.");

  const printed = await printPages(repo, prs);
  const dir = arg("dir", null);
  if (dir) mkdirSync(dir, { recursive: true });

  let release = null;
  let store = null;
  if (!process.argv.includes("--no-upload")) {
    store = releaseStore({ repo, token: process.env.GITHUB_TOKEN });
    release = await store.release(sprint);
  }

  const sums = [];
  for (const { pr, pdf } of printed) {
    const name = pdfName(sprint, pr);
    sums.push(`${sha256(pdf)}  ${name}`);
    if (dir) writeFileSync(join(dir, name), pdf);
    if (store) await store.upload(release, name, pdf, "application/pdf");
    console.log(`${name}  ${(pdf.length / 1024).toFixed(0)} KB`);
  }
  const sumsName = `${tagFor(sprint)}-pr-SHA256SUMS`;
  if (dir) writeFileSync(join(dir, sumsName), `${sums.join("\n")}\n`);
  if (store) {
    // Add to the sums already in the release, so a second run keeps the first.
    const existing = (release.assets ?? []).find((a) => a.name === sumsName);
    const before = existing ? (await (await fetch(existing.browser_download_url)).text()).split("\n").filter(Boolean) : [];
    const names = new Set(sums.map((l) => l.split("  ")[1]));
    const merged = [...before.filter((l) => !names.has(l.split("  ")[1]) && !isRetired(l.split("  ")[1])), ...sums].sort((a, b) => a.split("  ")[1].localeCompare(b.split("  ")[1]));
    await store.upload(release, sumsName, Buffer.from(`${merged.join("\n")}\n`), "text/plain");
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
