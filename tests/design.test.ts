import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import table from "../design/eras.json";
import { ERAS, LINE, LINE_BREAK, contrast, eraForSprint, eraVars, versionForSprint } from "../design/eras";
import { levers } from "../design/levers";

// The rules the era table keeps (DESIGN.md, "Rules the table keeps").
// These run on every build, so the foundation cannot drift.

const COLUMNS = table.columns as (keyof (typeof ERAS)[number])[];

function changed(a: (typeof ERAS)[number], b: (typeof ERAS)[number]) {
  return COLUMNS.filter((c) => JSON.stringify(a[c]) !== JSON.stringify(b[c]));
}

function rgb(hex: string) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

function hue(hex: string) {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function isCobalt(hex: string) {
  const h = hue(hex);
  return h >= 224 && h <= 236;
}

function isDark(hex: string) {
  return contrast(hex, "#000000") < 2;
}

describe("the era table", () => {
  it("has twelve eras of three sprints each", () => {
    expect(ERAS).toHaveLength(12);
    ERAS.forEach((e, i) => {
      expect(e.n).toBe(i + 1);
      expect(e.sprints).toEqual([i * 3 + 1, i * 3 + 3]);
    });
  });

  it("sets every display face in Archivo or Newsreader", () => {
    for (const e of ERAS) expect(["Archivo", "Newsreader"]).toContain(e.family);
  });

  it("carries cobalt in every era", () => {
    for (const e of ERAS) {
      expect(isCobalt(e.palette.accent) || isCobalt(e.palette.ground), `era ${e.n}`).toBe(true);
    }
  });

  it("changes two to four columns from one era to the next", () => {
    for (let i = 1; i < ERAS.length; i++) {
      const e = ERAS[i];
      const n = changed(ERAS[i - 1], e).length;
      const max = e.rebrand || e.n === 12 ? COLUMNS.length : 4;
      expect(n, `era ${e.n}`).toBeGreaterThanOrEqual(2);
      expect(n, `era ${e.n}`).toBeLessThanOrEqual(max);
    }
  });

  it("makes era 7 the only rebrand", () => {
    expect(ERAS.filter((e) => e.rebrand).map((e) => e.n)).toEqual([7]);
  });

  it("reissues era 1 in era 12, changing at most two columns", () => {
    expect(changed(ERAS[0], ERAS[11]).length).toBeLessThanOrEqual(2);
  });

  it("keeps eras 5 and 11 as the only dark grounds", () => {
    expect(ERAS.filter((e) => isDark(e.palette.ground)).map((e) => e.n)).toEqual([5, 11]);
  });

  it("never repeats a ground in consecutive eras", () => {
    for (let i = 1; i < ERAS.length; i++) {
      expect(ERAS[i].palette.ground, `era ${ERAS[i].n}`).not.toBe(ERAS[i - 1].palette.ground);
    }
  });

  it("passes 7:1 for ink and 3:1 for accent on every ground", () => {
    for (const e of ERAS) {
      expect(contrast(e.palette.ink, e.palette.ground), `era ${e.n} ink`).toBeGreaterThanOrEqual(7);
      expect(contrast(e.palette.accent, e.palette.ground), `era ${e.n} accent`).toBeGreaterThanOrEqual(3);
    }
  });

  it("uses only solid six-digit colors", () => {
    for (const e of ERAS) {
      for (const c of Object.values(e.palette)) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("the line", () => {
  it("is set as written", () => {
    expect(LINE).toBe("Built for what comes next.");
    expect(LINE_BREAK.join(" ")).toBe(LINE);
  });
});

describe("eraForSprint", () => {
  it("maps sprints to eras", () => {
    expect(eraForSprint(0).n).toBe(1);
    expect(eraForSprint(1).n).toBe(1);
    expect(eraForSprint(3).n).toBe(1);
    expect(eraForSprint(4).n).toBe(2);
    expect(eraForSprint(33).n).toBe(11);
    expect(eraForSprint(34).n).toBe(12);
    expect(eraForSprint(36).n).toBe(12);
  });

  it("gives every era a complete set of variables", () => {
    for (const e of ERAS) {
      const v = eraVars(e) as Record<string, string>;
      for (const k of ["--era-ground", "--era-ink", "--era-accent", "--era-face", "--era-ease", "--era-beat"]) {
        expect(v[k], `era ${e.n} ${k}`).toBeTruthy();
      }
    }
  });
});

describe("versionForSprint", () => {
  it("counts the era as the major version and the sprint within it as the minor", () => {
    expect(versionForSprint(0)).toBe("1.0");
    expect(versionForSprint(1)).toBe("1.1");
    expect(versionForSprint(3)).toBe("1.3");
    expect(versionForSprint(4)).toBe("2.1");
    expect(versionForSprint(6)).toBe("2.3");
    expect(versionForSprint(34)).toBe("12.1");
    expect(versionForSprint(36)).toBe("12.3");
  });
});

describe("the levers", () => {
  it("deepen with Growth and strip in order with Essence", () => {
    const e = ERAS[0];
    expect(levers(e, 3).depth).toBeGreaterThan(levers(e, 0).depth);
    expect(levers(e, 0, 1).split).toBe(false);
    expect(levers(e, 0, 1).parallax).toBe(true);
    expect(levers(e, 0, 4).reveals).toBe(false);
  });
});

describe("the stylesheet", () => {
  it("allows no transparency in the stylesheet", () => {
    const css = readFileSync(path.join(__dirname, "..", "app", "globals.css"), "utf8");
    expect(css).not.toMatch(/\bopacity\s*:/);
    expect(css).not.toMatch(/rgba\(|transparent/);
  });
});
