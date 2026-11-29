// The marks of the product. They render the same for every surface and are
// placed, never restyled.
import type { CSSProperties, ReactNode } from "react";
import { ERAS, FAMILY_VAR, LINE_BREAK, lineage, markColor, previousEra, type Era } from "./eras";

/**
 * The line, as one composed knot: a copy for every era so far, each in its
 * era's cut of the house faces, on a fixed orbit around the first. The current
 * era's copy sits on top in its ink. Era 13 sets the last copy in Foundation's
 * cut. Place it; never restyle it, recolor it, or set its text.
 */
export function Line({ era, className }: { era: Era; className?: string }) {
  const ground = era.palette.ground;
  const copies = ERAS.slice(0, era.n);
  const maxSize = Math.max(...copies.map((e) => e.size));
  return (
    <div
      className={["line-knot", className].filter(Boolean).join(" ")}
      role="img"
      aria-label={LINE_BREAK.join(" ")}
      style={{ height: `calc(${(maxSize * 1.86 + 18) / 660} * 100cqi)` }}
    >
      {copies.map((k, i) => {
        const a = (2 * Math.PI * i) / 13;
        const current = i === copies.length - 1;
        const style: CSSProperties = {
          fontFamily: FAMILY_VAR[k.family],
          fontStretch: `${k.width}%`,
          fontWeight: k.weight,
          letterSpacing: k.tracking,
          fontSize: `calc(${(k.size * 0.95) / 660} * 100cqi)`,
          color: current ? era.palette.ink : markColor(k, ground),
          transform: `translate(calc(${(Math.cos(a) * 2.4).toFixed(2)} * 1cqi), calc(${(Math.sin(a) * 1.8).toFixed(2)} * 1cqi))`,
          zIndex: current ? 2 : 1,
        };
        return (
          <div key={k.n} className="line-copy" aria-hidden="true" style={style}>
            {LINE_BREAK[0]}
            <br />
            {LINE_BREAK[1]}
          </div>
        );
      })}
    </div>
  );
}

export type Department = "Essence" | "Growth" | "Brand";

/**
 * A reversal: a solid, opaque patch laid over what it changes, slightly
 * rotated, with the sprint and the department that made the change.
 * No transparency and no fading.
 */
export function Reversal({
  sprint,
  department,
  rotate = -1.5,
  anchor = "start",
  scale = 1,
  children,
}: {
  sprint: number;
  department: Department;
  /** Degrees, -3 to 3: the design director's move for the sprint. */
  rotate?: number;
  /** The edge the patch turns about. */
  anchor?: "start" | "center" | "end";
  /** 0.9 to 1.2 of the original's size. */
  scale?: number;
  children: ReactNode;
}) {
  const r = Math.max(-3, Math.min(3, rotate));
  const s = Math.max(0.9, Math.min(1.2, scale));
  const origin = { start: "left top", center: "center", end: "right top" }[anchor] ?? "left top";
  return (
    <div className="reversal" style={{ transform: `rotate(${r}deg) scale(${s})`, transformOrigin: origin }}>
      <div className="reversal-label mono">
        Update · Sprint {sprint} · {department}
      </div>
      <div className="reversal-body">{children}</div>
    </div>
  );
}

/** A formal deprecation band, hatched in the previous era's colors. */
export function Deprecated({ era, sprint }: { era: Era; sprint: number }) {
  const prev = previousEra(era) ?? era;
  return (
    <div
      className="deprecated mono"
      style={{
        background: `repeating-linear-gradient(-45deg, ${prev.palette.ground} 0 10px, ${prev.palette.second} 10px 20px)`,
        color: prev.palette.ink,
        borderColor: prev.palette.ink,
      }}
    >
      <span>Deprecated in Sprint {sprint} · previous version in the archive</span>
    </div>
  );
}

/** Marks a surface that is still being built. */
export function Scaffold({ label = "In development" }: { label?: string }) {
  return <span className="scaffold mono">{label}</span>;
}

/** The era's lineage stamp, e1 › e2 › … */
export function Lineage({ era }: { era: Era }) {
  return <span className="lineage mono">{lineage(era)}</span>;
}

/** The era label: "Era 03 · Scale". */
export function EraLabel({ era }: { era: Era }) {
  return (
    <span className="era-label mono">
      Era {String(era.n).padStart(2, "0")} · {era.name}
    </span>
  );
}
