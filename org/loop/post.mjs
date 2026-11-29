#!/usr/bin/env node
// After a sprint ships: a short release note, with a picture of the sprint's
// newest page, posted to the product's own Instagram and Threads accounts
// through their free publishing APIs. No other networks, nothing paid.
//
//   node post.mjs <sprint>            write the note and the picture only
//   node post.mjs <sprint> --live     post them (or POSTS_LIVE=true)
//
// The picture is the first screen of the newest page, cut from the record's
// capture, made a JPEG (Instagram takes nothing else) and kept in the sprint's
// release, whose address both networks fetch it from.
//
// Needs DATABASE_URL, GITHUB_TOKEN and GITHUB_REPOSITORY. Posting needs
// INSTAGRAM_USER_ID and THREADS_USER_ID, and a token for each, from the
// loop.tokens table or, the first time, INSTAGRAM_TOKEN and THREADS_TOKEN.
// Each post renews its token and keeps the new one. A post that fails emails
// the owner and never fails the sprint.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { releaseStore, tagFor } from "../lib/release.mjs";
import { previousLedger } from "../lib/record.mjs";
import { email } from "./status.mjs";
import { arg } from "./lib.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SITE = (process.env.SITE_URL || "https://the-product-red.vercel.app").replace(/\/$/, "");
const IG = "https://graph.instagram.com/v23.0";
const TH = "https://graph.threads.net/v1.0";

// The page this sprint added that sits highest in the site map, or the
// homepage when it added none.
export function newestPage(ledger, previous) {
  const before = new Set((previous?.pages ?? []).map((p) => p.route));
  const added = ledger.pages.filter((p) => !before.has(p.route)).sort((a, b) => (a.depth ?? 99) - (b.depth ?? 99) || a.route.localeCompare(b.route));
  return added[0] ?? ledger.pages.find((p) => p.route === "/") ?? ledger.pages[0];
}

// The note: the sprint's title, what it shipped and where to see it. Kept
// under Threads' 500 characters.
export function noteFor({ sprint, title, features, route }) {
  const lines = [`Sprint ${sprint}: ${title ?? "the product"}.`];
  if (features.length) lines.push(`New: ${features.join(", ")}.`);
  lines.push(`${SITE.replace(/^https?:\/\//, "")}${route === "/" ? "" : route}`);
  let text = lines.join("\n\n");
  if (text.length > 480) text = `${text.slice(0, 477).replace(/\s+\S*$/, "")}…`;
  return text;
}

// The first screen of a full-page 2x PNG, as a JPEG 1440 wide.
async function firstScreenJpeg(png) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<!doctype html><title>post</title>");
    const b64 = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const w = 1440;
      const h = Math.round(w * (900 / 1280));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, img.width, Math.min(img.height, img.width * (900 / 1280)), 0, 0, w, h);
      return c.toDataURL("image/jpeg", 0.9).split(",")[1];
    }, png.toString("base64"));
    return Buffer.from(b64, "base64");
  } finally {
    await browser.close();
  }
}

async function json(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(`${what}: ${body.error?.message ?? `HTTP ${res.status}`}`);
  return body;
}

// A container is made, waits until the network has fetched the picture, then
// is published. Returns the post's id.
async function publish(base, userId, token, params, statusField) {
  const created = await json(
    await fetch(`${base}/${userId}/${base === TH ? "threads" : "media"}`, { method: "POST", body: new URLSearchParams({ ...params, access_token: token }) }),
    "Making the post",
  );
  for (let i = 0; i < 15; i++) {
    const s = await json(await fetch(`${base}/${created.id}?fields=${statusField}&access_token=${encodeURIComponent(token)}`), "Checking the post");
    if (["FINISHED", "PUBLISHED"].includes(s[statusField])) break;
    if (["ERROR", "EXPIRED"].includes(s[statusField])) throw new Error(`The network could not use the picture (${s[statusField]}).`);
    await new Promise((r) => setTimeout(r, 4000));
  }
  const done = await json(
    await fetch(`${base}/${userId}/${base === TH ? "threads_publish" : "media_publish"}`, {
      method: "POST",
      body: new URLSearchParams({ creation_id: created.id, access_token: token }),
    }),
    "Publishing the post",
  );
  return done.id;
}

async function renew(network, token) {
  const url =
    network === "instagram"
      ? `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`
      : `${TH.replace("/v1.0", "")}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(token)}`;
  const body = await json(await fetch(url), "Renewing the token");
  return { token: body.access_token, expires_at: body.expires_in ? new Date(Date.now() + body.expires_in * 1000) : null };
}

async function main() {
  const n = Number(process.argv[2]);
  if (!Number.isInteger(n) || n < 1) {
    console.error("Usage: node post.mjs <sprint> [--live]");
    process.exit(1);
  }
  const live = process.argv.includes("--live") || process.env.POSTS_LIVE === "true";
  const ledger = JSON.parse(readFileSync(`${ROOT}/ledger/${tagFor(n)}.json`, "utf8"));
  const page = newestPage(ledger, previousLedger(ROOT, n));

  const db = connect();
  const failures = [];
  try {
    const [sprint] = await db.query(`select prd->>'title' as title from sprints where number = $1`, [n]);
    const features = await db.query(
      `select i.title from roadmap_events e join roadmap_items i on i.id = e.item_id
        where e.event = 'shipped' and e.sprint_number = $1 order by i.id`,
      [n],
    );
    const text = noteFor({ sprint: n, title: sprint?.title, features: features.map((f) => f.title), route: page.route });

    const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
    const release = await store.find(n);
    if (!release) throw new Error(`There is no release for Sprint ${n}.`);
    // An unchanged page keeps the capture from the sprint that last changed it,
    // which lives in that sprint's release.
    const source = (page.files ?? []).find((f) => f.kind === "png");
    const home = source && source.sprint !== undefined && source.sprint !== n ? await store.find(source.sprint) : release;
    const asset = source && (home?.assets ?? []).find((a) => a.name === source.name);
    if (!asset) throw new Error(`The capture of ${page.route} is not in the releases.`);
    const png = Buffer.from(await (await fetch(asset.browser_download_url)).arrayBuffer());
    const jpeg = await firstScreenJpeg(png);
    const image = await store.upload(release, `${tagFor(n)}-post.jpg`, jpeg, "image/jpeg");

    console.log(`The note for Sprint ${n}, with ${page.route}:\n\n${text}\n\n${image}`);
    if (!live) {
      writeFileSync(arg("out", "post.txt"), `${text}\n\n${image}\n`);
      console.log("\nNot posted: posting is off (POSTS_LIVE is not true).");
      return;
    }

    for (const network of ["instagram", "threads"]) {
      const userId = process.env[network === "instagram" ? "INSTAGRAM_USER_ID" : "THREADS_USER_ID"];
      const [kept] = await db.query(`select token from loop.tokens where network = $1 order by id desc limit 1`, [network]);
      const token = kept?.token ?? process.env[network === "instagram" ? "INSTAGRAM_TOKEN" : "THREADS_TOKEN"];
      if (!userId || !token) {
        failures.push(`${network}: no account or token is set up`);
        continue;
      }
      try {
        const id =
          network === "instagram"
            ? await publish(IG, userId, token, { image_url: image, caption: text }, "status_code")
            : await publish(TH, userId, token, { media_type: "IMAGE", image_url: image, text }, "status");
        await db.query(`insert into loop.posts (sprint_number, network, ok, post_id) values ($1, $2, true, $3)`, [n, network, id]);
        console.log(`Posted to ${network}.`);
        const fresh = await renew(network, token);
        await db.query(`insert into loop.tokens (network, token, expires_at) values ($1, $2, $3)`, [network, fresh.token, fresh.expires_at]);
      } catch (error) {
        failures.push(`${network}: ${error.message}`);
        await db.query(`insert into loop.posts (sprint_number, network, ok, error) values ($1, $2, false, $3)`, [n, network, error.message.slice(0, 500)]);
      }
    }
  } catch (error) {
    failures.push(error.message);
  } finally {
    await db.end();
  }

  if (failures.length) {
    console.error(failures.join("\n"));
    await email(`the product: the Sprint ${n} release note was not posted`, failures.join("\n"));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
