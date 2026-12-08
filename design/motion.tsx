"use client";
// The motion toolbox. Six pieces, and every surface is built from them:
//   <Scene>       a section that owns its scroll range
//   <Pin>         holds its content in place while the scene scrolls past
//   <Layer>       a parallax plane, depth 0 (still) to 1 (nearest)
//   <Reveal>      a solid wipe in, with a short move. Never opacity.
//   <SplitText>   a heading that arrives word by word through a clip
//   <ScrollColor> the next ground wipes across, tied to the scroll
// Reduced motion and capture mode (?capture=1) both render every scene at its
// end state with no smooth scrolling, so the archive and the book get clean stills.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ERAS, type Era } from "./eras";
import { levers as makeLevers, type Levers } from "./levers";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type MotionState = { era: Era; levers: Levers; still: boolean; capture: boolean };

const MotionContext = createContext<MotionState>({
  era: ERAS[0],
  levers: makeLevers(ERAS[0]),
  still: true,
  capture: false,
});

export function useMotion() {
  return useContext(MotionContext);
}

function sceneOf(el: Element): Element {
  return el.closest("[data-scene]") ?? el;
}

/* ---- root ---- */

export function MotionRoot({
  era: eraNumber,
  growth = 0,
  essence = 0,
  children,
}: {
  era: number;
  growth?: number;
  essence?: number;
  children: ReactNode;
}) {
  const era = ERAS[Math.min(ERAS.length, Math.max(1, eraNumber)) - 1];
  const [flags, setFlags] = useState({ still: true, capture: false });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => {
      const capture = new URLSearchParams(window.location.search).has("capture");
      setFlags({ still: capture || reduced.matches, capture });
    };
    read();
    reduced.addEventListener("change", read);
    return () => reduced.removeEventListener("change", read);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.capture = flags.capture ? "true" : "false";
    document.documentElement.dataset.motion = flags.still ? "still" : "on";
    if (flags.still) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09 });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Browsers without scroll-driven animations get the progress bar from GSAP.
    const bar = CSS.supports("animation-timeline: scroll()")
      ? null
      : gsap.to(".progress", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { start: 0, end: "max", scrub: true },
        });
    return () => {
      bar?.scrollTrigger?.kill();
      bar?.kill();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [flags]);

  const value = useMemo<MotionState>(
    () => ({ era, levers: makeLevers(era, growth, essence), ...flags }),
    [era, growth, essence, flags],
  );

  return (
    <MotionContext.Provider value={value}>
      {!flags.capture && <div className="progress" aria-hidden="true" />}
      {children}
    </MotionContext.Provider>
  );
}

/** Runs a GSAP setup scoped to one element, only while motion is on. */
function useMotionEffect(
  ref: React.RefObject<HTMLElement | null>,
  setup: (el: HTMLElement, m: MotionState) => void,
  deps: unknown[] = [],
) {
  const m = useMotion();
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || m.still) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => setup(el, m), el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, ...deps]);
}

type BoxProps = { as?: ElementType; className?: string; style?: CSSProperties; children?: ReactNode };

/* ---- the six pieces ---- */

export function Scene({ as: Tag = "section", className, style, children, ...rest }: BoxProps & { id?: string }) {
  return (
    <Tag data-scene="" className={["scene", className].filter(Boolean).join(" ")} style={style} {...rest}>
      {children}
    </Tag>
  );
}

/** length is in viewport heights at Growth 0; Growth lengthens it. */
export function Pin({ length = 1, as: Tag = "div", className, style, children }: BoxProps & { length?: number }) {
  const ref = useRef<HTMLElement>(null);
  useMotionEffect(ref, (el, { levers }) => {
    if (!levers.pins) return;
    ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: () => "+=" + Math.round(window.innerHeight * length * levers.pinLength),
      pin: true,
      anticipatePin: 1,
    });
  }, [length]);
  return (
    <Tag ref={ref} className={className} style={style}>
      {children}
    </Tag>
  );
}

/** depth 0 stays put; depth 1 travels a third of the viewport across its scene. */
export function Layer({ depth, as: Tag = "div", className, style, children }: BoxProps & { depth: number }) {
  const ref = useRef<HTMLElement>(null);
  useMotionEffect(ref, (el, { levers }) => {
    if (!levers.parallax) return;
    gsap.to(el, {
      y: () => -depth * window.innerHeight * 0.32 * levers.depth,
      ease: "none",
      scrollTrigger: { trigger: sceneOf(el), start: "top top", end: "bottom top", scrub: true },
    });
  }, [depth]);
  return (
    <Tag ref={ref} data-depth={depth} className={className} style={style}>
      {children}
    </Tag>
  );
}

export function Reveal({ delay = 0, stagger = false, as: Tag = "div", className, style, children }: BoxProps & { delay?: number; stagger?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useMotionEffect(ref, (el, { levers }) => {
    if (!levers.reveals) return;
    const targets = stagger ? Array.from(el.children) : el;
    gsap.from(targets, {
      clipPath: "inset(0 0 100% 0)",
      y: 24,
      duration: levers.beat,
      ease: levers.ease,
      delay,
      stagger: stagger ? levers.beat * 0.12 : 0,
      scrollTrigger: { trigger: el, start: "top 82%" },
    });
  }, [delay, stagger]);
  return (
    <Tag ref={ref} className={className} style={style}>
      {children}
    </Tag>
  );
}

export function SplitText({ text, as: Tag = "h2", className, style }: Omit<BoxProps, "children"> & { text: string }) {
  const ref = useRef<HTMLElement>(null);
  const m = useMotion();
  const split = !m.still && m.levers.split;
  useMotionEffect(ref, (el, { levers }) => {
    if (levers.split) {
      gsap.from(el.querySelectorAll(".w > span"), {
        yPercent: 110,
        duration: levers.beat,
        ease: levers.ease,
        stagger: levers.beat * 0.08,
        scrollTrigger: { trigger: el, start: "top 82%" },
      });
    } else if (levers.reveals) {
      gsap.from(el, {
        clipPath: "inset(0 0 100% 0)",
        duration: levers.beat,
        ease: levers.ease,
        scrollTrigger: { trigger: el, start: "top 82%" },
      });
    }
  }, [text]);
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} style={style} aria-label={split ? text : undefined}>
      {split
        ? words.map((w, i) => (
            <span key={i} className="w" aria-hidden="true">
              <span>{w}</span>
              {i < words.length - 1 ? " " : null}
            </span>
          ))
        : text}
    </Tag>
  );
}

/** The next era's ground wipes across this panel as the scene scrolls. */
export function ScrollColor({ to, className, style, children }: BoxProps & { to: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const m = useMotion();
  const next = ERAS[Math.min(ERAS.length, Math.max(1, to)) - 1];
  useMotionEffect(ref, (el) => {
    const wipe = el.querySelector(".scroll-color-wipe");
    if (!wipe) return;
    gsap.from(wipe, {
      clipPath: "inset(0 100% 0 0)",
      ease: "none",
      scrollTrigger: { trigger: sceneOf(el), start: "top 60%", end: "bottom 40%", scrub: true },
    });
  }, [to]);
  return (
    <div ref={ref} className={["scroll-color", className].filter(Boolean).join(" ")} style={style}>
      <div
        className="scroll-color-wipe"
        aria-hidden="true"
        style={{ background: next.palette.ground, clipPath: m.still ? "inset(0 0 0 0)" : undefined }}
      />
      <div className="scroll-color-body">{children}</div>
    </div>
  );
}
