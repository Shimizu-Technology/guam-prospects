import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { CONTACT, GROUPS, hear, ITEMS, recordOf, SLUG, SOURCE, tel, type Group, type GroupId, type Item } from "../data";
import { type Heard, type State } from "../find";
import { place } from "../layout";
import { Page } from "../parts";

/** How many of each group a phone shows before "Show all". A wide screen shows every row. */
const FIRST = 6;

/** Groups opened on a phone, kept so Back brings back the same page. */
const opened = new Set<GroupId>();

/** Fresh, frozen or canned, when that was part of the search and the row doesn't already say it. */
const stateOf = (it: Item, typed: string): State | undefined =>
  it.state && /\b(?:fresh|frozen|canned|tinned|raw)\b/i.test(typed) && !new RegExp(it.state === "canned" ? "can" : it.state, "i").test(`${it.name} ${recordOf(it)}`) ? it.state : undefined;

/** `typed` is the search that found them. It goes in the message with the row they pick. */
function Rows({ items, short = false, typed = "" }: { items: Item[]; short?: boolean; typed?: string }) {
  const ask = useAsk();
  return (
    <ul className={short ? "rows is-short" : "rows"}>
      {items.map((it) => {
        const state = stateOf(it, typed);
        const record = [recordOf(it), state && state[0]!.toUpperCase() + state.slice(1)].filter(Boolean).join(" · ");
        return (
          <li key={it.id}>
            <button type="button" onClick={() => ask({ item: it, typed })}>
              <span className="row-name">
                {it.name}
                {record && <span className="row-pack">{record}</span>}
              </span>
              <span className="row-ask" aria-hidden="true">
                Ask
              </span>
            </button>
          </li>
        );
      })}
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

const has = (typed: string, words: string) => new RegExp(`\\b(?:${words})\\b`, "i").test(typed);

/** What the company already publishes about a question that isn't about a food. */
function published(typed: string): ReactNode {
  if (has(typed, "containers?|shipments?")) return "Containers arrive regularly from around the world.";
  if (has(typed, "origins?|country|countries|(?:come|comes|coming|sourced|raised|grown|made) (?:from|in)|imported")) return "Beef, chicken and pork from the United States, seafood from Asia, canned goods from both.";
  if (has(typed, "where|address|located|location|directions|warehouse|pick ?up|visit")) return `${CONTACT.street}, ${CONTACT.town}.`;
  if (has(typed, "e-?mail|fax|phone|telephone|contact")) return `Call ${CONTACT.phone} or ${CONTACT.phone2}, fax ${CONTACT.fax}, or email ${CONTACT.email}.`;
  if (has(typed, "pric(?:e|es|ed|ing)|costs?|quotes?|how much|stock|wholesale")) return "The list has no prices or stock. Say which food, and how much of it.";
  return "The list only covers foods and pack sizes.";
}

/** Shown when a search has no rows. None of these say what a food is or isn't. */
function Miss({ kind, typed, call, onAsk }: { kind: Heard<Item>["kind"]; typed: string; call: ReactNode; onAsk: () => void }) {
  return (
    <div className="none">
      <h2>{kind === "need" ? "The records don’t say. Ask Pacific Produce." : kind === "question" ? "That’s one for Pacific Produce." : "We couldn’t match that wording."}</h2>
      {kind === "question" && <p>{published(typed)}</p>}
      {kind === "none" && <p>Try a food or a pack size, like romaine or 50 lb. rice. These {ITEMS.length} are only examples, so you can also ask.</p>}
      <div className="none-ask">
        <button type="button" className="button" onClick={onAsk}>
          {kind === "need" ? "Ask about this" : "Ask Pacific Produce"}
        </button>
        {call}
      </div>
    </div>
  );
}

/** Their search, said back. A long one is only counted. */
const forTyped = (typed: string) => (typed.length > 44 ? "" : ` for “${typed}”`);
const inWords = (words: string[]) => words.map((w) => `“${w}”`).join(" or ");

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

  /** Clears the words first, then the group. */
  const box = useRef<HTMLInputElement>(null);
  const clear = () => {
    if (search.text) {
      search.go("", search.group);
      box.current?.focus({ preventScroll: true });
    } else {
      document.querySelector<HTMLElement>(".picker .pick[aria-pressed=true]")?.focus({ preventScroll: true });
      pick(null);
    }
  };

  // A search from further down the page starts at its first result.
  useEffect(() => {
    const results = document.getElementById("results");
    if (searching && results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  }, [searching, typed]);

  // The strip stays on screen, and everything that stops under it needs its real height.
  const finder = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const strip = finder.current!;
    const page = strip.closest<HTMLElement>("[data-site]")!;
    const measure = () => page.style.setProperty("--finder", `${strip.offsetHeight}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(strip);
    return () => watch.disconnect();
  }, []);

  const here = (items: Item[]) => (picked ? items.filter((it) => it.group === picked.id) : items);
  const matches = here(heard.matches);
  const elsewhere = heard.matches.filter((it) => !matches.includes(it));
  // Close ones stand on their own, so they come from the whole list when nothing matches.
  const all = heard.matches.length === 0;
  const near = all ? heard.near : here(heard.near);
  /** Something they typed isn't here, so the heading doesn't call these matches. */
  const closest = all || Boolean(heard.missing?.length);
  const empty = searching && heard.kind !== "foods";
  const total = heard.matches.length;
  const count = `${total} ${total === 1 ? "match" : "matches"}${forTyped(typed)}`;
  const shownRows = searching ? [...matches, ...elsewhere, ...near] : [];
  const askTyped = () => ask({ typed });
  const call = (
    <a href={tel(CONTACT.phone)} className="text-link">
      {CONTACT.phone}
    </a>
  );

  return (
    <Page name="list" title="Food list" className={searching ? "is-searching" : undefined}>
      <div className="counter list-top">
        <h1>What can go on your tray</h1>
        <p>{SOURCE}</p>
      </div>

      <div className="finder" ref={finder}>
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
            ref={box}
            id="list-search"
            type="search"
            value={search.text}
            onChange={(e) => search.type(e.target.value)}
            onBlur={search.settle}
            placeholder={picked ? `Search ${picked.short.toLowerCase()}` : "Search all foods"}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={500}
          />
          {(search.text || picked) && (
            <button type="button" className="clear" onClick={clear}>
              {search.text ? "Clear" : "Show all"}
            </button>
          )}
        </form>
        <p className="finder-source">{ITEMS.length} examples from public supply records</p>
      </div>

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
            : empty
              ? "No match."
              : closest
                ? `Closest matches${forTyped(typed)}`
                : count}
        </p>
        {searching ? (
          <>
            {empty && <Miss kind={heard.kind} typed={typed} call={call} onAsk={askTyped} />}
            {!empty && <h2 className="found">{closest ? `Closest matches${forTyped(typed)}` : count}</h2>}
            {matches.length > 0 && picked && <h3>In {picked.short.toLowerCase()}</h3>}
            {matches.length > 0 && <Rows items={matches} typed={typed} />}
            {elsewhere.length > 0 && picked && (
              <section aria-labelledby="elsewhere">
                <h3 id="elsewhere">{matches.length > 0 ? "Elsewhere on the list" : `Not in ${picked.short.toLowerCase()}. Found elsewhere on the list:`}</h3>
                <Rows items={elsewhere} typed={typed} />
              </section>
            )}
            {heard.missing && heard.missing.length > 0 && <p className="missing">We couldn’t match {inWords(heard.missing)}. Ask about {heard.missing.length === 1 ? "it" : "them"} too.</p>}
            {near.length > 0 && all && <Rows items={near} typed={typed} />}
            {near.length > 0 && !all && (
              <section aria-labelledby="near">
                <h3 id="near">Not the same, but close</h3>
                <Rows items={near} typed={typed} />
              </section>
            )}
            <NoSize items={shownRows} />
            {!empty && (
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
