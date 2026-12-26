import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { CONTACT, GROUPS, ITEMS, SLUG, tel, type Group, type GroupId, type Item } from "../data";
import { makeFinder } from "../find";
import { place } from "../layout";
import { Page } from "../parts";

const { find: findItems, adds } = makeFinder(ITEMS);

/** How many of each group a phone shows before "Show all". A wide screen shows every row. */
const FIRST = 6;

/** Groups opened on a phone, kept so Back brings back the same page. */
const opened = new Set<GroupId>();

interface RowsProps {
  items: Item[];
  short?: boolean;
  /** The search that found them, so the message can carry it. */
  typed?: string;
  close?: boolean;
  /** Lines where the size typed only falls inside the published range. */
  confirm?: Item[];
}

function Rows({ items, short = false, typed = "", close = false, confirm = [] }: RowsProps) {
  const ask = useAsk();
  const open = (it: Item) => {
    const fit = close ? ("close" as const) : confirm.includes(it) ? ("size" as const) : undefined;
    ask({ ...it, fit, searched: typed && (fit || adds(typed, it)) ? typed : undefined });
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
  const searching = typed !== "";
  const picked = GROUPS.find((g) => g.id === search.group);
  const found = useMemo(() => findItems(search.text), [search.text]);

  const pick = (id: GroupId | null) => {
    search.go(search.text, id);
    // Land on the first row, not halfway down the list that was just replaced.
    const results = document.getElementById("results");
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  };

  const here = (items: Item[]) => (picked ? items.filter((it) => it.group === picked.id) : items);
  const matches = here(found.matches);
  const elsewhere = found.matches.filter((it) => !matches.includes(it));
  // Close ones and flavors stand on their own, so they come from the whole list when nothing matches.
  const near = found.matches.length > 0 ? here(found.near) : found.near;
  const flavor = found.matches.length > 0 ? here(found.flavor) : found.flavor;
  const missed = searching && found.matches.length === 0;
  const total = found.matches.length;
  const shownRows = searching ? [...matches, ...elsewhere, ...near, ...flavor] : [];
  const askTyped = (
    <button type="button" className={missed ? "button" : "text-link"} onClick={() => ask({ name: typed })}>
      Ask about “{typed}”
    </button>
  );
  const call = (
    <a href={tel(CONTACT.phone)} className="text-link">
      {CONTACT.phone}
    </a>
  );

  return (
    <Page name="list" title="Food list" className={searching ? "is-searching" : undefined}>
      <div className="counter list-top">
        <h1>What can go on your tray</h1>
        <p>{ITEMS.length} foods to start from. Search or pick a compartment, then ask about the one you need.</p>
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
            maxLength={80}
          />
          {(search.text || picked) && (
            <button type="button" className="clear" onClick={() => search.go("", null)}>
              Show all
            </button>
          )}
        </form>
      </div>

      <div className="counter list-tray">
        <Steel phone="listPhone" desktop="listDesktop" className="picker" sizes="100vw" priority>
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
        <p className="finder-note">A sample from public supply records, not everything they carry. Confirm pack sizes when you ask.</p>
      </div>

      <div className="results" id="results">
        <p className="sr-only" role="status">
          {missed
            ? near.length + flavor.length > 0
              ? `No exact match. ${near.length + flavor.length} close.`
              : "Not on this list."
            : searching
              ? `${total} ${total === 1 ? "food" : "foods"} found`
              : picked
                ? `${ITEMS.filter((it) => it.group === picked.id).length} foods`
                : ""}
        </p>
        {searching ? (
          <>
            {missed && (
              <div className="none">
                <h2>{near.length + flavor.length > 0 ? `No exact match for “${typed}”.` : `“${typed}” isn’t on this list.`}</h2>
                <p>Pacific Produce may still be able to help. Ask, or call with the item and quantity.</p>
                <div className="none-ask">
                  {askTyped}
                  {call}
                </div>
              </div>
            )}
            {matches.length > 0 && picked && <h3>In {picked.short.toLowerCase()}</h3>}
            {matches.length > 0 && <Rows items={matches} typed={typed} confirm={found.confirm} />}
            {elsewhere.length > 0 && picked && (
              <section aria-labelledby="elsewhere">
                <h3 id="elsewhere">
                  {matches.length > 0 ? "Elsewhere on the list" : `Nothing in ${picked.short.toLowerCase()} matches “${typed}”. Found elsewhere on the list:`}
                </h3>
                <Rows items={elsewhere} typed={typed} confirm={found.confirm} />
              </section>
            )}
            {near.length > 0 && (
              <section aria-labelledby="near">
                <h3 id="near">Not the same, but close</h3>
                {found.unsaid.length > 0 && <p className="unsaid">The list doesn’t say {inQuotes(found.unsaid)} for {near.length === 1 ? "this one" : "these"}. Ask to confirm.</p>}
                <Rows items={near} typed={typed} close />
              </section>
            )}
            {flavor.length > 0 && (
              <section aria-labelledby="flavor">
                <h3 id="flavor">Only as a flavor</h3>
                <Rows items={flavor} typed={typed} close />
              </section>
            )}
            <NoSize items={shownRows} />
            {!missed && (
              <p className="not-it">
                Not it? {askTyped} or call {call}
              </p>
            )}
          </>
        ) : (
          GROUPS.filter((g) => !picked || g.id === picked.id).map((g) => (
            <section key={g.id} className="group" aria-labelledby={`group-${g.id}`}>
              <div className="group-head">
                <GroupArt group={g} />
                <div>
                  <h2 id={`group-${g.id}`}>{g.name}</h2>
                  <NoSize items={ITEMS.filter((it) => it.group === g.id)} />
                </div>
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
