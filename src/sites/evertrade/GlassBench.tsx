import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router";
import { GLASSES, sketch } from "./glasses";
import { codeOf, item, subjectOf, useAsk } from "./lib";
import { useAddress } from "./useAddress";

const DRAWN = (() => {
  let x = 14;
  const list = GLASSES.map(([id, shape, oz]) => {
    const art = sketch(shape, oz);
    const slot = Math.max(art.width, 84);
    const placed = { id, oz, art, x: x + (slot - art.width) / 2, left: x, slot };
    x += slot + 26;
    return placed;
  });
  return { list, width: x };
})();
const TALL = 226;

/** All 36 Libbey glasses, smallest to largest, standing on the ruler. */
export function GlassBench() {
  // The glass stays in the address, so it's still there after a visit to another page.
  const [params] = useSearchParams();
  const write = useAddress();
  const [chosen, setChosen] = useState(() => {
    const kept = DRAWN.list.findIndex((g) => codeOf(g.id) === params.get("glass"));
    return kept < 0 ? DRAWN.list.findIndex((g) => g.id === 307) : kept;
  });
  const ask = useAsk();
  const list = useRef<HTMLDivElement>(null);
  const glass = item(DRAWN.list[chosen]?.id ?? 307);

  function center(index: number, behavior: ScrollBehavior) {
    const button = list.current?.querySelectorAll("button")[index];
    if (button && list.current) list.current.scrollTo({ left: button.offsetLeft - list.current.clientWidth / 2 + button.offsetWidth / 2, behavior });
  }
  useLayoutEffect(() => {
    // A phone starts with the chosen glass in the middle.
    center(chosen, "auto");
    // Only on arrival. Choosing a glass centers it too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function pick(index: number) {
    setChosen(index);
    write({ glass: codeOf(DRAWN.list[index]!.id) });
  }

  function choose(index: number) {
    const next = Math.min(DRAWN.list.length - 1, Math.max(0, index));
    pick(next);
    center(next, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
    return next;
  }
  const step = (by: number) => choose(chosen + by);
  /** The shelf is one stop for the Tab key. Arrows, Home and End move along it. */
  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const to = { ArrowRight: chosen + 1, ArrowDown: chosen + 1, ArrowLeft: chosen - 1, ArrowUp: chosen - 1, Home: 0, End: DRAWN.list.length - 1 }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    list.current!.querySelectorAll("button")[choose(to)]!.focus({ preventScroll: true });
  }

  return (
    <section className="glasses" id="glasses">
      <div className="wide glasses-say">
        <h2>36 Libbey glasses, lined up by ounces</h2>
        <p>They run from 1 oz to 34 oz. The Grande II has no ounces listed, so it stands at the end. These are sketches of each kind of glass, not Libbey's patterns.</p>
      </div>
      <div className="shelf" ref={list} role="radiogroup" aria-label="Libbey glasses by ounces" tabIndex={-1} onKeyDown={keys}>
        <div className="shelf-in" style={{ width: `calc(var(--g) * ${DRAWN.width})` }}>
          {DRAWN.list.map((g, i) => {
            const one = item(g.id);
            return (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={i === chosen}
                tabIndex={i === chosen ? 0 : -1}
                aria-label={`${one.size ?? "Ounces not listed"}, ${one.title}, ${codeOf(g.id)}`}
                onClick={() => choose(i)}
                style={{ width: `calc(var(--g) * ${g.slot + 26})` }}
              >
                <svg viewBox={`${-(g.slot + 26 - g.art.width) / 2} ${-TALL} ${g.slot + 26} ${TALL + 1}`} aria-hidden="true">
                  {g.art.handle && <path className="glass-handle" d={g.art.handle} />}
                  {g.art.stand && <path className="glass-body" d={g.art.stand} />}
                  <path className="glass-body" d={g.art.body} />
                  <path className="glass-heavy" d={g.art.heavy} />
                  <path className="glass-line" d={g.art.lines} />
                  <path className="glass-rim" d={g.art.rim} />
                  <path className="glass-shine" d={g.art.shine} />
                </svg>
                <span className="shelf-oz">{g.oz ? one.size!.replace(" oz", "") : "?"}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="wide glass-pick" aria-live="polite">
        <div className="glass-step">
          <button type="button" onClick={() => step(-1)} disabled={chosen === 0} aria-label="Smaller glass">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M15 4 7 12l8 8" />
            </svg>
          </button>
          <button type="button" onClick={() => step(1)} disabled={chosen === DRAWN.list.length - 1} aria-label="Larger glass">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9 4 8 8-8 8" />
            </svg>
          </button>
        </div>
        <p className="glass-size" data-none={glass.size ? undefined : ""}>
          <span>{glass.size ?? "Ounces not listed"}</span>
        </p>
        <p className="glass-name">
          <b>{glass.title}</b>
          <span>
            <strong>{codeOf(glass.id)}</strong> {glass.pack ?? "Ask about the case pack"}
          </span>
        </p>
        <button type="button" className="button" onClick={() => ask(subjectOf(glass))}>
          Ask about this glass
        </button>
      </div>
    </section>
  );
}
