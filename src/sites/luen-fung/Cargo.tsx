import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { ASK_PRODUCE, askAbout, askIfCarried, useAsk } from "./ask";
import { BASE, TEL } from "./facts";
import { Painted, type Lettering } from "./Painted";
import { readPack, spellOut } from "./plain";
import { PLACES, isKind, placeById, type Place, type PlaceId } from "./sort";
import { findLines, useList, type Line } from "./useList";
import meta from "./catalog-meta.json";

const FIRST = 40;
const MORE = 60;
/** How far down each visit to the list had been opened, so Back lands on the same line. */
const openedTo = new Map<string, number>();

const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

function Row({ line }: { line: Line }) {
  const ask = useAsk();
  const plain = spellOut(line.description);
  const pack = readPack(line.packSize);
  return (
    <li>
      <button type="button" className="lf-line" onClick={() => ask(askAbout(line))}>
        <span className="lf-line-what">
          <span className="lf-line-name">{line.description}</span>
          {plain && <span className="lf-line-plain">{plain}</span>}
        </span>
        <span className="lf-line-brand">{line.brand}</span>
        <span className="lf-line-pack">
          <b>{line.packSize}</b>
          {pack && <span>{pack}</span>}
        </span>
        <span className="lf-line-no">
          <span className="lf-sr">Item </span>
          {line.itemNumber}
        </span>
        <span className="lf-line-ask">Ask</span>
      </button>
    </li>
  );
}

function Rows({ lines, visit }: { lines: Line[]; visit: string }) {
  const [shown, setShown] = useState(openedTo.get(visit) ?? FIRST);
  const list = useRef<HTMLOListElement>(null);
  const rest = lines.length - shown;
  return (
    <>
      <ol className="lf-lines" ref={list}>
        {lines.slice(0, shown).map((line) => (
          <Row key={line.id} line={line} />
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
            requestAnimationFrame(() => list.current?.children[shown]?.querySelector("button")?.focus({ preventScroll: true }));
          }}
        >
          Show {Math.min(MORE, rest)} more of {lines.length.toLocaleString("en-US")}
        </button>
      )}
    </>
  );
}

function WordRow({ current }: { current: PlaceId | "all" | "" }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const here = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current) row.current.scrollLeft = here ? here.offsetLeft - (row.current.clientWidth - here.offsetWidth) / 2 : 0;
  }, [current]);
  return (
    <nav className="lf-words" aria-label="Words on the truck" ref={row}>
      {PLACES.map((p) => (
        <Link key={p.id} to={`${BASE}/list?under=${p.id}`} aria-current={p.id === current ? "true" : undefined}>
          {p.name}
        </Link>
      ))}
      <Link to={`${BASE}/list`} aria-current={current === "all" ? "true" : undefined}>
        The whole list
      </Link>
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

/** What's behind the door: the lines for a painted word, for whatever was typed, or all of them. */
export function Cargo({ typed }: { typed: string }) {
  const ask = useAsk();
  const { key } = useLocation();
  const [params, setParams] = useSearchParams();
  const { list, failed, retry } = useList(true);
  const query = useDeferredValue(typed).trim();
  const place = query ? undefined : placeById(params.get("under"));
  const kind = place?.kinds.find((k) => k.id === params.get("kind"));

  const inPlace = useMemo(() => (list && place ? list.filter((l) => l.places.includes(place.id)) : []), [list, place]);
  const { found, exact } = useMemo(() => (list && query ? findLines(list, query) : { found: [], exact: true }), [list, query]);
  const lines = query ? found : kind ? inPlace.filter((l) => isKind(l.description, kind)) : place ? inPlace : (list ?? []);

  function pick(id: string | null) {
    const next = new URLSearchParams(params);
    if (id) next.set("kind", id);
    else next.delete("kind");
    setParams(next);
  }

  if (!list)
    return (
      <div className="lf-cargo">
        <Heading place={place}>{query ? `“${query}”` : "The whole list"}</Heading>
        {failed ? (
          <div className="lf-none">
            <p>The list didn’t load. Check your connection and try again.</p>
            <button type="button" className="lf-button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <p className="lf-cargo-note" role="status">
            Bringing up the list…
          </p>
        )}
      </div>
    );

  return (
    <div className="lf-cargo" data-asked={query !== ""}>
      <WordRow current={query ? "" : (place?.id ?? "all")} />
      <header className="lf-cargo-head">
        {query ? <h1 className="lf-sr">Search the list</h1> : <Heading place={place}>{place ? place.name : "The whole list"}</Heading>}
        <p className="lf-cargo-note" role="status">
          {query
            ? found.length === 0
              ? `Nothing on the list for “${query}”.`
              : exact
                ? `${count(found.length)} for “${query}”`
                : `Nothing spelled “${query}”. ${found.length === 1 ? "This is" : "These are"} the closest.`
            : place?.id === "rest"
              ? `${count(inPlace.length)} the words on the truck don’t clearly cover.`
              : place
                ? `${count(inPlace.length)}.`
                : `${count(meta.total)}, in the order we print them.`}
        </p>
      </header>
      {place && place.kinds.length > 0 && (
        <div className="lf-kinds" role="group" aria-label={`Narrow ${place.name}`}>
          <button type="button" aria-pressed={!kind} onClick={() => pick(null)}>
            All
          </button>
          {place.kinds.map((k) => (
            <button key={k.id} type="button" aria-pressed={k === kind} onClick={() => pick(k.id)}>
              {k.label}
            </button>
          ))}
        </div>
      )}
      {place?.id === "produce" && (
        <p className="lf-aside">
          These are frozen. We carry chilled fruits and vegetables too, but the list doesn’t show them.{" "}
          <button type="button" onClick={() => ask(ASK_PRODUCE)}>
            Ask what’s in
          </button>
        </p>
      )}
      {query && found.length > 0 && !exact && (
        <p className="lf-aside">
          Not what you meant?{" "}
          <button type="button" onClick={() => ask(askIfCarried(query))}>
            Ask if we carry it
          </button>
        </p>
      )}
      {query && found.length === 0 && (
        <div className="lf-none">
          <p>The list may not have everything. Ask us, or try the name on the box.</p>
          <button type="button" className="lf-button" onClick={() => ask(askIfCarried(query))}>
            Ask if we carry it
          </button>
        </div>
      )}
      {lines.length > 0 && <Rows key={`${key}|${query}`} visit={`${key}|${query}`} lines={lines} />}
      <p className="lf-cargo-foot">
        {place && "The sorting under these words was done for this site. Our own list only says frozen, dry or non-food. "}
        The list doesn’t show prices or what’s in stock. Ask about an item, or call <a href={TEL}>646-7072</a>.
      </p>
    </div>
  );
}
