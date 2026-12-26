import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigationType, useSearchParams } from "react-router";
import { GroupArt } from "../GroupArt";
import { useFinder } from "../finder";
import { BASE, CONTACT, drawnFor, GROUPS, item, ITEMS, PLAIN, SOURCE, useAsk, type Item } from "../lib";
import { CupRows, FindBox, ItemRow } from "../parts";
import type { Answer } from "../search";
import { useAddress } from "../useAddress";

const inside = (name: string) => name.toLowerCase().replace("libbey", "Libbey");

/** Under one line of an order, these sit a step below that line's own heading. */
type Level = "h2" | "h3";
function List({ title, items, answer, near, as: Heading = "h2" }: { title?: ReactNode; items: Item[]; answer: Answer; near?: boolean; as?: Level }) {
  return (
    <section className={`items-group${near ? " items-near" : ""}`}>
      {title && <Heading className="items-part">{title}</Heading>}
      <ul className="rows">
        {items.map((one) => (
          <ItemRow key={`${one.id}${answer.core}`} one={one} answer={answer} />
        ))}
      </ul>
    </section>
  );
}

/** Everything one search brought back, or one line of a longer order. A line shows its first few, with the rest a tap away. */
function Results({ answer, line }: { answer: Answer; line?: string }) {
  const { chart, found, near, nearTitle, more } = answer;
  const few = line ? 5 : Infinity;
  const as: Level = line ? "h3" : "h2";
  const nearby = near.slice(0, line ? 3 : undefined);
  return (
    <>
      {found.length > 0 && <List items={found.slice(0, few)} answer={answer} />}
      {line && found.length > few && (
        <Link className="items-drawn" to={`${BASE}/items?q=${encodeURIComponent(line)}`}>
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

/** What stands above the rows. It counts them or says they're the nearest, and never what goes with what. */
function heading(answer: Answer, where: string): string {
  const far = answer.parts ? answer.parts.some((part) => part.answer.left || !(part.answer.found.length || part.answer.chart)) : answer.left || !(answer.found.length || answer.chart);
  if (far) return some(answer) ? "These come closest. Your question goes as you typed it." : (answer.head ?? "");
  if (answer.parts) return "Each thing you typed, with what's listed for it.";
  if (answer.chart) {
    const { cups } = answer.chart;
    if (!cups.length) return "Containers sold with their lids.";
    const open = cups.filter((cup) => cup.open && cup.lids.length).length;
    // Never called a match when the list only gives the same ounces.
    return !open ? "Each cup, with the lids listed for it." : open < cups.length ? "Each cup, with its lids. Where the list doesn't confirm the fit, it says so." : cups.every((cup) => cup.mm) ? "The lid's listing gives no rim size. Ask Evertrade to be sure." : "The list doesn't confirm a lid here. Ask Evertrade before you order.";
  }
  const count = `${answer.found.length} item${answer.found.length === 1 ? "" : "s"}${where}`;
  return answer.title ? `${answer.title}: ${count}` : count;
}
const some = (answer: Answer) => answer.found.length > 0 || answer.near.length > 0 || Boolean(answer.chart) || Boolean(answer.parts);

/** The same results, asked about in the words typed since. */
const typedAs = (answer: Answer, raw: string): Answer => ({ ...answer, raw, parts: answer.parts?.map((part) => ({ ...part, answer: typedAs(part.answer, raw) })) });

export function Items() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const asked = params.get("q") ?? "";
  // The field keeps its own text so typing never waits on the address bar. Back and forward set it.
  const [typing, setTyping] = useState(asked);
  const moved = useNavigationType() === "POP";
  useEffect(() => {
    if (moved) setTyping(asked);
  }, [moved, asked]);
  const query = typing.trim();
  const group = GROUPS.find((g) => g.id === params.get("in"));
  const { find, failed, again } = useFinder();
  const read = useMemo(() => (query && find ? find.search(query, group?.id) : null), [query, group?.id, find]);
  // What was matched for a sentence that may mean something else, once they've asked to see it. A new search closes it.
  const [opened, setOpened] = useState("");
  // Halfway through a word, the last results stay up. Once they stop typing, or paste a sentence, it's checked.
  const [last, setLast] = useState<{ query: string; answer: Answer } | null>(null);
  const [stopped, setStopped] = useState("");
  const midWord = Boolean(read?.unclear && last && stopped !== query && query.startsWith(last.query) && !/\S\s+\S/.test(query.slice(last.query.length)));
  useEffect(() => {
    if (!midWord) return;
    const timer = window.setTimeout(() => setStopped(query), 500);
    return () => window.clearTimeout(timer);
  }, [midWord, query]);
  const answer = useMemo(() => {
    if (midWord) return typedAs(last!.answer, query);
    return read?.held && opened === query ? read.held : read;
  }, [midWord, last, query, read, opened]);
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
    if (read && !read.unclear) setLast({ query, answer: read });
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
            <FindBox id="find" label="Size, name or code" value={typing} onChange={type} onEnter={() => document.getElementById("find")!.blur()} placeholder="16 oz lid, hotel pan, KE-BHC99">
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
          <p className="items-count" role="status" data-none={answer && !some(answer) ? "" : undefined}>
            {open ? "A few of each kind. Open one to see all of it." : waiting ? (failed ? "The search didn't load. Your words are still here." : "Looking…") : answer ? heading(answer, where) : `${shown.length} items in ${inside(group!.name)}`}
          </p>
          {waiting && failed && (
            <div className="items-none">
              <button type="button" className="button" onClick={() => ask({ name: "", title: "Ask a question", rows: [], question: query, suggest: PLAIN, typed: true })}>
                Ask a question
              </button>
              <button type="button" className="items-held" onClick={again}>
                Try the search again
              </button>
            </div>
          )}
          {answer && (
            <div className="items-none">
              {answer.also && (
                <p>
                  Also in your question: <b>{answer.also.join(", ")}</b>
                </p>
              )}
              {some(answer) && answer.head && <p>{answer.head}</p>}
              {answer.say && <p>{answer.say}</p>}
              {whole && (
                <button type="button" className="button" onClick={() => ask(find!.askAnyway(answer))}>
                  {some(answer) ? "Ask about this search" : "Ask a question"}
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
            <section className="items-group">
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
              <Results answer={part.answer} line={part.title} />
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
