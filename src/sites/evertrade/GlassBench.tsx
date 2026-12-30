import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { ABOUT, GLASSES, pictureOf } from "./glasses";
import { codeOf, item, subjectOf, useAsk } from "./lib";
import { useAddress } from "./useAddress";

const FIRST = GLASSES.findIndex(([id]) => id === 307);
const LAST = GLASSES.length - 1;
/** Pixels to an inch on the shelf, on a phone and on a wide screen. The same numbers are in the styles. */
const SCALE = [27, 34] as const;

/** The real glass at its own height. A code with no picture we could check stands on the shelf as words. */
const Glass = memo(function Glass({ index, on, choose }: { index: number; on: boolean; choose: (index: number) => void }) {
  const [id, oz, inches] = GLASSES[index]!;
  const one = item(id);
  const picture = getPrivateImage("evertrade", pictureOf(id));
  const wide = picture ? (inches * picture.width) / picture.height : 0;
  return (
    <button type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} aria-label={`${one.size ?? "Ounces not listed"}, ${one.title}, ${codeOf(id)}`} onClick={() => choose(index)}>
      {picture ? (
        <span className="shelf-glass" style={{ ["--tall" as string]: inches, ["--wide" as string]: wide.toFixed(3) }}>
          <SitePhoto slug="evertrade" name={pictureOf(id)} alt="" sizes={`(min-width: 1000px) ${Math.round(wide * SCALE[1])}px, ${Math.round(wide * SCALE[0])}px`} />
        </span>
      ) : (
        <span className="shelf-word">{one.title}</span>
      )}
      <span className="shelf-oz">
        <b>{oz ? one.size!.replace(" oz", "") : "?"}</b>
        <small>{codeOf(id)}</small>
      </span>
    </button>
  );
});

/** All 36 Libbey glasses, smallest to largest, standing on the ruler. The one in the middle is the one the button asks about. */
export function GlassBench() {
  // The glass stays in the address, so it's still there after a visit to another page.
  const [params] = useSearchParams();
  const write = useAddress();
  const [chosen, setChosen] = useState(() => {
    const kept = GLASSES.findIndex(([id]) => codeOf(id) === params.get("glass"));
    return kept < 0 ? FIRST : kept;
  });
  const ask = useAsk();
  const list = useRef<HTMLDivElement>(null);
  const now = useRef(chosen);
  const glass = item(GLASSES[chosen]![0]);

  const shelf = useMemo(() => {
    let middles: number[] = [];
    let due = 0;
    let timer = 0;
    /** Where a tap or an arrow is taking the shelf, so the next arrow counts on from there. */
    let aim: number | null = null;
    const show = (index: number) => {
      if (index === now.current) return;
      now.current = index;
      setChosen(index);
      write({ glass: codeOf(GLASSES[index]![0]) });
    };
    const look = () => {
      due = 0;
      const el = list.current;
      if (!el) return;
      const middle = el.scrollLeft + el.clientWidth / 2;
      if (aim !== null && Math.abs(middles[aim]! - middle) <= 2) aim = null;
      // The one picked is always the one in the middle, on the way there too.
      show(middles.reduce((best, at, i) => (Math.abs(at - middle) < Math.abs(middles[best]! - middle) ? i : best), 0));
    };
    const soon = () => {
      due ||= requestAnimationFrame(look);
    };
    /** The shelf is theirs again: a finger or a wheel is on it, or it has stopped short of where it was sent. */
    const free = () => {
      aim = null;
    };
    const at = () => aim ?? now.current;
    const go = (index: number, smooth: boolean) => {
      const el = list.current!;
      window.clearTimeout(timer);
      aim = index;
      // The far end is a cut, not a ride past thirty glasses.
      const near = Math.abs(index - now.current) < 8;
      el.scrollTo({ left: middles[index]! - el.clientWidth / 2, behavior: smooth && near && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
      look();
      timer = window.setTimeout(() => {
        free();
        soon();
      }, 1200);
    };
    const measure = () => {
      middles = [...list.current!.querySelectorAll("button")].map((one) => one.offsetLeft + one.offsetWidth / 2);
    };
    const stop = () => {
      cancelAnimationFrame(due);
      window.clearTimeout(timer);
      due = 0;
      aim = null;
    };
    return { go, at, soon, free, measure, stop };
  }, [write]);

  useLayoutEffect(() => {
    // It opens with the chosen glass in the middle, and keeps it there when the screen turns.
    let wide = 0;
    const settle = () => {
      const next = list.current!.clientWidth;
      if (next === wide) return;
      wide = next;
      shelf.measure();
      shelf.go(now.current, false);
    };
    settle();
    const watch = new ResizeObserver(settle);
    watch.observe(list.current!);
    return () => {
      watch.disconnect();
      shelf.stop();
    };
  }, [shelf]);

  const choose = useCallback((index: number) => shelf.go(Math.min(LAST, Math.max(0, index)), true), [shelf]);
  /** The shelf is one stop for the Tab key. Arrows, Home and End move along it. */
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const from = shelf.at();
    const next = { ArrowRight: from + 1, ArrowDown: from + 1, ArrowLeft: from - 1, ArrowUp: from - 1, Home: 0, End: LAST }[e.key];
    if (next === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const to = Math.min(LAST, Math.max(0, next));
    choose(to);
    list.current!.querySelectorAll("button")[to]!.focus({ preventScroll: true });
  }

  return (
    <section className="glasses" id="glasses">
      <div className="wide glasses-say">
        <h2>36 Libbey glasses, lined up by ounces</h2>
        <p>They run from 1 oz to 34 oz. The Grande II has no ounces listed, so it stands at the end.</p>
      </div>
      <div className="shelf" ref={list} role="radiogroup" aria-label="Libbey glasses by ounces" tabIndex={-1} onKeyDown={keys} onScroll={shelf.soon} onPointerDown={shelf.free} onTouchStart={shelf.free} onWheel={shelf.free}>
        <div className="shelf-in">
          {GLASSES.map(([id], i) => (
            <Glass key={id} index={i} on={i === chosen} choose={choose} />
          ))}
        </div>
      </div>
      <div className="wide glass-pick">
        <button type="button" className="glass-step" onClick={() => choose(shelf.at() - 1)} disabled={chosen === 0} aria-label="Smaller glass">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 4 7 12l8 8" />
          </svg>
        </button>
        <p className="glass-name" aria-live="polite">
          <b>
            {glass.size && <span className="keep">{glass.size} </span>}
            <span>{glass.title}</span>
          </b>
          <span>
            <strong>{codeOf(glass.id)}</strong> <span>
              {!glass.size && "Ounces not listed. "}
              {glass.pack ?? "Ask about the case pack"}
              {glass.id === ABOUT && ". Height approximate"}
            </span>
          </span>
        </p>
        <button type="button" className="glass-step" onClick={() => choose(shelf.at() + 1)} disabled={chosen === LAST} aria-label="Larger glass">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 4 8 8-8 8" />
          </svg>
        </button>
        <button type="button" className="button" onClick={() => ask(subjectOf(glass))}>
          Ask about {codeOf(glass.id)}
        </button>
      </div>
    </section>
  );
}
