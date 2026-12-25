import { useLayoutEffect, useRef, useState } from "react";
import { GLASSES, sketch } from "./glasses";
import { codeOf, item, subjectOf, useAsk } from "./lib";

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
  const [chosen, setChosen] = useState(DRAWN.list.findIndex((g) => g.id === 307));
  const ask = useAsk();
  const list = useRef<HTMLDivElement>(null);
  const glass = item(DRAWN.list[chosen]?.id ?? 307);

  function center(index: number, behavior: ScrollBehavior) {
    const button = list.current?.querySelectorAll("button")[index];
    if (button && list.current) list.current.scrollTo({ left: button.offsetLeft - list.current.clientWidth / 2 + button.offsetWidth / 2, behavior });
  }
  useLayoutEffect(() => {
    // A phone starts with the chosen glass in the middle.
    center(DRAWN.list.findIndex((g) => g.id === 307), "auto");
  }, []);

  function step(by: number) {
    const next = Math.min(DRAWN.list.length - 1, Math.max(0, chosen + by));
    setChosen(next);
    center(next, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  }

  return (
    <section className="glasses">
      <div className="wide glasses-say">
        <h2>36 Libbey glasses, lined up by ounces</h2>
        <p>They run from 1 oz to 34 oz. The Grande II has no ounces listed, so it stands at the end. These are sketches of each kind of glass, not Libbey's patterns.</p>
      </div>
      <div className="shelf" ref={list} role="group" aria-label="Libbey glasses by ounces" tabIndex={-1}>
        <div className="shelf-in" style={{ width: `calc(var(--g) * ${DRAWN.width})` }}>
          {DRAWN.list.map((g, i) => {
            const one = item(g.id);
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={i === chosen}
                aria-label={`${one.size ?? "Ounces not listed"}, ${one.title}`}
                onClick={() => setChosen(i)}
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
        <p className="glass-size">{glass.size ?? "Ounces not listed"}</p>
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
