#!/usr/bin/env node
// Captures every page of the live product for the current sprint: a full-page
// PNG at 2x of each route, in capture mode (every scene at its end state).
// The files and a SHA-256 manifest go to the sprint's GitHub release, and
// each page's capture is recorded in the captures table.
//
//   node capture.mjs             capture, store and record
//   node capture.mjs --dry-run   capture to ./captures only
//
// Needs DATABASE_URL, SITE_URL (defaults to the live site), and for storing,
// GITHUB_TOKEN and GITHUB_REPOSITORY.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { connect } from "./lib/db.mjs";
import { SPINE_ROUTES } from "./lib/roadmap.mjs";
import { releaseStore, sha256, slugFor, tagFor } from "./lib/release.mjs";

const { values: args } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    out: { type: "string", default: "captures" },
  },
});

const SITE = (process.env.SITE_URL || "https://the-product-red.vercel.app").replace(/\/$/, "");
const VIEWPORT = { width: 1280, height: 900 };

const db = connect();
try {
  const [{ n }] = await db.query(
    `select coalesce(max(number) filter (where number = 0 or built_at is not null), 0)::int as n from sprints`,
  );
  const shipped = await db.query(
    `select distinct i.route from roadmap_items i
       join roadmap_events e on e.item_id = i.id and e.event = 'shipped'`,
  );
  const routes = [...new Set(["/", ...SPINE_ROUTES, ...shipped.map((r) => r.route)])];
  const dir = join(args.out, tagFor(n));
  mkdirSync(dir, { recursive: true });
  console.log(`Capturing Sprint ${n} from ${SITE}: ${routes.length} pages.`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  const files = [];
  for (const route of routes) {
    try {
      await page.goto(`${SITE}${route}?capture=1`, { waitUntil: "networkidle", timeout: 30000 });
      const buffer = await page.screenshot({ fullPage: true });
      const name = `${tagFor(n)}-${slugFor(route)}.png`;
      writeFileSync(join(dir, name), buffer);
      files.push({ route, name, buffer, bytes: buffer.length, sha256: sha256(buffer) });
      console.log(`  captured ${route}`);
    } catch (error) {
      console.error(`  could not capture ${route}: ${error.message}`);
    }
  }
  await browser.close();

  const manifest = {
    sprint: n,
    site: SITE,
    captured_at: new Date().toISOString(),
    files: files.map(({ route, name, bytes, sha256 }) => ({ route, name, bytes, sha256 })),
  };
  const manifestBuffer = Buffer.from(JSON.stringify(manifest, null, 2));
  writeFileSync(join(dir, "manifest.json"), manifestBuffer);

  if (args["dry-run"]) {
    console.log(`Dry run: ${files.length} captures and the manifest are in ${dir}.`);
  } else {
    const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
    const release = await store.release(n);
    for (const f of files) {
      const url = await store.upload(release, f.name, f.buffer, "image/png");
      await db.query(
        `insert into captures (sprint_number, page, image_url)
         select $1, $2, $3 where not exists (
           select 1 from captures where sprint_number = $1 and page = $2 and image_url = $3)`,
        [n, f.route, url],
      );
    }
    await store.upload(release, "manifest.json", manifestBuffer, "application/json");
    console.log(`Stored ${files.length} captures in release ${tagFor(n)}.`);
  }
  if (files.length < routes.length) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
