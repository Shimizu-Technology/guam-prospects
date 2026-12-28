import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { GroupArt, Steel } from "../art";
import { useAsk } from "../ask";
import { CONTACT, GROUPS, ITEMS, recordOf, searchPlace, searchText, SLUG, SOURCE, tel, type Group, type GroupId, type Item } from "../data";
import { type Heard, type State } from "../find";
import { place } from "../layout";
import { Page } from "../parts";
import { SearchBox } from "../SearchBox";
import { useReader } from "../useReader";

/** How many of each group a phone shows before "Show all". A wide screen shows every row. */
const FIRST = 6;

/** Groups opened on a phone, kept so Back brings back the same page. */
const opened = new Set<GroupId>();

/** Fresh, frozen or canned, when that was part of the search and the row doesn't already say it. */
const stateOf = (it: Item, typed: string): State | undefined =>
  it.state && /\b(?:fresh|frozen|canned|tinned|raw)\b/i.test(typed) && !new RegExp(it.state === "canned" ? "can" : it.state, "i").test(`${it.name} ${recordOf(it)}`) ? it.state : undefined;

/** `typed` is the search that found them. It goes in the message, as it is, with the row they pick. `closest` rows are only near it, and the message says so. */
function Rows({ items, short = false, typed = "", closest = false, canSize = false }: { items: Item[]; short?: boolean; typed?: string; closest?: boolean; canSize?: boolean }) {
  const ask = useAsk();
  return (
    <ul className={short ? "rows is-short" : "rows"}>
      {items.map((it) => {
        const state = stateOf(it, typed);
        const record = [recordOf(it, typed), state && state[0]!.toUpperCase() + state.slice(1)].filter(Boolean).join(" · ");
        return (
          <li key={it.id}>
            <button type="button" onClick={() => ask({ item: it, typed, closest, canSize: canSize && isBigCan(it) })}>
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

const isBigCan = (it: Item) => /10 lb\. size can/.test(it.pack ?? "");

/** Said once: under the search box for the whole list, or under the rows a search found. */
function NoSize({ items }: { items: Item[] }) {
  if (items.every((it) => it.pack)) return null;
  return <p className="no-size">{items.length === 1 ? "Ask for the pack size." : "Where no size shows, ask. Some records were unclear."}</p>;
}

function GroupRows({ group, whole, from = ITEMS, typed }: { group: Group; whole: boolean; from?: Item[]; typed?: string }) {
  const [open, setOpen] = useState(() => opened.has(group.id));
  const box = useRef<HTMLDivElement>(null);
  const all = from.filter((it) => it.group === group.id);
  const short = !whole && !open && all.length > FIRST;
  const show = () => {
    opened.add(group.id);
    setOpen(true);
    // Carry on from the first new row.
    requestAnimationFrame(() => box.current?.querySelectorAll<HTMLElement>(".rows button")[FIRST]?.focus({ preventScroll: true }));
  };
  return (
    <div ref={box} className={all.length > 10 ? undefined : "is-few"}>
      <Rows items={all} short={short} typed={typed} />
      {short && (
        <button type="button" className="text-link show-all" onClick={show}>
          Show all {all.length} {group.noun}
        </button>
      )}
    </div>
  );
}

const has = (typed: string, words: string) => new RegExp(`\\b(?:${words})\\b`, "i").test(typed);

const SEAFOOD_LINE = "Seafood from Asia is one of Pacific Produce’s main lines.";

/** What the company already publishes about a question that isn't about a food. */
function published(typed: string): ReactNode {
  if (has(typed, "containers?|shipments?")) return "Containers arrive regularly from around the world.";
  if (has(typed, "origins?|country|countries|(?:come|comes|coming|sourced|raised|grown|made) (?:from|in)|imported")) return "Beef, chicken and pork from the United States, seafood from Asia, canned goods from both.";
  if (has(typed, "where|address|located|location|directions|warehouse|pick ?up|visit")) return `${CONTACT.street}, ${CONTACT.town}.`;
  if (has(typed, "e-?mail|fax|phone|telephone|contact")) return `Call ${CONTACT.phone} or ${CONTACT.phone2}, fax ${CONTACT.fax}, or email ${CONTACT.email}.`;
  if (has(typed, "pric(?:e|es|ed|ing)|costs?|quotes?|how much|stock|wholesale")) return "The list has no prices or stock. Say which food, and how much of it.";
  return "The list only covers foods and pack sizes.";
}

const NOTHING = "Not on this list. Ask Pacific Produce.";
const REQUEST = "We couldn’t match the whole request. You can still ask about it.";
const CAN_SIZE = "The records say “10 lb. size can.” Ask Pacific Produce to confirm the can size.";
/** What the company publishes about each line of food, for a search that names a place. */
const FROM = {
  seafood: SEAFOOD_LINE,
  canned: "Canned goods from Asia and the United States are one of Pacific Produce’s main lines.",
  meat: "Beef, chicken and pork from the United States are among Pacific Produce’s main lines.",
  all: "Pacific Produce’s main lines: beef, chicken and pork from the United States, seafood from Asia, and canned goods from both.",
  any: "This list doesn’t show where a food comes from. Ask Pacific Produce.",
};
const UNSURE = "We may have read that wrong, so we haven’t guessed.";
const AS_TYPED = "Your question goes as you typed it.";
const BRAND = "Ask Pacific Produce to confirm the brand.";

const inWords = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(""));

/** "Eggs" and "eggs, milk" are them. "Ahi" and "asparagus" are it. */
const them = (names: string[]) => (names.length > 1 || /(?:[^siu]|ie|oe)s$/i.test(names[0]?.trim() ?? "") ? "them" : "it");
const notListed = (names: string[]) => `Not on this list: ${names.join(", ")}. Ask Pacific Produce about ${them(names)}.`;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Pork" in the middle of a sentence is "pork". Portuguese sausage and Pullman ham keep their capitals. */
const inSentence = (name: string) => name.toLowerCase().replace(/^p(?=ullman|ortuguese)/, "P");

/** "Vegetable oil, 5 gallon" says its size. "Fruit snacks, assorted" needs it added. */
const sized = (it: Item) => `${it.name.toLowerCase()}${it.pack && !/\d/.test(it.name) ? ` (${it.pack.replace(/\.$/, "")})` : ""}`;

/** The row prints two versions, and they only want one. */
const twoWays = (either: string, brand = false) => `The records say “${either}.” Ask Pacific Produce to confirm the version${brand ? " and the brand" : ""}.`;

/** What came after a no, when it could be either. */
const whichWay = (what: string) => `Do you want ${what}, or no ${what}?`;

/** Asked once. Either answer goes into the search box in their words, so they can see what's being looked for. */
function Choose({ choose, said = true, onPick }: { choose: Heard<Item>["choose"]; said?: boolean; onPick: (text: string) => void }) {
  if (!choose) return null;
  return (
    <div className="choose">
      {said && <p className="also">{whichWay(choose.what)}</p>}
      <button type="button" className="text-link" onClick={() => onPick(choose.yes)}>
        Yes, {choose.what}
      </button>
      <button type="button" className="text-link" onClick={() => onPick(choose.no)}>
        No {choose.what.replace(/ (?:and|&) /gi, " or ")}
      </button>
    </div>
  );
}

/** Every food in the order that has no row here, in their own words, so none is dropped in silence. */
function alsoAsked({ unlisted = [], asked = [], held = [], lost = [], unsaid = [], bySize = [], placed = [], without = [], ways = [], mixed, leftOut = [], either, eitherBrand, seafood }: Heard<Item>): string[] {
  return [
    unlisted.length > 0 && notListed(unlisted),
    placed.length > 0 && `This list doesn’t show where a food comes from, so ask about ${inWords(placed)}.`,
    asked.length > 0 && `${capital(inWords(asked))}: ask what’s in ${them(asked)}.`,
    lost.length > 0 && `You also asked for ${inWords(lost)}. Ask Pacific Produce about ${them(lost)}.`,
    unsaid.length > 0 && `The records don’t say “${unsaid.join("” or “")}” either way. Ask Pacific Produce about that.`,
    leftOut.length > 0 && `We left out ${inWords(leftOut.map(inSentence))}.`,
    // The one thing they turned down that the page does name: which size it took "the big one" to be.
    bySize.length > 0 && `Left out: ${inWords(bySize.map((it) => sized(it)))}.`,
    held.length > 0 && `Left off to be safe: ${inWords([...new Set(held.map((it) => inSentence(it.name.replace(/, .*$/, ""))))])}.`,
    // Only when it's so: nothing left on the page is called that, and one of the rows could have it inside.
    without.length > 0 && `We left out ${inWords(without)}.${mixed ? " Ask Pacific Produce what’s in the rest." : ""}`,
    ways.length > 0 && `Left out: ${inWords(ways)}.`,
    either && twoWays(either, eitherBrand),
    seafood && SEAFOOD_LINE,
  ].filter((line): line is string => Boolean(line));
}

/** The heading over a search with no rows. It's also what a screen reader hears. Only an allergy, a diet or an ingredient is something nobody can tell from here. */
const missed = ({ kind, diet, brand, origin, unlisted, only, either, eitherBrand, choose }: Heard<Item>) =>
  choose && kind === "need" ? whichWay(choose.what) : either ? twoWays(either, eitherBrand) : only ? `The records only list ${only.listed}. Ask Pacific Produce about ${only.ask}.` : kind === "need" ? (diet ? "We can’t tell from here. Ask Pacific Produce." : REQUEST) : kind === "question" ? "That’s one for Pacific Produce." : origin ? FROM[origin] : brand ? BRAND : unlisted?.length ? notListed(unlisted) : NOTHING;

/** Shown when a search has no rows. None of these say what a food is or isn't. `onShow` is only there when part of what they typed reads plainly on its own. */
function Miss({ heard, typed, call, onAsk, onShow, onPick }: { heard: Heard<Item>; typed: string; call: ReactNode; onAsk: () => void; onShow?: () => void; onPick: (text: string) => void }) {
  const { kind } = heard;
  const unsure = kind === "foods";
  return (
    <div className="none">
      <h2>{unsure ? UNSURE : missed(heard)}</h2>
      <Choose choose={heard.choose} said={kind !== "need"} onPick={onPick} />
      {kind === "question" && <p>{published(typed)}</p>}
      {kind === "none" && (
        <p>
          {heard.brand ? "" : heard.origin ? (heard.origin === "any" ? "" : "This list doesn’t show where a food comes from.") : heard.seafood ? SEAFOOD_LINE : `These ${ITEMS.length} foods are only examples.`} {AS_TYPED}
        </p>
      )}
      {unsure && <p>{AS_TYPED}</p>}
      <div className="none-ask">
        <button type="button" className="button" onClick={onAsk}>
          {kind === "question" ? "Ask Pacific Produce" : "Ask about this"}
        </button>
        {call}
        {onShow && (
          <button type="button" className="text-link" onClick={onShow}>
            Show what we matched
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * The search box and the picked group are kept here, so fast typing never waits on the page. The address
 * follows a moment later, which is what brings the same results back on Back or a reload.
 */
function useSearch() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const how = useNavigationType();
  const inAddress = { text: searchText(params, location.state), group: params.get("group") };
  const [now, setNow] = useState(inAddress);
  const [seen, setSeen] = useState(location.key);
  const timer = useRef(0);
  /** Still typing, so nothing is said to be missing yet. It ends with a pause or Enter. */
  const [typing, setTyping] = useState(false);
  const pause = useRef(0);
  /** What the address was last told. The page can be a step behind it, and Clear right after typing must not trust the page. */
  const told = useRef<string | null>(null);

  // Take the address's word for it only when the visitor went somewhere, not when it's our own change catching up.
  if (seen !== location.key) {
    setSeen(location.key);
    if (how === "POP" || !(location.state as { typed?: boolean } | null)?.typed) {
      setNow(inAddress);
      setTyping(false);
    }
  }

  const save = ({ text, group }: typeof now, replace: boolean) => {
    window.clearTimeout(timer.current);
    const { search, state } = searchPlace(text, group);
    const now = `${search}\n${state.text ?? ""}`;
    const before = told.current ?? `${params.toString()}\n${(location.state as { text?: string } | null)?.text ?? ""}`;
    if (now === before) return;
    told.current = now;
    // A search that starts from a picked group is a step of its own, so Back returns to the group. After that, typing stays on the same step.
    const starts = text.trim() !== "" && /^group=[^&\n]*\n$/.test(before);
    setParams(new URLSearchParams(search), { replace: replace && !starts, preventScrollReset: true, state });
  };
  useEffect(() => {
    told.current = null;
  }, [location.key]);
  const latest = useRef(save);
  useEffect(() => {
    latest.current = save;
  });
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(pause.current);
    },
    [],
  );
  const stop = () => {
    window.clearTimeout(pause.current);
    setTyping(false);
  };

  return {
    ...now,
    typing,
    stop,
    type: (text: string) => {
      const next = { ...now, text };
      setNow(next);
      setTyping(true);
      window.clearTimeout(pause.current);
      pause.current = window.setTimeout(() => setTyping(false), 800);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => latest.current(next, true), 300);
    },
    settle: () => save(now, true),
    go: (text: string, group: string | null) => {
      setNow({ text, group });
      stop();
      save({ text, group }, false);
    },
  };
}

export default function List() {
  const search = useSearch();
  const ask = useAsk();
  const typed = search.text.trim();
  const picked = GROUPS.find((g) => g.id === search.group);
  // The rows change with the words, so nobody can tap one the box no longer asks for.
  // Only a long order takes a moment to read. The box doesn't wait for it, and the old rows are hidden until it's read.
  const later = useDeferredValue(search.text);
  const reading = search.text.length > 200 ? later : search.text;
  const old = reading !== search.text;
  const reader = useReader(Boolean(typed));
  const heard = useMemo<Heard<Item>>(() => {
    if (!reading.trim()) return { kind: "list", matches: ITEMS, near: [] };
    // Until it can be read, and if it never can, nobody guesses at it. Asking works either way.
    return typeof reader === "function" ? reader(reading, search.typing) : { kind: "need", matches: [], near: [] };
  }, [reading, reader, search.typing]);

  /** When a sentence might mean "no", its rows wait until they ask for them. The next search closes them again. */
  const [shown, setShown] = useState<string | null>(null);
  const waits = Boolean(heard.unsure?.length) && shown !== reading;
  // While they type, a search without rows only says it's being read. What it couldn't find waits until they stop.
  const loading = Boolean(typed) && (reader === null || !reading.trim() || (search.typing && (waits || heard.kind !== "foods" || heard.matches.length + heard.near.length === 0)));
  const searching = loading || heard.kind !== "list";

  const pick = (id: GroupId | null) => {
    search.go(search.text, id);
    // Land on the first row, not halfway down the list that was just replaced.
    const results = document.getElementById("results");
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  };

  const finder = useRef<HTMLDivElement>(null);
  /** Clears the words first, then the group. */
  const box = useRef<HTMLTextAreaElement>(null);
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
    if (!searching || !results) return;
    // With a phone's keyboard up there's half a screen, so the box goes to the top and what it found comes right under it.
    const typing = document.activeElement === box.current && window.matchMedia("(max-width: 759px)").matches;
    const top = results.getBoundingClientRect().top;
    if (typing && Math.abs(top - finder.current!.offsetHeight) > 1) window.scrollBy({ top: top - finder.current!.offsetHeight, behavior: "instant" });
    else if (top < 0) results.scrollIntoView();
  }, [searching, typed, heard]);

  // The strip stays on screen, and everything that stops under it needs its real height.
  useLayoutEffect(() => {
    const strip = finder.current!;
    const page = strip.closest<HTMLElement>("[data-site]")!;
    const measure = () => page.style.setProperty("--finder", `${strip.getBoundingClientRect().height}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(strip);
    return () => watch.disconnect();
  }, []);

  // A group's picture and name stop under the search while its rows go by. When its rows run out they leave together, before the strip can cut into either.
  useEffect(() => {
    if (searching) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      const edge = finder.current!.getBoundingClientRect().bottom;
      for (const head of document.querySelectorAll<HTMLElement>(".group-name")) head.toggleAttribute("data-gone", head.getBoundingClientRect().top < edge - 0.75);
    };
    const later = () => {
      frame ||= requestAnimationFrame(look);
    };
    look();
    window.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
    };
  }, [searching, picked]);

  const here = (items: Item[]) => (picked ? items.filter((it) => it.group === picked.id) : items);
  const matches = here(heard.matches);
  const elsewhere = heard.matches.filter((it) => !matches.includes(it));
  // Close ones stand on their own, so they come from the whole list when there's nothing else.
  const all = heard.matches.length === 0;
  const near = all ? heard.near : here(heard.near);
  /** The rows don't say everything they typed, or no one row is all of it, so asking comes first. */
  const askFirst = Boolean(heard.leftover || heard.several);
  const empty = searching && (loading || waits || heard.kind !== "foods");
  const total = heard.matches.length;
  const closest = total === 0 || !heard.exact?.length;
  // The rows don't say whose they are, so a brand is always a question.
  const asClose = closest || Boolean(heard.brand);
  const canSize = Boolean(heard.canSize);
  const brand = Boolean(heard.brand) && !search.typing;
  const lines = alsoAsked(search.typing ? { ...heard, unlisted: [], lost: [], unsaid: [], placed: [] } : heard);
  // Nothing they typed has a row, and one or two of these are close to it.
  const onlyNear = all && !search.typing && Boolean(heard.unlisted?.length);
  const found = onlyNear ? lines.shift()! : search.typing && total === 0 ? "Reading what you typed." : asClose && !search.typing ? (total + near.length === 1 ? "This comes closest." : "These come closest.") : `${total} ${total === 1 ? "item" : "items"}`;
  const also = lines.join(" ");
  const shownRows = searching && !empty ? [...matches, ...elsewhere, ...near] : [];
  const byGroup = !empty && Boolean(heard.byGroup) && !picked;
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
        <p>{SOURCE} The records don’t cover allergies or special diets, so ask about those too.</p>
      </div>

      {/* The search stays with the list and stops where it ends, above the footer. */}
      <div className="list-body">
        <div className="finder" ref={finder}>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              search.stop();
              search.settle();
            }}
          >
            <label htmlFor="list-search" className="sr-only">
              Search the food list
            </label>
            <SearchBox ref={box} id="list-search" value={search.text} onChange={search.type} onBlur={search.settle} placeholder={picked ? `Search ${picked.short.toLowerCase()}` : "Search all foods"} />
            {(search.text || picked) && (
              <button type="button" className="clear" onClick={clear}>
                {search.text ? "Clear" : "Show all"}
              </button>
            )}
          </form>
        </div>

        <div className="counter list-tray">
          <Steel phone="listPhone" desktop="listDesktop" className="picker" sizes="100vw" priority turns="strip">
            {GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                className="pick"
                style={place(["listPhone", g.id], ["listDesktop", g.id])}
                aria-pressed={picked?.id === g.id}
                onClick={() => pick(picked?.id === g.id ? null : g.id)}
              >
                {g.id === "protein" ? (
                  <span>
                    Meat<span className="wide"> and</span>
                    <span className="narrow">,</span> fish
                  </span>
                ) : (
                  g.short
                )}
              </button>
            ))}
          </Steel>
          {/* Under the tray, so it can come and go without moving a compartment from under a second tap. */}
          {!searching && <NoSize items={picked ? ITEMS.filter((it) => it.group === picked.id) : ITEMS} />}
        </div>

        <div
          className="results"
          id="results"
          data-old={old || undefined}
          onClickCapture={(e) => {
            // A row that was found for other words can't be asked about.
            if (box.current && box.current.value !== reading && (e.target as HTMLElement).closest(".rows")) e.stopPropagation();
          }}
        >
          <p className="sr-only" role="status">
            {!searching
              ? picked
                ? `${ITEMS.filter((it) => it.group === picked.id).length} foods`
                : ""
              : empty
                ? loading
                  ? ""
                  : waits
                  ? UNSURE
                  : missed(heard)
                : [found, also, heard.choose && !search.typing && whichWay(heard.choose.what), canSize && CAN_SIZE, brand && BRAND].filter(Boolean).join(" ")}
          </p>
          {searching ? (
            <>
              {loading && (
                <div className={reader === null ? "none is-loading" : "none"}>
                  <h2>Reading what you typed.</h2>
                  <div className="none-ask">
                    <button type="button" className="button" onClick={askTyped}>
                      Ask about this
                    </button>
                    {call}
                  </div>
                </div>
              )}
              {empty && !loading && <Miss onPick={(text) => search.go(text, search.group)} heard={heard} typed={typed} call={call} onAsk={askTyped} onShow={waits && total + heard.near.length > 0 ? () => setShown(reading) : undefined} />}
              {!empty && <h2 className={onlyNear ? "found is-said" : "found"}>{found}</h2>}
              {!empty &&
                lines.map((line) => (
                  <p key={line} className="also">
                    {line}
                  </p>
                ))}
              {!empty && !search.typing && <Choose choose={heard.choose} onPick={(text) => search.go(text, search.group)} />}
              {!empty && askFirst && (
                <div className="none-ask ask-first">
                  <button type="button" className="button" onClick={askTyped}>
                    {typed.split(/\s+/).length > 2 ? "Ask about this whole request" : "Ask Pacific Produce"}
                  </button>
                  {(heard.leftover || closest) && <p className="as-typed">{AS_TYPED}</p>}
                  {call}
                </div>
              )}
              {!empty && matches.length > 0 && picked && <h3>In {picked.short.toLowerCase()}</h3>}
              {/* "Everything but onions" is most of the list, so it comes in the list's own groups. */}
              {byGroup &&
                GROUPS.filter((g) => matches.some((it) => it.group === g.id)).map((g) => (
                  <section key={g.id} className="found-group" aria-labelledby={`found-${g.id}`}>
                    <h3 id={`found-${g.id}`}>{g.name}</h3>
                    <GroupRows group={g} whole={false} from={matches} typed={typed} />
                  </section>
                ))}
              {!empty && matches.length > 0 && !byGroup && <Rows items={matches} typed={typed} closest={asClose} />}
              {!empty && elsewhere.length > 0 && picked && (
                <section aria-labelledby="elsewhere">
                  <h3 id="elsewhere">{matches.length > 0 ? "Elsewhere on the list" : "Found elsewhere on the list"}</h3>
                  <Rows items={elsewhere} typed={typed} closest={asClose} />
                </section>
              )}
              {!empty && near.length > 0 && all && !onlyNear && canSize && <p className="also">{CAN_SIZE}</p>}
              {!empty && near.length > 0 && all && !onlyNear && <Rows items={near} typed={typed} closest canSize={canSize} />}
              {!empty && near.length > 0 && (!all || onlyNear) && (
                <section aria-labelledby="near">
                  <h3 id="near">Not the same, but close</h3>
                  {canSize && <p className="also">{CAN_SIZE}</p>}
                  <Rows items={near} typed={typed} closest canSize={canSize} />
                </section>
              )}
              {!empty && <NoSize items={shownRows} />}
              {!empty && brand && <p className="also">{BRAND}</p>}
              {!empty && !askFirst && (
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
                <div className="group-head group-name">
                  <GroupArt group={g} sizes="(min-width: 1000px) 260px, 104px" />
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
      </div>
    </Page>
  );
}
