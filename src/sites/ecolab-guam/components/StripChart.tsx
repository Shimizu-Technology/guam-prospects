import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { amount, ASK_FIRST, BASE, BRANCH, COLORS_NOTE, TESTS, WHO_SHORT, type Reading, type StripTest } from "../data";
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
      </div>
      <div className="eg-col">
        <Uses test={test} note={note} />
        <div className="eg-acts">
          {note && <p className="eg-who">{WHO_SHORT}</p>}
          <Call />
          <Link className="eg-link" to={`${BASE}/ranges`}>
            See both ranges on one page
          </Link>
        </div>
      </div>
    </>
  );
}

/** The number that was tapped, whether it's in range, what to do, and who to ask before using the dishes. */
function Said({ reading, wide }: { reading: Reading; /** There the next step is said with the rest, beside this. */ wide?: boolean }) {
  const next = reading.out ? ASK_FIRST : wide ? undefined : reading.next;
  return (
    <>
      <p className="eg-number">
        <Mark r={reading} /> <span>ppm</span>
      </p>
      <p className="eg-act" data-beside={reading.beside && ""}>
        <b>
          {reading.verdict}
          {reading.beside && <small> {reading.beside}</small>}
        </b>{" "}
        {reading.act}
      </p>
      {next && <p className="eg-first">{next}</p>}
    </>
  );
}

/** The rest of the answer. On a phone, what was said is already at the top of the screen. */
function Answer({ test, reading, said }: { test: StripTest; reading: Reading; said?: boolean }) {
  const ask = useAsk();
  const rest = said && reading.next ? `${reading.next} ${reading.why}` : reading.why;
  const why = (
    <p className="eg-why" data-long={rest.length > 200 ? "" : undefined}>
      {rest}
    </p>
  );
  const acts = (
    <div className="eg-acts">
      <Call now={reading.out} />
      <button type="button" className="eg-link" onClick={() => ask(askAboutReading(test, reading))}>
        Ask about this reading
      </button>
    </div>
  );
  if (!said)
    return (
      <>
        <div className="eg-col">{why}</div>
        <div className="eg-col">
          <Uses test={test} />
          {acts}
        </div>
      </>
    );
  return (
    <>
      <div className="eg-col">
        <Said reading={reading} wide />
        <Uses test={test} />
      </div>
      <div className="eg-col">
        {why}
        {acts}
      </div>
    </>
  );
}

/**
 * The color chart and the paper strip that lies beside its numbers. Only the six number buttons set
 * a reading. The paper has a lane of its own that never overlaps a button, so there is nothing
 * behind it to press, and it isn't a control: it goes to the number that was tapped.
 *
 * Wide screens run the numbers along the top and print the answer on the paper. Phones stack them, run
 * the strip down the side, and put the answer where the introduction was, above the numbers. The page
 * never moves after a tap, so the next one always lands on what the cook is looking at.
 */
export function StripChart({ test, intro, children }: { test: StripTest; intro: ReactNode; children: ReactNode }) {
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

  const position = index ?? PARKED;
  const reading = index === null ? undefined : test.readings[index];
  const side = !reading ? "both" : position < 3 ? "right" : "left";
  const [from, to] = paperEnds(position);
  const others = Object.values(TESTS).filter((t) => t.id !== test.id).flatMap((t) => t.readings);

  function choose(i: number) {
    setIndex(i);
    setAsked(0);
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
      {/* What sticks to the top of a phone stops with the chart, above the call button. */}
      <div className="eg-reader">
        <div className="eg-hero-head">
          <div className="eg-top" data-read={reading ? "" : undefined}>
            <div className="eg-intro">{intro}</div>
            {stacked &&
              test.readings.map((r, i) => (
                <div key={i} className="eg-said" data-on={i === index ? "" : undefined} aria-hidden={i !== index}>
                  <Said reading={r} />
                </div>
              ))}
            {/* The other strip's answers hold their room too, so switching strips never moves the numbers. */}
            {stacked &&
              others.map((r, i) => (
                <div key={`other ${i}`} className="eg-said" aria-hidden="true">
                  <Said reading={r} />
                </div>
              ))}
          </div>
          {children}
        </div>
        <div
          className="eg-chart"
          data-read={reading ? "" : undefined}
          data-asked={asked ? (asked % 2 ? "odd" : "even") : undefined}
          style={{ "--p": position, "--from": from, "--to": to, "--pad": reading?.color ?? BLANK } as CSSProperties}
        >
          <p className="eg-unit">
            <b>{test.short}, </b>ppm <span>{COLORS_NOTE.replace(/\.$/, "")}</span>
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
                onClick={() => choose(i)}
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
                  {reading ? <Answer test={test} reading={reading} said /> : <Waiting test={test} asked={asked} />}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Every answer keeps its place here, so choosing one never changes the page's height. */}
      {stacked && (
        <div className="eg-below">
          <div className="eg-answer" data-on={reading ? undefined : ""} inert={!!reading}>
            <Waiting test={test} asked={asked} note />
          </div>
          {test.readings.map((r, i) => (
            <div key={i} className="eg-answer" data-on={i === index ? "" : undefined} inert={i !== index}>
              <Answer test={test} reading={r} />
            </div>
          ))}
          {/* The other strip's answers hold their room, so switching strips moves nothing under them. */}
          {Object.values(TESTS)
            .filter((t) => t.id !== test.id)
            .flatMap((t) => [<Waiting key="wait" test={t} asked={0} note />, ...t.readings.map((r, i) => <Answer key={i} test={t} reading={r} />)])
            .map((held, i) => (
              <div key={`other ${i}`} className="eg-answer" aria-hidden="true" inert>
                {held}
              </div>
            ))}
        </div>
      )}
      <p className="eg-sr" role="status" aria-atomic="true">
        {reading && `${amount(reading)}. ${reading.verdict} ${reading.beside ? `${reading.beside} ` : ""}${reading.act} ${reading.out ? ASK_FIRST : (reading.next ?? "")} ${reading.why}`}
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
