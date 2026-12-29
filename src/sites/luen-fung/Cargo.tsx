import { createContext, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { askAbout, askProduce, askUs, useAsk } from "./ask";
import { useGuamNow } from "../../kit/guam-clock";
import { BASE, daySays, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import { readPack, soldBy, spellOut } from "./plain";
import { PLACES, isKind, placeById, type Kind, type Place, type PlaceId } from "./sort";
import type { Line, OrderPart } from "./find";
import { CANT_TELL, EDIT_IT, eitherSays, paperSays, yesJust, FROZEN, heading, items, KEEP_TYPING, leftOutSays, MISREAD, MORE as MORE_LINES, NO_PORK, partSays, PRODUCE_TOO, SHOW_IT, WHOLE_LIST } from "./says";
import { usePrinting } from "./paper";
import { useList, useSearch } from "./useList";
import meta from "./catalog-meta.json";

const FIRST = 40;
const MORE = 60;
/** How far down each visit to the list had been opened, so Back lands on the same line. */
const openedTo = new Map<string, number>();
/** The searches where they asked to see what was matched, though we may have read it wrong. */
const guessed = new Set<string>();

/** What's in the search box when Ask is pressed. */
type Now = () => string;

/** The words in the box this instant, if they aren't the ones these rows were found with. */
const Newer = createContext<() => string | null>(() => null);

/** "H-ON/S-ON" stays on one line where the name wraps. */
const unbroken = (name: string) => name.split(/(\S*-\S*)/).map((piece, i) => (i % 2 && piece.length < 16 ? <span key={i} className="lf-whole">{piece}</span> : piece));

function Row({ line, now, closest = false, alive = false }: { line: Line; now?: Now; closest?: boolean; alive?: boolean }) {
  const ask = useAsk();
  const newer = useContext(Newer);
  // The rows come a moment after the words. "Napkins no cocktail" is never asked with the cocktail napkin still under a finger.
  const tap = () => {
    const words = newer();
    ask(words === null ? askAbout(line, now?.(), closest) : askUs(words));
  };
  const plain = spellOut(line.description);
  const pack = readPack(line);
  return (
    <li>
      <button type="button" className="lf-line" data-item={line.itemNumber} onClick={tap}>
        <span className="lf-line-what">
          <span className="lf-line-name">{unbroken(line.description)}</span>
          {plain && <span className="lf-line-plain">{plain}</span>}
          {alive && line.id.startsWith("frz") && <span className="lf-line-plain">{FROZEN}</span>}
        </span>
        <span className="lf-line-pack">
          <b>{line.packSize}</b>
          {pack && (
            <span className="lf-line-read">
              {pack.split(" · ").map((part) => (
                <span key={part}>{part}</span>
              ))}
            </span>
          )}
        </span>
        <span className="lf-line-foot">
          <span className="lf-line-whose">
            <span className="lf-line-brand">{line.brand}</span>
            <span className="lf-line-no">
              <span className="lf-sr">Item </span>
              {line.itemNumber}
            </span>
          </span>
          <span className="lf-line-sold">
            <span className="lf-sr">Sold </span>
            {soldBy(line.uom).row}
          </span>
          <span className="lf-line-ask">Ask</span>
        </span>
      </button>
    </li>
  );
}

interface Listed {
  lines: Line[];
  visit: string;
  /** How many show before "Show more". */
  first?: number;
  now?: Now;
  /** These aren't quite what was typed, so a message about one says that. */
  closest?: boolean;
  /** They asked for it live or fresh, so a row off the frozen list says that it is. */
  alive?: boolean;
  /** Headings over the columns, on a screen wide enough to have columns. */
  headed?: boolean;
}

function Rows({ lines, visit, first = FIRST, now, closest, alive, headed = false }: Listed) {
  const [opened, setShown] = useState(openedTo.get(visit) ?? first);
  const printing = usePrinting();
  // Paper has no "Show more", so it gets every row. The whole list would run to a book, so that one says where it stops.
  const shown = printing && lines.length < meta.total ? lines.length : opened;
  const list = useRef<HTMLOListElement>(null);
  const rest = lines.length - shown;
  return (
    <>
      {headed && (
        <div className="lf-cols" aria-hidden="true">
          <span>Item</span>
          <span>Pack</span>
          <span>Sold</span>
          <span>Brand</span>
          <span>Number</span>
        </div>
      )}
      <ol className="lf-lines" ref={list}>
        {lines.slice(0, shown).map((line) => (
          <Row key={line.id} line={line} now={now} closest={closest} alive={alive} />
        ))}
      </ol>
      {rest > 0 && (
        <button
          type="button"
          className="lf-more"
          onClick={() => {
            const next = shown + MORE;
            openedTo.set(visit, next);
            setShown(next);
            // Keyboard and screen reader users carry on from the first new line.
            requestAnimationFrame(() =>
              list.current?.children[shown]?.querySelector("button")?.focus({ preventScroll: true })
            );
          }}
        >
          Show {Math.min(MORE, rest)} more of {lines.length.toLocaleString("en-US")}
        </button>
      )}
      {rest > 0 && (
        <p className="lf-paper" aria-hidden="true">
          {paperSays(shown, lines.length)}
        </p>
      )}
    </>
  );
}

/** At either end of a row that runs on: a tap brings the next few along. */
function Along({ row }: { row: RefObject<HTMLElement | null> }) {
  const go = (way: 1 | -1) =>
    row.current?.scrollBy({ left: way * row.current.clientWidth * 0.7, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <>
      <button type="button" className="lf-along lf-along-back" aria-label="Words before these" onClick={() => go(-1)}>
        ‹
      </button>
      <button type="button" className="lf-along lf-along-on" aria-label="More words" onClick={() => go(1)}>
        ›
      </button>
    </>
  );
}

/** The room an arrow takes at the end of a row, and a little over. */
const ARROW = 56;

/** Where a row of words runs past the edge, says which side has more, and lets the next one show its edge there. */
function useRunsOn(row: RefObject<HTMLElement | null>, changes: unknown) {
  useEffect(() => {
    const el = row.current;
    const strip = el?.parentElement;
    if (!el || !strip) return;
    const fit = () => {
      const { scrollLeft, clientWidth, scrollWidth } = el;
      const runsOn = scrollWidth > clientWidth + 2;
      const before = runsOn && scrollLeft > 4;
      const after = runsOn && scrollLeft + clientWidth < scrollWidth - 4;
      strip.toggleAttribute("data-before", before);
      strip.toggleAttribute("data-after", after);
      // The next one fades out under the arrow.
      el.style.setProperty("--from", before ? "26px" : "0px");
      el.style.setProperty("--to", after ? "calc(100% - 26px)" : "100%");
      el.style.setProperty("--soft-from", before ? "22px" : "0px");
      el.style.setProperty("--soft-to", after ? "22px" : "0px");
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    void document.fonts.ready.then(fit);
    // A word the keyboard lands on stops clear of the arrows.
    const clear = (e: FocusEvent) => {
      const at = e.target as HTMLElement;
      if (!at.matches(":focus-visible")) return;
      const least = at.offsetLeft + at.offsetWidth + ARROW - el.clientWidth;
      el.scrollLeft = Math.min(Math.max(el.scrollLeft, least), at.offsetLeft - ARROW);
    };
    el.addEventListener("scroll", fit, { passive: true });
    el.addEventListener("focusin", clear);
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", fit);
      el.removeEventListener("focusin", clear);
    };
  }, [row, changes]);
}

function Kinds({ place, kind, pick }: { place: Place; kind: Kind | undefined; pick: (id: string | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  useRunsOn(row, place.id);
  return (
    <div className="lf-strip">
      <div
        className="lf-kinds"
        role="group"
        aria-label={`Narrow ${place.name}`}
        ref={row}
        data-long={place.kinds.length > 10}
        data-all={all}
      >
        <button type="button" aria-pressed={!kind} onClick={() => pick(null)}>
          All
        </button>
        {place.kinds.map((k) => (
          <button key={k.id} type="button" aria-pressed={k === kind} onClick={() => pick(k.id)}>
            {k.label}
          </button>
        ))}
        <button type="button" className="lf-kinds-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? "Fewer" : "More"}
        </button>
      </div>
      <Along row={row} />
    </div>
  );
}

function WordRow({ current }: { current: PlaceId | "all" | "" }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const here = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current)
      row.current.scrollLeft = here ? here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2 : 0;
  }, [current]);
  useRunsOn(row, current);
  return (
    <nav className="lf-strip" aria-label="Words on the truck">
      <div className="lf-words" ref={row}>
        <Link to={`${BASE}/list`} draggable={false} aria-current={current === "all" ? "true" : undefined}>
          The whole list
        </Link>
        {PLACES.map((p) => (
          <Link key={p.id} to={`${BASE}/list?under=${p.id}`} draggable={false} aria-current={p.id === current ? "true" : undefined}>
            {p.name}
          </Link>
        ))}
      </div>
      <Along row={row} />
    </nav>
  );
}

const LETTERED = new Set<PlaceId>(PLACES.map((p) => p.id).filter((id) => id !== "rest"));

function Heading({ place, children }: { place: Place | undefined; children?: ReactNode }) {
  const lettered = place && LETTERED.has(place.id);
  return (
    <h1 className="lf-cargo-title">
      {lettered ? (
        <>
          <Painted word={place.id as Lettering} className="lf-wide-only" />
          <Painted word={place.id === "dry" ? "dry-narrow" : (place.id as Lettering)} className="lf-phone-only" />
          <span className="lf-sr">{place.name}</span>
        </>
      ) : (
        children
      )}
    </h1>
  );
}

/** Which part of the list is showing. The truck holds on to the last one while the door comes down over it. */
export interface View {
  typed: string;
  under: string | null;
  kind: string | null;
  /** The visit in the browser's history, so Back finds the same rows opened up. */
  visit: string;
}

/** Ruled lines where the rows will be, so the door never opens onto a blank wall. */
function Coming() {
  return (
    <ol className="lf-lines lf-coming" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <li key={i}>
          <i />
          <i />
        </li>
      ))}
    </ol>
  );
}

/** More lines, under a heading of their own. */
function Beside({ title, ...listed }: Listed & { title: string }) {
  return (
    <section className="lf-beside">
      <h2>{title}</h2>
      <Rows key={listed.visit} first={12} {...listed} />
    </section>
  );
}

/** One part of an order: the buyer's words for it, the best line, and the rest behind a button. */
function Part({ part, quiet, told, wait, ...listed }: { part: OrderPart; quiet: boolean; told: boolean; wait: boolean } & Omit<Listed, "lines">) {
  return (
    <section className="lf-part" data-found={part.lines.length > 0}>
      <h2>“{part.typed}”</h2>
      {/* What couldn't be told is said once, over all of it. */}
      {!wait && !(quiet && part.kind === "unsure" && part.lines.length === 0) && <p>{partSays(part, told)}</p>}
      {part.lines.length > 0 && <Rows key={listed.visit} {...listed} lines={part.lines} first={1} closest={part.kind === "closest"} />}
    </section>
  );
}

/** How far down each address in the browser's history was left. */
const leftAt = new Map<string, number>();

/** The rows come a moment after the address, and Safari loses the place when they're swapped. So once they're in, Back goes to it again. */
function usePlaceKept(wanted: string, shown: string) {
  const { key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const aim = useRef<number | null>(null);
  useLayoutEffect(() => {
    aim.current = cameBack && wanted !== shown ? (leftAt.get(key) ?? null) : null;
    const remember = () => {
      if ((window.history.state?.key ?? "default") === key) leftAt.set(key, window.scrollY);
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
    // Only when the address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useLayoutEffect(() => {
    if (aim.current === null || wanted !== shown) return;
    window.scrollTo({ top: aim.current, behavior: "instant" });
    aim.current = null;
  }, [wanted, shown]);
}

/** What's behind the door: the lines for a painted word, for whatever was typed, or all of them. */
export function Cargo({ view, still, now, typing }: { view: View; still: boolean; now: () => string; /** They haven't stopped, so nothing is called missing yet. */ typing: boolean }) {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const typed = useDeferredValue(view.typed);
  usePlaceKept(params.get("q") ?? "", typed);
  const query = typed.trim();
  const newer = () => (now() === query ? null : now());
  const { list: all, failed, retry } = useList(true);
  const search = useSearch(query !== "");
  const list = query && !search ? null : all;
  const place = query ? undefined : placeById(view.under);
  const kind = place?.kinds.find((k) => k.id === view.kind);

  const inPlace = useMemo(() => (list && place ? list.filter((l) => l.places.includes(place.id)) : []), [list, place]);
  const text = search ? search.asFar(typed, typing) : typed;
  const read = useMemo(() => (list && query && search ? search.findLines(list, text) : null), [list, query, text, search]);
  const { found: full, wait } = useMemo(() => (list && read && search ? search.asTyped(list, text, read, typing) : { found: null, wait: false }), [list, text, read, search, typing]);
  const asSearched = `${view.visit}|${query}`;
  const [shownFor, setShownFor] = useState("");
  // A sentence that may mean something else shows no item, count or word off the truck until they ask to see it.
  const held = !!full?.guess && shownFor !== asSearched && !guessed.has(asSearched);
  const answer = full && held ? { ...full, lines: [], close: [], parts: [], leftOut: [], missed: undefined, produce: false } : full;
  const note = useRef<HTMLParagraphElement>(null);
  const showIt = () => {
    guessed.add(asSearched);
    setShownFor(asSearched);
    note.current?.focus({ preventScroll: true });
  };
  const found = answer?.lines ?? [];
  const just = !held && !wait ? answer?.just : undefined;
  // Tapping a row says which one they mean, so what goes with it is the order without the other.
  const asked = query ? () => (just && newer() === null ? just.q : now()) : undefined;
  const alive = /\b(?:live|alive|fresh|chilled|never frozen|not frozen)\b/i.test(query);
  const guam = useGuamNow();
  const facts = answer?.day ? [daySays(answer.day, guam), ...answer.facts] : (answer?.facts ?? []);
  // A hello, a day or "please call back" isn't something to find. It's in the message, and nowhere on the list.
  const groups = answer?.parts.filter((p) => p.kind !== "note") ?? [];
  const firstFound = groups.find((p) => p.lines.length > 0);
  const lines = query
    ? found
    : kind
      ? inPlace.filter((l) => isKind(l.description, kind))
      : place
        ? inPlace
        : (list ?? []);

  /** Nothing in it but fruit and vegetables, so it goes to their produce desk. */
  const onlyProduce = !!answer?.produce && lines.length === 0 && groups.every((p) => p.kind === "produce");

  function pick(id: string | null) {
    const next = new URLSearchParams(params);
    if (id) next.set("kind", id);
    else next.delete("kind");
    setParams(next);
  }

  function editIt() {
    const box = document.querySelector<HTMLTextAreaElement>("#lf-find");
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }

  function says(): string {
    if (failed) return "The list didn’t load.";
    if (!list) return "Bringing up the list…";
    if (wait) return KEEP_TYPING;
    if (held) return MISREAD;
    if (answer) return facts[0] ?? heading(answer);
    if (kind) return `${lines.length.toLocaleString("en-US")} of ${items(inPlace.length)}.`;
    if (place?.id === "rest") return `${items(inPlace.length)} the words on the truck don’t clearly cover.`;
    return place ? `${items(inPlace.length)}.` : WHOLE_LIST(meta.total);
  }

  return (
    <Newer value={newer}>
    <div className="lf-cargo" data-asked={query !== ""} data-old={view.typed.trim() !== query || undefined} data-bare={(answer !== null && lines.length + answer.close.length === 0 && !firstFound) || undefined} inert={still}>
      {/* After "no jasmine", nothing here leads to a list with jasmine on it. */}
      {!answer?.no && !held && <WordRow current={query ? "" : (place?.id ?? "all")} />}
      <header className="lf-cargo-head">
        {query ? (
          <h1 className="lf-sr">Search the list</h1>
        ) : (
          <Heading place={place}>{place ? place.name : "The whole list"}</Heading>
        )}
        {query && (
          <p className="lf-paper" aria-hidden="true">
            Search: “{query}”
          </p>
        )}
        <div className="lf-cargo-says">
          <p className="lf-cargo-note" role="status" ref={note} tabIndex={-1}>
            {says()}
            {!list && (
              <button type="button" className="lf-cargo-ask" onClick={() => ask(askUs(query ? now() : ""))}>
                Ask us
              </button>
            )}
          </p>
          {/* An order that says yes and no to one thing is settled here first, so no message ever goes with both in it. */}
          {just && (
            <>
              <button type="button" className="lf-show-it" onClick={() => setParams({ q: just.q })}>
                {yesJust(just)}
              </button>
              <button type="button" className="lf-show-it" onClick={editIt}>
                {EDIT_IT}
              </button>
            </>
          )}
          {answer && answer.leftOut.length > 0 && <p className="lf-cargo-fact lf-left-out">{leftOutSays(answer.leftOut)}</p>}
          {answer?.byName && !held && <p className="lf-cargo-fact">{NO_PORK}</p>}
          {answer?.either && !held && !wait && (
            <div className="lf-either-way">
              <p className="lf-cargo-fact">{eitherSays(answer.either.said)}</p>
              {(["yes", "no"] as const).map((way) => (
                <button key={way} type="button" className="lf-show-it" onClick={() => setParams({ q: answer.either?.[way] ?? "" })}>
                  {way === "yes" ? "Yes," : "No"} {answer.either?.said}
                </button>
              ))}
            </div>
          )}
          {facts.slice(held ? 0 : 1).map((fact) => (
            <p key={fact} className="lf-cargo-fact">
              {fact}
            </p>
          ))}
          {answer && !held && answer.facts.length > 0 && !wait && answer.kind !== "service" && !answer.facts.includes(heading(answer)) && (
            <p className="lf-cargo-note lf-cargo-count">{heading(answer)}</p>
          )}
          {(lines.length > 0 || groups.length > 0) && (
            <p className="lf-cargo-call">
              Call <a href={TEL}>646-7072</a> for current price and stock.
            </p>
          )}
          {answer && (held || wait || answer.kind === "order" || answer.kind !== "all" || answer.browse || answer.ask || answer.torn || answer.others || answer.facts.length > 0) && !onlyProduce && !just && (
            <button type="button" className="lf-button" onClick={() => ask(askUs(now(), newer() === null ? answer.to : undefined))}>
              {answer.kind === "order" ? "Ask about this whole request" : "Ask us"}
            </button>
          )}
          {held && !wait && (
            <button type="button" className="lf-show-it" onClick={showIt}>
              {SHOW_IT}
            </button>
          )}
        </div>
      </header>
      {place && place.kinds.length > 0 && <Kinds key={place.id} place={place} kind={kind} pick={pick} />}
      {(place?.id === "produce" || answer?.produce) && (
        <p className="lf-aside">
          {place && "These are frozen. "}
          {!(answer && heading(answer) === PRODUCE_TOO) && `${PRODUCE_TOO} `}
          <button type="button" onClick={() => ask(newer() === null ? askProduce(place ? "" : now()) : askUs(now()))}>
            Ask what’s in
          </button>
        </p>
      )}
      {failed && (
        <div className="lf-none">
          <p>Check your connection and try again.</p>
          <button type="button" className="lf-button" onClick={retry}>
            Try again
          </button>
        </div>
      )}
      {!list && !failed && <Coming />}
      {lines.length > 0 && <Rows key={asSearched} visit={asSearched} lines={lines} now={asked} closest={answer?.kind === "closest"} alive={alive} headed />}
      {groups.map((part, i) => (
        <Part key={`${i}|${part.typed}`} part={part} quiet={!!answer?.unclear} told={!!answer && heading(answer).includes(CANT_TELL.slice(0, -1))} wait={wait && !!search?.partWaits(part)} visit={`${view.visit}|${i}|${part.typed}`} now={asked} alive={alive} headed={part === firstFound} />
      ))}
      {answer && answer.close.length > 0 && (
        <Beside title={MORE_LINES} visit={`${view.visit}|${query}|close`} lines={answer.close} now={asked} closest alive={alive} />
      )}
      {/* An exact match has only its own Ask on each row, and what they're after may not be one of them. */}
      {lines.length + groups.length > 0 && !held && !onlyProduce && !just && (
        <p className="lf-cargo-end">
          Didn’t see what you need?{" "}
          <button type="button" onClick={() => ask(askUs(now(), newer() === null ? answer?.to : undefined))}>
            Ask us
          </button>
        </p>
      )}
      {place && (
        <p className="lf-cargo-foot">
          The sorting under these words was done for this site. Our own list only says frozen, dry or non-food.
        </p>
      )}
    </div>
    </Newer>
  );
}
