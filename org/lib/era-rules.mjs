// The rules the era table keeps (DESIGN.md, "Rules the table keeps"), in code,
// so an era designed when it arrives is checked the same way the table is.
// tests/design.test.ts checks the merged table on every build; these check a
// new row before it is written, against every era around it.

// Twelve eras of three sprints: Sprint 1 to 36.
export const ERA_COUNT = 12;
export const SPRINTS_PER_ERA = 3;
// The one rebrand, and the closing era that reissues era 1.
export const REBRAND_ERA = 7;
export const LAST_ERA = ERA_COUNT;

export const COLUMNS = ["face", "case", "weight", "align", "palette", "radius", "rule", "density", "ornament"];

export const ORNAMENTS = ["none", "index numerals", "pill badges", "corner ticks", "glyph chips", "folios", "full-bleed bands"];
const CASES = ["lower", "upper", "sentence", "title"];
const ALIGNS = ["left", "center", "right", "justify"];
const DENSITIES = ["airy", "regular", "dense"];
const RULE = /^(hairline 1px|dotted [12]px|double 4px|heavy [4-8]px)$/;
const HEX = /^#[0-9a-f]{6}$/i;

const luminance = (hex) => {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function hue(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const isCobalt = (hex) => hue(hex) >= 224 && hue(hex) <= 236;
const isDark = (hex) => contrast(hex, "#000000") < 2;

export const changedColumns = (a, b) => COLUMNS.filter((c) => JSON.stringify(a[c]) !== JSON.stringify(b[c]));

// The problems with one row on its own: its shape and its values.
export function rowProblems(e, n) {
  const p = [];
  const need = (ok, msg) => ok || p.push(msg);
  need(e && typeof e === "object", "The era must be an object.");
  if (!e || typeof e !== "object") return p;
  need(e.n === n, `n must be ${n}.`);
  need(typeof e.name === "string" && /^[A-Z][A-Za-z ]{2,23}$/.test(e.name), "name: one to three words, capitalized, at most 24 letters.");
  need(typeof e.line === "string" && e.line.split(/\s+/).length <= 9 && /\.$/.test(e.line), "line: a tagline of at most nine words, ending with a full stop.");
  need(["Archivo", "Newsreader"].includes(e.family), "family must be Archivo or Newsreader.");
  need(e.family !== "Newsreader" || n >= 7, "Newsreader is the serif companion from era 7 on.");
  need(Number.isInteger(e.width) && (e.family === "Newsreader" ? e.width === 100 : e.width >= 62 && e.width <= 125), "width: 62 to 125 for Archivo, 100 for Newsreader.");
  need(e.face === (e.family === "Newsreader" ? "Newsreader" : `Archivo ${e.width}%`), `face must read "${e.family === "Newsreader" ? "Newsreader" : `Archivo ${e.width}%`}".`);
  need(Number.isInteger(e.weight) && e.weight % 50 === 0 && e.weight >= (e.family === "Newsreader" ? 200 : 100) && e.weight <= (e.family === "Newsreader" ? 800 : 900), "weight: a multiple of 50 within the family's range.");
  need(CASES.includes(e.case), `case: one of ${CASES.join(", ")}.`);
  need(ALIGNS.includes(e.align), `align: one of ${ALIGNS.join(", ")}.`);
  const pal = e.palette ?? {};
  for (const k of ["ground", "ink", "accent", "second"]) need(HEX.test(pal[k] ?? ""), `palette.${k}: a six-digit hex color.`);
  if (["ground", "ink", "accent"].every((k) => HEX.test(pal[k] ?? ""))) {
    need(contrast(pal.ink, pal.ground) >= 7, "ink must pass 7:1 on the ground.");
    need(contrast(pal.accent, pal.ground) >= 3, "accent must pass 3:1 on the ground.");
    need(isCobalt(pal.accent) || isCobalt(pal.ground), "cobalt (hue 224 to 236) must be the accent or the ground.");
    need([5, 11].includes(n) === isDark(pal.ground), [5, 11].includes(n) ? "this era's ground must be dark." : "this era's ground must be light.");
  }
  need(/^(0|([1-9]|1[0-9]|2[0-4])px)$/.test(e.radius ?? ""), 'radius: "0" or 1px to 24px.');
  need(RULE.test(e.rule ?? ""), "rule: hairline 1px, dotted 1-2px, double 4px or heavy 4-8px.");
  need(DENSITIES.includes(e.density), `density: one of ${DENSITIES.join(", ")}.`);
  need(ORNAMENTS.includes(e.ornament), `ornament: one of ${ORNAMENTS.join(", ")}.`);
  need(Number.isInteger(e.size) && e.size >= 44 && e.size <= 96, "size: 44 to 96.");
  need(/^(0|-0?\.0[1-6]em)$/.test(e.tracking ?? ""), "tracking: 0 or -0.01em to -0.06em.");
  need(/^cubic-bezier\(([-\d.]+,){3}[-\d.]+\)$/.test(e.motion?.ease ?? ""), "motion.ease: a cubic-bezier.");
  need(Number.isInteger(e.motion?.beat_ms) && e.motion.beat_ms >= 200 && e.motion.beat_ms <= 1800, "motion.beat_ms: 200 to 1800.");
  need(e.rebrand === (n === REBRAND_ERA), `rebrand must be ${n === REBRAND_ERA}.`);
  const first = (n - 1) * SPRINTS_PER_ERA + 1;
  const last = n * SPRINTS_PER_ERA;
  need(JSON.stringify(e.sprints) === JSON.stringify([first, last]), `sprints must be [${first}, ${last}].`);
  return p;
}

// The problems with the whole table, as tests/design.test.ts sees it.
export function tableProblems(eras) {
  const p = [];
  for (let i = 1; i < eras.length; i++) {
    const e = eras[i];
    const n = changedColumns(eras[i - 1], e).length;
    const max = e.rebrand || e.n === LAST_ERA ? COLUMNS.length : 4;
    if (n < 2 || n > max) p.push(`Era ${e.n} changes ${n} columns from era ${e.n - 1}; it must change 2 to ${max}.`);
    if (e.palette.ground === eras[i - 1].palette.ground) p.push(`Era ${e.n} shares its ground with era ${e.n - 1}.`);
  }
  if (eras.length === LAST_ERA && changedColumns(eras[0], eras[LAST_ERA - 1]).length > 2) p.push(`Era ${LAST_ERA} must reissue era 1, changing at most two columns.`);
  const dark = eras.filter((e) => isDark(e.palette.ground)).map((e) => e.n);
  if (dark.join() !== "5,11") p.push(`Only eras 5 and 11 may be dark; dark now: ${dark.join(", ") || "none"}.`);
  return p;
}

// A row designed for era n, checked on its own and in the table it joins, so
// the later drafts still fit after it.
export function eraProblems(row, eras) {
  const n = row?.n;
  const own = rowProblems(row, n);
  if (own.length || !Number.isInteger(n) || n < 2 || n > eras.length) return own.length ? own : [`n must be an era from 2 to ${LAST_ERA}.`];
  const table = eras.map((e) => (e.n === n ? row : e));
  const problems = tableProblems(table);
  if (n === LAST_ERA) {
    const moved = changedColumns(eras[0], row);
    if (moved.some((c) => !["weight", "palette"].includes(c))) problems.push(`Era ${LAST_ERA} may change only the weight and the cobalt from era 1.`);
    if (luminance(row.palette.accent) <= luminance(eras[0].palette.accent)) problems.push(`Era ${LAST_ERA}'s cobalt must be slightly brighter than era 1's.`);
  }
  return problems;
}

// The eras as they stand: each draft, replaced by the row designed for it.
export function resolveEras(drafts, designed) {
  const byN = new Map((designed ?? []).filter((d) => d.source === "designed").map((d) => [d.n, d.era]));
  return drafts.map((e) => byN.get(e.n) ?? e);
}

export const eraStarts = (sprint) =>
  sprint > SPRINTS_PER_ERA && (sprint - 1) % SPRINTS_PER_ERA === 0 && sprint <= (ERA_COUNT - 1) * SPRINTS_PER_ERA + 1;
export const eraOfSprint = (sprint) => Math.min(ERA_COUNT, Math.max(1, Math.ceil(sprint / SPRINTS_PER_ERA)));
