import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { amount, BASE, BRANCH, LOG_IT, TESTS, type Reading, type StripTest } from "../data";
import { askAboutReading } from "../questions";

const LAST = 5;
/** One band before the first number, where the pad waits until a number is tapped. */
const PARKED = -1;
const BLANK = "#EDE6D8";
const STACKED = "(max-width: 999px)";

/**
 * The paper's two ends, in bands. The tip stays under its number and the tail runs off the chart.
 * Past the middle, the tail draws across to the other side of the pad.
 */
function paperEnds(position: number): [from: number, to: number] {
  const across = position < 3 ? 0 : 1;
  return across ? [-1.4, position + 0.98] : [position === PARKED ? -1.4 : position + 0.02, 6.3];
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

/** What it's for and its limits, as one quiet block. */
function Uses({ test, note }: { test: StripTest; note?: boolean }) {
  return (
    <p className="eg-for">
      For <b>{test.short}</b> {test.where}
      {note && test.note && ` ${test.note}`}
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

/** The number or interval, with its words set smaller so it all stays on one line. */
function Mark({ r }: { r: Reading }) {
  return (
    <>
      {r.past && <small>{r.past} </small>}
      {r.mark}
      {r.to && (
        <>
          <small> to </small>
          {r.to}
        </>
      )}
    </>
  );
}

/**
 * Before a number is tapped there is no result to show, so nothing can be taken for a pass.
 * The words fill the room an answer will need.
 */
function Waiting({ test, asked, note }: { test: StripTest; asked: number; note?: boolean }) {
  return (
    <>
      <div className="eg-col">
        <p className="eg-act" key={asked} data-asked={asked ? "" : undefined}>
          Tap the number you got.
        </p>
        <p className="eg-why">{LOG_IT}</p>
      </div>
      <div className="eg-col">
        <Uses test={test} note={note} />
        <div className="eg-acts">
          <Call />
          <Link className="eg-link" to={`${BASE}/ranges`}>
            See both ranges on one page
          </Link>
        </div>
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
        <p className="eg-why" data-long={reading.why.length > 200 ? "" : undefined}>
          {reading.why}
        </p>
        <div className="eg-acts">
          <Call now={reading.out} />
          <button type="button" className="eg-link" onClick={() => ask(askAboutReading(test))}>
            Ask about this reading
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * The color chart and the paper strip that lies beside its numbers. Only the six number buttons set
 * a reading. The paper has a lane of its own that never overlaps a button, so there is nothing
 * behind it to press, and it isn't a control: it goes to the number that was tapped.
 *
 * Wide screens run the numbers along the top and print the answer on the paper; phones stack them
 * and run the strip down the side.
 */
export function StripChart({ test }: { test: StripTest }) {
  const stacked = useStacked();
  /** Null until someone taps a number. */
  const [index, setIndex] = useState<number | null>(null);
  /** Taps on the paper, which can only point back to the numbers. */
  const [asked, setAsked] = useState(0);
  /** The other test starts over, with no number chosen. */
  const [shown, setShown] = useState(test.id);
  if (shown !== test.id) {
    setShown(test.id);
    setIndex(null);
    setAsked(0);
  }
  const numbers = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);
  const later = useRef(0);
  const tapped = useRef<{ x: number; y: number; time: number; moved: boolean }>(null);
  useEffect(() => () => window.clearTimeout(later.current), [test.id]);

  const position = index ?? PARKED;
  const reading = index === null ? undefined : test.readings[index];
  const side = !reading ? "both" : position < 3 ? "right" : "left";
  const [from, to] = paperEnds(position);

  function choose(i: number, { detail, clientX: x, clientY: y, timeStamp: time }: MouseEvent) {
    // The page may just have come up under a slow double tap. The same spot again so soon is the same tap.
    const { current: last } = tapped;
    if (detail > 0 && last?.moved && time - last.time < 1000 && Math.hypot(x - last.x, y - last.y) < 24) return;
    tapped.current = { x, y, time, moved: false };
    setIndex(i);
    setAsked(0);
    window.clearTimeout(later.current);
    later.current = window.setTimeout(showAnswer, 280);
  }

  /**
   * On a short phone the answer starts under the screen, so just enough of it comes up to read what to
   * do. It waits for a double tap to finish.
   */
  function showAnswer() {
    const act = below.current?.querySelector("[data-on] .eg-act");
    const under = act ? act.getBoundingClientRect().bottom + 8 - window.innerHeight : 0;
    if (under <= 0) return;
    if (tapped.current) tapped.current.moved = true;
    window.scrollBy({
      top: under,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  /** The arrows walk along the numbers the way they look. Enter or Space chooses one, like a tap. */
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const all = [...numbers.current!.querySelectorAll("button")];
    const at = all.indexOf(e.target as HTMLButtonElement);
    const to: Record<string, number> = {
      [stacked ? "ArrowDown" : "ArrowRight"]: at + 1,
      [stacked ? "ArrowUp" : "ArrowLeft"]: at - 1,
      Home: 0,
      End: LAST,
    };
    if (to[e.key] === undefined) return;
    e.preventDefault();
    all[to[e.key]!]?.focus();
  }

  return (
    <>
      <div
        className="eg-chart"
        data-read={reading ? "" : undefined}
        data-asked={asked ? (asked % 2 ? "odd" : "even") : undefined}
        style={{ "--p": position, "--from": from, "--to": to, "--pad": reading?.color ?? BLANK } as CSSProperties}
      >
        <p className="eg-unit">
          <b>{test.short}, </b>ppm
        </p>
        <div className="eg-colors-behind" aria-hidden="true">
          {test.readings.map((r, i) => (
            <i key={i} style={{ "--band-color": r.color, "--i": i } as CSSProperties} />
          ))}
        </div>
        <div
          ref={numbers}
          className="eg-bands"
          role="group"
          aria-label={`What your ${test.strip.toLowerCase()} read, in ppm`}
          onKeyDown={onKeyDown}
        >
          {test.readings.map((r, i) => (
            <button
              key={i}
              type="button"
              className="eg-band"
              data-ink={r.ink}
              aria-pressed={i === index}
              style={{ "--i": i } as CSSProperties}
              onClick={(e) => choose(i, e.nativeEvent)}
            >
              <span className="eg-mark">
                <Mark r={r} />
              </span>
              {r.word && <span className="eg-word">{r.word}</span>}
            </button>
          ))}
        </div>

        {/* A tap anywhere here points back to the numbers. Selecting the words, or using a link, doesn't. */}
        <div
          className="eg-lane"
          onClick={(e) => {
            if (!(e.target as Element).closest("a, button") && window.getSelection()?.isCollapsed !== false)
              setAsked((n) => n + 1);
          }}
        >
          {/* A new test, or a turned tablet, gets a new strip, so the old pad never slides across the new words. */}
          <div className="eg-strip" key={`${test.id} ${stacked}`}>
            <div className="eg-paper" />
            <span className="eg-pad" aria-hidden="true" />
            {/* The words ride along with the pad and fade in when they change sides. */}
            {!stacked && (
              <div
                className="eg-print"
                data-side={side}
                data-wide={index === 0 || index === LAST ? "" : undefined}
                key={side}
              >
                {reading ? <Answer test={test} reading={reading} /> : <Waiting test={test} asked={asked} />}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Every answer keeps its place here, so choosing one never changes the page's height. */}
      {stacked && (
        <div ref={below} className="eg-below">
          <div className="eg-answer" data-on={reading ? undefined : ""} inert={!!reading}>
            <Waiting test={test} asked={asked} note />
          </div>
          {test.readings.map((r, i) => (
            <div key={i} className="eg-answer" data-on={i === index ? "" : undefined} inert={i !== index}>
              <Answer test={test} reading={r} />
            </div>
          ))}
        </div>
      )}
      <p className="eg-sr" role="status" aria-atomic="true">
        {reading && `${amount(reading)}. ${reading.act} ${reading.why}`}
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
          <span className="eg-switch-strip eg-switch-product">
            {t.short}
            {t.id === "chlorine" && ", low-temp"}
          </span>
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
