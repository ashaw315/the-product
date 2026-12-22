#!/usr/bin/env node
// After a sprint ships: a short release note, with a picture of the sprint's
// newest page, posted to the product's own Instagram and Threads accounts
// through their free publishing APIs. No other networks, nothing paid.
//
//   node post.mjs <sprint>            write the note and the picture only
//   node post.mjs <sprint> --live     post them (or POSTS_LIVE=true)
//
// The post-now workflow runs it by hand, for a sprint whose note was written
// while posting was off: first as a preview, which posts nothing, then with
// --live and the approved note given whole with --text-file.
//
// The picture is the first screen of the newest page, cut from the record's
// capture, made a JPEG (Instagram takes nothing else) and kept in the sprint's
// release, whose address both networks fetch it from.
//
// Every other sprint's post is written by Brand's social copywriter
// (lib/social.mjs) on the build model, from what the sprint shipped. When the
// copywriter can't be reached, or its caption can't be accepted twice, the
// post is the plain release note instead. With no ANTHROPIC_API_KEY, or with
// --rehearsal, the copywriter's answer is the rehearsal one.
//
// The launch sprint's note is the launch post: Brand's headline, the line and
// the press page, with the homepage. Until it has gone out on a network, it
// waits there: the first run that posts to that network posts the launch
// first, then the sprint's own note. With posting off, nothing is posted and
// nothing fails.
//
// Needs DATABASE_URL, GITHUB_TOKEN and GITHUB_REPOSITORY. Posting needs
// INSTAGRAM_USER_ID and THREADS_USER_ID, and a token for each, from the
// loop.tokens table or, the first time, INSTAGRAM_TOKEN and THREADS_TOKEN.
// Instagram goes through the business portfolio with a system-user token that
// never expires, so it is never renewed. A Threads post renews its token and
// keeps the new one. A post that fails emails the owner and never fails the
// sprint.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { releaseStore, tagFor } from "../lib/release.mjs";
import { previousLedger } from "../lib/record.mjs";
import { email } from "./status.mjs";
import { arg } from "./lib.mjs";
import { LAUNCH_SPRINT, launchPostFor } from "../lib/announcement.mjs";
import { LINE } from "../lib/line.mjs";
import { SOCIAL_MODEL, writePost } from "../lib/social.mjs";
import { liveModel, rehearsalModel } from "../lib/model.mjs";
import { recordSpend } from "../lib/spend.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SITE = (process.env.SITE_URL || "https://the-product-red.vercel.app").replace(/\/$/, "");
const IG = "https://graph.facebook.com/v23.0";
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

// The networks the launch post has not yet gone out on. posts: the rows of
// loop.posts.
export function launchPending(posts, networks = ["instagram", "threads"]) {
  const done = new Set(posts.filter((p) => p.ok && p.sprint_number === LAUNCH_SPRINT).map((p) => p.network));
  return networks.filter((n) => !done.has(n));
}

// What goes out on a network this run, in order: the launch first while it
// is still waiting there, then this sprint's note. A note that has already
// gone out on that network is never posted again, so a run by hand after a
// sprint has posted changes nothing. posts: the rows of loop.posts.
export function postsFor({ sprint, network, launch, pending, note, posts = [] }) {
  const done = new Set(posts.filter((p) => p.ok && p.network === network).map((p) => p.sprint_number));
  const queue = [];
  if (launch && sprint !== LAUNCH_SPRINT && pending.includes(network)) queue.push({ sprint: LAUNCH_SPRINT, ...launch });
  queue.push({ sprint, ...note });
  return queue.filter((p) => !done.has(p.sprint));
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

// Only Threads tokens expire; the Instagram system-user token does not.
async function renew(token) {
  const url = `${TH.replace("/v1.0", "")}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(token)}`;
  const body = await json(await fetch(url), "Renewing the token");
  return { token: body.access_token, expires_at: body.expires_in ? new Date(Date.now() + body.expires_in * 1000) : null };
}

async function readAnnouncement(db) {
  try {
    const [a] = await db.query(`select headline from announcements where sprint_number = $1`, [LAUNCH_SPRINT]);
    return a ?? null;
  } catch {
    return null; // before the announcements table exists
  }
}

// The picture for a page: its first screen, cut from the record's capture
// and kept in the sprint's release. Returns its address.
async function picture(store, release, n, page) {
  // An unchanged page keeps the capture from the sprint that last changed it,
  // which lives in that sprint's release.
  const source = (page.files ?? []).find((f) => f.kind === "png");
  const home = source && source.sprint !== undefined && source.sprint !== n ? await store.find(source.sprint) : release;
  const asset = source && (home?.assets ?? []).find((a) => a.name === source.name);
  if (!asset) throw new Error(`The capture of ${page.route} is not in the releases.`);
  const png = Buffer.from(await (await fetch(asset.browser_download_url)).arrayBuffer());
  const jpeg = await firstScreenJpeg(png);
  return store.upload(release, `${tagFor(n)}-post.jpg`, jpeg, "image/jpeg");
}

async function main() {
  const n = Number(process.argv[2]);
  if (!Number.isInteger(n) || n < 1) {
    console.error("Usage: node post.mjs <sprint> [--live]");
    process.exit(1);
  }
  const live = process.argv.includes("--live") || process.env.POSTS_LIVE === "true";
  const ledger = JSON.parse(readFileSync(`${ROOT}/ledger/${tagFor(n)}.json`, "utf8"));

  const db = connect();
  const failures = [];
  try {
    const announcement = await readAnnouncement(db);
    const launching = n === LAUNCH_SPRINT && announcement;
    // The launch goes out with the homepage; every other sprint with its
    // newest page.
    const page = launching ? (ledger.pages.find((p) => p.route === "/") ?? ledger.pages[0]) : newestPage(ledger, previousLedger(ROOT, n));

    // A note already written and approved can be given whole with
    // --text-file, so exactly those words go out.
    const given = arg("text-file", null);
    let text;
    if (given) {
      text = readFileSync(given, "utf8").trim();
      if (!text) throw new Error("The given note is empty.");
    } else if (launching) {
      text = launchPostFor(announcement, { site: SITE, line: LINE });
    } else {
      const [sprint] = await db.query(`select prd->>'title' as title from sprints where number = $1`, [n]);
      const features = await db.query(
        `select i.title from roadmap_events e join roadmap_items i on i.id = e.item_id
          where e.event = 'shipped' and e.sprint_number = $1 order by i.id`,
        [n],
      );
      const note = { sprint: n, title: sprint?.title, features: features.map((f) => f.title), route: page.route };
      const [previous] = await db.query(`select prd->>'title' as title from sprints where number = $1`, [n - 1]);
      const model = process.argv.includes("--rehearsal") || !process.env.ANTHROPIC_API_KEY ? rehearsalModel() : await liveModel({ model: SOCIAL_MODEL });
      const written = await writePost({
        model,
        site: SITE,
        ctx: { sprintNumber: n, title: note.title ?? `Sprint ${n}`, line: LINE, features: note.features, route: page.route, previousTitle: previous?.title },
      });
      if (written?.usd) await recordSpend(db, { sprint: n, stage: "compose", usd: written.usd, note: "Social post" });
      text = written?.text ?? noteFor(note);
    }

    const store = releaseStore({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN });
    const release = await store.find(n);
    if (!release) throw new Error(`There is no release for Sprint ${n}.`);
    const image = await picture(store, release, n, page);

    console.log(`The note for Sprint ${n}, with ${page.route}:\n\n${text}\n\n${image}`);
    if (!live) {
      writeFileSync(arg("out", "post.txt"), `${text}\n\n${image}\n`);
      console.log("\nNot posted: posting is off (POSTS_LIVE is not true).");
      if (announcement && n !== LAUNCH_SPRINT) console.log("The launch post waits for the first run that posts.");
      return;
    }

    // The launch post, kept in the launch sprint's release, for any network
    // it has not yet gone out on.
    let launch = null;
    const posts = await db.query(`select sprint_number, network, ok from loop.posts`);
    const pending = launchPending(posts);
    if (announcement && n !== LAUNCH_SPRINT && pending.length) {
      const first = await store.find(LAUNCH_SPRINT);
      const asset = (first?.assets ?? []).find((a) => a.name === `${tagFor(LAUNCH_SPRINT)}-post.jpg`);
      if (asset) launch = { text: launchPostFor(announcement, { site: SITE, line: LINE }), image: asset.browser_download_url };
      else failures.push(`The launch post's picture is not in the Sprint ${LAUNCH_SPRINT} release; it waits for the next run.`);
    }

    for (const network of ["instagram", "threads"]) {
      const userId = process.env[network === "instagram" ? "INSTAGRAM_USER_ID" : "THREADS_USER_ID"];
      const [kept] = await db.query(`select token from loop.tokens where network = $1 order by id desc limit 1`, [network]);
      const token = kept?.token ?? process.env[network === "instagram" ? "INSTAGRAM_TOKEN" : "THREADS_TOKEN"];
      if (!userId || !token) {
        failures.push(`${network}: no account or token is set up`);
        continue;
      }
      let posted = false;
      for (const post of postsFor({ sprint: n, network, launch, pending, note: { text, image }, posts })) {
        try {
          const id =
            network === "instagram"
              ? await publish(IG, userId, token, { image_url: post.image, caption: post.text }, "status_code")
              : await publish(TH, userId, token, { media_type: "IMAGE", image_url: post.image, text: post.text }, "status");
          await db.query(`insert into loop.posts (sprint_number, network, ok, post_id) values ($1, $2, true, $3)`, [post.sprint, network, id]);
          console.log(`Posted Sprint ${post.sprint}'s note to ${network}.`);
          posted = true;
        } catch (error) {
          failures.push(`${network}: ${error.message}`);
          await db.query(`insert into loop.posts (sprint_number, network, ok, error) values ($1, $2, false, $3)`, [post.sprint, network, error.message.slice(0, 500)]);
        }
      }
      // A Threads post that went out renews the token and keeps the new one.
      if (posted && network === "threads") {
        try {
          const fresh = await renew(token);
          await db.query(`insert into loop.tokens (network, token, expires_at) values ($1, $2, $3)`, [network, fresh.token, fresh.expires_at]);
        } catch (error) {
          failures.push(`${network}: ${error.message}`);
        }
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
