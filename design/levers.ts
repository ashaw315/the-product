// How each department's weight in a sprint changes the motion, so the same
// toolbox behaves differently from week to week without anyone restyling it.
//   Growth (0 to 3): more depth, quicker beats, longer pins.
//   Essence (0 to 4): strips one layer per step, in this order:
//     split text, then parallax, then pins, then reveals.
//   Brand: sets the era, and with it the ease and the beat.
import type { Era } from "./eras";

export type Levers = {
  ease: (t: number) => number;
  beat: number; // seconds
  depth: number;
  pinLength: number;
  split: boolean;
  parallax: boolean;
  pins: boolean;
  reveals: boolean;
};

/** A cubic-bezier solver, so each era's CSS curve drives the scroll motion exactly. */
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dsx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x, d = dsx(t);
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    if (!(t >= 0 && t <= 1) || Math.abs(sx(t) - x) > 1e-3) {
      let lo = 0, hi = 1;
      t = x;
      for (let i = 0; i < 40; i++) {
        const v = sx(t);
        if (Math.abs(v - x) < 1e-5) break;
        if (v < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return sy(t);
  };
}

export function easeFrom(css: string) {
  const [a, b, c, d] = (css.match(/-?[\d.]+/g) ?? ["0", "0", "1", "1"]).map(Number);
  return bezier(a, b, c, d);
}

export function levers(era: Era, growth = 0, essence = 0): Levers {
  const g = Math.min(3, Math.max(0, growth));
  const s = Math.min(4, Math.max(0, essence));
  return {
    ease: easeFrom(era.motion.ease),
    beat: (era.motion.beat_ms / 1000) * (1 - 0.2 * g),
    depth: 1 + 0.6 * g,
    pinLength: 1 + 0.5 * g,
    split: s < 1,
    parallax: s < 2,
    pins: s < 3,
    reveals: s < 4,
  };
}
