// The whole-site record: the parts that need no browser. org/record.mjs drives
// the browser and uses these to find every page, freeze it as static HTML,
// decide what changed and write the ledger.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

export const tagFor = (n) => `sprint-${String(n).padStart(4, "0")}`;
export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

// The most pages one sprint records, so a runaway site map can't stall a ship.
export const MAX_ROUTES = 300;

// The era a sprint is in: four sprints an era, thirteen eras.
export const eraForSprint = (n) => Math.min(13, Math.max(1, Math.ceil(n / 4)));

// The archive viewer shows the record itself, so it is not part of it; nor are
// API routes and Next's own files.
export const recordable = (route) => !/^\/(api|_next|archive)(\/|$)/.test(route);

// Every static page under app/: route groups and private folders drop out,
// API routes and dynamic segments are left to the crawl.
export function routesFromApp(appDir) {
  const routes = [];
  const walk = (dir, segments) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const name = entry.name;
        if (name.startsWith("_") || name.startsWith("@") || name === "api") continue;
        if (name.includes("[")) continue;
        walk(join(dir, name), /^\(.*\)$/.test(name) ? segments : [...segments, name]);
      } else if (/^page\.(tsx|jsx|ts|js|mdx)$/.test(entry.name)) {
        routes.push("/" + segments.join("/"));
      }
    }
  };
  walk(appDir, []);
  return [...new Set(routes)].filter(recordable).sort();
}

// Whether a route has a page under app/, static or dynamic. A link to a route
// with no page is to work not built yet, such as a feature a fallback set back
// and carried; the crawl leaves it out instead of recording a missing page.
export function pageMatcher(appDir) {
  const patterns = [];
  const walk = (dir, segments) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const name = entry.name;
        if (name.startsWith("_") || name.startsWith("@")) continue;
        walk(join(dir, name), /^\(.*\)$/.test(name) ? segments : [...segments, name]);
      } else if (/^page\.(tsx|jsx|ts|js|mdx)$/.test(entry.name)) {
        patterns.push(segments);
      }
    }
  };
  walk(appDir, []);
  const fits = (pattern, parts) => {
    for (let i = 0; i < pattern.length; i++) {
      const seg = pattern[i];
      if (/^\[\[\.\.\..+\]\]$/.test(seg)) return true;
      if (/^\[\.\.\..+\]$/.test(seg)) return parts.length > i;
      if (i >= parts.length) return false;
      if (!/^\[.+\]$/.test(seg) && seg !== parts[i]) return false;
    }
    return pattern.length === parts.length;
  };
  return (route) => {
    const parts = route.split("/").filter(Boolean);
    return patterns.some((pattern) => fits(pattern, parts));
  };
}

// The route an href points to on the same site, or null.
export function routeOf(href, pageUrl) {
  let url;
  try {
    url = new URL(href, pageUrl);
  } catch {
    return null;
  }
  if (url.origin !== new URL(pageUrl).origin) return null;
  let path = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/";
  if (!recordable(path)) return null;
  if (extname(path)) return null;
  if (!/^\/[A-Za-z0-9/_\-.]*$/.test(path)) return null;
  return path;
}

// The URLs of a page's own files (styles, images, fonts) that the frozen copy
// needs. Scripts are dropped, not kept.
export function assetUrls(html, pageUrl) {
  const out = new Set();
  const origin = new URL(pageUrl).origin;
  const add = (raw) => {
    try {
      const url = new URL(raw.replace(/&amp;/g, "&"), pageUrl);
      if (url.origin === origin && !/\.m?js$/.test(url.pathname)) out.add(url.pathname + url.search);
    } catch {
      /* not a URL */
    }
  };
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/rel=["']?(stylesheet|icon|apple-touch-icon|preload)/i.test(tag) || /as=["']?script/i.test(tag)) continue;
    const href = /href=["']([^"']+)["']/i.exec(tag);
    if (href) add(href[1]);
  }
  for (const m of html.matchAll(/<(img|source|video|audio)\b[^>]*>/gi)) {
    for (const attr of m[0].matchAll(/\s(src|poster)=["']([^"']+)["']/gi)) add(attr[2]);
    const srcset = /\ssrcset=["']([^"']+)["']/i.exec(m[0]);
    if (srcset) for (const part of srcset[1].split(",")) add(part.trim().split(/\s+/)[0]);
  }
  for (const m of html.matchAll(/url\((['"]?)([^'")]+)\1\)/gi)) add(m[2]);
  return [...out].sort();
}

// The URLs a stylesheet points to (fonts, images), resolved against it.
export function cssUrls(css, cssUrl) {
  const out = new Set();
  for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/gi)) {
    if (m[2].startsWith("data:")) continue;
    try {
      const url = new URL(m[2], cssUrl);
      out.add(url.pathname + url.search);
    } catch {
      /* not a URL */
    }
  }
  return [...out];
}

// The archive's name for a file: its content's hash and its extension.
export function assetName(path, content) {
  const ext = (extname(path.split("?")[0]) || ".bin").toLowerCase().replace(/[^.a-z0-9]/g, "");
  const known = path.startsWith("/_next/image") ? ".img" : ext;
  return `${sha256(content).slice(0, 24)}${known}`;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Rewrites a stylesheet's url(...) references to the archive's copies.
// names: Map from site path to archive file name.
export function rewriteCss(css, cssUrl, names) {
  return css.replace(/url\((['"]?)([^'")]+)\1\)/gi, (whole, q, raw) => {
    if (raw.startsWith("data:")) return whole;
    try {
      const url = new URL(raw, cssUrl);
      const name = names.get(url.pathname + url.search);
      return name ? `url(${q}${name}${q})` : whole;
    } catch {
      return whole;
    }
  });
}

// The page as a static file: scripts removed, its files pointed at the
// archive's copies and its links pointed at the same sprint's archive.
// sprint is the tag (sprint-NNNN), or a placeholder when hashing.
export function freezeHtml(html, { pageUrl, sprint, routes, names }) {
  let out = html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/>/gi, "")
    .replace(/<link\b[^>]*(rel=["']?modulepreload|as=["']?script)[^>]*>/gi, "")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, "");

  const asset = (raw) => {
    try {
      const url = new URL(raw.replace(/&amp;/g, "&"), pageUrl);
      const name = names.get(url.pathname + url.search);
      return name ? `/archive/_assets/${name}` : null;
    } catch {
      return null;
    }
  };
  out = out.replace(/(\s(?:src|poster|href)=)(["'])([^"']+)\2/gi, (whole, attr, q, raw) => {
    const to = asset(raw);
    if (to) return `${attr}${q}${to}${q}`;
    if (!/href=$/i.test(attr)) return whole;
    const route = routeOf(raw, pageUrl);
    if (route && routes.has(route)) return `${attr}${q}/archive/${sprint}${route === "/" ? "" : route}${q}`;
    return whole;
  });
  out = out.replace(/(\ssrcset=)(["'])([^"']+)\2/gi, (whole, attr, q, set) => {
    const parts = set.split(",").map((p) => {
      const [u, ...rest] = p.trim().split(/\s+/);
      return [asset(u) ?? u, ...rest].join(" ");
    });
    return `${attr}${q}${parts.join(", ")}${q}`;
  });
  out = out.replace(/url\((['"]?)([^'")]+)\1\)/gi, (whole, q, raw) => {
    const to = asset(raw);
    return to ? `url(${q}${to}${q})` : whole;
  });
  return out.replace(/<head([^>]*)>/i, `<head$1><meta name="robots" content="noindex">`);
}

// The small page left for a route that didn't change: it opens the copy from
// the sprint that last changed it.
export function stubHtml(path) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${path}"><link rel="canonical" href="${path}"></head><body><a href="${path}">${path}</a></body></html>\n`;
}

// Where a route's archived copy lives.
export const archivePath = (tag, route) => `/archive/${tag}${route === "/" ? "" : route}`;
export const archiveFile = (tag, route) => join("public", "archive", tag, ...(route === "/" ? [] : route.slice(1).split("/")), "index.html");

// Depth from the homepage and the page that first links each route.
// links: Map from route to the routes it links to, in page order.
export function siteMap(links) {
  const depth = new Map([["/", 0]]);
  const from = new Map([["/", null]]);
  const queue = ["/"];
  while (queue.length) {
    const route = queue.shift();
    for (const next of links.get(route) ?? []) {
      if (depth.has(next)) continue;
      depth.set(next, depth.get(route) + 1);
      from.set(next, route);
      queue.push(next);
    }
  }
  return { depth, from };
}

// The latest ledger before this sprint, or null.
export function previousLedger(root, sprint) {
  const dir = join(root, "ledger");
  if (!existsSync(dir)) return null;
  const earlier = readdirSync(dir)
    .map((f) => /^sprint-(\d{4})\.json$/.exec(f))
    .filter((m) => m && Number(m[1]) < sprint)
    .map((m) => Number(m[1]))
    .sort((a, b) => b - a);
  return earlier.length ? JSON.parse(readFileSync(join(dir, `${tagFor(earlier[0])}.json`), "utf8")) : null;
}

const round = (x) => Math.round(x * 1000) / 1000;

// The ledger: each page's numbers and files, and the site's totals.
// pages: [{ route, depth, linked_from, html_sha256, changed, archive, ink,
//           height, reversals, elements: [{ id, label, first_screen, ink,
//           reach }], action, files: [{ kind, name, sha256, bytes }] }]
export function buildLedger({ sprint, recordedAt, site, pages, collections }) {
  const sorted = [...pages].sort((a, b) => a.route.localeCompare(b.route));
  const depths = sorted.map((p) => p.depth).filter((d) => d !== null && d !== undefined);
  const elementIds = new Set(sorted.flatMap((p) => p.elements.map((e) => e.id)));
  const totals = {
    routes: sorted.length,
    depth: depths.length ? Math.max(...depths) : 0,
    flows: sorted.filter((p) => (p.depth ?? 0) >= 2).length,
    unlinked: sorted.filter((p) => p.depth === null || p.depth === undefined).length,
    features: Object.keys(collections ?? {}).length,
    actions: sorted.filter((p) => p.action).length,
    elements: elementIds.size,
    reversals: sorted.reduce((n, p) => n + (p.reversals ?? 0), 0),
    changed: sorted.filter((p) => p.changed).length,
    ink: sorted.length ? round(sorted.reduce((n, p) => n + (p.ink ?? 0), 0) / sorted.length) : 0,
    height: sorted.reduce((n, p) => n + (p.height ?? 0), 0),
  };
  return {
    sprint,
    tag: tagFor(sprint),
    era: eraForSprint(sprint),
    recorded_at: recordedAt,
    site,
    totals,
    pages: sorted,
    files: sorted.flatMap((p) => p.files ?? []).filter((f) => f.sprint === undefined || f.sprint === sprint),
  };
}

// The archive's index for the version slider: every sprint, and where each of
// its routes' copies lives.
export function mergeManifest(manifest, ledger) {
  const sprints = (manifest?.sprints ?? []).filter((s) => s.sprint !== ledger.sprint);
  sprints.push({
    sprint: ledger.sprint,
    era: ledger.era,
    routes: Object.fromEntries(ledger.pages.map((p) => [p.route, p.archive])),
  });
  sprints.sort((a, b) => a.sprint - b.sprint);
  // Anything else the manifest keeps (the pilot's weeks) stays as it is.
  return { ...manifest, version: 1, sprints };
}
