import { createContext, useContext, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { askAbout, askProduce, askUs, useAsk } from "./ask";
import { useGuamNow } from "../../kit/guam-clock";
import { Departments } from "./Departments";
import { daySays, TEL } from "./facts";
import { readPack, soldBy, spellOut } from "./plain";
import { isKind, placeById, type Kind, type Place, type PlaceId } from "./sort";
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
        <b className="lf-line-pack">{line.packSize}</b>
        <span className="lf-line-how">
          {pack && <span className="lf-line-read">{pack} · </span>}
          <span className="lf-line-sold">
            <span className="lf-sr">Sold </span>
            {soldBy(line.uom).row}
          </span>
        </span>
        <span className="lf-line-whose">
          {line.brand && (
            <span className="lf-line-brand">
              {line.brand}
              <span className="lf-line-dot"> · </span>
            </span>
          )}
          <span className="lf-line-no">
            <span className="lf-sr">Item </span>
            {line.itemNumber}
          </span>
        </span>
        <span className="lf-line-ask">Ask</span>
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
          <span>Brand, number</span>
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

/** Where a row runs past the edge, it fades out on the side that has more. */
function useRunsOn(row: RefObject<HTMLElement | null>, changes: unknown) {
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const fit = () => {
      const { scrollLeft, clientWidth, scrollWidth } = el;
      const runsOn = scrollWidth > clientWidth + 2;
      el.toggleAttribute("data-before", runsOn && scrollLeft > 4);
      el.toggleAttribute("data-after", runsOn && scrollLeft + clientWidth < scrollWidth - 4);
    };
    fit();
    const size = new ResizeObserver(fit);
    size.observe(el);
    void document.fonts.ready.then(fit);
    el.addEventListener("scroll", fit, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", fit);
    };
  }, [row, changes]);
}

function Kinds({ place, kind, pick }: { place: Place; kind: Kind | undefined; pick: (id: string | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  useRunsOn(row, place.id);
  return (
    <div className="lf-kinds" role="group" aria-label={`Narrow ${place.name}`} ref={row} data-long={place.kinds.length > 10} data-all={all}>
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
  );
}

/** What part of the list this is, and on a phone the way to the other parts, folded up beside it. */
function Where({ name, current }: { name: string; current: PlaceId | "all" }) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <div className="lf-where">
        <h1>{name}</h1>
        <button type="button" className="lf-where-more" aria-expanded={opened} aria-controls="lf-where-list" onClick={() => setOpened(!opened)}>
          Departments
          <svg viewBox="0 0 12 8" aria-hidden="true">
            <path d="m1.5 1.5 4.5 4.5 4.5-4.5" />
          </svg>
        </button>
      </div>
      <nav className="lf-where-list" id="lf-where-list" aria-label="Departments" hidden={!opened}>
        <Departments current={current} />
      </nav>
    </>
  );
}

/** Which part of the list is showing. */
export interface View {
  typed: string;
  under: string | null;
  kind: string | null;
  /** The visit in the browser's history, so Back finds the same rows opened up. */
  visit: string;
}

/** Ruled lines where the rows will be, so the list never opens as a blank page. */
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

/** The list: the lines for a department, for whatever was typed, or all of them. */
export function Cargo({ view, now, typing }: { view: View; now: () => string; /** They haven't stopped, so nothing is called missing yet. */ typing: boolean }) {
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
  // A sentence that may mean something else shows no item, count or department until they ask to see it.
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
    if (place?.id === "rest") return `${items(inPlace.length)} that don’t clearly fit another department.`;
    return place ? `${items(inPlace.length)}.` : WHOLE_LIST(meta.total);
  }

  return (
    <Newer value={newer}>
    <div className="lf-cargo" data-asked={query !== ""} data-old={view.typed.trim() !== query || undefined} data-bare={(answer !== null && lines.length + answer.close.length === 0 && !firstFound) || undefined}>
      {/* After "no jasmine", nothing here leads to a list with jasmine on it. */}
      {!answer?.no && !held && (
        <nav className="lf-side" aria-label="Departments">
          <Departments current={query ? "" : (place?.id ?? "all")} />
        </nav>
      )}
      <div className="lf-main">
      <header className="lf-cargo-head">
        {query ? (
          <h1 className="lf-sr">Search the list</h1>
        ) : (
          <Where key={place?.id ?? "all"} name={place ? place.name : "The whole list"} current={place?.id ?? "all"} />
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
          The sorting into departments was done for this site. Our own list only says frozen, dry or non-food.
        </p>
      )}
      </div>
    </div>
    </Newer>
  );
}
