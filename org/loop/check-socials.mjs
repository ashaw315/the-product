#!/usr/bin/env node
// Checks that the release-note accounts are reachable with the saved secrets,
// without posting anything. It reads each account's own profile with its
// token and confirms the account ID matches, then reports whether posting is
// on. It prints no token and changes nothing on either network.
//
//   node check-socials.mjs
//
// Needs INSTAGRAM_USER_ID, INSTAGRAM_TOKEN, THREADS_USER_ID and THREADS_TOKEN.
// Reads POSTS_LIVE to report whether the next ship will post. Exits non-zero
// when either account cannot be read.

const IG = "https://graph.facebook.com/v23.0";
const TH = "https://graph.threads.net/v1.0";

async function read(url) {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    throw new Error(`${res.status} ${e.type ?? ""} ${e.code ?? ""} ${e.message ?? "no message"}`.replace(/\s+/g, " ").trim());
  }
  return body;
}

function need(name) {
  const value = (process.env[name] ?? "").trim();
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

async function instagram() {
  const id = need("INSTAGRAM_USER_ID");
  const token = need("INSTAGRAM_TOKEN");
  const body = await read(`${IG}/${encodeURIComponent(id)}?fields=id,username&access_token=${encodeURIComponent(token)}`);
  if (String(body.id) !== id) throw new Error(`the token reads account ${body.id}, not INSTAGRAM_USER_ID.`);
  return body.username;
}

async function threads() {
  const id = need("THREADS_USER_ID");
  const token = need("THREADS_TOKEN");
  const body = await read(`${TH}/me?fields=id,username&access_token=${encodeURIComponent(token)}`);
  if (String(body.id) !== id) throw new Error(`the token belongs to account ${body.id}, not THREADS_USER_ID.`);
  return body.username;
}

let failed = false;
for (const [name, check] of [["Instagram", instagram], ["Threads", threads]]) {
  try {
    console.log(`${name}: OK, @${await check()}`);
  } catch (err) {
    failed = true;
    console.log(`${name}: FAILED, ${err.message}`);
  }
}
const live = process.env.POSTS_LIVE === "true";
console.log(`Posting: ${live ? "on (POSTS_LIVE is true)" : `off (POSTS_LIVE is ${JSON.stringify(process.env.POSTS_LIVE ?? "")})`}`);
if (failed || !live) process.exit(1);
