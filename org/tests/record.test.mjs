import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  archiveFile,
  archivePath,
  assetName,
  assetUrls,
  buildLedger,
  cssUrls,
  eraForSprint,
  freezeHtml,
  mergeManifest,
  previousLedger,
  rewriteCss,
  routeOf,
  routesFromApp,
  pageMatcher,
  siteMap,
  stubHtml,
} from "../lib/record.mjs";

test("finds every static page under app/, past route groups, leaving dynamic ones to the crawl", () => {
  const app = mkdtempSync(join(tmpdir(), "app-"));
  const page = (...dirs) => {
    mkdirSync(join(app, ...dirs), { recursive: true });
    writeFileSync(join(app, ...dirs, "page.tsx"), "");
  };
  page();
  page("(spine)", "roadmap");
  page("(spine)", "specs", "[sprint]");
  page("pricing", "teams");
  page("_private");
  mkdirSync(join(app, "(spine)", "api", "store"), { recursive: true });
  writeFileSync(join(app, "(spine)", "api", "store", "route.ts"), "");
  assert.deepEqual(routesFromApp(app), ["/", "/pricing/teams", "/roadmap"]);
});

test("reads only same-site page links", () => {
  const at = "http://127.0.0.1:3000/roadmap";
  assert.equal(routeOf("/specs/3?x=1#top", at), "/specs/3");
  assert.equal(routeOf("teams/", "http://127.0.0.1:3000/pricing/"), "/pricing/teams");
  assert.equal(routeOf("/", at), "/");
  assert.equal(routeOf("https://example.com/", at), null);
  assert.equal(routeOf("/api/store/votes", at), null);
  assert.equal(routeOf("/archive/sprint-0001", at), null);
  assert.equal(routeOf("/archive", at), null);
  assert.equal(routeOf("/report.pdf", at), null);
  assert.equal(routeOf("mailto:a@b.c", at), null);
});

test("freezes a page: no scripts, its files from the archive, its links within the same sprint", () => {
  const at = "http://127.0.0.1:3000/";
  const html = `<html><head><link rel="stylesheet" href="/_next/static/css/a.css"><link rel="preload" as="script" href="/_next/x.js"><script src="/_next/x.js"></script><script>self.__next_f=[]</script></head><body><img src="/_next/image?url=%2Fa.png&amp;w=640" srcset="/_next/image?url=%2Fa.png&amp;w=640 1x, /b.png 2x"><a href="/roadmap">r</a><a href="/gone">g</a><a href="https://x.org">x</a><div style="background:url('/bg.png')"></div></body></html>`;
  const urls = assetUrls(html, at);
  assert.deepEqual(urls, ["/_next/image?url=%2Fa.png&w=640", "/_next/static/css/a.css", "/b.png", "/bg.png"]);
  const names = new Map(urls.map((u, i) => [u, `h${i}.x`]));
  const out = freezeHtml(html, { pageUrl: at, sprint: "sprint-0003", routes: new Set(["/", "/roadmap"]), names });
  assert.doesNotMatch(out, /<script/);
  assert.doesNotMatch(out, /x\.js/);
  assert.match(out, /href="\/archive\/_assets\/h1\.x"/);
  assert.match(out, /src="\/archive\/_assets\/h0\.x"/);
  assert.match(out, /srcset="\/archive\/_assets\/h0\.x 1x, \/archive\/_assets\/h2\.x 2x"/);
  assert.match(out, /href="\/archive\/sprint-0003\/roadmap"/);
  assert.match(out, /href="\/gone"/);
  assert.match(out, /href="https:\/\/x\.org"/);
  assert.match(out, /url\('\/archive\/_assets\/h3\.x'\)/);
  assert.match(out, /<meta name="robots" content="noindex">/);
});

test("copies a stylesheet's fonts and points it at them", () => {
  const url = "http://127.0.0.1:3000/_next/static/css/a.css";
  const css = `@font-face{src:url(../media/f.woff2) format("woff2")}.a{background:url("data:image/png;base64,xx")}`;
  assert.deepEqual(cssUrls(css, url), ["/_next/static/media/f.woff2"]);
  const out = rewriteCss(css, url, new Map([["/_next/static/media/f.woff2", "abc.woff2"]]));
  assert.match(out, /url\(abc\.woff2\)/);
  assert.match(out, /data:image/);
  assert.match(assetName("/_next/static/media/f.woff2", Buffer.from("x")), /^[0-9a-f]{24}\.woff2$/);
});

test("maps the site from the homepage, and places archive copies by route", () => {
  const links = new Map([
    ["/", ["/roadmap", "/specs"]],
    ["/specs", ["/specs/1", "/"]],
    ["/specs/1", ["/specs/1/tickets"]],
  ]);
  const { depth, from } = siteMap(links);
  assert.equal(depth.get("/specs/1/tickets"), 3);
  assert.equal(from.get("/specs/1"), "/specs");
  assert.equal(archivePath("sprint-0002", "/"), "/archive/sprint-0002");
  assert.equal(archivePath("sprint-0002", "/specs/1"), "/archive/sprint-0002/specs/1");
  assert.equal(archiveFile("sprint-0002", "/specs/1"), join("public", "archive", "sprint-0002", "specs", "1", "index.html"));
  assert.match(stubHtml("/archive/sprint-0001/specs"), /url=\/archive\/sprint-0001\/specs/);
});

test("writes the ledger's totals and the slider's manifest", () => {
  const pages = [
    { route: "/", depth: 0, changed: true, archive: "/archive/sprint-0005", ink: 0.2, height: 1800, reversals: 1, action: false, elements: [{ id: "home.line" }, { id: "home.scaffold" }], files: [{ kind: "png", sprint: 5 }] },
    { route: "/specs/1", depth: 2, changed: false, archive: "/archive/sprint-0004/specs/1", ink: 0.4, height: 2200, reversals: 0, action: true, elements: [{ id: "specs.table" }], files: [{ kind: "png", sprint: 4 }] },
    { route: "/orphan", depth: null, changed: true, archive: "/archive/sprint-0005/orphan", ink: 0, height: 900, reversals: 0, action: false, elements: [], files: [] },
  ];
  const ledger = buildLedger({ sprint: 5, recordedAt: "t", site: "s", pages, collections: { votes: {}, presses: {} } });
  assert.equal(ledger.era, 2);
  assert.deepEqual(ledger.totals, { routes: 3, depth: 2, flows: 1, unlinked: 1, features: 2, actions: 1, elements: 3, reversals: 1, changed: 2, ink: 0.2, height: 4900 });
  assert.equal(ledger.files.length, 1, "only this sprint's files are listed as its own");
  const manifest = mergeManifest(mergeManifest(null, { ...ledger, sprint: 4, pages: [pages[1]] }), ledger);
  assert.deepEqual(manifest.sprints.map((s) => s.sprint), [4, 5]);
  assert.equal(manifest.sprints[1].routes["/specs/1"], "/archive/sprint-0004/specs/1");
  assert.equal(eraForSprint(0), 1);
  assert.equal(eraForSprint(52), 13);
});

test("finds the last ledger before a sprint", () => {
  const root = mkdtempSync(join(tmpdir(), "ledger-"));
  assert.equal(previousLedger(root, 3), null);
  mkdirSync(join(root, "ledger"));
  for (const n of [1, 2, 4]) writeFileSync(join(root, "ledger", `sprint-000${n}.json`), JSON.stringify({ sprint: n }));
  assert.equal(previousLedger(root, 4).sprint, 2);
  assert.equal(previousLedger(root, 9).sprint, 4);
});

test("knows which routes have a page, static or dynamic, so links to unbuilt work are left out", () => {
  const app = mkdtempSync(join(tmpdir(), "app-"));
  const page = (...dirs) => {
    mkdirSync(join(app, ...dirs), { recursive: true });
    writeFileSync(join(app, ...dirs, "page.tsx"), "");
  };
  page();
  page("app");
  page("app", "answers");
  page("(spine)", "specs", "[sprint]");
  page("docs", "[...slug]");
  const hasPage = pageMatcher(app);
  assert.equal(hasPage("/"), true);
  assert.equal(hasPage("/app/answers"), true);
  assert.equal(hasPage("/specs/3"), true);
  assert.equal(hasPage("/specs"), false);
  assert.equal(hasPage("/docs/a/b"), true);
  assert.equal(hasPage("/app/carried-feature"), false);
});
