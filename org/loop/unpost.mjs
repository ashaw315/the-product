#!/usr/bin/env node
// Deletes posts from the product's own Threads account by id, for a note that
// should no longer be on the account. Run by hand through the unpost
// workflow; nothing in the weekly loop calls it.
//
//   node unpost.mjs <id> [<id> ...]
//
// Uses the newest Threads token in loop.tokens, or THREADS_TOKEN. The token
// needs the threads_delete permission. Each deletion is reported; one that
// fails does not stop the others, and the run fails if any did.

import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";

const TH = "https://graph.threads.net/v1.0";

// The ids to delete: digits only, each once.
export function postIds(args) {
  const ids = args.flatMap((a) => String(a).split(/[\s,]+/)).filter(Boolean);
  const bad = ids.filter((id) => !/^\d+$/.test(id));
  if (bad.length) throw new Error(`Not a post id: ${bad.join(", ")}`);
  return [...new Set(ids)];
}

async function main() {
  const ids = postIds(process.argv.slice(2));
  if (!ids.length) {
    console.error("Usage: node unpost.mjs <id> [<id> ...]");
    process.exit(1);
  }
  const db = connect();
  let token;
  try {
    const [kept] = await db.query(`select token from loop.tokens where network = 'threads' order by id desc limit 1`);
    token = kept?.token ?? process.env.THREADS_TOKEN;
  } finally {
    await db.end();
  }
  if (!token) throw new Error("No Threads token is set up.");

  let failed = 0;
  for (const id of ids) {
    const res = await fetch(`${TH}/${id}?access_token=${encodeURIComponent(token)}`, { method: "DELETE" });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.success !== false && !body.error) console.log(`Deleted Threads post ${id}.`);
    else {
      failed++;
      console.error(`Could not delete Threads post ${id}: ${body.error?.message ?? `HTTP ${res.status}`}`);
    }
  }
  if (failed) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
