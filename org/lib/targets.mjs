// Which element the pen updates this sprint.
//
// Code offers the eligible elements, ordered by the pen department's own
// reading of the record, and checks the department's pick:
//   - eligible: made by another department (or the Sprint 0 foundation), on the
//     page since before this sprint, not updated in the last 13 sprints, and
//     updated fewer than four times; never a locked element.
//   - Essence reads ink (most first), Growth reads reach (least first) and
//     Brand reads era (oldest first).
//   - if the first screen has gone four sprints without an update, only
//     first-screen elements are offered.
//   - an invalid pick falls back to the oldest eligible element.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const MAX_UPDATES = 4;
export const REST_SPRINTS = 13;
export const FIRST_SCREEN_GAP = 4;

// elements: { id, route, label, department, made_sprint, first_screen, locked,
//             ink, reach, era, update_count, last_updated }
// updates: earlier updates as { sprint_number, element_id }
export function candidatesFor(sprintNumber, pen, elements, updates) {
  const eligible = elements.filter(
    (e) =>
      !e.locked &&
      e.department !== pen &&
      e.made_sprint < sprintNumber &&
      (e.update_count ?? 0) < MAX_UPDATES &&
      (e.last_updated === null || e.last_updated === undefined || sprintNumber - e.last_updated >= REST_SPRINTS),
  );

  const firstScreenIds = new Set(elements.filter((e) => e.first_screen).map((e) => e.id));
  const lastFirstScreen = Math.max(
    0,
    ...updates.filter((u) => firstScreenIds.has(u.element_id)).map((u) => u.sprint_number),
  );
  const firstScreenDue = sprintNumber - lastFirstScreen >= FIRST_SCREEN_GAP;
  const onFirstScreen = eligible.filter((e) => e.first_screen);
  const offered = firstScreenDue && onFirstScreen.length ? onFirstScreen : eligible;

  return {
    firstScreenDue: firstScreenDue && onFirstScreen.length > 0,
    candidates: [...offered].sort(byReading(pen)),
  };
}

const oldest = (a, b) => a.made_sprint - b.made_sprint || a.id.localeCompare(b.id);

function byReading(pen) {
  if (pen === "Essence") return (a, b) => Number(b.ink ?? 0) - Number(a.ink ?? 0) || oldest(a, b);
  if (pen === "Growth") return (a, b) => Number(a.reach ?? 0) - Number(b.reach ?? 0) || oldest(a, b);
  if (pen === "Brand") return (a, b) => Number(a.era ?? 1) - Number(b.era ?? 1) || oldest(a, b);
  throw new Error(`Unknown department ${pen}`);
}

// Returns { element, fallback } where fallback is true when the pick was not
// one of the candidates and the oldest candidate was used instead.
export function confirmPick(pickId, candidates) {
  if (!candidates.length) return { element: null, fallback: false };
  const chosen = candidates.find((c) => c.id === pickId);
  if (chosen) return { element: chosen, fallback: false };
  return { element: [...candidates].sort(oldest)[0], fallback: true };
}

// The elements still on the site. The record keeps every element ever placed,
// but a page the founders took down takes its elements with it, and an update
// can only be placed over something a visitor can see. An element is on the
// site while its id is written in a file under app/, as a whole id or as the
// start of one built from a template ("features.feature.${id}"). Without an
// app/ folder (a test, a bare checkout) every element is kept.
const APP_DIR = fileURLToPath(new URL("../../app", import.meta.url));

export function onSite(elements, appDir = APP_DIR) {
  if (!existsSync(appDir)) return elements;
  const source = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(tsx?|mjs)$/.test(entry.name)) source.push(readFileSync(path, "utf8"));
    }
  };
  walk(appDir);
  const text = source.join("\n");
  return elements.filter((e) => {
    if (text.includes(`"${e.id}"`)) return true;
    const parent = e.id.split(".").slice(0, -1).join(".");
    return parent !== "" && text.includes(`${parent}.\${`);
  });
}
