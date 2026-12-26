import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { CONTACT, GROUPS, ITEMS, SLUG, SOURCE, tel, type Group, type GroupId, type Item } from "../data";
import { makeFinder, type Heard } from "../find";
import { place } from "../layout";
import { Page } from "../parts";

const { hear, adds } = makeFinder(ITEMS);

/** How many of each group a phone shows before "Show all". A wide screen shows every row. */
const FIRST = 6;

/** Groups opened on a phone, kept so Back brings back the same page. */
const opened = new Set<GroupId>();

interface RowsProps {
  items: Item[];
  short?: boolean;
  /** The search that found them, so the message can carry it. */
  typed?: string;
  /** Their question, when they typed a whole one. The message carries it as it is. */
  question?: string;
  close?: boolean;
  /** Lines where the size typed only falls inside the published range. */
  confirm?: Item[];
}

function Rows({ items, short = false, typed = "", question, close = false, confirm = [] }: RowsProps) {
  const ask = useAsk();
  const open = (it: Item) => {
    const fit = close ? ("close" as const) : confirm.includes(it) ? ("size" as const) : undefined;
    ask({ id: it.id, name: it.name, pack: it.pack, fit, question, searched: typed && !question && (fit || adds(typed, it)) ? typed : undefined });
  };
  return (
    <ul className={short ? "rows is-short" : "rows"}>
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" onClick={() => open(it)}>
            <span className="row-name">
              {it.name}
              {it.pack && <span className="row-pack">{it.pack}</span>}
              {confirm.includes(it) && <span className="row-pack">Ask which sizes they can get.</span>}
            </span>
            <span className="row-ask" aria-hidden="true">
              Ask
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Said once for a whole set of rows, not on every line. */
function NoSize({ items }: { items: Item[] }) {
  if (items.every((it) => it.pack)) return null;
  return <p className="no-size">{items.some((it) => it.pack) ? "Where no size shows, ask for case sizes." : "Ask for case sizes."}</p>;
}

function GroupRows({ group, whole }: { group: Group; whole: boolean }) {
  const [open, setOpen] = useState(() => opened.has(group.id));
  const box = useRef<HTMLDivElement>(null);
  const all = ITEMS.filter((it) => it.group === group.id);
  const short = !whole && !open && all.length > FIRST;
  const show = () => {
    opened.add(group.id);
    setOpen(true);
    // Carry on from the first new row.
    requestAnimationFrame(() => box.current?.querySelectorAll<HTMLElement>(".rows button")[FIRST]?.focus({ preventScroll: true }));
  };
  return (
    <div ref={box}>
      <NoSize items={all} />
      <Rows items={all} short={short} />
      {short && (
        <button type="button" className="text-link show-all" onClick={show}>
          Show all {all.length} {group.noun}
        </button>
      )}
    </div>
  );
}

function GroupArt({ group }: { group: Group }) {
  const can = group.id === "canned";
  return <Art desktop={can ? `can-${group.art}` : `desktop-${group.art}`} sizes="(min-width: 1000px) 24vw, 30vw" className={can ? "group-art is-can" : "group-art"} />;
}

/** "4 x 10 lb." with no food beside it. */
const onlySize = (text: string) => /\d/.test(text) && !/\p{L}{4,}/u.test(text);

/** The heading and the first lines over a search that isn't a plain match. The words typed are never a heading. */
function Miss({ heard, call, onAsk }: { heard: Heard<Item>; call: ReactNode; onAsk: () => void }) {
  const some = heard.near.length + heard.flavor.length + (heard.also?.length ?? 0) > 0;
  const size = onlySize(heard.food);
  let title = "Not on this sample.";
  let text: ReactNode = `“${heard.food}” isn’t one of these ${ITEMS.length} foods, but Pacific Produce may carry it. Ask, or call with the item and quantity.`;
  let button = "Ask Pacific Produce";
  if (heard.kind === "blank") {
    title = "Type a food or a pack size.";
    text = "Bacon, romaine or 50 lb. rice, for example. You can also type a whole question.";
  } else if (heard.kind === "question") {
    title = "That’s one for Pacific Produce.";
    text = (
      <>
        The list only covers foods and pack sizes. Send your question, or call. Their address and numbers are on the <Link to={`/${SLUG}/contact`}>contact page</Link>.
      </>
    );
    button = "Ask this question";
  } else if (heard.kind === "need") {
    title = "The records don’t say.";
    text = heard.note ?? `They don’t mention which foods are ${heard.need}. Ask Pacific Produce before you order.`;
  } else if (some) {
    title = "No exact match.";
    text = "Pacific Produce may still carry it. Ask, or call with the item and quantity.";
  } else if (size) {
    text = "No example pack here is that size. Pacific Produce may still have it.";
  } else if (!heard.known) {
    title = "We couldn’t match that wording.";
    text = `“${heard.food}” may be on the list under another name. Try another word, or ask.`;
  }
  return (
    <div className="none">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      <div className="none-ask">
        <button type="button" className="button" onClick={onAsk}>
          {button}
        </button>
        {call}
      </div>
    </div>
  );
}

const inQuotes = (words: string[]) => words.map((w) => `“${w}”`).join(" or ");

/**
 * The search box and the picked group are kept here, so fast typing never waits on the page. The address
 * follows a moment later, which is what brings the same results back on Back or a reload.
 */
function useSearch() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const how = useNavigationType();
  const inAddress = { text: params.get("q") ?? "", group: params.get("group") };
  const [now, setNow] = useState(inAddress);
  const [seen, setSeen] = useState(location.key);
  const timer = useRef(0);

  // Take the address's word for it only when the visitor went somewhere, not when it's our own change catching up.
  if (seen !== location.key) {
    setSeen(location.key);
    if (how === "POP" || !(location.state as { typed?: boolean } | null)?.typed) setNow(inAddress);
  }

  const save = ({ text, group }: typeof now, replace: boolean) => {
    window.clearTimeout(timer.current);
    const next = new URLSearchParams();
    if (group) next.set("group", group);
    if (text.trim()) next.set("q", text.trim());
    if (next.toString() !== params.toString()) setParams(next, { replace, preventScrollReset: true, state: { typed: true } });
  };
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return {
    ...now,
    type: (text: string) => {
      const next = { ...now, text };
      setNow(next);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => latest.current(next, true), 300);
    },
    settle: () => save(now, true),
    go: (text: string, group: string | null) => {
      setNow({ text, group });
      save({ text, group }, false);
    },
  };
}

export default function List() {
  const search = useSearch();
  const ask = useAsk();
  const typed = search.text.trim();
  const picked = GROUPS.find((g) => g.id === search.group);
  const heard = useMemo(() => hear(search.text), [search.text]);
  const searching = heard.kind !== "list";

  const pick = (id: GroupId | null) => {
    search.go(search.text, id);
    // Land on the first row, not halfway down the list that was just replaced.
    const results = document.getElementById("results");
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  };

  // A search from further down the page starts at its first result.
  useEffect(() => {
    const source = document.getElementById("source");
    if (searching && source && source.getBoundingClientRect().top < 60) source.scrollIntoView();
  }, [searching, typed]);

  const here = (items: Item[]) => (picked ? items.filter((it) => it.group === picked.id) : items);
  const matches = here(heard.matches);
  const elsewhere = heard.matches.filter((it) => !matches.includes(it));
  // Close ones and flavors stand on their own, so they come from the whole list when nothing matches.
  const all = heard.matches.length === 0;
  const near = all ? heard.near : here(heard.near);
  const flavor = all ? heard.flavor : here(heard.flavor);
  const also = all ? (heard.also ?? []) : here(heard.also ?? []);
  const missed = searching && all;
  const total = heard.matches.length;
  const shownRows = searching ? [...matches, ...elsewhere, ...near, ...flavor, ...also] : [];
  const rows = { typed, question: heard.sentence };
  // "Low-sodium spam": the one line that comes close, and the one thing to ask about it.
  const salty = heard.note && !heard.sentence ? "I need something low in sodium. The record says “lite or 25% less salt.” How much sodium is in it, and what does a case cost?" : undefined;

  const askTyped = () => {
    if (heard.kind !== "foods") return ask({ question: heard.question });
    if (!heard.sentence && onlySize(heard.food)) return ask({ question: `What do you carry in this size: ${heard.food}?` });
    const several = /[,;]|\band\b/.test(heard.food) ? "Can you supply these? What case sizes do they come in, and what does a case cost?" : undefined;
    ask({ name: heard.food, title: "Ask Pacific Produce", question: heard.sentence ?? several });
  };
  const call = (
    <a href={tel(CONTACT.phone)} className="text-link">
      {CONTACT.phone}
    </a>
  );

  return (
    <Page name="list" title="Food list" className={searching ? "is-searching" : undefined}>
      <div className="counter list-top">
        <h1>What can go on your tray</h1>
        <p>Search, or pick a compartment, then ask about the food you need.</p>
      </div>

      <div className="finder">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            search.settle();
          }}
        >
          <label htmlFor="list-search" className="sr-only">
            Search the food list
          </label>
          <input
            id="list-search"
            type="search"
            value={search.text}
            onChange={(e) => search.type(e.target.value)}
            onBlur={search.settle}
            placeholder={picked ? `Search ${picked.short.toLowerCase()}` : "Search all foods"}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={160}
          />
          {(search.text || picked) && (
            <button type="button" className="clear" onClick={() => search.go("", null)}>
              Show all
            </button>
          )}
        </form>
      </div>

      {/* Always here, whatever is typed. */}
      <p className="counter source" id="source">
        {SOURCE}
      </p>

      <div className="counter list-tray">
        <Steel phone="listPhone" desktop="listDesktop" className="picker" sizes="100vw" priority early>
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className="pick"
              style={place(["listPhone", g.id], ["listDesktop", g.id])}
              aria-pressed={picked?.id === g.id}
              onClick={() => pick(picked?.id === g.id ? null : g.id)}
            >
              {g.short}
            </button>
          ))}
        </Steel>
      </div>

      <div className="results" id="results">
        <p className="sr-only" role="status">
          {!searching
            ? picked
              ? `${ITEMS.filter((it) => it.group === picked.id).length} foods`
              : ""
            : !missed
              ? `${total} ${total === 1 ? "food" : "foods"} found`
              : shownRows.length > 0
                ? `No exact match. ${shownRows.length} close.`
                : "No match."}
        </p>
        {searching ? (
          <>
            {missed && !heard.only && <Miss heard={heard} call={call} onAsk={askTyped} />}
            {missed && heard.only && <h2 className="only">Only {heard.only} on this list.</h2>}
            {matches.length > 0 && picked && <h3>In {picked.short.toLowerCase()}</h3>}
            {matches.length > 0 && <Rows items={matches} {...rows} confirm={heard.confirm} />}
            {elsewhere.length > 0 && picked && (
              <section aria-labelledby="elsewhere">
                <h3 id="elsewhere">{matches.length > 0 ? "Elsewhere on the list" : `Not in ${picked.short.toLowerCase()}. Found elsewhere on the list:`}</h3>
                <Rows items={elsewhere} {...rows} confirm={heard.confirm} />
              </section>
            )}
            {heard.missing && heard.missing.length > 0 && <p className="missing">Not on this sample: {heard.missing.join(", ")}. Pacific Produce may still carry {heard.missing.length === 1 ? "it" : "them"}.</p>}
            {near.length > 0 && (
              <section aria-labelledby="near" className={heard.only ? "is-only" : undefined}>
                <h3 id="near" className={heard.only ? "sr-only" : undefined}>
                  {heard.note ? "Related" : "Not the same, but close"}
                </h3>
                {heard.unsaid.length > 0 && <p className="unsaid">The list doesn’t say {inQuotes(heard.unsaid)} for {near.length === 1 ? "this one" : "these"}. Ask to confirm.</p>}
                <Rows items={near} typed={typed} question={salty ?? heard.sentence} close />
              </section>
            )}
            {flavor.length > 0 && (
              <section aria-labelledby="flavor">
                <h3 id="flavor">Only as a flavor</h3>
                <Rows items={flavor} {...rows} close />
              </section>
            )}
            {also.length > 0 && (
              <section aria-labelledby="also">
                <h3 id="also">Also has that word in its name</h3>
                <Rows items={also} {...rows} close />
              </section>
            )}
            <NoSize items={shownRows} />
            {(!missed || heard.only) && (
              <p className="not-it">
                Something else?{" "}
                <button type="button" className="text-link" onClick={askTyped}>
                  Ask Pacific Produce
                </button>{" "}
                or call {call}
              </p>
            )}
          </>
        ) : (
          GROUPS.filter((g) => !picked || g.id === picked.id).map((g) => (
            <section key={g.id} className="group" aria-labelledby={`group-${g.id}`}>
              <div className="group-head">
                <GroupArt group={g} />
                <h2 id={`group-${g.id}`}>{g.name}</h2>
              </div>
              <GroupRows group={g} whole={Boolean(picked)} />
            </section>
          ))
        )}
        <p className="list-next">
          <Link to={`/${SLUG}/origins`} className="text-link">
            Where it comes from
          </Link>
        </p>
      </div>
    </Page>
  );
}
