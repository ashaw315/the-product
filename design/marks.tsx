// The marks of the product. They render the same for every surface and are
// placed, never restyled.
import type { CSSProperties, ReactNode } from "react";
import { ERAS, FAMILY_VAR, LINE_BREAK, contrast, lineage, markColor, previousEra, type Era } from "./eras";

/**
 * The line, as one composed knot: a copy for every era so far, each in its
 * era's cut of the house faces, on a tight fixed orbit around the first. The
 * current era's copy sits on top in its ink; earlier eras sit beneath it as a
 * quiet tint of the ground, a depth you notice second. Era 13 sets the last
 * copy in Foundation's cut. Place it; never restyle it, recolor it, or set its
 * text.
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
          color: current ? era.palette.ink : `color-mix(in srgb, ${markColor(k, ground)} 14%, ${ground})`,
          transform: `translate(calc(${(Math.cos(a) * 0.9).toFixed(2)} * 1cqi), calc(${(Math.sin(a) * 0.7).toFixed(2)} * 1cqi))`,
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
 * A reversal: a solid, opaque patch set over what it changes, square to the
 * grid and at the width of its column, with the sprint and the department that
 * made the change. Never tilted, never scaled, never transparent.
 */
export function Reversal({
  sprint,
  department,
  children,
}: {
  sprint: number;
  department: Department;
  children: ReactNode;
}) {
  return (
    <div className="reversal">
      <div className="reversal-label">
        Update · Sprint {sprint} · {department}
      </div>
      <div className="reversal-body">{children}</div>
    </div>
  );
}

/**
 * A formal deprecation notice over a superseded surface: a hairline rule over
 * the previous era's solid fill (the same fill its patches took), in that
 * era's ink, with the sprint that replaced it. Solid, never a faded tint.
 */
export function Deprecated({ era, sprint }: { era: Era; sprint: number }) {
  const p = (previousEra(era) ?? era).palette;
  const fill = contrast(p.ink, p.second) >= 4.5 ? p.second : p.ground;
  return (
    <div
      className="deprecated"
      style={{
        background: fill,
        color: p.ink,
        borderColor: `color-mix(in srgb, ${p.ink} 30%, ${fill})`,
      }}
    >
      <span>Deprecated in Sprint {sprint}</span>
    </div>
  );
}

/** Marks a surface that is still being built: a quiet solid pill. */
export function Scaffold({ label = "In development" }: { label?: string }) {
  return <span className="scaffold">{label}</span>;
}

/** The era's lineage stamp, e1 › e2 › … */
export function Lineage({ era }: { era: Era }) {
  return <span className="lineage mono">{lineage(era)}</span>;
}

/** The era label, as a release: "Version 3 · Scale". */
export function EraLabel({ era }: { era: Era }) {
  return (
    <span className="era-label mono">
      Version {era.n} · {era.name}
    </span>
  );
}
