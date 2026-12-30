import { useLayoutEffect, useMemo, useRef, type PointerEvent, type RefObject } from "react";
import { SLIDE } from "./Caliper";
import { RIMS } from "./fit";
import { useSlide } from "./useSlide";

export interface CaliperParts {
  plan: RefObject<HTMLDivElement | null>;
  beam: RefObject<HTMLDivElement | null>;
  lid: RefObject<HTMLDivElement | null>;
  jaw: RefObject<HTMLDivElement | null>;
  slide: RefObject<HTMLDivElement | null>;
  read: RefObject<HTMLElement | null>;
}

const SMALLEST = Math.min(...RIMS.map((r) => r.mm));
const LARGEST = Math.max(...RIMS.map((r) => r.mm));
const nearest = (at: number) => RIMS.reduce((a, b) => (Math.abs(b.mm - at) < Math.abs(a.mm - at) ? b : a)).mm;
/** Past the last rim it gives a little, then holds. Close to a rim it leans in, so each one can be felt. */
function feel(raw: number) {
  if (raw < SMALLEST) return Math.max(SMALLEST - 4, SMALLEST - (SMALLEST - raw) * 0.3);
  if (raw > LARGEST) return Math.min(LARGEST + 4, LARGEST + (raw - LARGEST) * 0.3);
  const rim = nearest(raw);
  const off = raw - rim;
  return Math.abs(off) < 1 ? rim + off * off * off : raw;
}
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** It closes on the lid once, the first time the page opens. */
let opened = false;

/**
 * Moves the jaw, the slide and the lid as one. They're three layers that change only their transform, written straight
 * to the page, so nothing is drawn again while a finger is on them. React hears only when another rim is reached.
 */
export function useCaliper({ rim, arrive, onRim, onDrop, onCancel }: { rim: number; /** Close on the lid when the page opens. */ arrive: boolean; onRim: (mm: number) => void; /** Let go, or the ruler was tapped, at this rim. */ onDrop: (mm: number) => void; onCancel: () => void }) {
  const plan = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const lid = useRef<HTMLDivElement>(null);
  const jaw = useRef<HTMLDivElement>(null);
  const slide = useRef<HTMLDivElement>(null);
  const read = useRef<HTMLElement>(null);
  const parts = useMemo<CaliperParts>(() => ({ plan, beam, lid, jaw, slide, read }), []);

  const at = useRef(rim);
  const held = useRef(false);
  const frame = useRef(0);
  const said = useRef(rim);
  /** The rim picked when the slide was taken hold of. */
  const start = useRef(rim);

  const tools = useMemo(() => {
    let numbers: { el: SVGTextElement; n: number; reach: readonly [number, number]; under: boolean }[] | null = null;
    /** The ruler fades out at the screen's edge. A number that would lose its last digit there isn't shown. */
    const whole = (el: SVGTextElement) => {
      const cut = el.getBoundingClientRect().right > document.documentElement.clientWidth - 32;
      el.style.opacity = cut ? "0" : "";
      return !cut;
    };
    function paint(mm: number, size = mm) {
      at.current = mm;
      const move = `translateX(calc(var(--mm) * ${mm.toFixed(3)}))`;
      jaw.current!.style.transform = move;
      slide.current!.style.transform = move;
      lid.current!.style.transform = `scale(${(size / LARGEST).toFixed(4)})`;
      const words = `${Math.round(mm)} mm`;
      if (read.current!.textContent !== words) read.current!.textContent = words;
      numbers ??= [...beam.current!.querySelectorAll<SVGTextElement>("[data-n]")].filter(whole).map((el) => {
        const tall = el.parentElement!.hasAttribute("data-tall");
        const n = Number(el.dataset.n);
        const half = String(n).length * (tall ? 2.1 : 1.2) + 1.2;
        const [left, right] = tall ? SLIDE.tall : SLIDE.flat;
        return { el, n, reach: [left + half, right + half] as const, under: false };
      });
      // A number the slide would cut in half steps out of the way.
      for (const one of numbers) {
        const under = one.n > mm - one.reach[0] && one.n < mm + one.reach[1];
        if (under !== one.under) {
          one.under = under;
          one.el.style.opacity = under ? "0" : "";
        }
      }
    }
    const stop = () => cancelAnimationFrame(frame.current);
    /** The screen turned, so other numbers are at its edge. */
    const turned = () => {
      numbers = null;
      if (!held.current) paint(at.current, parseFloat(lid.current!.style.transform.slice(6)) * LARGEST);
    };
    /** Eases to a rim from wherever it is. A finger can take it over at any moment. */
    function glide(to: number, { size, time, wait = 0 }: { size?: number; time?: number; wait?: number } = {}) {
      stop();
      const from = at.current;
      if (still() || Math.abs(to - from) < 0.01) return paint(to, size ?? to);
      const long = time ?? 170 + Math.min(180, Math.abs(to - from) * 9);
      let start = 0;
      const step = (now: number) => {
        start ||= now + wait;
        const t = Math.min(1, Math.max(0, (now - start) / long));
        const eased = 1 - (1 - t) ** (time ? 4 : 3);
        const mm = from + (to - from) * eased;
        paint(mm, size ?? mm);
        if (t < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }
    return { paint, glide, stop, turned };
  }, []);

  useLayoutEffect(() => {
    if (arrive && !opened && !still()) {
      tools.paint(LARGEST + 7, rim);
      tools.glide(rim, { size: rim, time: 1100, wait: 350 });
    } else tools.paint(rim);
    opened = true;
    let wide = window.innerWidth;
    const watch = () => {
      if (window.innerWidth === wide) return;
      wide = window.innerWidth;
      tools.turned();
    };
    window.addEventListener("resize", watch);
    return () => {
      tools.stop();
      window.removeEventListener("resize", watch);
    };
    // Only on arrival. After that the effect below follows the rim.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    if (said.current === rim) return;
    said.current = rim;
    if (!held.current) tools.glide(rim);
  }, [rim, tools]);

  const mark = (on: boolean) => {
    held.current = on;
    plan.current!.toggleAttribute("data-held", on);
    beam.current!.toggleAttribute("data-held", on);
    if (!on) lid.current!.removeAttribute("data-between");
  };
  const scale = () => plan.current!.getBoundingClientRect().width / 121;
  const move = (raw: number, home: boolean) => {
    const mm = feel(raw);
    const near = home ? start.current : nearest(mm);
    tools.paint(mm);
    lid.current!.toggleAttribute("data-between", Math.round(mm) !== near);
    if (near !== said.current) {
      said.current = near;
      onRim(near);
    }
  };
  const hold = useSlide({
    take: () => {
      tools.stop();
      mark(true);
      start.current = said.current;
      return { at: at.current, scale: scale() };
    },
    move,
    drop: () => {
      mark(false);
      tools.glide(said.current);
      onDrop(said.current);
    },
    cancel: () => {
      mark(false);
      onCancel();
    },
    // A tap on the ruler goes to the nearest rim. A tap on the slide or the lid does nothing.
    tap: (e: PointerEvent) => {
      if (!beam.current!.contains(e.target as Node) || slide.current!.contains(e.target as Node)) return;
      const mm = (e.clientX - plan.current!.getBoundingClientRect().left) / scale() - 7;
      if (mm > LARGEST + 11 || mm < SMALLEST - 11) return;
      onRim(nearest(mm));
      onDrop(nearest(mm));
    },
  });
  /** After a drag was taken back, to the rim it had before. */
  const back = (mm: number) => {
    said.current = mm;
    tools.glide(mm);
  };
  return { parts, hold, back };
}
