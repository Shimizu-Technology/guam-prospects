import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useNavigationType, useSearchParams } from "react-router";
import { GoodArt } from "../art";
import { BoxContext, askFood, askHold, askWords, useAsk } from "../ask";
import { CONTACT, HOLDS, PAPER_LINE, goodOf, holdOf, inHold, isGood, isHold, said, type Food, type HoldId } from "../data";
import { useSearch } from "../loadSearch";
import type { Found } from "../search";

/** What a search found, a line to each, in the order they typed them. A drawing sits beside its name and never pushes one down. */
function Rows({ foods, found }: { foods: Food[]; found: Found }) {
  const ask = useAsk();
  return (
    <ul className="qd-rows" data-big={foods.length < 4 ? "" : undefined}>
      {foods.map((food) => (
        <li key={food.id}>
          <button type="button" onClick={() => ask(askFood(food, found))} aria-label={`Ask about ${said(food.name)}${found.ways?.[food.id] ? `, ${found.ways[food.id]}` : ""}`}>
            <span>
              {food.name}
              {found.ways?.[food.id] && <small>, {found.ways[food.id]}</small>}
            </span>
            {isGood(food) && <GoodArt good={food} inside />}
            <strong>Ask</strong>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Where the names without drawings are open: right under the hold's own heading, or under its drawings. */
type Open = "top" | "below" | undefined;
interface Fold {
  id: HoldId;
  label: string;
  open: Open;
  toggle: () => void;
}

/** Drawn foods stand on shelves. The rest are names on the same white boards, folded away when `fold` says so. */
function Foods({ foods, found, fold }: { foods: Food[]; found?: Found; fold?: Fold }) {
  const ask = useAsk();
  const drawn = foods.filter(isGood);
  const named = foods.filter((food) => !isGood(food));
  const groups = [...new Set(named.map((food) => food.group))];
  const grouped = groups.length > 1 && named.length > 8;
  const searched = found && found.answer !== "list" ? found : undefined;
  if (searched && (foods.length < 4 || drawn.length < 3 || !isGood(foods[0]!) || (searched.wanted?.length ?? 0) > 1)) {
    return (
      <div className="qd-foods">
        <Rows foods={foods} found={searched} />
      </div>
    );
  }
  // Folded away on the screen, and all there on paper, where nothing opens.
  const names = (grouped ? groups : named.length > 0 ? [undefined] : []).map((group) => (
    <div key={group ?? "all"} className={fold && !fold.open ? "qd-names qd-on-paper" : "qd-names"}>
      {grouped && <h3 className="qd-h3">{group}</h3>}
      {searched ? (
        <Rows foods={named.filter((food) => !grouped || food.group === group)} found={searched} />
      ) : (
        <ul>
          {named
            .filter((food) => !grouped || food.group === group)
            .map((food) => (
              <li key={food.id}>
                <button type="button" onClick={() => ask(askFood(food, found))} aria-label={`Ask about ${said(food.name)}`}>
                  {food.name}
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  ));
  return (
    <div className="qd-foods">
      {fold?.open === "top" && names}
      {drawn.length > 0 && (
        <ul className="qd-shelves" data-odd={drawn.length > 1 && drawn.length % 2 ? "" : undefined} style={{ "--n": Math.min(6, drawn.length), "--m": drawn.length > 5 ? 4 : drawn.length } as CSSProperties}>
          {drawn.map((good) => (
            <li key={good.id}>
              <button type="button" onClick={() => ask(askFood(good, found))} aria-label={`Ask about ${said(good.name)}`}>
                <GoodArt good={good} inside />
                <span>{good.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {fold && fold.open !== "top" && (
        <button type="button" className="qd-more" aria-expanded={fold.open === "below"} onClick={fold.toggle}>
          {fold.open ? "Show fewer" : `Show ${named.length} more in ${fold.label}`}
        </button>
      )}
      {fold?.open !== "top" && names}
    </div>
  );
}

function Paper({ found }: { found?: Found }) {
  const ask = useAsk();
  const paper = goodOf("paper-products")!;
  return (
    <div className="qd-paper">
      <GoodArt good={paper} />
      <div>
        <p>{PAPER_LINE}</p>
        <button type="button" className="qd-btn" onClick={() => ask(askHold(holdOf("paper"), found))}>
          Ask about paper
        </button>
      </div>
    </div>
  );
}

/** Their own words, sent as they are. */
function AskTyped({ found, link }: { found: Pick<Found, "typed"> & Partial<Found>; link?: boolean }) {
  const ask = useAsk();
  const short = !found.typed.includes("\n") && !found.sentence && found.typed.split(" ").length < 5;
  // A number stays on the line with what it counts.
  const label = found.kind === "question" ? "Ask this question" : short ? `Ask about “${found.typed.replace(/(\d) /g, "$1\u00a0")}”` : "Ask it as you typed it";
  return (
    <button type="button" className={link ? "qd-link" : "qd-btn"} onClick={() => ask(askWords(found))}>
      {label}
    </button>
  );
}

/** The line from the top of the page, still there once they've searched. */
function Hint({ one }: { one: boolean }) {
  return (
    <p className="qd-hint">
      <span className="qd-touch">Tap</span>
      <span className="qd-mouse">Click</span> {one ? "it to ask." : "one to ask about it."}
    </p>
  );
}

/** One question about their order, asked once. It stays there with their answer marked, so the other one is a tap away. */
function Which({ names, want, say }: { names: string; want?: boolean; say: (want: boolean) => void }) {
  return (
    <div className="qd-either" role="group" aria-labelledby="qd-either">
      <p id="qd-either">
        Do you want {names}, or no {names}?
      </p>
      <button type="button" className="qd-btn" aria-pressed={want === true} onClick={() => say(true)}>
        I want {names}
      </button>
      <button type="button" className="qd-btn" aria-pressed={want === false} onClick={() => say(false)}>
        No {names}
      </button>
    </div>
  );
}

/** Where to find us, when that's the question. */
function Known({ answer }: { answer: NonNullable<Found["answer"]> }) {
  return (
    <div className="qd-answer">
      {answer === "place" ? (
        <a href={CONTACT.map} target="_blank" rel="noopener noreferrer">
          {CONTACT.street}, {CONTACT.area}
        </a>
      ) : (
        <>
          <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
          <a href={CONTACT.emailHref}>{CONTACT.email}</a>
        </>
      )}
    </div>
  );
}

export function HoldsPage() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("hold");
  const only = isHold(wanted) ? wanted : null;
  // "frozen.dry-top": the frozen names are open under their drawings, and the dry ones over theirs.
  const opened: Partial<Record<HoldId, Open>> = {};
  for (const one of (params.get("more") ?? "").split(".")) {
    const id = one.replace(/-top$/, "");
    if (isHold(id)) opened[id] = one === id ? "below" : "top";
  }
  // What's in the box, and the same for anything that can't wait for the page to draw. The address follows after a pause:
  // a letter at a time, Safari would stop the page for changing it too often.
  const [query, setQuery] = useState(params.get("q") ?? "");
  const latest = useRef(query);
  const later = useRef(0);
  const wentBack = useNavigationType() === "POP";
  useEffect(() => {
    if (later.current && !wentBack) return;
    window.clearTimeout(later.current);
    later.current = 0;
    const now = new URLSearchParams(window.location.search).get("q") ?? "";
    if (now !== latest.current) setGuessed(false);
    latest.current = now;
    setQuery(latest.current);
  }, [params, wentBack]);
  useEffect(() => () => window.clearTimeout(later.current), []);

  const [guessed, setGuessed] = useState(false);
  /** "Ribs, no bacon, shrimp and eggs": what they said about the shrimp and eggs, for the search they said it of. */
  const [answered, setAnswered] = useState<{ of: string; want: boolean }>();
  /** The search whose whole list they asked to see. */
  const [full, setFull] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  /** True from a visitor's own change until the page has shown it. Back and Forward keep their old place. */
  const changed = useRef(false);

  function change(next: { hold?: HoldId | null; q?: string; more?: Partial<Record<HoldId, Open>> }, replace = false) {
    window.clearTimeout(later.current);
    later.current = 0;
    if (next.q !== undefined) {
      latest.current = next.q;
      setGuessed(false);
    }
    // Read where we are now, not where the page last drew itself: a tab and the first letter can come together.
    const to = new URLSearchParams(window.location.search);
    if (next.hold) to.set("hold", next.hold);
    else if (next.hold === null) to.delete("hold");
    if (latest.current) to.set("q", latest.current);
    else to.delete("q");
    if (next.more) {
      const more = Object.entries(next.more).flatMap(([id, open]) => (open ? [open === "top" ? `${id}-top` : id] : []));
      if (more.length > 0) to.set("more", more.join("."));
      else to.delete("more");
    }
    setQuery(latest.current);
    if (!next.more) changed.current = true;
    setParams(to, { replace });
  }
  /** Starting a search and clearing one are steps for Back. Letters in between aren't. */
  function settle() {
    if (!later.current) return;
    window.clearTimeout(later.current);
    later.current = 0;
    const now = new URLSearchParams(window.location.search).get("q") ?? "";
    if (now !== latest.current) change({}, now !== "" && latest.current !== "");
  }
  function type(text: string) {
    latest.current = text;
    setGuessed(false);
    changed.current = true;
    setQuery(text);
    window.clearTimeout(later.current);
    later.current = window.setTimeout(settle, 250);
  }
  // Any way into Ask, the footer's included, starts from what's in the box.
  const shared = useContext(BoxContext);
  useEffect(() => {
    shared.current = { typed: () => latest.current.trim(), settle };
    return () => {
      shared.current = null;
    };
  });

  // New results start just under the search bar, however far down the last ones were scrolled.
  useLayoutEffect(() => {
    if (!changed.current || !bar.current || !results.current) return;
    const over = results.current.getBoundingClientRect().top - bar.current.getBoundingClientRect().bottom;
    if (over < -1) window.scrollBy({ top: over, behavior: "instant" });
  }, [query, only]);
  useEffect(() => {
    changed.current = false;
  }, [params]);

  // Back to another hold: a keyboard left on a food far down the page goes to the hold that came back.
  const was = useRef(only);
  useLayoutEffect(() => {
    if (was.current === only) return;
    was.current = only;
    const now = document.activeElement;
    if (!wentBack || !(now === document.body || results.current?.contains(now) || bar.current?.querySelector(".qd-tabs")?.contains(now))) return;
    bar.current?.querySelector<HTMLElement>('.qd-tabs [aria-pressed="true"]')?.focus({ preventScroll: true });
  }, [only, wentBack]);

  const words = query.trim();
  const { search, late } = useSearch(query);
  const first = words ? search?.find(words) : undefined;
  // What we'd only be guessing at stays closed until they ask for it, and a new search closes it again.
  const want = answered?.of === words ? answered.want : undefined;
  const settled = first?.either && want !== undefined ? search?.settled(first, want) : first;
  const brief = settled?.guess && guessed ? settled.guess : settled;
  const found = brief?.all && full === words ? { ...brief, foods: brief.all, all: undefined } : brief;
  const matched = !found?.either && (found?.kind === "match" || found?.kind === "start");
  const tab = only;
  // A hold narrows what the search found. It never starts the search over, so whatever they left out stays out.
  const shown = found ? found.foods.filter((food) => !tab || food.hold === tab) : [];
  const others = found ? found.foods.length - shown.length : 0;
  const total = found?.all?.filter((food) => !tab || food.hold === tab).length ?? 0;
  const elsewhere = shown.length === 0 ? found?.foods[0] : undefined;
  const see = found && !found.no && found.answer !== "list" && found.foods.length === 0 ? (found.hold ?? (tab ? holdOf(tab) : undefined)) : undefined;
  const away = elsewhere && `${elsewhere.name}: in the ${holdOf(elsewhere.hold).name.toLowerCase()} hold.`;
  const say = found && search?.sayFound(matched ? { ...found, foods: shown } : found);

  function pickTab(id: HoldId | null) {
    if (tab !== id) change({ hold: id });
  }

  /** Opens the names right under whichever button was pressed, or folds them away. The page never moves. */
  function unfold(id: HoldId, at: "top" | "below") {
    change({ more: { ...opened, [id]: opened[id] === at ? undefined : at } }, true);
  }

  const holds = HOLDS.filter((hold) => !tab || hold.id === tab).map((hold) => {
    // "What do you have, no beef" gets the list without the beef.
    const foods = inHold(hold.id).filter((food) => found?.answer !== "list" || !search?.isRuledOut(food, words));
    const rest = foods.filter((food) => !isGood(food)).length;
    const folds = !tab && rest >= 8;
    // "What do you have, no frozen" has no Frozen hold.
    if (foods.length === 0 && hold.id !== "paper") return null;
    return (
      <section key={hold.id} className="qd-hold" data-hold={hold.id} aria-labelledby={`qd-${hold.id}`}>
        <div className="qd-wrap">
          <div className="qd-hold-top">
            <h2 id={`qd-${hold.id}`} className="qd-h2">
              {hold.name}
            </h2>
            {folds && (
              <p className="qd-count">
                <button type="button" className="qd-link" aria-expanded={opened[hold.id] === "top"} aria-label={`See all ${foods.length} in ${hold.name}`} onClick={() => unfold(hold.id, "top")}>
                  See all {foods.length}
                </button>
              </p>
            )}
          </div>
          {hold.id === "paper" ? (
            <Paper found={found} />
          ) : (
            <Foods
              foods={foods}
              found={found}
              fold={
                !folds
                  ? undefined
                  : {
                      id: hold.id,
                      label: hold.name,
                      open: opened[hold.id],
                      toggle: () => unfold(hold.id, "below"),
                    }
              }
            />
          )}
        </div>
      </section>
    );
  });

  return (
    <div className="qd-find" data-searching={words ? "" : undefined}>
      <div className="qd-wrap qd-find-head">
        <h1 className="qd-h1">Find an item</h1>
        <p>
          We’ve supplied all this food before.{" "}
          <span className="qd-off-paper">
            <span className="qd-touch">Tap</span>
            <span className="qd-mouse">Click</span> one to ask about it.
          </span>
          <span className="qd-on-paper">Call sales to check availability, case sizes and prices.</span>
        </p>
      </div>

      <div className="qd-tools" role="search" ref={bar}>
        <div className="qd-wrap">
          <div className="qd-search">
            <label className="sr-only" htmlFor="qd-q">
              Search for a food or supply
            </label>
            <textarea
              ref={box}
              id="qd-q"
              // One line for a food, and as many as it takes for a pasted order.
              rows={Math.min(4, query.split("\n").length)}
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Try chicken or prawns"
              value={query}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                settle();
                // Out of the way of the results.
                if (window.matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  change({ q: "" });
                  box.current?.focus({ preventScroll: true });
                }}
              >
                Clear
              </button>
            )}
          </div>
          <div className="qd-tabs" role="group" aria-label="Show one hold">
            <button type="button" aria-pressed={!tab} onClick={() => pickTab(null)}>
              All
            </button>
            {HOLDS.map(({ id, name }) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => pickTab(id)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="qd-wrap qd-from">
        Food from our 2007 to 2014 military orders, grouped for browsing. Ask what’s in this week.
      </p>

      <p className="sr-only" role="status">
        {away ?? (say && [say.heading, say.line, say.also].filter(Boolean).join(" "))}
      </p>
      <div ref={results} tabIndex={-1} className="qd-results">
        {found && say ? (
          <>
            <section className="qd-hold" data-hold={shown.length ? "found" : (elsewhere?.hold ?? found.hold?.id ?? "found")}>
              {matched && shown.length > 0 ? (
                <div className="qd-wrap qd-found">
                  <div>
                    <h2 className="qd-h2">{say.heading}</h2>
                    {say.line && <p>{say.line}</p>}
                    {say.also && <p>{say.also}</p>}
                    <Hint one={shown.length === 1} />
                  </div>
                  <Foods foods={shown} found={found} />
                  <div>
                    {others > 0 && (
                      <p>
                        <button type="button" className="qd-link" onClick={() => change({ hold: null })}>
                          See {others} more outside {holdOf(tab ?? "frozen").name}
                        </button>
                      </p>
                    )}
                    {found.many ? (
                      // A whole order that was understood: asking about all of it is the next step.
                      <AskTyped found={found} />
                    ) : (
                      <p>
                        Not what you meant? <AskTyped found={found} link />
                      </p>
                    )}
                  </div>
                </div>
              ) : matched && elsewhere ? (
                <div className="qd-wrap qd-none">
                  <h2 className="qd-h2">
                    {away}
                  </h2>
                  <p>You’re looking at {holdOf(only ?? "frozen").asked} only.</p>
                  <button type="button" className="qd-btn" onClick={() => change({ hold: elsewhere.hold })}>
                    Look in {holdOf(elsewhere.hold).name.toLowerCase()}
                  </button>
                  <AskTyped found={found} link />
                </div>
              ) : (
                <div className="qd-wrap qd-none">
                  <div>
                    <h2 className="qd-h2">{say.heading}</h2>
                    {say.line && <p>{say.line}</p>}
                    {say.also && <p>{say.also}</p>}
                    {shown.length > 0 && <Hint one={shown.length === 1} />}
                  </div>
                  {found.either && <Which names={found.either.names} want={want} say={(yes) => setAnswered({ of: words, want: yes })} />}
                  {found.answer && <Known answer={found.answer} />}
                  {/* All of it was found, so the foods come first. */}
                  {found.every && shown.length > 0 ? <Foods foods={shown} found={found} /> : null}
                  <AskTyped found={found} />
                  {found.guess && (
                    <button
                      type="button"
                      className="qd-link"
                      onClick={() => {
                        setGuessed(true);
                        results.current?.focus({ preventScroll: true });
                      }}
                    >
                      Show what we matched
                    </button>
                  )}
                  {!found.every && shown.length > 0 && <Foods foods={shown} found={found} />}
                  {shown.length > 0 && total > shown.length && (
                    <button
                      type="button"
                      className="qd-more"
                      onClick={() => {
                        setFull(words);
                        // The button goes, so the keyboard carries on from the list it opened.
                        results.current?.focus({ preventScroll: true });
                      }}
                    >
                      See all {total}
                    </button>
                  )}
                  {total > shown.length && (
                    <div className="qd-foods qd-on-paper">
                      <Rows foods={found.all!.filter((food) => (!tab || food.hold === tab) && !shown.includes(food))} found={found} />
                    </div>
                  )}
                  {away && <p>{away}</p>}
                  {others > 0 && (
                    <button type="button" className="qd-link" onClick={() => change({ hold: null })}>
                      See {others} {shown.length > 0 ? "more " : ""}outside {holdOf(tab ?? "frozen").name}
                    </button>
                  )}
                  {see && see.id !== "paper" && (
                    <button type="button" className="qd-link" onClick={() => change({ hold: see.id, q: "" })}>
                      See the {see.asked} we’ve supplied
                    </button>
                  )}
                </div>
              )}
            </section>
            {found.answer === "list" && holds}
          </>
        ) : words ? (
          // The search isn't here yet, or didn't load. What they typed is safe, and can be asked either way.
          <section className="qd-hold" data-hold="found" aria-busy={!late}>
            <div className="qd-wrap qd-none">
              <h2 className="qd-h2">{late ? "Search didn’t load. Ask us." : "Looking…"}</h2>
              <AskTyped found={{ typed: words }} />
            </div>
          </section>
        ) : (
          holds
        )}
      </div>
    </div>
  );
}
