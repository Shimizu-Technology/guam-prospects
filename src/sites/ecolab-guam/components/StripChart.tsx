import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useAsk } from "../ask";
import { amount, BRANCH, START, TESTS, type StripTest } from "../data";

const LAST = 5;
const STACKED = "(max-width: 859px)";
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

function Answer({ test, index }: { test: StripTest; index: number }) {
  const ask = useAsk();
  const reading = test.readings[index]!;
  return (
    <>
      <p className="eg-answer">
        <span>{amount(reading)}.</span> {reading.verdict}
      </p>
      <p className="eg-next">{reading.next}</p>
      <p className="eg-for">
        For <b>{test.short}</b> {test.where}.
      </p>
      <div className="eg-acts">
        <a className="eg-call" data-now={reading.out ? "" : undefined} href={BRANCH.phoneHref}>
          {reading.out && "Need help? "}Call <span>{BRANCH.phone}</span>
        </a>
        <button
          type="button"
          className="eg-link"
          onClick={() =>
            ask({
              title: "Ask about this reading",
              about: [
                ["Test", `${test.place}, ${test.strip.toLowerCase()}`],
                ["Reading", amount(reading)],
                ["Product", test.product],
              ],
              question: `Our ${test.strip.toLowerCase()} read ${amount(reading).replace("Over", "over")}. ${reading.out ? "Can you help us fix it?" : "Is that right for our setup?"}`,
            })
          }
        >
          Ask about this reading
        </button>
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
  const [index, setIndex] = useState(START);
  /** The other test opens on its own target, not on wherever this one was left. */
  const [shown, setShown] = useState(test.id);
  if (shown !== test.id) {
    setShown(test.id);
    setIndex(START);
  }
  /** Where the strip is while a finger holds it, in bands. Null when it's at rest on `index`. */
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef<{ at: number; from: number; band: number; moved: boolean } | null>(null);
  const chart = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);

  const position = held ?? index;
  const reading = test.readings[index]!;
  const side = position < 2.5 ? "right" : "left";
  // The paper's two ends, in bands. The tip stays on the chart and the tail runs off it. Past the
  // middle, the tail draws across to the other side of the pad.
  const across = Math.min(1, Math.max(0, position - 2));
  const from = (1 - across) * (position + 0.02) - across * 0.3;
  const to = (1 - across) * 6.3 + across * (position + 0.98);

  /** On a short phone the answer starts at the bottom edge, so a tap on a number brings it into view. */
  function tap(i: number) {
    setIndex(i);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    requestAnimationFrame(() => below.current?.scrollIntoView({ block: "nearest", behavior }));
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !chart.current) return;
    const box = chart.current.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = {
      at: stacked ? e.clientY : e.clientX,
      from: index,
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

  /** A tap on either arrow moves one step. */
  function onPointerUp(e: PointerEvent<HTMLElement>) {
    if (grab.current && !grab.current.moved) {
      const box = e.currentTarget.getBoundingClientRect();
      const forward = stacked ? e.clientY > box.top + box.height / 2 : e.clientX > box.left + box.width / 2;
      setIndex(clamp(index + (forward ? 1 : -1)));
    }
    onPointerEnd();
  }

  function onKeyDown(e: KeyboardEvent) {
    const steps: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      // Stacked, higher readings are further down the screen, so the arrows follow the eye.
      ArrowDown: stacked ? index + 1 : index - 1,
      ArrowUp: stacked ? index - 1 : index + 1,
      Home: 0,
      End: LAST,
    };
    const next = steps[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setIndex(clamp(next));
  }

  const drag = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerEnd };

  return (
    <>
      <div
        ref={chart}
        className="eg-chart"
        data-held={held === null ? undefined : ""}
        style={{ "--p": position, "--from": from, "--to": to, "--pad": reading.color } as CSSProperties}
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
              onClick={() => tap(i)}
            >
              <span className="eg-mark">{r.mark}</span>
              {r.word && <span className="eg-word">{r.word}</span>}
            </button>
          ))}
        </div>

        <div className="eg-strip">
          <div
            className="eg-pad"
            data-ink={reading.ink}
            role="slider"
            tabIndex={0}
            aria-label={`What your ${test.strip.toLowerCase()} read`}
            aria-orientation={stacked ? "vertical" : "horizontal"}
            aria-valuemin={0}
            aria-valuemax={LAST}
            aria-valuenow={index}
            aria-valuetext={`${amount(reading)}. ${reading.verdict} ${reading.next}`}
            onKeyDown={onKeyDown}
            {...drag}
          >
            <span className="eg-pad-color" />
            <svg viewBox="0 0 64 20" aria-hidden="true">
              <path d="M12 2 4 10l8 8" data-off={index === 0 ? "" : undefined} />
              <path d="M52 2l8 8-8 8" data-off={index === LAST ? "" : undefined} />
            </svg>
          </div>
          {!stacked && (
            <div className="eg-print" data-side={side} key={side}>
              <Answer test={test} index={index} />
            </div>
          )}
        </div>
      </div>

      {stacked && (
        <div ref={below} className="eg-below">
          <Answer test={test} index={index} />
        </div>
      )}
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
            {t.readings.map((r) => (
              <i key={r.mark} style={{ background: r.color }} />
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
