import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Link, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import type { Pick } from "../afterNo";
import { askAnything, askBread, askSheet, eitherOr, headline, type Ask } from "../asks";
import { ACCOUNTING, ADDRESS, BREAD_GROUPS, BREADS, HOME, ISLANDS, MAP, SALES, sheetById, WHERE, type Bread, type Sheet } from "../data";
import type { Found, Help } from "../find";
import { FindBox } from "../FindBox";
import { DesksFor, PickupLine } from "../Hours";
import { Page, Strip, SheetDate } from "../parts";
import { loadSearch, midway, namedThere, noPicture, ready, retrySearch, type Find } from "../search";
import { Sticker } from "../peel/Sticker";

const lechef = sheetById("lechef") as Sheet;

/** Each group's label, in the colors printed on the stickers. */
const INKS: Record<string, [paper: string, print: string]> = {
  Bagels: ["#ffcf1f", "#17307c"],
  "Bread and buns": ["#17307c", "#ffffff"],
  Croissants: ["#c4330f", "#ffffff"],
  Desserts: ["#5b1a4a", "#ffffff"],
  Muffins: ["#1b5fc4", "#ffffff"],
  Pastries: ["#e6b27a", "#381402"],
  "Snack packs": ["#0b6b36", "#ffffff"],
};
const idOf = (group: string) => group.toLowerCase().replace(/ /g, "-");
const inks = (group: string) => ({ "--paper": INKS[group]?.[0], "--print": INKS[group]?.[1] }) as CSSProperties;

function Rows({ breads, found, close = false, open }: { breads: Bread[]; found?: Found; close?: boolean; open: (ask: Ask) => void }) {
  return (
    <ul>
      {breads.map((bread) => (
        <li key={bread.id} className="row">
          <div>
            <h3>{bread.name}</h3>
            <p>{[bread.brand, bread.size].filter(Boolean).join(", ")}</p>
          </div>
          <p className="row-pack">{bread.pack}</p>
          <button type="button" className="press press-small" aria-label={`Ask about ${bread.name}`} onClick={() => open(askBread(bread, found?.typed, close && !namedThere(found?.typed ?? "", bread.name)))}>
            Ask
          </button>
        </li>
      ))}
    </ul>
  );
}

/** What IDI has published about hours, places and people, for searches that ask about those. */
function Answer({ help, typed }: { help: Help; typed: string }) {
  const asked = ISLANDS.find((name) => typed.toLowerCase().includes(name.toLowerCase()));
  const more = (
    <Link to={`${HOME}/contact`} className="go">
      Hours and contact
    </Link>
  );
  if (help === "hours")
    return (
      <div className="answer">
        <DesksFor typed={typed}>
          <p>
            Business address: {ADDRESS[0]}, {ADDRESS[1]}. Call Sales to confirm where to collect your order.
            <a href={SALES.tel}>{SALES.phone}</a>
          </p>
        </DesksFor>
        {more}
      </div>
    );
  if (help === "address")
    return (
      <div className="answer">
        <a className="answer-big" href={MAP} target="_blank" rel="noopener noreferrer">
          {ADDRESS[0]}, {ADDRESS[1]}
        </a>
        {more}
      </div>
    );
  if (help === "sheets")
    return (
      <div className="answer">
        <p>There are seven price sheets, each with its own date.</p>
        <Link to={`${HOME}/sheets`} className="go">
          See the seven sheets
        </Link>
      </div>
    );
  if (help === "islands")
    return (
      <div className="answer">
        <p>
          {WHERE}. Ask Sales about ordering{asked && ` from ${asked}`}.
        </p>
        {more}
      </div>
    );
  return (
    <div className="answer">
      {help === "join" && <p>To buy from IDI for the first time, talk to Sales.</p>}
      {(help === "accounts" ? [ACCOUNTING, SALES] : help === "join" ? [SALES] : [SALES, ACCOUNTING]).map((c) => (
        <p key={c.label}>
          {c.label}
          <a className="answer-big" href={c.tel}>
            {c.phone}
          </a>
          <a href={`mailto:${c.email}`}>{c.email}</a>
          {help === "contact" && `Fax ${c.fax}`}
        </p>
      ))}
      {more}
    </div>
  );
}

/** The sheet they named, or the one that food would be on. It never says the item is there. */
function SheetCard({ sheet, typed, open }: { sheet: Sheet; typed: string; open: (ask: Ask) => void }) {
  return (
    <div className="sheet-card">
      {!noPicture(typed, sheet.id) && <Sticker id={sheet.id} />}
      <div>
        <h3>{sheet.name} price sheet</h3>
        <p>
          <SheetDate sheet={sheet} />
        </p>
        <button type="button" className="press" onClick={() => open(askSheet(sheet, typed))}>
          Ask about this sheet
        </button>
      </div>
    </div>
  );
}

/** "Everything, no buns" leaves loaves, so their label doesn't say buns. */
const labelOf = (group: string, breads: Bread[]) => (group !== "Bread and buns" || breads.some((b) => /buns$/.test(b.name)) ? group : "Bread");

/** The list, or what they left of it, group by group. `found` is what they asked, when a question brought it up. */
function Groups({ breads: from = BREADS, found, open }: { breads?: Bread[]; found?: Found; open: (ask: Ask) => void }) {
  return BREAD_GROUPS.map((g) => {
    const breads = from.filter((b) => b.group === g);
    return breads.length > 0 && (
      <section key={g} id={idOf(g)} className="group" style={inks(g)}>
        <div className="group-label">
          <h2 tabIndex={-1}>{labelOf(g, breads)}</h2>
          <span>{breads.length} {breads.length === 1 ? "item" : "items"}</span>
        </div>
        <Rows breads={breads} found={found} open={open} />
      </section>
    );
  });
}

/** "What do you sell?" The list is the answer, with a way to ask or call above it. */
function Whole({ found, open }: { found: Found; open: (ask: Ask) => void }) {
  return (
    <>
      <div role="status" className="said">
        <h2 tabIndex={-1}>{headline(found)}</h2>
      </div>
      <div className="unsure">
        <button type="button" className="press" onClick={() => open(askAnything(found.typed))}>
          Ask us
        </button>
        <a className="press" data-quiet="" href={SALES.tel}>
          Call {SALES.phone}
        </a>
        <Link to={`${HOME}/sheets`} className="go">
          See the seven price sheets
        </Link>
      </div>
      <Groups found={found} open={open} />
    </>
  );
}

/** "Bagels, no muffins, buns and croissants": the buns and croissants may be wanted or not, so they say which. */
function Which({ words, said, choose }: { words: string; said: boolean; choose: (pick: Pick) => void }) {
  const id = useId();
  return (
    <div className="which" role="group" aria-labelledby={id}>
      <p id={id} hidden={!said}>
        {eitherOr(words)}
      </p>
      <div className="unsure">
        <button type="button" className="press" onClick={() => choose("yes")}>
          {words.replace(/^[a-z]/, (letter) => letter.toUpperCase())}
        </button>
        <button type="button" className="press" onClick={() => choose("no")}>
          No {words}
        </button>
      </div>
    </div>
  );
}

function Results({ found, open, choose }: { found: Found; open: (ask: Ask) => void; choose?: (pick: Pick) => void }) {
  const { typed, matches, all, clear, several, closest, help, byName, maybe, missed, pickup, grouped, wheat, absent } = found;
  const sheet = sheetById(found.sheet ?? null);
  // A bakery sheet follows the breads it belongs with, and so does Specialty when "chocolate" lists some; any other sheet is the better answer, so it leads.
  const card = sheet && <SheetCard sheet={sheet} typed={typed} open={open} />;
  const rows = matches.length + closest.length > 0;
  const two = found.sheets?.map((id) => sheetById(id)).map((s) => s && <SheetCard key={s.id} sheet={s} typed={typed} open={open} />);
  const after = sheet?.id === "lechef" || sheet?.id === "snack" || (sheet?.id === "specialty" && rows && !found.named);
  const caution = byName && <p>We&rsquo;re going by names only. Ask us what&rsquo;s in them.</p>;
  const whole = (label: string) => (
    <button type="button" className="press" onClick={() => open(askAnything(typed))}>
      {label}
    </button>
  );
  return (
    <>
      <div role="status" className="said">
        <h2 tabIndex={-1}>{headline(found)}</h2>
        {missed.length > 0 && <p>Also in your question: {missed.join(", ")}.</p>}
        {absent && closest.length > 0 && <p>{closest.length === 1 ? "This comes" : "These come"} closest.</p>}
        {wheat ? <p>This list shows names, not ingredients. If it&rsquo;s for an allergy, ask Sales.</p> : caution}
        {maybe.length > 0 && <p>We can&rsquo;t tell about {new Intl.ListFormat("en-US").format(maybe.map((b) => b.name))}, so we left {maybe.length === 1 ? "it" : "them"} out.</p>}
      </div>
      {found.either && choose && <Which words={found.either} said={rows} choose={choose} />}
      {several ? whole("Ask about all of this") : wheat && whole("Ask us")}
      {help && <Answer help={help} typed={typed} />}
      {two}
      {!after && card}
      {grouped ? <Groups breads={matches} found={found} open={open} /> : matches.length > 0 && <Rows breads={matches} found={found} close={!all && !clear} open={open} />}
      {pickup && clear && <PickupLine />}
      {closest.length > 0 && (
        <>
          {(all || clear) && <h2 className="said-next">Also on the list</h2>}
          <Rows breads={closest} found={found} close open={open} />
        </>
      )}
      {pickup && !clear && <PickupLine />}
      {after && card}
      {(!all || (card && !rows)) && !several && !wheat && (
        <div className="own-words">
          {(rows || card || two) && <p>Something else in mind?</p>}
          {whole(rows || card || two || help ? "Ask a question" : found.need === "order" ? "Ask Sales with my wording" : "Ask us")}
        </div>
      )}
    </>
  );
}

/** The sentence might mean the opposite of what it matched, so this names nothing until they ask to see it. */
function Unsure({ found, open, show }: { found: Found; open: (ask: Ask) => void; show?: () => void }) {
  return (
    <>
      <div role="status" className="said">
        <h2>{headline(found)}</h2>
      </div>
      <div className="unsure">
        <button type="button" className="press" onClick={() => open(askAnything(found.typed))}>
          Ask Sales with my wording
        </button>
        {show && (
          <button type="button" className="press" data-quiet="" onClick={show}>
            Show what we matched
          </button>
        )}
      </div>
      {found.help && <Answer help={found.help} typed={found.typed} />}
    </>
  );
}

/** Partway through a "no" there's nothing safe to list: the rows before it may be what they're ruling out. Other words may only need a few more letters. */
function Typing({ typed, open }: { typed: string; open: (ask: Ask) => void }) {
  return (
    <>
      <div className="said">
        <h2>Keep typing, or ask us.</h2>
      </div>
      <div className="unsure">
        <button type="button" className="press" onClick={() => open(askAnything(typed))}>
          Ask us
        </button>
      </div>
    </>
  );
}

/** Whether what's in the box still offers the thing they tapped. Rows can be a moment older than the words. */
function offers(found: Found, name: string): boolean {
  const sheets = [...(found.sheets ?? []), ...(found.sheet ? [found.sheet] : [])];
  return [...found.matches, ...found.closest].some((b) => b.name === name) || sheets.some((id) => sheetById(id)?.name === name);
}

/** The search file didn't arrive. Their words stay in the box, and asking doesn't need it. */
function NoSearch({ onAsk, onRetry }: { onAsk: () => void; onRetry: () => void }) {
  return (
    <>
      <div role="status" className="said">
        <h2>The search didn&rsquo;t load. Ask us, or try again.</h2>
      </div>
      <div className="unsure">
        <button type="button" className="press" onClick={onAsk}>
          Ask us
        </button>
        <button type="button" className="go" onClick={onRetry}>
          Try again
        </button>
      </div>
    </>
  );
}

/** The seven groups. It marks the one on screen and keeps that one in view along the strip. */
function Jump() {
  const [now, setNow] = useState<string>();
  const [end, setEnd] = useState(false);
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      const line = Math.min(260, window.innerHeight * 0.35);
      const past = BREAD_GROUPS.filter((g) => (document.getElementById(idOf(g))?.getBoundingClientRect().top ?? Infinity) < line);
      // The last group is too short to reach the line, so the foot of the page counts as reaching it.
      const foot = window.scrollY > 0 && window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 4;
      setNow(foot ? BREAD_GROUPS[BREAD_GROUPS.length - 1] : past[past.length - 1]);
    };
    const soon = () => (frame ||= requestAnimationFrame(look));
    look();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, []);
  const edge = useCallback(() => {
    const at = row.current;
    if (at) setEnd(at.scrollLeft + at.clientWidth > at.scrollWidth - 8);
  }, []);
  useEffect(() => {
    edge();
    window.addEventListener("resize", edge);
    return () => window.removeEventListener("resize", edge);
  }, [edge]);
  useEffect(() => {
    const at = row.current;
    const mark = at?.querySelector<HTMLElement>("[aria-current]");
    // Sideways only: scrollIntoView could move the page too. Above the first group none is marked, and the strip goes back to its start.
    if (at) at.scrollLeft = mark ? mark.offsetLeft - at.offsetLeft - (at.clientWidth - mark.offsetWidth) / 2 : 0;
  }, [now]);
  return (
    <nav className="jump" aria-label="Groups of breads and pastries" data-end={end || undefined}>
      <ul ref={row} onScroll={edge}>
        {BREAD_GROUPS.map((g) => (
          <li key={g} style={inks(g)}>
            <Link
              to={{ pathname: `${HOME}/breads`, hash: idOf(g) }}
              replace
              aria-current={g === now ? "true" : undefined}
              onFocus={(e) => e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
              onClick={() => requestAnimationFrame(() => document.getElementById(idOf(g))?.querySelector("h2")?.focus({ preventScroll: true }))}
            >
              {g}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Partway through a "no": "bagels no", "bagels but no blueb". */
const NO = "(?:no|not|non|none|without|w\\/o|minus|except|excluding|skip|hold|nix|scratch|cancel|omit|avoid|leave|drop|but|don['’]?t)";
const HALFWAY = new RegExp(`(?:^|[\\s,;.])(?:${NO}\\s*|(?:${NO}\\b[^,;.!?\\n]*[\\s-]|-)[\\p{L}'’/]+)$`, "iu");

export function BreadsPage() {
  const ask = useAsk();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [find, setFind] = useState<Find | null>(ready);
  const [failed, setFailed] = useState(false);
  /** The word lists are the page's biggest file. With nothing asked yet, they wait until the page is up, or until someone reaches for the box. */
  const [wanted, setWanted] = useState(query.trim() !== "");
  useEffect(() => {
    if (wanted) return;
    let wait = 0;
    const soon = () => (wait = window.setTimeout(() => setWanted(true), 700));
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon);
    return () => {
      window.clearTimeout(wait);
      window.removeEventListener("load", soon);
    };
  }, [wanted]);
  useEffect(() => {
    if (!wanted) return;
    let here = true;
    void loadSearch().then((loaded) => {
      if (!here) return;
      setFind(() => loaded);
      setFailed(!loaded);
    });
    return () => {
      here = false;
    };
  }, [wanted]);
  /** Which of two readings they meant, and the search it was asked about. */
  const [picked, setPicked] = useState<{ of: string; pick: Pick } | null>(null);
  const pick = picked?.of === query ? picked.pick : undefined;
  const read = useMemo(() => (find && query.trim() ? find(query, pick) : null), [find, query, pick]);
  /** The search whose matches they asked to see. Any other search closes them again. */
  const [shown, setShown] = useState<string | null>(null);
  /** Between letters the rows are the names those letters begin, and no message says we couldn't match them. */
  const [midWord, setMidWord] = useState(false);
  /** After a "no", nothing is listed until they pause or finish the word. */
  const [holding, setHolding] = useState(false);
  const pause = useRef(0);
  const list = useRef<HTMLDivElement>(null);
  const partly = useMemo(() => (midWord && read ? midway(query, read) : read), [midWord, query, read]);
  const found = holding ? null : partly;
  /** Nothing to list yet, and nothing gone wrong either. A search that came with the link says nothing until it's read. */
  const early = query.trim() !== "" && !failed && !found && (find !== null || query !== params.get("q"));
  const unsure = found?.unsure !== undefined && shown !== query;
  const top = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const timer = useRef(0);
  const latest = useRef(query);

  /** Safari refuses more than about a hundred address changes in ten seconds, so it waits for a pause in the typing. */
  const settle = useCallback(() => {
    window.clearTimeout(timer.current);
    if (timer.current === 0) return;
    timer.current = 0;
    const q = latest.current.trim();
    window.history.replaceState(window.history.state, "", `${HOME}/breads${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  }, []);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(pause.current);
    },
    [],
  );

  /** With the box at the top of the screen, the results start right under it. */
  const raise = () => {
    const at = top.current?.getBoundingClientRect().top ?? 0;
    if (at < -1 || (at > 1 && window.innerWidth < 700)) window.scrollTo(0, window.scrollY + at);
  };
  const reach = () => {
    setWanted(true);
    raise();
  };
  // After the list has changed under it, or a shorter page would leave the box partway down.
  const typing = useRef(false);
  useLayoutEffect(() => {
    if (typing.current) raise();
    typing.current = false;
  }, [query]);
  const finish = () => {
    setMidWord(false);
    setHolding(false);
  };
  const wait = () => {
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(finish, 800);
  };
  const type = (next: string) => {
    typing.current = next !== query;
    setWanted(true);
    setQuery(next);
    setShown(null);
    // Pasted text is already finished.
    const letter = Math.abs(next.length - query.length) === 1;
    setMidWord(letter);
    // "But" is also the start of "butter".
    const now = letter && find !== null && HALFWAY.test(next) ? find(next) : null;
    setHolding(now !== null && !(/(?:^|\s)but$/i.test(next) && midway(next, now)?.matches.some((b) => /\bbut/i.test(b.name))));
    wait();
    latest.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(settle, 250);
  };
  const show = () => {
    flushSync(() => setShown(query));
    list.current?.querySelector("h2")?.focus({ preventScroll: true });
  };
  const choose = (which: Pick) => {
    flushSync(() => setPicked({ of: query, pick: which }));
    list.current?.querySelector("h2")?.focus({ preventScroll: true });
  };
  const open = (next: Ask) => {
    settle();
    const words = box.current?.value ?? query;
    const name = next.about[0]?.[1];
    if (!words.trim()) return ask(next);
    // This button is gone by the time they come back, so they come back to the box.
    if (early) box.current?.focus({ preventScroll: true });
    // Nothing goes on the message that the words in the box, as they are now, wouldn't list.
    const whole = find?.(words, words === query ? pick : undefined);
    const now = whole && midWord ? midway(words, whole) : whole;
    const listed = now && (now.unsure ? shown === words && offers(now.offer ?? now, name ?? "") : offers(now, name ?? ""));
    ask(name && listed ? { ...next, typed: words, question: words.trim() } : askAnything(words));
  };

  // "No croissants, bagels only": the croissant over the search goes too.
  const away = useMemo(() => noPicture(query, "lechef", pick), [query, find, pick]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Page title="Breads and pastries" sheet={lechef}>
      <Strip sheet={lechef} title={<>Breads and <span className="breaks">pastries</span></>} low away={away}>
        <p>{BREADS.length} items, with the brand and the pack. Ask Sales about any item.</p>
      </Strip>
      <div ref={top} />
      <div className="find">
        <div className="id-wrap" role="search">
          <label htmlFor="find">Find an item</label>
          <FindBox id="find" box={box} value={query} onText={type} onFocus={reach} onEnter={() => {
              finish();
              box.current?.blur();
            }} />
          {query && (
            <button
              type="button"
              className="find-clear"
              onClick={() => {
                type("");
                box.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>
      {!query.trim() && <Jump />}
      <div
        ref={list}
        className="id-wrap list"
        // Nothing changes under a finger that's already down.
        onPointerDown={() => window.clearTimeout(pause.current)}
        onPointerUp={wait}
        onPointerCancel={wait}
      >
        {early ? (
          <Typing typed={query} open={open} />
        ) : found && unsure ? (
          <Unsure found={found} open={open} show={found.offer && show} />
        ) : found?.browse ? (
          <Whole found={found} open={open} />
        ) : found ? (
          <Results found={found.unsure ? { ...((shown === query && found.offer) || found), unsure: undefined } : found} open={open} choose={choose} />
        ) : query.trim() ? (
          failed && (
            <NoSearch
              onAsk={() => open(askAnything(query))}
              onRetry={() => {
                settle();
                void retrySearch();
              }}
            />
          )
        ) : (
          <Groups open={open} />
        )}
      </div>
    </Page>
  );
}
