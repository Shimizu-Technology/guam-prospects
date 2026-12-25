import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useAsk } from "../ask";
import { amount, BRANCH, TESTS, type Reading, type StripTest } from "../data";

const LAST = 5;
/** Halfway between two numbers, where an unused strip waits. */
const REST = 2.5;
const BLANK = "#EDE6D8";
const STACKED = "(max-width: 999px)";
const clamp = (n: number) => Math.min(LAST, Math.max(0, n));

function useStacked() {
  const [stacked, setStacked] = useState(() => window.matchMedia(STACKED).matches);
  useEffect(() => {
    const query = window.matchMedia(STACKED);
    const update = () => setStacked(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return stacked;
}

function Uses({ test }: { test: StripTest }) {
  return (
    <p className="eg-for">
      For <b>{test.short}</b> {test.where}
    </p>
  );
}

function Call({ now }: { now?: boolean }) {
  return (
    <a className="eg-call" data-now={now ? "" : undefined} href={BRANCH.phoneHref}>
      Call <span>{BRANCH.phone}</span>
    </a>
  );
}

/** The number, with "Under" or "Over" set smaller so it all stays on one line. */
function Mark({ r }: { r: Reading }) {
  return (
    <>
      {r.past && <small>{r.past} </small>}
      {r.mark}
    </>
  );
}

/** Before a number is tapped there is no result to show, so nothing can be taken for a pass. */
function Waiting({ test }: { test: StripTest }) {
  return (
    <>
      <div className="eg-col">
        <p className="eg-act">Tap the number you got.</p>
        <p className="eg-why">{test.between}</p>
      </div>
      <div className="eg-col">
        <Uses test={test} />
      </div>
    </>
  );
}

function Answer({ test, reading }: { test: StripTest; reading: Reading }) {
  const ask = useAsk();
  const strip = test.strip.toLowerCase();
  return (
    <>
      <div className="eg-col">
        <p className="eg-number">
          <Mark r={reading} /> <span>ppm</span>
        </p>
        <p className="eg-act">{reading.act}</p>
        <Uses test={test} />
      </div>
      <div className="eg-col">
        <p className="eg-why">{reading.why}</p>
        <div className="eg-acts">
          <Call now={reading.out} />
          <button
            type="button"
            className="eg-link"
            onClick={() =>
              ask({
                title: "Ask about this reading",
                about: [
                  ["Test", `${test.place}, ${strip}`],
                  ["Reading", amount(reading)],
                  ["Product", test.product],
                ],
                question: `Our ${strip} read ${amount(reading).replace(/^[OU]/, (letter) => letter.toLowerCase())}. ${reading.out ? "Can you help us fix it?" : "Is that right for our setup?"}`,
              })
            }
          >
            Ask about this reading
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * The color chart and the paper strip that lies across it. Wide screens stand the bands up and
 * print the answer on the paper; phones stack the bands and run the strip down the side.
 */
export function StripChart({ test }: { test: StripTest }) {
  const stacked = useStacked();
  /** Null until someone taps a number. */
  const [index, setIndex] = useState<number | null>(null);
  /** The other test starts over, with no number chosen. */
  const [shown, setShown] = useState(test.id);
  if (shown !== test.id) {
    setShown(test.id);
    setIndex(null);
  }
  /** Where the strip is while a finger holds it, in bands. Null when it's at rest on `index`. */
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef<{ at: number; from: number; band: number; moved: boolean } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);

  const position = held ?? index ?? REST;
  const reading = index === null ? undefined : test.readings[index];
  const side = position < 2.5 ? "right" : "left";
  // The paper's two ends, in bands. The tip stays on the chart and the tail runs off it. Past the
  // middle, the tail draws across to the other side of the pad.
  const across = Math.min(1, Math.max(0, position - 2));
  const from = reading ? (1 - across) * (position + 0.02) - across * 0.3 : -0.3;
  const to = reading ? (1 - across) * 6.3 + across * (position + 0.98) : 6.3;

  /** On a short phone the answer starts at the bottom edge, so choosing a number brings it into view. */
  function choose(i: number) {
    setIndex(i);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    requestAnimationFrame(() => below.current?.scrollIntoView({ block: "nearest", behavior }));
  }

  /** With nothing chosen, the first step starts from that end of the chart, never on the target. */
  const step = (by: number) => choose(index === null ? (by > 0 ? 0 : LAST) : clamp(index + by));

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !chart.current) return;
    const box = chart.current.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = {
      at: stacked ? e.clientY : e.clientX,
      from: index ?? REST,
      band: (stacked ? box.height : box.width) / (LAST + 1),
      moved: false,
    };
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const g = grab.current;
    if (!g) return;
    const travel = (stacked ? e.clientY : e.clientX) - g.at;
    if (!g.moved && Math.abs(travel) < 4) return;
    g.moved = true;
    const next = clamp(g.from + travel / g.band);
    setHeld(next);
    setIndex(Math.round(next));
  }

  function onPointerEnd() {
    grab.current = null;
    setHeld(null);
  }

  /** A tap on either arrow moves one step. Before that, a tap on the blank pad picks the number under it. */
  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const g = grab.current;
    if (g && !g.moved && index === null) {
      const box = chart.current!.getBoundingClientRect();
      choose(clamp(Math.floor((stacked ? e.clientY - box.top : e.clientX - box.left) / g.band)));
    } else if (g && !g.moved) {
      const box = e.currentTarget.getBoundingClientRect();
      const forward = stacked ? e.clientY > box.top + box.height / 2 : e.clientX > box.left + box.width / 2;
      step(forward ? 1 : -1);
    }
    onPointerEnd();
  }

  function onKeyDown(e: KeyboardEvent) {
    // Stacked, higher numbers are further down the screen, so the arrows follow the eye.
    const by: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: stacked ? 1 : -1, ArrowUp: stacked ? -1 : 1 };
    if (e.key === "Home") choose(0);
    else if (e.key === "End") choose(LAST);
    else if (by[e.key]) step(by[e.key]!);
    else return;
    e.preventDefault();
  }

  const drag = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerEnd };

  return (
    <>
      <div
        ref={chart}
        className="eg-chart"
        data-held={held === null ? undefined : ""}
        style={{ "--p": position, "--from": from, "--to": to, "--pad": reading?.color ?? BLANK } as CSSProperties}
      >
        <div className="eg-bands">
          {test.readings.map((r, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              className="eg-band"
              data-ink={r.ink}
              data-on={i === index ? "" : undefined}
              style={{ "--band-color": r.color, "--i": i } as CSSProperties}
              onClick={() => choose(i)}
            >
              <span className="eg-mark">
                <Mark r={r} />
              </span>
              {r.word && <span className="eg-word">{r.word}</span>}
            </button>
          ))}
        </div>

        <div className="eg-strip">
          <div
            className="eg-pad"
            data-ink={reading?.ink}
            role="slider"
            tabIndex={0}
            aria-label={`What your ${test.strip.toLowerCase()} read`}
            aria-orientation={stacked ? "vertical" : "horizontal"}
            aria-valuemin={0}
            aria-valuemax={LAST}
            aria-valuenow={index ?? 0}
            aria-valuetext={reading ? amount(reading) : "No number chosen yet"}
            onKeyDown={onKeyDown}
            {...drag}
          >
            <span className="eg-pad-color" />
            {reading ? (
              <svg viewBox="0 0 64 20" aria-hidden="true">
                <path d="M12 2 4 10l8 8" data-off={index === 0 ? "" : undefined} />
                <path d="M52 2l8 8-8 8" data-off={index === LAST ? "" : undefined} />
              </svg>
            ) : (
              <span className="eg-pad-none" aria-hidden="true">
                ?
              </span>
            )}
          </div>
          {/* Nothing is printed while the paper moves. Each new number's answer fades in once it has settled. */}
          {!stacked && held === null && (
            <div className="eg-print" data-side={reading ? side : "both"} key={index}>
              {reading ? <Answer test={test} reading={reading} /> : <Waiting test={test} />}
            </div>
          )}
        </div>
      </div>

      {stacked && (
        <div ref={below} className="eg-below">
          {reading ? <Answer test={test} reading={reading} /> : <Waiting test={test} />}
        </div>
      )}
      <p className="eg-sr" role="status" aria-atomic="true">
        {reading && held === null && `${amount(reading)}. ${reading.act} ${reading.why}`}
      </p>
    </>
  );
}

/** The two tests, each underlined with its own color scale. */
export function TestSwitch({ value, onChange }: { value: StripTest["id"]; onChange: (id: StripTest["id"]) => void }) {
  return (
    <div className="eg-switch" role="group" aria-label="Which strip did you use?">
      {Object.values(TESTS).map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === value} onClick={() => onChange(t.id)}>
          <span className="eg-switch-place">{t.place}</span>
          <span className="eg-switch-strip">{t.strip}</span>
          <span className="eg-switch-scale" aria-hidden="true">
            {t.readings.map((r, i) => (
              <i key={i} style={{ background: r.color }} />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
