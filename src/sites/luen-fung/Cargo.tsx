import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link, useSearchParams } from "react-router";
import { askAbout, askIfCarried, askProduce, useAsk } from "./ask";
import { BASE, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import { readPack, soldBy, spellOut } from "./plain";
import { PLACES, isKind, placeById, type Kind, type Place, type PlaceId } from "./sort";
import { findLines, type Found, type Line } from "./find";
import { useList, useRead } from "./useList";
import meta from "./catalog-meta.json";

const FIRST = 40;
const MORE = 60;
/** How far down each visit to the list had been opened, so Back lands on the same line. */
const openedTo = new Map<string, number>();

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

/** What the rows answer, so the message about one can say what was asked for. */
interface Asked {
  answer: Found;
  typed: string;
}

function Row({ line, asked }: { line: Line; asked?: Asked }) {
  const ask = useAsk();
  const plain = spellOut(line.description);
  const pack = readPack(line);
  return (
    <li>
      <button type="button" className="lf-line" onClick={() => ask(askAbout(line, asked?.answer, asked?.typed))}>
        <span className="lf-line-what">
          <span className="lf-line-name">{line.description}</span>
          {plain && <span className="lf-line-plain">{plain}</span>}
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

function Rows({ lines, visit, first = FIRST, asked }: { lines: Line[]; visit: string; first?: number; asked?: Asked }) {
  const [shown, setShown] = useState(openedTo.get(visit) ?? first);
  const list = useRef<HTMLOListElement>(null);
  const rest = lines.length - shown;
  return (
    <>
      <ol className="lf-lines" ref={list}>
        {lines.slice(0, shown).map((line) => (
          <Row key={line.id} line={line} asked={asked} />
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
    </>
  );
}

/** Where a row of words runs past the edge, shows only the ones that fit whole, and which side has more. */
function useWholeWords(row: RefObject<HTMLElement | null>, changes: unknown) {
  useEffect(() => {
    const el = row.current;
    const strip = el?.parentElement;
    if (!el || !strip) return;
    const fit = () => {
      const { scrollLeft, clientWidth, scrollWidth } = el;
      const runsOn = scrollWidth > clientWidth + 2;
      const before = runsOn && scrollLeft > 4;
      const after = runsOn && scrollLeft + clientWidth < scrollWidth - 4;
      // Leave room for the arrow on a side that has more.
      const left = scrollLeft + (before ? 18 : 0);
      const right = scrollLeft + clientWidth - (after ? 18 : 0);
      const whole = (Array.from(el.children) as HTMLElement[]).filter(
        (c) => c.offsetWidth > 0 && c.offsetLeft >= left - 4 && c.offsetLeft + c.offsetWidth <= right + 4
      );
      const first = whole[0];
      const last = whole[whole.length - 1];
      strip.toggleAttribute("data-before", before);
      strip.toggleAttribute("data-after", after);
      el.style.setProperty("--from", before && first ? `${first.offsetLeft - scrollLeft - 1}px` : "0px");
      el.style.setProperty("--to", after && last ? `${last.offsetLeft + last.offsetWidth - scrollLeft + 1}px` : "100%");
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
  useWholeWords(row, place.id);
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
  useWholeWords(row, current);
  return (
    <nav className="lf-strip" aria-label="Words on the truck">
      <div className="lf-words" ref={row}>
        <Link to={`${BASE}/list`} aria-current={current === "all" ? "true" : undefined}>
          The whole list
        </Link>
        {PLACES.map((p) => (
          <Link key={p.id} to={`${BASE}/list?under=${p.id}`} aria-current={p.id === current ? "true" : undefined}>
            {p.name}
          </Link>
        ))}
      </div>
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

/** What's behind the door: the lines for a painted word, for whatever was typed, or all of them. */
export function Cargo({ view, still }: { view: View; still: boolean }) {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const typed = useDeferredValue(view.typed);
  const query = typed.trim();
  const { list: all, failed, retry } = useList(true);
  const read = useRead(query !== "");
  const list = query && !read ? null : all;
  const place = query ? undefined : placeById(view.under);
  const kind = place?.kinds.find((k) => k.id === view.kind);

  const inPlace = useMemo(() => (list && place ? list.filter((l) => l.places.includes(place.id)) : []), [list, place]);
  const answer = useMemo(() => (list && query ? findLines(list, typed) : null), [list, query, typed]);
  const found = answer?.found ?? [];
  const asides = answer?.asides ?? [];
  const asked = answer ? { answer, typed: query } : undefined;
  // Something close was found by asking for something else, and the message says so.
  const beside = answer ? { answer: { ...answer, exact: answer.several }, typed: query } : undefined;
  const lines = query
    ? found
    : kind
      ? inPlace.filter((l) => isKind(l.description, kind))
      : place
        ? inPlace
        : (list ?? []);

  function pick(id: string | null) {
    const next = new URLSearchParams(params);
    if (id) next.set("kind", id);
    else next.delete("kind");
    setParams(next);
  }

  function says(): string {
    if (failed) return "The list didn’t load.";
    if (!list) return "Bringing up the list…";
    if (answer) return answer.says;
    if (kind) return `${lines.length.toLocaleString("en-US")} of ${count(inPlace.length)}.`;
    if (place?.id === "rest") return `${count(inPlace.length)} the words on the truck don’t clearly cover.`;
    return place ? `${count(inPlace.length)}.` : `${count(meta.total)}, in the order we print them.`;
  }

  return (
    <div className="lf-cargo" data-asked={query !== ""} inert={still}>
      <WordRow current={query ? "" : (place?.id ?? "all")} />
      <header className="lf-cargo-head">
        {query ? (
          <h1 className="lf-sr">Search the list</h1>
        ) : (
          <Heading place={place}>{place ? place.name : "The whole list"}</Heading>
        )}
        <div className="lf-cargo-says">
          <p className="lf-cargo-note" role="status">
            {says()}
          </p>
          {(lines.length > 0 || asides.length > 0) && (
            <p className="lf-cargo-call">
              Call <a href={TEL}>646-7072</a> for current price and stock.
            </p>
          )}
        </div>
        {answer && ((!answer.exact && found.length > 0 && !answer.respelled) || answer.several) && (
          <button type="button" className="lf-ask-too" onClick={() => ask(askIfCarried(answer, query))}>
            {answer.several ? "Ask about all of it at once" : `Ask if we carry “${answer.thing}”`}
          </button>
        )}
      </header>
      {place && place.kinds.length > 0 && <Kinds key={place.id} place={place} kind={kind} pick={pick} />}
      {(place?.id === "produce" || (answer?.produce && found.length > 0)) && (
        <p className="lf-aside">
          {place && "These are frozen. "}We carry chilled fruits and vegetables too, but the list doesn’t show them.{" "}
          <button type="button" onClick={() => ask(askProduce(query))}>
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
      {answer && found.length === 0 && !answer.several && (
        <div className="lf-none">
          <p>
            {answer.produce
              ? "We carry chilled fruits and vegetables too, but the list doesn’t show them."
              : answer.office
                ? "This page only searches the list of what we sell."
                : answer.needs.length > 0
                  ? "We can only go by what’s printed on the list. Check with us before you order."
                  : "The list may not have everything. Ask us, or try the name on the box."}
          </p>
          <button
            type="button"
            className="lf-button"
            onClick={() => ask(answer.produce ? askProduce(query) : askIfCarried(answer, query))}
          >
            {answer.produce ? "Ask what’s in" : answer.office ? "Ask us" : "Ask if we carry it"}
          </button>
          {answer.tries.map((word) => (
            <button key={word} type="button" className="lf-ask-too" onClick={() => setParams({ q: word })}>
              Search “{word}” instead
            </button>
          ))}
        </div>
      )}
      {lines.length > 0 && <Rows key={`${view.visit}|${query}`} visit={`${view.visit}|${query}`} lines={lines} asked={asked} />}
      {answer?.respelled && (
        <p className="lf-meant">
          Did you mean something else?{" "}
          <button type="button" className="lf-ask-too" onClick={() => ask(askIfCarried(answer, query))}>
            Ask if we carry “{answer.thing}”
          </button>
        </p>
      )}
      {asides.map((aside, i) => (
        <section key={`${i} ${aside.title}`} className="lf-beside">
          <h2>{aside.title}</h2>
          {aside.note && <p>{aside.note}</p>}
          <Rows
            key={`${view.visit}|${query}|${aside.title}`}
            visit={`${view.visit}|${query}|${aside.title}`}
            lines={aside.lines}
            asked={beside}
            first={12}
          />
        </section>
      ))}
      {place && (
        <p className="lf-cargo-foot">
          The sorting under these words was done for this site. Our own list only says frozen, dry or non-food.
        </p>
      )}
    </div>
  );
}
