#!/usr/bin/env node
// Writes the loop's one-line status for the day, and emails the owner the
// same day when a sprint failed or is late.
//
//   node status.mjs --sprint 3 --action build --outcome failure --note "..."
//          --missing 2,3 --run-url https://...
//
// The line goes to the loop_status table (append-only) and the run's
// summary. The loop checks every hour, so a line that is the same as one
// already written today is not written or emailed again: one line a day for
// each state, and one alert a day for each problem. A failure or a late sprint also sends an email when RESEND_API_KEY
// and ALERT_EMAIL are set, and always exits non-zero so GitHub's own failure
// notice goes out too. So does the first day the run stops at its spend stop
// (lib/spend.mjs); the days after it pass quietly.

import { pathToFileURL } from "node:url";
import { connect } from "../lib/db.mjs";
import { arg, summary } from "./lib.mjs";
import { dollars, SPEND_STOP } from "../lib/spend.mjs";

export function statusLine({ date, sprint, action, outcome, note, missing }) {
  const parts = [date, sprint ? `Sprint ${sprint}` : "No sprint due", `${action}: ${outcome}`];
  if (note) parts.push(note);
  if (missing.length) parts.push(`late: Sprint ${missing.join(", ")}`);
  return parts.join(" · ");
}

// firstStop: today is the first day the loop stopped at its spend stop.
export const needsAlert = ({ outcome, missing, action, firstStop = false }) =>
  outcome === "failure" || action === "blocked" || missing.length > 0 || (action === "stopped" && firstStop);

export async function email(subject, text) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ALERT_EMAIL;
  if (!key || !to) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.ALERT_FROM || "the product <onboarding@resend.dev>", to: [to], subject, text }),
  });
  if (!res.ok) console.error(`The alert email was not sent (HTTP ${res.status}).`);
  return res.ok;
}

async function main() {
  const s = {
    date: new Date().toISOString().slice(0, 10),
    sprint: Number(arg("sprint", "0")) || 0,
    action: arg("action", "idle"),
    outcome: arg("outcome", "success"),
    note: arg("note", ""),
    missing: (arg("missing", "") || "").split(",").filter(Boolean).map(Number),
  };
  const line = statusLine(s);
  summary(line);

  const db = connect();
  try {
    const [same] = await db.query(
      `select 1 from loop_status where line = $1 and created_at >= now() - interval '24 hours' limit 1`,
      [line],
    );
    if (same) {
      console.log("The same line is already in today's status.");
      return;
    }
    if (s.action === "stopped") {
      const [earlier] = await db.query(`select 1 from loop_status where action = 'stopped' limit 1`);
      s.firstStop = !earlier;
    }
    await db.query(
      `insert into loop_status (sprint_number, action, outcome, line, run_url) values ($1, $2, $3, $4, $5)`,
      [s.sprint || null, s.action, s.outcome, line, arg("run-url", null)],
    );
  } catch (error) {
    console.error(`The status line was not saved: ${error.message}`);
    s.outcome = "failure";
  } finally {
    await db.end();
  }

  if (needsAlert(s)) {
    const subject = s.missing.length
      ? `the product: Sprint ${s.missing.join(", ")} has not shipped`
      : s.action === "stopped"
        ? `the product: the run has reached its ${dollars(SPEND_STOP)} spend stop`
        : `the product: Sprint ${s.sprint} needs attention (${s.action})`;
    await email(subject, `${line}\n\n${arg("run-url", "")}`);
    process.exitCode = 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
