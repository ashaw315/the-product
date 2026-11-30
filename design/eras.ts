// The identity of the product across its 52 sprints, as thirteen eras of four
// sprints each. eras.json holds era 1 and the drafts for eras 2 to 13; each
// later era is designed when it arrives and written to eras-designed.json,
// which replaces its draft. Both are read-only for every build. DESIGN.md
// explains each column and the rules the table keeps.
import table from "./eras.json";
import designed from "./eras-designed.json";

export type Palette = { ground: string; ink: string; accent: string; second: string };

export type Era = {
  n: number;
  name: string;
  line: string;
  family: "Archivo" | "Newsreader";
  width: number;
  face: string;
  weight: number;
  case: "lower" | "upper" | "sentence" | "title";
  align: "left" | "center" | "right" | "justify";
  palette: Palette;
  radius: string;
  rule: string;
  density: "airy" | "regular" | "dense";
  ornament: string;
  size: number;
  tracking: string;
  motion: { ease: string; beat_ms: number };
  rebrand: boolean;
  sprints: [number, number];
};

type Designed = { n: number; source: "designed" | "draft"; sprint: number; era?: Era };

const DESIGNED = new Map(
  (designed.eras as Designed[]).filter((d) => d.source === "designed" && d.era).map((d) => [d.n, d.era as Era]),
);

/** The thirteen eras: each designed row where its era has one, else the draft. */
export const ERAS = (table.eras as Era[]).map((e) => DESIGNED.get(e.n) ?? e);

/** Whether an era was designed on arrival, or uses its draft. */
export const isDesigned = (n: number) => DESIGNED.has(n);

/** The line, set as written in every era. The case column never applies to it. */
export const LINE: string = table.line;
export const LINE_BREAK: string[] = table.line_break;

export const RULES: string[] = table.rules;

/** Sprint 0 and Sprint 1 to 4 are era 1; Sprint 49 to 52 and the closing Sprint 53 are era 13. */
export function eraForSprint(sprint: number): Era {
  const n = Math.min(13, Math.max(1, Math.ceil(sprint / 4)));
  return ERAS[n - 1];
}

/**
 * The public version of a sprint: the era is the major version and the
 * sprint's place in its era the minor, so Sprint 0 is 1.0, Sprint 6 is 2.2
 * and the closing Sprint 53 is 13.5. The footer shows it with the era's name.
 */
export function versionForSprint(sprint: number): string {
  const s = Math.max(0, Math.floor(sprint));
  const era = eraForSprint(s);
  const minor = s === 0 ? 0 : s - (era.n - 1) * 4;
  return `${era.n}.${minor}`;
}

export function previousEra(era: Era): Era | null {
  return era.n > 1 ? ERAS[era.n - 2] : null;
}

/* ---- color ---- */

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The strongest color an era can show on a given ground, for its copy of the line. */
export function markColor(era: Era, ground: string): string {
  const p = era.palette;
  for (const c of [p.accent, p.ink, p.ground, p.second]) if (contrast(c, ground) >= 3) return c;
  return p.ink;
}

/* ---- CSS ---- */

export const FAMILY_VAR: Record<Era["family"], string> = {
  Archivo: "var(--font-archivo), Arial, sans-serif",
  Newsreader: "var(--font-newsreader), Georgia, serif",
};

const CASE: Record<Era["case"], string> = {
  lower: "none",
  upper: "uppercase",
  title: "capitalize",
  sentence: "none",
};

const RULE_STYLE: Record<string, string> = { hairline: "solid", heavy: "solid", dotted: "dotted", double: "double" };
const DENSITY: Record<Era["density"], string> = { airy: "1.5", regular: "1", dense: "0.7" };

/** The custom properties an era sets. Every surface reads these, never raw hex. */
export function eraVars(era: Era): Record<string, string> {
  const p = era.palette;
  const [kind, width = "1px"] = era.rule.split(" ");
  return {
    "--era": String(era.n),
    "--era-ground": p.ground,
    "--era-ink": p.ink,
    "--era-accent": p.accent,
    "--era-second": p.second,
    "--era-fill": contrast(p.ink, p.second) >= 4.5 ? p.second : p.ground,
    "--era-face": FAMILY_VAR[era.family],
    "--era-stretch": `${era.width}%`,
    "--era-weight": String(era.weight),
    "--era-case": CASE[era.case],
    "--era-align": era.align,
    "--era-tracking": era.tracking,
    "--era-radius": era.radius === "0" ? "0px" : era.radius,
    "--era-rule": `${width} ${RULE_STYLE[kind] ?? "solid"} ${p.ink}`,
    "--era-density": DENSITY[era.density],
    "--era-ease": era.motion.ease,
    "--era-beat": `${era.motion.beat_ms}ms`,
    "--era-line-size": String(era.size),
  };
}

/** "e1 › e2 › e3", shortened once it gets long. */
export function lineage(era: Era): string {
  if (era.n <= 6) return Array.from({ length: era.n }, (_, i) => `e${i + 1}`).join(" › ");
  return `e1 › … › e${era.n}`;
}
