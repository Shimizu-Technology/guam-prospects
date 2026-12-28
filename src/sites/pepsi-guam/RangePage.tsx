import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { BoxLine, Tank } from "./art/BackRoom";
import { Vessel } from "./art/Vessel";
import { IceBag } from "./art/IceBag";
import { LABELS } from "./art/labels";
import { LIQUIDS } from "./art/liquids";
import { OnePack } from "./art/Packs";
import { AskButton, type Ask } from "./AskButton";
import { Blocks } from "./Blocks";
import { BUSINESS, DRINKS, GROUPS, LISTED, packOf, saidOnce, whenOrdered, type Group, type Product } from "./data";
import type { AskRequest } from "./index";
import { inTheirWords, requestFor } from "./ask";
import type { Found } from "./lookup";
import { nearANo, refuses, useSearch } from "./useSearch";
import { useStripEdges } from "./useStripEdges";
import { useTallBox } from "./useTallBox";

function Picture({ item, dark }: { item: Product; dark: boolean }) {
  switch (item.art) {
    case "bottle":
    case "can":
      return <OnePack kind={item.art} label={item.label!} />;
    case "tank":
      return <Tank />;
    case "ice":
      return <IceBag />;
    case "box":
    case "base": {
      const { color, dark: shade } = DRINKS.find((d) => d.productId === item.id) ?? LABELS[item.label!];
      return <BoxLine color={color} dark={shade} hose={color} bagInBox={item.art === "box"} chosen={false} boxOnly />;
    }
    default:
      return <Vessel shape={item.vessel} liquid={LIQUIDS[item.liquid ?? "water"]} from={52} dark={dark} lite />;
  }
}

/** The fountain comes second, so it is in sight on a phone. The page itself still runs front to back. */
const FILTERS = [...GROUPS].sort((a, b) => Number(b.id === "fountain") - Number(a.id === "fountain"));

const DEW = DRINKS.find((d) => d.id === "dew")!;

/** One row to a drink: its bottle and its can stand together, each with its own Ask. */
function families(items: Product[]): Product[][] {
  const rows = new Map<string, Product[]>();
  for (const item of items) {
    const key = `${item.group} ${item.row?.name ?? item.name}`;
    rows.set(key, [...(rows.get(key) ?? []), item]);
  }
  // "Ask about another brand" comes after the ones with a name.
  return [...rows.values()].map((row) => (row.length > 1 && row[0]!.row ? [...row].sort((a, b) => Number(a.row!.line.startsWith("Ask")) - Number(b.row!.line.startsWith("Ask"))) : row));
}

/** A bottle and a can are worth two pictures, and so is a glass beside a can: that order never said how it came. Two glasses are one. */
const pictured = (family: Product[]) => family.filter((item, i) => family.findIndex((f) => f.art === item.art) === i);

/** `found` rows came from a search, so each one also says where it is from. With `once`, the sizes we don't know are spoken for over the list, and with `onceIn`, whether the older ones are in. */
function Rows({ items, onAsk, dark = false, found = false, once = false, onceIn = false }: { items: Product[]; onAsk: Ask; dark?: boolean; found?: boolean; once?: boolean; onceIn?: boolean }) {
  return (
    <ul className="pg-rows">
      {families(items).map((family) => (
        <li key={family[0]!.id}>
          <span className="pg-row-art" data-pair={pictured(family).length > 1 || undefined}>
            {pictured(family).map((item) => (
              <span key={item.id} data-art={item.art}>
                <Picture item={item} dark={dark} />
              </span>
            ))}
          </span>
          <div className="pg-row-words" data-bare={(family.length === 1 && once && !family[0]!.pack && !family[0]!.asks && !saidOnce(packOf(family[0]!).size) && whenOrdered(family[0]!).length === 0) || undefined}>
            <strong>{(family.length > 1 && family[0]!.row?.name) || family[0]!.name}</strong>
            {family.map((item) => {
              const { size: whole, count } = packOf(item);
              const line = family.length > 1 && item.row?.line;
              const size = item.asks ?? (once || line ? saidOnce(whole) : whole);
              const said = whenOrdered(item);
              const date = said.find((words) => words.startsWith("Ordered"));
              const ask = onceIn && date ? undefined : said.find((words) => words !== date);
              const words = Boolean(line || size || date || ask || (found && item.seal));
              return (
                <div key={item.id} className="pg-pack">
                  {words && <p>
                    {line && <b>{line}</b>}
                    {item.pack ? <b>{size}</b> : size && <span>{size}</span>}
                    {count && (
                      <span className="pg-count">
                        <span className="sr-only">, </span>
                        {count}
                      </span>
                    )}
                    {found && item.seal && <small>{item.seal}</small>}
                    {(date || ask) && <small className={date && "pg-when"}>{date && `${date}.`}{date && ask && " "}{ask && <span className="pg-whole">{ask}.</span>}</small>}
                  </p>}
                  <AskButton item={item} onAsk={onAsk} line />
                </div>
              );
            })}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The line under the list says where it comes from, so a heading only adds what is true of its own rows. */
function GroupWords({ id, title, note }: { id: string; title: string; note?: string }) {
  return (
    <div className="pg-group-words">
      <h2 id={id}>{title}</h2>
      {note && <p>{note}</p>}
    </div>
  );
}

const readAddress = (from: URLSearchParams) => ({ text: from.get("q") ?? "", show: GROUPS.find((g) => g.id === from.get("show"))?.id });

/**
 * Search and filter live in the address. The box keeps its own words: the address is written once typing
 * pauses, and only Back, Forward or a link ever changes what is in the box.
 */
function useLookup() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const byBack = useNavigationType() === "POP";
  const [now, setNow] = useState(() => readAddress(params));
  const latest = useRef(now);
  const written = useRef(now.text);
  const seen = useRef(location.search);
  const timer = useRef(0);

  const write = (push: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    const { text, show } = latest.current;
    const q = text.trim() ? text : "";
    const out = new URLSearchParams(window.location.search);
    if (q) out.set("q", q);
    else out.delete("q");
    if (show) out.set("show", show);
    else out.delete("show");
    const search = out.toString();
    // The first word is a step Back can undo; the rest of the typing isn't.
    const started = written.current === "" && q !== "";
    written.current = q;
    seen.current = search && `?${search}`;
    if (seen.current !== window.location.search) setParams(out, { replace: !(push || started) });
  };
  const put = (next: Partial<{ text: string; show?: Group }>) => {
    latest.current = { ...latest.current, ...next };
    setNow(latest.current);
  };

  useEffect(() => {
    if (location.search === seen.current || location.search !== window.location.search || (timer.current && !byBack)) return;
    seen.current = location.search;
    window.clearTimeout(timer.current);
    timer.current = 0;
    const next = readAddress(new URLSearchParams(location.search));
    written.current = next.text;
    latest.current = next;
    setNow(next);
  }, [location.search, byBack]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    ...now,
    type: (text: string) => {
      put({ text });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => write(false), 300);
    },
    /** Puts what is in the box in the address now, before something else opens. */
    settle: () => {
      if (timer.current) write(false);
    },
    choose: (show: Group | null) => {
      put({ show: show ?? undefined });
      write(true);
    },
  };
}

/**
 * Nothing matched, or a question for a person: their words can still go to us, by phone or as they typed them.
 * With `onShow` something did match, but the sentence may have meant the opposite, so they choose whether to look.
 * With `onReading` they took something back and it reads two ways, so we ask which.
 * With `onWhole` we couldn't tell what they turned down, and the whole list is one tap away.
 */
function NoRows({ found, title, onAskAbout, onShow, onWhole, onReading }: { found: Found; title?: string; onAskAbout: (r: AskRequest) => void; onShow?: () => void; onWhole?: () => void; onReading?: (reading: string) => void }) {
  const one = onShow && theOne(found);
  const said = title ? title : one ? weFound(one) : onShow ? DOUBT : found.card === "call" ? "Call us, or ask." : noMatch(found);
  return (
    <div className="pg-none">
      {found.card === "address" ? (
        <>
          <h2>{BUSINESS.street}</h2>
          <p>{BUSINESS.city}</p>
        </>
      ) : (
        <>
          <h2>{said}</h2>
          {one ? <p>{THE_REST}</p> : said === DOUBT && <p>{found.single ? AS_WRITTEN : SIMPLER}</p>}
        </>
      )}
      <div data-call={found.card !== undefined || undefined}>
        {onReading &&
          found.readings?.map(({ label, text }) => (
            <button key={label} type="button" className="pg-btn" onClick={() => onReading(text)}>
              {label}
            </button>
          ))}
        <button type="button" className={found.card || found.readings ? "pg-btn pg-btn-line" : "pg-btn"} onClick={() => onAskAbout(found.ask!)}>
          Ask us
        </button>
        <a className={found.card ? "pg-btn" : "pg-btn pg-btn-line"} href={BUSINESS.phoneHref}>
          Call {BUSINESS.phone}
        </a>
        {onShow && (
          <button type="button" className="pg-btn pg-btn-line" onClick={onShow}>
            Show what we matched
          </button>
        )}
        {onWhole && (
          <button type="button" className="pg-btn pg-btn-line" onClick={onWhole}>
            See the whole list
          </button>
        )}
      </div>
      {found.card === "address" && (
        <p>
          <Link to="/pepsi-guam/harmon">Contact and more about us</Link>
        </p>
      )}
    </div>
  );
}

const UNSURE = "We can’t tell from here. Ask us.";
const DOUBT = "We may have read that wrong, so we haven’t guessed.";
/** The drink they named, when there is only one and it's the rest of the sentence we can't read. */
function theOne({ hits }: Found): string | undefined {
  if (hits.length === 1) return hits[0]!.item.says;
  const names = hits.map((h) => h.item.name.split(" "));
  const shared = names[0]?.filter((_, i, all) => names.every((name) => all.slice(0, i + 1).every((w, n) => name[n] === w)));
  if (!shared?.length) return undefined;
  const form = hits[0]!.item.pack?.form;
  return `${shared.join(" ")}${form && form !== "syrup" && hits.every((h) => h.item.pack?.form === form) ? ` ${form}s` : ""}`;
}
const weFound = (one: string) => `We found ${one}.`;
const THE_REST = "Ask us about the rest of your request.";
const AS_WRITTEN = "Send it as you wrote it.";
/** How to put a list so we can read it. */
const SIMPLER = "Try one drink at a time, or send it as you wrote it.";
/** Said once over the rows it is true of. The line at the top of the page already says to ask what’s in stock. */
const NO_SIZE = "Sizes on request where none is shown.";
const IF_IN = "Ask if the ones with dates are in.";
const COLORS = "We can’t tell the colors from here. Ask us.";
/** They want an exact match, and there isn't one. */
const NOT_EXACT = "Nothing on this list matches that exactly. Ask us.";
/** What they asked about these rows that no record of ours says. */
const UNTOLD = { colors: "We can’t confirm the colors of the others, so ask us.", sweet: "We can’t tell from here which of these are unsweetened. Ask us." };
const CHANGE = "Send us this change as you typed it.";
const BROWSE = "Here’s our list. Ask us about any of it.";
const START = "Tell us what you need.";
const noMatch = (found: Found) =>
  found.strict && !found.unsure && !found.question && !found.card && !found.unseen && !found.elsewhere ? (found.differs ?? NOT_EXACT) : found.question ? found.question : found.start ? START : found.browse ? BROWSE : found.why === "change" ? CHANGE : found.why === "no" ? DOUBT : found.why === "color" ? COLORS : found.unsure ? UNSURE : found.noPack ? "No record of ours says how it’s packed. Ask us." : found.elsewhere ? "That isn’t on this list. Ask us." : "We couldn’t match that wording. Ask us.";
/** Said while they are still typing, before we know what it is. */
const KEEP_ON = "Keep typing, or ask us.";
const NO_SEARCH = "The search didn’t load. Ask us.";
/** An empty box, or a search that isn't here yet. */
const NOTHING: Found = { searched: false, exact: false, hits: [], beside: [], several: false, unsure: false, lost: [] };

/** How tall the box and the filters are together. On a phone the bar round them has no size of its own, so they are added up. */
const covers = (form: HTMLElement | null) => {
  const bar = form?.closest<HTMLElement>(".pg-finder");
  return bar?.offsetHeight || (form?.offsetHeight ?? 0) + (bar?.querySelector<HTMLElement>(".pg-filterbar")?.offsetHeight ?? 0);
};

/** Slides a row of buttons until this one is in the middle, so it's never under the cut-off at either end. */
const toMiddle = (row: HTMLElement, on: HTMLElement) => row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: "instant" });

/** What stays at the top once the page has moved: the box alone on a phone, and the filters with it on anything wider. */
const stuck = (form: HTMLElement | null) => form?.closest<HTMLElement>(".pg-finder")?.offsetHeight || (form?.offsetHeight ?? 0);

/** True from a letter typed until they have stopped for a moment, or pressed Enter. */
const STOPPED = 800;
function useTyping() {
  const [typing, setTyping] = useState(false);
  const timer = useRef(0);
  const pressed = useRef(false);
  useEffect(() => {
    const down = () => void (pressed.current = true);
    const up = () => void (pressed.current = false);
    window.addEventListener("pointerdown", down, true);
    for (const end of ["pointerup", "pointercancel"]) window.addEventListener(end, up, true);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("pointerdown", down, true);
      for (const end of ["pointerup", "pointercancel"]) window.removeEventListener(end, up, true);
    };
  }, []);
  const stop = () => {
    window.clearTimeout(timer.current);
    setTyping(false);
  };
  // Nothing moves under a finger that is already down on a button.
  const wait = (ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => (pressed.current ? wait(150) : stop()), ms);
  };
  const start = () => {
    setTyping(true);
    wait(STOPPED);
  };
  return { typing, start, stop };
}

export function RangePage({ onAskAbout }: { onAskAbout: (r: AskRequest) => void }) {
  const { text, show, type, settle, choose } = useLookup();
  const list = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  useStripEdges(strip);
  const { long, open, setOpen } = useTallBox(box, text);
  const query = text.trim();
  const { lookUp, whileTyping, failed } = useSearch(query);
  const { typing, start, stop } = useTyping();
  // Which of two readings they picked, for those words only.
  const [picked, setPicked] = useState<{ query: string; reading: string }>();
  // If a search ever breaks on their words, the page stays up and the words can still go to us.
  const reading = picked?.query === query ? picked.reading : undefined;
  const settled = useMemo((): Found => {
    if (!query || !lookUp) return NOTHING;
    try {
      return lookUp(query, reading);
    } catch {
      return { ...NOTHING, searched: true, ask: inTheirWords(query, "Do you have this now, and what would it cost us?") };
    }
  }, [query, lookUp, reading]);
  // Halfway through a name, the beginning of it counts, and "we couldn't find that" waits until they've stopped.
  const soFar = useMemo((): Found | undefined => {
    if (!typing || !whileTyping) return settled;
    try {
      return whileTyping(query, settled);
    } catch {
      return undefined;
    }
  }, [typing, whileTyping, query, settled]);
  const holding = query !== "" && soFar === undefined;
  const found: Found = soFar ?? { ...NOTHING, searched: true, ask: inTheirWords(query, "Do you have this now, and what would it cost us?") };
  const waiting = query !== "" && !lookUp;
  // Asking to see the matches holds for those words only. Another search closes them again.
  const [shownFor, setShownFor] = useState<string>();
  const doubt = found.doubt === true && shownFor !== query;
  const [wholeFor, setWholeFor] = useState<string>();
  const whole = found.why !== undefined && wholeFor === query;
  const answer = useRef<HTMLHeadingElement>(null);
  const showWhole = () => {
    flushSync(() => setWholeFor(query));
    list.current?.focus({ preventScroll: true });
  };
  const showMatched = () => {
    flushSync(() => setShownFor(query));
    (answer.current ?? list.current)?.focus({ preventScroll: true });
  };
  const showReading = (reading: string) => {
    flushSync(() => setPicked({ query, reading }));
    (answer.current ?? list.current)?.focus({ preventScroll: true });
  };
  const label = GROUPS.find((g) => g.id === show)?.label;
  const hits = found.hits.filter((h) => !show || h.item.group === show);
  const beside = found.beside.filter((h) => !show || h.item.group === show);
  const elsewhere = GROUPS.map((g) => ({ ...g, n: found.hits.filter((h) => h.item.group === g.id).length })).filter((g) => show && g.id !== show && g.n > 0);
  const under = show ? ` under ${label}` : "";

  // The question is about the words in the box now, and Back from it comes home to them.
  const askAbout = (request: AskRequest) => {
    settle();
    onAskAbout(request);
  };
  const ask: Ask = (item) => askAbout([...found.hits, ...found.beside].find((h) => h.item === item)?.ask ?? requestFor(item, query));
  // Coming from far down the list, start the new one at its top, clear of the search bar.
  const toTop = () => {
    if (!list.current) return;
    const covered = covers(form.current) - list.current.getBoundingClientRect().top;
    if (covered > 0) window.scrollBy({ top: -covered, behavior: "instant" });
  };
  const pick = (g: Group | null) => {
    choose(g);
    toTop();
  };
  const look = (value: string) => {
    type(value);
    if (value.trim()) start();
    else stop();
    setShownFor(undefined);
    setWholeFor(undefined);
    setPicked(undefined);
    toTop();
  };

  // On a phone the keyboard takes half the screen, so the box and its filters go to the top and leave the rest to the results.
  const raise = () => {
    if (window.innerWidth >= 900 || !list.current) return;
    const top = Math.ceil(window.scrollY + list.current.getBoundingClientRect().top - covers(form.current));
    if (window.scrollY < top) window.scrollTo({ top, behavior: "instant" });
  };
  // Some browsers pull the page back down with each letter typed, as if the box had never moved up.
  useEffect(() => {
    if (document.activeElement !== box.current) return;
    const frame = requestAnimationFrame(raise);
    return () => cancelAnimationFrame(frame);
  }, [text]);
  // A pasted order makes the bar taller once it's drawn, so what it now covers comes back out from under it.
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    let height = covers(form.current);
    // Whatever the Tab key lands on stops below the bar, never behind it.
    const clear = () => list.current?.closest<HTMLElement>(".pg-drinks")?.style.setProperty("--pg-stuck", `${stuck(form.current) + 10}px`);
    clear();
    const watch = new ResizeObserver(() => {
      clear();
      const grew = covers(form.current) - height;
      height = covers(form.current);
      if (!grew || !list.current) return;
      const covered = height - list.current.getBoundingClientRect().top;
      // Far down the list, the rows stay where they are.
      if (covered > 0 && (document.activeElement === box.current || covered <= grew + 1)) window.scrollBy({ top: -covered, behavior: "instant" });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // The filters slide sideways on a phone. The one that's on is always in sight.
  useEffect(() => {
    const row = strip.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) toMiddle(row, on);
  }, [show]);

  const listed = !waiting && (!found.searched || whole);
  // We couldn't tell what they turned down, so a drink they named by a "no" that's still on the list is said to be.
  const still = whole ? nearANo(query, LISTED.filter((p) => (!show || p.group === show) && !refuses(query, p))) : [];
  const dated = !doubt && [...hits, ...beside].some((h) => whenOrdered(h.item).some((words) => words.startsWith("Ordered")));

  const once = hits.filter((h) => packOf(h.item).size.endsWith("on request")).length > 2;
  const onceIn = hits.filter((h) => whenOrdered(h.item).length > 1).length > 2;

  // How many, or how near. Never what they are.
  const near = found.near === true && hits.length > 0;
  const count = `${hits.length} ${hits.length === 1 ? "item" : "items"}${under}`;
  // Said of what is on screen, so it holds under every filter.
  const without = found.showing && hits.length === found.hits.length ? `Showing ${found.showing}.` : found.without ? `We left out ${found.without}.` : "";
  // They asked for cases of a drink that comes both ways, and said neither.
  const either = !found.differs && !found.several && found.lost.length === 0 && beside.length === 0 && hits.length === 2 && hits[0]!.item.name === hits[1]!.item.name && ["can", "bottle"].every((form) => hits.some((h) => h.item.pack?.form === form));
  const heading = found.closest && !found.several ? found.closest : either ? "Cans or bottles?" : found.rest ? without : near ? `${found.differs ? `${found.differs} ` : ""}These come closest${under}.` : count;
  const asTyped = found.rest ? `${count}. Your question goes as you typed it.` : [found.change ? CHANGE : near && "Your question goes as you typed it.", found.unseen && `We don’t see ${found.unseen} here.`, without].filter(Boolean).join(" ");
  // Under a filter with nothing in it, the question still has somewhere to go.
  const asking = found.ask ?? (hits.length === 0 ? inTheirWords(query, "Do you have this now, and what would it cost us?") : undefined);
  const status = holding ? "" : !query || waiting ? (failed && query ? NO_SEARCH : "") : doubt && theOne(found) ? `${weFound(theOne(found)!)} ${THE_REST}` : doubt || (found.why === "no" && found.hits.length === 0) ? `${DOUBT} ${found.single ? AS_WRITTEN : SIMPLER}` : found.hits.length > 0 ? `${heading} ${asTyped}`.trim() : found.card === "address" ? `${BUSINESS.street}, ${BUSINESS.city}` : found.card ? "Call us, or ask." : noMatch(found);

  return (
    <div className="pg-drinks">
      <section className="pg-drinks-top">
        <div className="pg-wrap pg-drinks-top-in">
          <div>
            <h1 className="pg-title">The drinks, front to back.</h1>
            <p>
              Cans, bottles and local drinks for out front, syrup and CO2 for the back. Ask what&rsquo;s in stock. Buying around an
              allergy or a diet? Ask us first.
            </p>
          </div>
          <div className="pg-lineup" aria-hidden="true">
            <OnePack kind="bottle" label="pepsi" named />
            <OnePack kind="can" label="drPepper" named />
            <BoxLine color={DEW.color} dark={DEW.dark} hose={DEW.color} bagInBox chosen={false} boxOnly name="Mtn Dew" />
          </div>
        </div>
      </section>

      <div className="pg-finder">
        <div className="pg-wrap">
          <form
            ref={form}
            className="pg-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              stop();
              box.current?.blur();
            }}
          >
            <label className="sr-only" htmlFor="pg-q">
              Find a drink, brand or size
            </label>
            {/* Several lines, for a pasted order. Enter searches and Shift+Enter starts a new line. */}
            <textarea
              ref={box}
              id="pg-q"
              rows={1}
              data-open={open || undefined}
              placeholder="Find a drink"
              autoComplete="off"
              enterKeyHint="search"
              value={text}
              onChange={(e) => look(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                stop();
                box.current?.blur();
              }}
              onFocus={() => {
                if (window.innerWidth < 900) toTop();
                raise();
              }}
              onBlur={settle}
            />
            {text && (
              <button
                type="button"
                onClick={() => {
                  look("");
                  box.current?.focus();
                }}
              >
                Clear
              </button>
            )}
            {long && (
              <button type="button" className="pg-more-lines" aria-expanded={open} aria-controls="pg-q" onClick={() => setOpen(!open)}>
                {open ? "Less" : "Expand"}
              </button>
            )}
          </form>
          <div className="pg-filterbar">
            <div ref={strip} className="pg-filters" role="group" aria-label="Show" onFocus={(e) => e.target.matches(":focus-visible") && toMiddle(e.currentTarget, e.target)}>
              <button type="button" aria-pressed={!show} onClick={() => pick(null)}>
                All<span className="sr-only"> on this list</span>
              </button>
              {FILTERS.map((g) => (
                <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => pick(g.id)}>
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" role="status">
        {status}
      </p>

      <div ref={list} tabIndex={-1} className="pg-found">
        {!found.searched && found.ask && (
          <section className="pg-group" aria-label="What we found">
            <div className="pg-wrap">
              <NoRows found={found} onAskAbout={askAbout} />
            </div>
          </section>
        )}
        {waiting ? (
          <section className="pg-group" aria-label="What we found">
            <div className="pg-wrap">
              {failed ? <NoRows title={NO_SEARCH} found={{ ...NOTHING, ask: inTheirWords(query, "Do you have this now, and what would it cost us?") }} onAskAbout={askAbout} /> : <p className="pg-past">Looking…</p>}
            </div>
          </section>
        ) : found.searched ? (
          <section className="pg-group" aria-label="What we found">
            <div className="pg-wrap">
              {doubt ? (
                <NoRows found={found} onAskAbout={askAbout} onShow={showMatched} />
              ) : found.hits.length > 0 ? (
                <div className="pg-answer">
                  <h2 ref={answer} tabIndex={-1} className="pg-answer-name">{heading}</h2>
                  {asTyped && <p>{asTyped}</p>}
                  {(once || onceIn) && <p className="pg-past">{[onceIn && IF_IN, once && NO_SIZE].filter(Boolean).join(" ")}</p>}
                  {found.untoldOf && hits.length > 0 && <p className="pg-unplaced">{UNTOLD[found.untoldOf]}</p>}
                  {found.closest && found.several && <p className="pg-unplaced">{found.closest}</p>}
                  {found.untold && <p className="pg-unplaced">Ask us about {found.untold} too. They may count as Pepsi products.</p>}
                  {found.lost.length > 0 && <p className="pg-unplaced">Also in your question: {found.lost.join(", ").replace(/[.,;!?\s]+$/, "")}.</p>}
                  {asking && (
                    <button type="button" className="pg-btn pg-answer-ask" onClick={() => askAbout(asking)}>
                      {found.several ? "Ask about all of this" : "Ask us"}
                    </button>
                  )}
                  {hits.length > 0 && <Rows items={hits.map((h) => h.item)} onAsk={ask} found once={once} onceIn={onceIn} />}
                  {elsewhere.length > 0 && (
                    <p className="pg-also">
                      {hits.length > 0 ? "Also under " : "See "}
                      {elsewhere.map((g, i) => (
                        <span key={g.id}>
                          {i > 0 && ", "}
                          <button type="button" onClick={() => pick(g.id)}>
                            {hits.length > 0 ? g.label : `${g.n} under ${g.label}`}
                          </button>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              ) : (
                <NoRows title={holding ? KEEP_ON : undefined} found={found} onAskAbout={askAbout} onWhole={found.why && !whole ? showWhole : undefined} onReading={showReading} />
              )}
              {!doubt && beside.length > 0 && (
                <div className="pg-instead">
                  <h3>{found.unsure ? "“Sugar-free” or “Zero” in the name" : "Not the same, but close"}</h3>
                  <Rows items={beside.map((h) => h.item)} onAsk={ask} found />
                </div>
              )}
            </div>
          </section>
        ) : null}
        {listed && whole && still.length > 0 && (
          <div className="pg-wrap">
            <p className="pg-everything">This is everything we list, including {still.length > 1 ? `${still.slice(0, -1).join(", ")} and ${still.at(-1)}` : still[0]}.</p>
          </div>
        )}
        {listed &&
          GROUPS.filter((g) => !show || g.id === show).map((g) => {
            const behind = g.id === "fountain";
            // The whole list is one tap from "we couldn't read that", and what they turned down stays off it.
            const items = LISTED.filter((p) => p.group === g.id && !(query && refuses(query, p)));
            if (items.length === 0) return null;
            if (g.id === "local") {
              const [drinks, water] = [items.filter((p) => !p.apart), items.filter((p) => p.apart)];
              return (
                <div key={g.id} className="pg-group" data-group="local">
                  <div className="pg-wrap pg-group-pair">
                    {drinks.length > 0 && (
                      <section aria-labelledby="pg-g-local">
                        <GroupWords id="pg-g-local" title={g.title} note={g.note} />
                        <Rows items={drinks} onAsk={ask} dark once />
                      </section>
                    )}
                    {water.length > 0 && (
                      <section aria-labelledby="pg-g-water">
                        <GroupWords id="pg-g-water" title="Water and ice" />
                        <Rows items={water} onAsk={ask} dark once />
                      </section>
                    )}
                  </div>
                </div>
              );
            }
            return (
              <section key={g.id} className="pg-group" data-behind={behind || undefined} data-group={g.id} aria-labelledby={`pg-g-${g.id}`}>
                {behind && <Blocks />}
                <div className="pg-wrap">
                  <GroupWords id={`pg-g-${g.id}`} title={g.title} note={g.note} />
                  <Rows items={items} onAsk={ask} dark={behind} once />
                </div>
              </section>
            );
          })}
        {(listed || dated) && (
          <div className="pg-run-note">
            <p className="pg-wrap pg-drawn">
              {listed && "This list comes from 2025 and 2026 federal orders, local launches and Guam Product Seal listings. "}
              Dates marked &ldquo;Ordered in&rdquo; are from {listed ? "the" : "public"} federal orders.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
