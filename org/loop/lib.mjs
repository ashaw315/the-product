// Small helpers the loop's steps share: GitHub Action outputs, the step
// summary, and the GitHub CLI.

import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

export function setOutput(key, value) {
  const out = process.env.GITHUB_OUTPUT;
  const text = String(value ?? "");
  if (!out) return console.log(`${key}=${text}`);
  if (text.includes("\n")) {
    const delim = `EOF_${Math.random().toString(36).slice(2)}`;
    appendFileSync(out, `${key}<<${delim}\n${text}\n${delim}\n`);
  } else {
    appendFileSync(out, `${key}=${text}\n`);
  }
}

export function summary(markdown) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) appendFileSync(file, `${markdown}\n`);
  console.log(markdown);
}

export function gh(args, { json = false } = {}) {
  const text = execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  return json ? JSON.parse(text || "null") : text.trim();
}

export const branchFor = (n) => `sprint-${n}-build`;

export function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
}
