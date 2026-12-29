#!/usr/bin/env node
// Records every page of a sprint's build before it merges. With the build
// running (next start), it walks the site from the homepage and every static
// page under app/, and for each route:
//   - freezes it as static HTML at public/archive/sprint-NNNN/<route>/, its
//     styles, fonts and images copied once into public/archive/_assets/;
//   - checks it against the last sprint's copy; a page that didn't change is
//     confirmed by its checksum and points to the copy it matches;
//   - for a page that changed: a full-page PNG at 2x, a vector PDF of one
//     page cut to the page's height, and (on the homepage) a crop of the
//     line, measured for ink from the pixels against the era's ground, and a
//     first-screen JPEG at 1x (the "view") for the design director's
//     composition check;
//   - reads every element (data-element) with its ink and reach, and presses
//     the page's main action (data-action="main"), if it has one.
// It writes the ledger (ledger/sprint-NNNN.json), the archive's manifest and
// the print files with their checksums. Nothing is written to the database
// here: the ship step does that from the ledger once the sprint merges.
//
//   node record.mjs --sprint 3 [--site http://127.0.0.1:3000] [--out record-out]

import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { printWhole } from "./lib/print.mjs";
import {
  MAX_ROUTES,
  archiveFile,
  archivePath,
  assetName,
  assetUrls,
  buildLedger,
  cssUrls,
  freezeHtml,
  mergeManifest,
  pageMatcher,
  previousLedger,
  rewriteCss,
  routeOf,
  routesFromApp,
  sha256,
  siteMap,
  stubHtml,
  tagFor,
} from "./lib/record.mjs";

const { values: args } = parseArgs({
  options: {
    sprint: { type: "string" },
    site: { type: "string", default: "http://127.0.0.1:3000" },
    out: { type: "string", default: "record-out" },
    root: { type: "string", default: fileURLToPath(new URL("..", import.meta.url)) },
  },
});

const sprint = Number(args.sprint);
if (!Number.isInteger(sprint) || sprint < 0) {
  console.error("Usage: node record.mjs --sprint N [--site URL] [--out DIR]");
  process.exit(2);
}

const ROOT = resolve(args.root);
const SITE = args.site.replace(/\/$/, "");
const TAG = tagFor(sprint);
const OUT = resolve(args.out, TAG);
const VIEWPORT = { width: 1280, height: 900 };
const PLACEHOLDER = "sprint-____";

const previous = previousLedger(ROOT, sprint);
const before = new Map((previous?.pages ?? []).map((p) => [p.route, p]));
const collections = JSON.parse(readFileSync(join(ROOT, "app/collections.json"), "utf8")).collections ?? {};

mkdirSync(OUT, { recursive: true });
mkdirSync(join(ROOT, "public/archive/_assets"), { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2, reducedMotion: "reduce" });
const page = await context.newPage();
const analysis = await browser.newPage();
await analysis.setContent("<!doctype html><title>measure</title>");

const names = new Map(); // site path -> archive file name
const problems = [];

// Copies one of the site's files into the archive, once, and returns its name.
async function keep(path) {
  if (names.has(path)) return names.get(path);
  const res = await context.request.get(`${SITE}${path}`);
  if (!res.ok()) {
    problems.push(`${path}: HTTP ${res.status()}`);
    names.set(path, null);
    return null;
  }
  let body = await res.body();
  if ((res.headers()["content-type"] ?? "").includes("text/css") || path.split("?")[0].endsWith(".css")) {
    const css = body.toString("utf8");
    const url = `${SITE}${path}`;
    for (const inner of cssUrls(css, url)) await keep(inner);
    body = Buffer.from(rewriteCss(css, url, names));
  }
  const name = assetName(path, body);
  const file = join(ROOT, "public/archive/_assets", name);
  if (!existsSync(file)) writeFileSync(file, body);
  names.set(path, name);
  return name;
}

// Ink: the share of pixels that differ from the ground, for the whole page and
// for each element's box. Reach: the share of the first screen an element
// covers. Measured from the 2x screenshot in a blank page's canvas.
async function measure(png, ground, boxes) {
  return analysis.evaluate(
    async ({ b64, ground, boxes, viewport }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const cssWidth = img.width / 2;
      const scale = Math.min(1, 640 / cssWidth); // canvas px per css px
      const w = Math.max(1, Math.round(cssWidth * scale));
      const h = Math.max(1, Math.round((img.height / 2) * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const ink = (x0, y0, x1, y1) => {
        const ax = Math.max(0, Math.floor(x0 * scale));
        const ay = Math.max(0, Math.floor(y0 * scale));
        const bx = Math.min(w, Math.ceil(x1 * scale));
        const by = Math.min(h, Math.ceil(y1 * scale));
        let n = 0;
        let all = 0;
        for (let y = ay; y < by; y++) {
          for (let x = ax; x < bx; x++) {
            const i = (y * w + x) * 4;
            all++;
            if (Math.abs(data[i] - ground[0]) + Math.abs(data[i + 1] - ground[1]) + Math.abs(data[i + 2] - ground[2]) > 48) n++;
          }
        }
        return all ? n / all : 0;
      };
      const round = (x) => Math.round(x * 1000) / 1000;
      const screen = viewport.width * viewport.height;
      return {
        ink: round(ink(0, 0, cssWidth, img.height / 2)),
        boxes: boxes.map((b) => {
          const visW = Math.max(0, Math.min(b.x + b.width, viewport.width) - Math.max(b.x, 0));
          const visH = Math.max(0, Math.min(b.y + b.height, viewport.height) - Math.max(b.y, 0));
          return {
            id: b.id,
            ink: round(ink(b.x, b.y, b.x + b.width, b.y + b.height)),
            reach: round((visW * visH) / screen),
          };
        }),
      };
    },
    { b64: png.toString("base64"), ground, boxes, viewport: VIEWPORT },
  );
}

// What the page holds once every scene has reached its end state.
async function read() {
  return page.evaluate(() => {
    const parse = (c) => (c.match(/\d+(\.\d+)?/g) ?? []).map(Number);
    const bg = (el) => {
      const c = getComputedStyle(el).backgroundColor;
      const p = parse(c);
      return p.length >= 3 && (p.length < 4 || p[3] > 0) ? p.slice(0, 3) : null;
    };
    const ground = bg(document.body) ?? bg(document.documentElement) ?? [255, 255, 255];
    const elements = [...document.querySelectorAll("[data-element]")].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        id: el.getAttribute("data-element"),
        label: el.getAttribute("data-label") || el.getAttribute("aria-label") || null,
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        width: r.width,
        height: r.height,
      };
    });
    return {
      ground,
      elements,
      links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
      height: Math.ceil(document.documentElement.scrollHeight),
      reversals: document.querySelectorAll(".reversal").length,
      action: !!document.querySelector('[data-action="main"]'),
    };
  });
}

async function press(route) {
  const failures = [];
  const onResponse = (res) => {
    if (res.url().startsWith(SITE) && res.status() >= 500) failures.push(`HTTP ${res.status()} from ${new URL(res.url()).pathname}`);
  };
  const onError = (error) => failures.push(error.message);
  await open(`${SITE}${route}?capture=1`);
  page.on("response", onResponse);
  page.on("pageerror", onError);
  try {
    await page.locator('[data-action="main"]').first().click({ timeout: 10000 });
    await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  } catch (error) {
    failures.push(error.message.split("\n")[0]);
  } finally {
    page.off("response", onResponse);
    page.off("pageerror", onError);
  }
  if (failures.length) problems.push(`${route}: its main action failed: ${failures.join("; ")}`);
  return { pressed: true, ok: failures.length === 0 };
}

// Opens a page and waits for it to settle. A page can keep the network busy
// past "networkidle" (the router fetching ahead for its links), so the wait
// for a quiet network is bounded and never fails the record on its own.
async function open(target) {
  const res = await page.goto(target, { waitUntil: "load", timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  return res;
}

const files = [];
function keepFile(name, buffer, kind, route) {
  writeFileSync(join(OUT, name), buffer);
  const f = { kind, route, name, sha256: sha256(buffer), bytes: buffer.length, sprint };
  files.push(f);
  return f;
}

// Visit the homepage first, then every page it leads to, then any static page
// nothing links to yet.
const fromApp = routesFromApp(join(ROOT, "app"));
const hasPage = pageMatcher(join(ROOT, "app"));
const unbuilt = new Set();
const queue = ["/"];
const seen = new Set(queue);
const links = new Map();
const visited = [];
const pages = [];

async function visit(route) {
  const url = `${SITE}${route}`;
  const res = await open(`${url}?capture=1`);
  if (!res || res.status() >= 400) {
    problems.push(`${route}: HTTP ${res?.status() ?? "no response"}`);
    return;
  }
  await page.evaluate(() => document.fonts.ready);
  const html = await page.content();
  const state = await read();

  const out = [];
  for (const href of state.links) {
    const r = routeOf(href, url);
    if (!r || out.includes(r)) continue;
    if (!hasPage(r)) {
      unbuilt.add(r);
      continue;
    }
    out.push(r);
  }
  links.set(route, out);
  for (const r of out) {
    if (!seen.has(r) && seen.size < MAX_ROUTES) {
      seen.add(r);
      queue.push(r);
    }
  }

  for (const path of assetUrls(html, url)) await keep(path);
  visited.push({ route, html, url, state });
}

while (queue.length) await visit(queue.shift());
for (const route of fromApp) {
  if (!seen.has(route) && seen.size < MAX_ROUTES) {
    seen.add(route);
    await visit(route);
  }
}

if (unbuilt.size) console.log(`Links to work not built yet, left out of the record: ${[...unbuilt].sort().join(", ")}`);

const routes = new Set(visited.map((v) => v.route));
const map = siteMap(links);

for (const { route, html, url, state } of visited) {
  const frozen = freezeHtml(html, { pageUrl: url, sprint: PLACEHOLDER, routes, names });
  const htmlSha = sha256(frozen);
  const last = before.get(route);
  const changed = !last || last.html_sha256 !== htmlSha;
  const file = join(ROOT, archiveFile(TAG, route));
  mkdirSync(dirname(file), { recursive: true });

  const entry = {
    route,
    depth: map.depth.has(route) ? map.depth.get(route) : null,
    linked_from: map.from.get(route) ?? null,
    html_sha256: htmlSha,
    changed,
    archive: changed ? archivePath(TAG, route) : last.archive,
    height: state.height,
    reversals: state.reversals,
    action: state.action,
    ink: last?.ink ?? 0,
    elements: [],
    files: changed ? [] : last.files,
  };

  if (changed) {
    writeFileSync(file, frozen.replaceAll(PLACEHOLDER, TAG));
    await open(`${url}?capture=1`);
    await page.evaluate(() => document.fonts.ready);
    const slug = route === "/" ? "home" : route.slice(1).replace(/\//g, "_");
    const png = await page.screenshot({ fullPage: true });
    entry.files.push(keepFile(`${TAG}-${slug}.png`, png, "png", route));
    // The first screen at 1x, as the design director sees the page.
    const view = await page.screenshot({ type: "jpeg", quality: 82, scale: "css" });
    entry.files.push(keepFile(`${TAG}-${slug}-view.jpg`, view, "view", route));
    const pdf = await printWhole(page, { width: VIEWPORT.width, minHeight: VIEWPORT.height });
    entry.files.push(keepFile(`${TAG}-${slug}.pdf`, pdf, "pdf", route));
    if (route === "/") {
      const line = page.locator('[data-element="home.line"]').first();
      if (await line.count()) entry.files.push(keepFile(`${TAG}-line.png`, await line.screenshot(), "line", route));
    }
    const measured = await measure(png, state.ground, state.elements);
    entry.ink = measured.ink;
    const byId = new Map(measured.boxes.map((b) => [b.id, b]));
    entry.elements = state.elements.map((e) => ({
      id: e.id,
      label: e.label,
      first_screen: e.y < VIEWPORT.height && e.y + e.height > 0,
      ink: byId.get(e.id)?.ink ?? 0,
      reach: byId.get(e.id)?.reach ?? 0,
    }));
  } else {
    writeFileSync(file, stubHtml(last.archive));
    entry.elements = last.elements;
  }

  if (state.action) entry.press = await press(route);
  pages.push(entry);
  console.log(`  ${changed ? "recorded" : "unchanged"} ${route}${entry.press ? (entry.press.ok ? " · main action pressed" : " · main action failed") : ""}`);
}

await browser.close();

const ledger = buildLedger({ sprint, recordedAt: new Date().toISOString(), site: SITE, pages, collections });
mkdirSync(join(ROOT, "ledger"), { recursive: true });
const ledgerText = `${JSON.stringify(ledger, null, 2)}\n`;
writeFileSync(join(ROOT, "ledger", `${TAG}.json`), ledgerText);
writeFileSync(join(OUT, `${TAG}-ledger.json`), ledgerText);

const manifestFile = join(ROOT, "public/archive/manifest.json");
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : null;
writeFileSync(manifestFile, `${JSON.stringify(mergeManifest(manifest, ledger), null, 2)}\n`);

const sums = [...files.map((f) => `${f.sha256}  ${f.name}`), `${sha256(ledgerText)}  ${TAG}-ledger.json`].join("\n");
writeFileSync(join(OUT, "SHA256SUMS"), `${sums}\n`);

const t = ledger.totals;
console.log(
  `Recorded Sprint ${sprint}: ${t.routes} pages (${t.changed} changed), site map ${t.depth} deep, ${t.elements} elements, ${t.features} features, ink ${t.ink}.`,
);
// The loop reads these to send a sprint with a broken feature back to its
// engineer (design.mjs repair).
writeFileSync(join(OUT, "problems.json"), `${JSON.stringify(problems, null, 2)}\n`);
if (problems.length) {
  console.error("Problems:");
  for (const p of problems) console.error(`  ${p}`);
  process.exitCode = 1;
}
