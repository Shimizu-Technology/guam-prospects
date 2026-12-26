import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { amount, BASE, BRANCH, TESTS, type Reading, type StripTest } from "../data";
import { askAboutReading } from "../questions";

const LAST = 5;
/** Halfway between two numbers, where an unused strip waits. */
const REST = 2.5;
const BLANK = "#EDE6D8";
const STACKED = "(max-width: 999px)";
const clamp = (n: number) => Math.min(LAST, Math.max(0, n));

/**
 * The paper's two ends, in bands. The tip stays on the chart and the tail runs off it. Past the
 * middle, the tail draws across to the other side of the pad.
 */
function paperEnds(position: number, { stacked, blank, held }: { stacked: boolean; blank: boolean; held: boolean }): [from: number, to: number] {
  // Stacked, an unused strip hangs from the top with its cut end just under the pad.
  if (stacked && blank) return [-0.3, position + 1.1];
  // Printed on, it lies right across while it's blank or being moved, so there's paper under every word.
  if (!stacked && (blank || held)) return [-0.3, 6.3];
  const across = Math.min(1, Math.max(0, position - 2));
  return [(1 - across) * (position + 0.02) - across * 0.3, (1 - across) * 6.3 + across * (position + 0.98)];
}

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

/**
 * Before a number is tapped there is no result to show, so nothing can be taken for a pass.
 * `asked` counts taps on the blank pad, which can only point back to the numbers.
 */
function Waiting({ test, asked, help }: { test: StripTest; asked: number; help?: boolean }) {
  return (
    <>
      <div className="eg-col">
        <p className="eg-act" key={asked} data-asked={asked ? "" : undefined}>
          Tap the number you got.
        </p>
        <p className="eg-why">{test.between}</p>
      </div>
      <div className="eg-col">
        <Uses test={test} />
        {/* The room an answer will need, put to use while there isn't one. */}
        {help && (
          <div className="eg-acts">
            <Call />
            <Link className="eg-link" to={`${BASE}/ranges`}>
              See both ranges on one page
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

function Answer({ test, reading }: { test: StripTest; reading: Reading }) {
  const ask = useAsk();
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
          <button type="button" className="eg-link" onClick={() => ask(askAboutReading(test, reading))}>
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
  /** Taps on the blank pad. */
  const [asked, setAsked] = useState(0);
  /** Where the strip is while a finger holds it, in bands. Null when it's at rest on `index`. */
  const [held, setHeld] = useState<number | null>(null);
  /** The other test starts over, with no number chosen. */
  const [shown, setShown] = useState(test.id);
  if (shown !== test.id) {
    setShown(test.id);
    setIndex(null);
    setAsked(0);
    setHeld(null);
  }
  const grab = useRef<{ id: number; at: number; index: number | null; band: number; moved: boolean; blank: boolean } | null>(null);
  const chart = useRef<HTMLDivElement>(null);

  const position = held ?? index ?? REST;
  const reading = index === null ? undefined : test.readings[index];
  const side = position < REST ? "right" : "left";
  const [from, to] = paperEnds(position, { stacked, blank: !reading, held: held !== null });

  function choose(i: number) {
    setIndex(i);
    setAsked(0);
  }

  /** With nothing chosen, the first step starts from that end of the chart, never on the target. */
  const step = (by: number) => choose(index === null ? (by > 0 ? 0 : LAST) : clamp(index + by));

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || held !== null || !chart.current) return;
    const box = chart.current.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = {
      id: e.pointerId,
      at: stacked ? e.clientY : e.clientX,
      index,
      band: (stacked ? box.height : box.width) / (LAST + 1),
      moved: false,
      blank: index === null,
    };
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const g = grab.current;
    if (g?.id !== e.pointerId) return;
    const travel = (stacked ? e.clientY : e.clientX) - g.at;
    if (!g.moved && Math.abs(travel) < 4) return;
    g.moved = true;
    const next = clamp((g.index ?? REST) + travel / g.band);
    setHeld(next);
    // A blank strip has to be moved on purpose. Less than half a band is a shaky tap, not a reading.
    g.blank &&= Math.abs(travel) < g.band / 2;
    if (!g.blank) choose(Math.round(next));
  }

  /** Only a number, a drag or the keyboard sets a reading. A tap on the pad never does. */
  function onPointerUp(e: PointerEvent<HTMLElement>) {
    if (grab.current?.id !== e.pointerId) return;
    if (grab.current.blank) setAsked((n) => n + 1);
    grab.current = null;
    setHeld(null);
  }

  /** The browser took the touch over, so the strip goes back to where it was. */
  function onPointerLost(e: PointerEvent<HTMLElement>) {
    if (grab.current?.id !== e.pointerId) return;
    setIndex(grab.current.index);
    grab.current = null;
    setHeld(null);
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

  const drag = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerLost, onLostPointerCapture: onPointerLost };

  return (
    <>
      <p className="eg-unit">ppm</p>
      <div
        ref={chart}
        className="eg-chart"
        data-held={held === null ? undefined : ""}
        data-asked={asked ? (asked % 2 ? "odd" : "even") : undefined}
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

        {/* A new test, or a turned tablet, gets a new strip, so the old pad never slides across the new words. */}
        <div className="eg-strip" key={`${test.id} ${stacked}`}>
          <div className="eg-paper" />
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
            {/* A grip, with an arrow each way the strip can still go. */}
            <svg viewBox="0 0 84 24" aria-hidden="true">
              <path d={stacked ? "M4 17l9.500-9.500 9.500 9.500" : "M14 2.500 4.500 12l9.500 9.500"} data-off={index === 0 ? "" : undefined} />
              <path d={stacked ? "M34 5.500h16M34 12h16M34 18.500h16" : "M35.500 4v16M42 4v16M48.500 4v16"} />
              <path d={stacked ? "M61.500 7.500l9.500 9.500 9.500-9.500" : "M70 2.500l9.500 9.500-9.500 9.500"} data-off={index === LAST ? "" : undefined} />
            </svg>
          </div>
          {/* The words ride along with the pad and fade in when they change sides. */}
          {!stacked && (
            <div className="eg-print" data-side={reading ? side : "both"} data-wide={index === 0 || index === LAST ? "" : undefined} key={reading ? side : "both"}>
              {reading ? <Answer test={test} reading={reading} /> : <Waiting test={test} asked={asked} />}
            </div>
          )}
        </div>
      </div>

      {/* Every answer keeps its place here, so choosing one never moves the page. */}
      {stacked && (
        <div className="eg-below">
          <div className="eg-answer" data-on={reading ? undefined : ""} inert={!!reading}>
            <Waiting test={test} asked={asked} help />
          </div>
          {test.readings.map((r, i) => (
            <div key={i} className="eg-answer" data-on={i === index ? "" : undefined} inert={i !== index}>
              <Answer test={test} reading={r} />
            </div>
          ))}
        </div>
      )}
      <p className="eg-sr" role="status" aria-atomic="true">
        {reading && held === null && `${amount(reading)}. ${reading.act} ${reading.why}`}
        {!reading && asked > 0 && `No number chosen${asked % 2 ? "." : " yet."} Tap the number you got.`}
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
