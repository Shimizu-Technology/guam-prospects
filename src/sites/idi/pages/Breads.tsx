import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { askAnything, askBread, askSheet, type Ask } from "../asks";
import { ACCOUNTING, ADDRESS, BREAD_GROUPS, BREADS, changed, HOME, ISLANDS, MAP, SALES, sheetById, type Bread, type Sheet } from "../data";
import { covers, find, type Found, type Help } from "../find";
import { Desks, Holidays } from "../Hours";
import { Page, Strip } from "../parts";
import { Sticker } from "../peel/Sticker";

const lechef = sheetById("lechef") as Sheet;

/** Each group's label, in the colors printed on the stickers. */
const INKS: Record<string, [paper: string, print: string]> = {
  Bagels: ["#ffcf1f", "#17307c"],
  "Bread and buns": ["#17307c", "#ffffff"],
  Croissants: ["#c4330f", "#ffffff"],
  Desserts: ["#5b1a4a", "#ffffff"],
  Muffins: ["#1b5fc4", "#ffffff"],
  Pastries: ["#ffb3c9", "#5b0f2c"],
  "Snack packs": ["#0b6b36", "#ffffff"],
};
const idOf = (group: string) => group.toLowerCase().replace(/ /g, "-");
const inks = (group: string) => ({ "--paper": INKS[group]?.[0], "--print": INKS[group]?.[1] }) as CSSProperties;

function Rows({ breads, typed = "", open }: { breads: Bread[]; typed?: string; open: (ask: Ask) => void }) {
  return (
    <ul>
      {breads.map((bread) => (
        <li key={bread.id} className="row">
          <div>
            <h3>{bread.name}</h3>
            <p>{[bread.brand, bread.size].filter(Boolean).join(", ")}</p>
          </div>
          <p className="row-pack">{bread.pack}</p>
          <button type="button" className="press press-small" aria-label={`Ask about ${bread.name}`} onClick={() => open(askBread(bread, typed))}>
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
        <p>
          Pick-up is at {ADDRESS[0]} in Barrigada, Guam.
        </p>
        <Desks />
        <Holidays />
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
        <p>There are seven price sheets, each with the date it last changed.</p>
        <Link to={`${HOME}/sheets`} className="go">
          See the seven sheets
        </Link>
      </div>
    );
  if (help === "islands")
    return (
      <div className="answer">
        <p>
          {asked ? `${asked} is one of the five islands where we serve customers: ` : "We serve customers on "}
          {ISLANDS.slice(0, -1).join(", ")} and {ISLANDS[ISLANDS.length - 1]}.
        </p>
        {more}
      </div>
    );
  return (
    <div className="answer">
      {(help === "accounts" ? [ACCOUNTING] : [SALES, ACCOUNTING]).map((c) => (
        <p key={c.label}>
          {c.label}
          <a className="answer-big" href={c.tel}>
            {c.phone}
          </a>
          <a href={`mailto:${c.email}`}>{c.email}</a>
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
      <Sticker id={sheet.id} />
      <div>
        <h3>{sheet.name} price sheet</h3>
        <p>{changed(sheet)}</p>
        <button type="button" className="press" onClick={() => open(askSheet(sheet, typed))}>
          {covers(typed, sheet.id).all ? "Ask for this sheet" : "Ask about this sheet"}
        </button>
      </div>
    </div>
  );
}

function headline({ typed, matches, closest, need, sheet, help }: Found): string {
  if (need) return "We can’t tell from here. Ask us.";
  const words = `“${typed.trim()}”`;
  if (matches.length > 0) return `${matches.length} ${matches.length === 1 ? "match" : "matches"} for ${words}`;
  if (closest.length > 0 || sheet || help) return `Closest matches for ${words}`;
  return "We couldn’t match that wording. Ask us.";
}

function Results({ found, open }: { found: Found; open: (ask: Ask) => void }) {
  const { typed, matches, closest, need, help } = found;
  const sheet = sheetById(found.sheet ?? null);
  // A bakery sheet follows the breads it belongs with; any other sheet is the better answer, so it leads.
  const card = sheet && <SheetCard sheet={sheet} typed={typed} open={open} />;
  const rows = matches.length + closest.length > 0;
  const after = sheet?.id === "lechef" || sheet?.id === "snack";
  return (
    <>
      <div role="status" className="said">
        <h2>{headline(found)}</h2>
      </div>
      {help && <Answer help={help} typed={typed} />}
      {!after && card}
      {matches.length > 0 && <Rows breads={matches} typed={typed} open={open} />}
      {closest.length > 0 && (
        <>
          {matches.length > 0 && <h2 className="said-next">Closest matches for &ldquo;{typed.trim()}&rdquo;</h2>}
          <Rows breads={closest} typed={typed} open={open} />
        </>
      )}
      {after && card}
      {matches.length === 0 && (
        <div className="own-words">
          {(rows || card) && !need && <p>Something else in mind?</p>}
          <button type="button" className="press" onClick={() => open(askAnything(typed))}>
            {need || !(rows || card || help) ? "Ask us" : "Ask a question"}
          </button>
        </div>
      )}
    </>
  );
}

export function BreadsPage() {
  const ask = useAsk();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const found = useMemo(() => (query.trim() ? find(query) : null), [query]);
  const top = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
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
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /** With the box at the top of the screen, the results start right under it. */
  const raise = () => {
    const at = top.current?.getBoundingClientRect().top ?? 0;
    if (at < -1 || (at > 1 && window.innerWidth < 700)) window.scrollTo(0, window.scrollY + at);
  };
  // After the list has changed under it, or a shorter page would leave the box partway down.
  const typing = useRef(false);
  useLayoutEffect(() => {
    if (typing.current) raise();
    typing.current = false;
  }, [query]);
  const type = (next: string) => {
    typing.current = next !== query;
    setQuery(next);
    latest.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(settle, 250);
  };
  const open = (next: Ask) => {
    settle();
    ask(next);
  };

  return (
    <Page title="Breads and pastries" sheet={lechef}>
      <Strip sheet={lechef} title="Breads and pastries" low>
        <p>{BREADS.length} items, with the brand and the pack. Preview a question for Sales about any one.</p>
      </Strip>
      <div ref={top} />
      <div className="find">
        <div className="id-wrap" role="search">
          <label htmlFor="find">Find an item</label>
          <input id="find" ref={box} type="search" value={query} onChange={(e) => type(e.target.value)} onFocus={raise} placeholder="Croissant, bagel" autoComplete="off" enterKeyHint="search" />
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
      {!found && (
        <nav className="jump" aria-label="Groups of breads and pastries">
          <ul>
            {BREAD_GROUPS.map((g) => (
              <li key={g} style={inks(g)}>
                <Link
                  to={{ pathname: `${HOME}/breads`, hash: idOf(g) }}
                  replace
                  onFocus={(e) => e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
                  onClick={() => requestAnimationFrame(() => document.getElementById(idOf(g))?.querySelector("h2")?.focus({ preventScroll: true }))}
                >
                  {g}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="id-wrap list">
        {found ? (
          <Results found={found} open={open} />
        ) : (
          BREAD_GROUPS.map((g) => {
            const breads = BREADS.filter((b) => b.group === g);
            return (
              <section key={g} id={idOf(g)} className="group" style={inks(g)}>
                <div className="group-label">
                  <h2 tabIndex={-1}>{g}</h2>
                  <span>{breads.length} items</span>
                </div>
                <Rows breads={breads} open={open} />
              </section>
            );
          })
        )}
      </div>
    </Page>
  );
}
