import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { BRANCH, START, TESTS, type StripTest } from "../data";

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
  const reading = test.readings[index]!;
  return (
    <>
      <p className="eg-answer">
        <span>{reading.amount}</span> {reading.verdict}
      </p>
      <p className="eg-range">{test.range}</p>
      <a className="eg-call" data-now={reading.out ? "" : undefined} href={BRANCH.phoneHref}>
        Call {BRANCH.name} <span>{BRANCH.phone}</span>
      </a>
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
  /** Where the strip is while a finger holds it, in bands. Null when it's at rest on `index`. */
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef<{ at: number; from: number; band: number; moved: boolean } | null>(null);
  const chart = useRef<HTMLDivElement>(null);

  const position = held ?? index;
  const reading = test.readings[index]!;
  const side = position < 2.5 ? "right" : "left";
  // The paper's two ends, in bands. Past the middle, its tail draws across to the other side of the pad.
  const across = Math.min(1, Math.max(0, position - 2));
  const from = (1 - across) * (position - 0.05) - across * 0.3;
  const to = (1 - across) * 6.3 + across * (position + 1.05);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.button !== 0 || !chart.current || (e.target as Element).closest("a")) return;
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

  const drag = { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd };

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
              onClick={() => setIndex(i)}
            >
              <span className="eg-mark">{r.mark}</span>
              {r.word && <span className="eg-word">{r.word}</span>}
            </button>
          ))}
        </div>

        <div className="eg-strip" {...(stacked ? {} : drag)}>
          <div
            className="eg-pad"
            data-ink={reading.ink}
            role="slider"
            tabIndex={0}
            aria-label={`Your strip’s color, ${test.strip.toLowerCase()}`}
            aria-orientation={stacked ? "vertical" : "horizontal"}
            aria-valuemin={0}
            aria-valuemax={LAST}
            aria-valuenow={index}
            aria-valuetext={`${reading.amount} ${reading.verdict}`}
            onKeyDown={onKeyDown}
            {...(stacked ? drag : {})}
          >
            <span className="eg-pad-color" />
            <svg viewBox="0 0 64 20" aria-hidden="true">
              <path d="M12 2 4 10l8 8M52 2l8 8-8 8" />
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
        <div className="eg-below">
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
