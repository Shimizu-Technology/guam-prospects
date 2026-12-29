import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { GroupArt } from "../GroupArt";
import { finder, looksUp, useFinder } from "../finder";
import { BASE, CONTACT, drawnFor, GROUPS, item, ITEMS, PLAIN, SOURCE, useAsk, type Item } from "../lib";
import { CupRows, FindBox, ItemRow } from "../parts";
import type { Answer } from "../search";
import { useAddress, type OWN } from "../useAddress";

const inside = (name: string) => name.toLowerCase().replace("libbey", "Libbey");

/** Under one line of an order, these sit a step below that line's own heading. */
type Level = "h2" | "h3";
function List({ title, items, answer, near, as: Heading = "h2" }: { title?: ReactNode; items: Item[]; answer: Answer; near?: boolean; as?: Level }) {
  return (
    <section className={`items-group${near ? " items-near" : ""}`}>
      {title && <Heading className="items-part">{title}</Heading>}
      <ul className="rows">
        {items.map((one) => (
          <ItemRow key={`${one.id}${answer.core}`} one={one} answer={answer} photo={!near && items.length === 1} />
        ))}
      </ul>
    </section>
  );
}

/** Everything one search brought back, or one line of a longer order. A line shows its first few, with the rest a tap away. */
function Results({ answer, line, group }: { answer: Answer; line?: string; group?: string }) {
  const { chart, found, near, nearTitle, more } = answer;
  // The rest of a long line is a search of its own. When no search brings back the same rows, all of them stand here.
  const all = useMemo(() => (line && found.length > 5 ? finder().sameSearch(line, answer, group) : undefined), [line, found, answer, group]);
  const few = line && (all || found.length <= 5) ? 5 : Infinity;
  const as: Level = line ? "h3" : "h2";
  const nearby = near.slice(0, line ? 3 : undefined);
  return (
    <>
      {found.length > 0 && <List items={found.slice(0, few)} answer={answer} />}
      {all && found.length > few && (
        <Link className="items-drawn" to={`${BASE}/items?q=${encodeURIComponent(all)}${group ? `&in=${group}` : ""}`} onClick={() => toResults(true)}>
          All {found.length} for this
        </Link>
      )}
      {chart?.cups.map((cup) => (
        <CupRows key={cup.ids.join()} cup={cup} answer={answer} as={as} />
      ))}
      {chart && chart.sold.length > 0 && <List as={as} title="Sold with lids" items={chart.sold} answer={answer} />}
      {chart && chart.lids.length > 0 && <List as={as} title="The code you typed" items={chart.lids} answer={answer} near />}
      {nearby.length > 0 && <List as={as} title={nearTitle ?? (found.length ? "Also close" : undefined)} items={nearby} answer={answer} near />}
      {(line ? more.slice(0, 1) : more).map((part) => (
        <List key={part.title} as={as} title={part.title} items={line ? part.items.slice(0, 3) : part.items} answer={answer} near />
      ))}
    </>
  );
}

/** Puts the reader, and the Tab key, at the first line of what was found. A new list starts at its top. */
function toResults(top = false) {
  const said = document.getElementById("results");
  if (top) window.scrollTo(0, 0);
  said?.focus({ preventScroll: top });
}

export function Items() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const asked = params.get("q") ?? "";
  // The field keeps its own text so typing never waits on the address bar. Back, forward and every link set it.
  const [typing, setTyping] = useState(asked);
  const { key, state } = useLocation();
  const ours = useNavigationType() !== "POP" && (state as typeof OWN | null)?.own === true;
  const [at, setAt] = useState(key);
  if (at !== key) {
    setAt(key);
    if (!ours && typing !== asked) setTyping(asked);
  }
  const query = typing.trim();
  const group = GROUPS.find((g) => g.id === params.get("in"));
  const { find, failed, again } = useFinder();
  // If the search ever breaks on what's typed, the page and the words stay, and they can still ask.
  const read = useMemo(() => (query && find ? looksUp(find, query, group?.id) : null), [query, group?.id, find]);
  const broke = Boolean(query && find && !read);
  // What was matched for a sentence that may mean something else, once they've asked to see it. A new search closes it.
  const [opened, setOpened] = useState("");
  // Halfway through a word, it says it's looking. The last results are gone by then: the new words may turn them down.
  const [last, setLast] = useState<string | null>(null);
  const [stopped, setStopped] = useState("");
  const midWord = Boolean(read?.unclear && last !== null && stopped !== query && query.startsWith(last) && !/\S\s+\S/.test(query.slice(last.length)));
  useEffect(() => {
    if (!midWord) return;
    const timer = window.setTimeout(() => setStopped(query), 500);
    return () => window.clearTimeout(timer);
  }, [midWord, query]);
  // "Cups, no straws, napkins and gloves" can be read two ways. They say which, and a new search asks again.
  const [chosen, setChosen] = useState<{ query: string; way: "yes" | "no" } | null>(null);
  const answer = useMemo(() => {
    if (midWord) return null;
    if (find && read?.choose && chosen?.query === query) return find.choose(read, chosen.way, group?.id);
    return read?.held && opened === query ? read.held : read;
  }, [midWord, query, read, opened, find, chosen, group?.id]);
  const waiting = Boolean(query) && !answer;
  const shown = ITEMS.filter((i) => i.group === group?.id);
  const whole = answer && (answer.left || answer.order || answer.chart || !answer.found.length);
  const link = useMemo(() => {
    if (waiting) return null;
    if (!answer) return drawnFor(ITEMS.filter((i) => i.group === group?.id));
    if (answer.go) return answer.go;
    if (answer.parts) return null;
    if (answer.chart) return drawnFor(answer.chart.cups.flatMap((cup) => cup.ids.map(item)));
    return drawnFor(answer.found.length ? answer.found : answer.near);
  }, [answer, group?.id, waiting]);
  const open = !query && !group;
  const where = group ? ` in ${inside(group.name)}` : "";

  const write = useAddress();
  function type(text: string) {
    if (read && !read.unclear) setLast(query);
    // Inside a kind, the first letter is a step of its own, so Back returns to that kind.
    write({ q: text }, Boolean(group && !typing && text));
    setTyping(text);
  }
  /** A kind opens at its top; Back returns to where it was picked. */
  function pick(id: string) {
    const next = { ...(typing && { q: typing }), ...(id && { in: id }) };
    setParams(next, { preventScrollReset: true });
    window.scrollTo(0, 0);
  }

  return (
    <div className="items" data-open={open ? "" : undefined}>
      <div className="items-head">
        <div className="wide">
          <h1>All {ITEMS.length} items</h1>
          <div className="items-search">
            <FindBox id="find" label="Size, name or code" value={typing} onChange={type} onEnter={() => toResults()} placeholder="16 oz lid, hotel pan, KE-BHC99">
              {typing && (
                <button
                  type="button"
                  onClick={() => {
                    type("");
                    document.getElementById("find")!.focus();
                  }}
                >
                  Clear
                </button>
              )}
            </FindBox>
            <button type="button" className="items-skip" onClick={() => toResults()}>
              Skip to results
            </button>
          </div>
        </div>
      </div>
      <div className="wide items-grid">
        <ul className="items-rail" aria-label="Kinds of item">
          <li className="items-everything">
            <button type="button" aria-pressed={!group} onClick={() => pick("")}>
              Everything <span>{ITEMS.length}</span>
            </button>
          </li>
          {GROUPS.map((g) => (
            <li key={g.id}>
              <button type="button" aria-pressed={group === g} onClick={() => pick(g.id)}>
                {g.name} <span>{g.count}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="items-list">
          {!open && group && (
            <button type="button" className="items-back" onClick={() => pick("")}>
              {query ? "Look in every kind" : `All ${GROUPS.length} kinds`}
            </button>
          )}
          <p className="items-count" id="results" tabIndex={-1} role="status" data-none={answer && !find!.some(answer) ? "" : undefined}>
            {open ? "A few of each kind. Open one to see all of it." : waiting ? (broke ? "We couldn't search for that. Your words are still here." : failed ? "The search didn't load. Your words are still here." : "Looking…") : answer ? find!.heading(answer, where) : `${shown.length} items in ${inside(group!.name)}`}
          </p>
          {waiting && (failed || broke || midWord) && (
            <div className="items-none">
              <button type="button" className="button" onClick={() => ask({ name: "", title: "Ask a question", rows: [], question: query, suggest: PLAIN, typed: true })}>
                Ask a question
              </button>
              {failed && !broke && (
                <button type="button" className="items-held" onClick={again}>
                  Try the search again
                </button>
              )}
            </div>
          )}
          {answer?.choose && (
            <div className="items-choose" role="group" aria-labelledby="choose">
              <p id="choose">
                Do you want {answer.choose.said}, or no {answer.choose.said}?
              </p>
              {(["yes", "no"] as const).map((way) => (
                <button key={way} type="button" className="button" aria-pressed={answer.choose!.picked === way} onClick={() => setChosen({ query, way })}>
                  {way === "yes" ? `Yes, ${answer.choose!.said}` : `No ${answer.choose!.said}`}
                </button>
              ))}
            </div>
          )}
          {answer && (
            <div className="items-none">
              {answer.missing && (
                <p>
                  We don't see <b>{answer.missing.join(", ")}</b> on the list.
                </p>
              )}
              {answer.out && (
                <p>
                  Left out: <b>{answer.out.join(", ")}</b>
                </p>
              )}
              {answer.also && (
                <p>
                  Also in your question: <b>{answer.also.join(", ")}</b>
                </p>
              )}
              {find!.some(answer) && answer.head && <p>{answer.head}</p>}
              {answer.say && <p>{answer.say}</p>}
              {whole && (
                <button type="button" className="button" onClick={() => ask(find!.askAnyway(answer))}>
                  {find!.some(answer) ? "Ask about this search" : "Ask a question"}
                </button>
              )}
              {answer.held && (
                <button type="button" className="items-held" onClick={() => setOpened(query)}>
                  Show what we matched
                </button>
              )}
            </div>
          )}
          {!open && link && (
            <Link className="items-drawn" to={`${BASE}${link.to}`}>
              {link.say}
            </Link>
          )}
          {!query && group && (
            <section className="items-group" data-group={group.id}>
              <div className="group-head">
                <h2>{group.name}</h2>
                <GroupArt group={group.id} />
              </div>
              <ul className="rows">
                {shown.map((i) => (
                  <ItemRow key={i.id} one={i} />
                ))}
              </ul>
            </section>
          )}
          {answer && !answer.parts && <Results answer={answer} />}
          {answer?.parts?.map((part, i) => (
            <section key={i} className="items-line">
              <h2>{part.title}</h2>
              {part.none && <p className="items-nothing">{part.none}</p>}
              <Results answer={part.answer} line={part.title} group={group?.id} />
            </section>
          ))}
          {open &&
            GROUPS.map((g) => (
              <section key={g.id} className="items-group items-taste" aria-labelledby={`g-${g.id}`}>
                <div className="group-head">
                  <h2 id={`g-${g.id}`}>{g.name}</h2>
                  <GroupArt group={g.id} />
                </div>
                <ul className="rows">
                  {ITEMS.filter((i) => i.group === g.id)
                    .slice(0, 3)
                    .map((i) => (
                      <ItemRow key={i.id} one={i} />
                    ))}
                </ul>
                <button type="button" className="items-more" onClick={() => pick(g.id)}>
                  All {g.count} in {inside(g.name)}
                </button>
              </section>
            ))}
          <p className="items-end">
            This is {SOURCE}. To check an item today, call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
