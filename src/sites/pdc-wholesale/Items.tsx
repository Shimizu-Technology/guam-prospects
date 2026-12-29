import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { askItem, askSource } from "./asks";
import { ABOUT_TOTAL, BASE, countRoom, countShelf, fullName, itemsNow, loadItems, NAME, OFFICE, ROOMS, shelfOf, TOTAL, type Item } from "./data";
import type { Found, Line, Why } from "./find";
import type { CutTo } from "./cutting";
import { Count } from "./parts";
import { useAsk, useMenu, useScrolledPast, type Ask } from "./hooks";

/**
 * Reading a search takes a lot of words, so it comes with the catalog and not with the page. The box is there from
 * the start, and what's typed meanwhile is read as soon as both are in.
 */
let finding: typeof import("./find") | undefined;
const loadFinding = async () => (finding ??= await import("./find"));
const NOT_YET: Found = { request: { raw: "", words: "" } as Found["request"], list: [], near: [] };
const findItems = (items: Item[] | null, words: string, midWord = false, answers = "") => (items && finding ? (midWord ? finding.whileTyping(items, words, answers) : finding.findItems(items, words, answers)) : NOT_YET);
/** "Rice and eggs" after a no: whether they want them is kept with the search, so Back has it too. */
const answered = (opened: string[], words: string) => opened.find((id) => id.startsWith("asks:") && id.endsWith(`:${words.trim()}`))?.split(":")[1] ?? "";

/** How long after the last letter before the page says it found nothing. */
const PAUSE = 800;
const FIRST = 8;
/** Rows from each shelf when the whole list opens on a desktop, where the names of the shelves are down the left side. */
const FIRST_OPEN = 4;
/** Rows under each line of an order. The rest is one tap away. */
const FIRST_LINE = 3;
/** Enough to scan on a search. The rest is one tap away. */
const FIRST_FOUND = 40;
/** Shelves the plant or the vegetable line can cut from, and which side of the form that is. */
const CUTTABLE: Record<string, string> = { beef: "", pork: "", poultry: "", vegetables: "?kind=vegetables" };

/** The shelves and long lists they've opened, by place in the history, so Back finds the page as tall as it was. */
const openedAt = new Map<string, string[]>();

/** What a group is, for whoever is reading down the list. */
function headingFor(why: Why, { request }: Pick<Found, "request">): string {
  if (why === "confirm") return "Might be what you mean";
  if (why === "total") return "That’s the whole case, not each one";
  if (why === "size") return "Other sizes, or no size printed";
  if (why === "volume") return "No offer listed at that volume";
  if (why === "diet") return `Our list doesn’t say whether these are ${request.diet}`;
  if (why === "dish") return `What could go into ${finding?.dishIn(request.words) ?? "it"}`;
  return why === "close" ? "Not the same, but close" : "Only in the name or flavor";
}

function ItemRow({ item, showShelf, pick }: { item: Item; showShelf?: boolean; pick: (item: Item) => void }) {
  const name = fullName(item);
  const shelf = shelfOf(item.category);
  const under = [showShelf && shelf?.label, (showShelf || item.category !== "philippine") && item.note].filter(Boolean).join(". ");
  return (
    <li>
      <button
        type="button"
        className="item"
        onClick={() => pick(item)}
      >
        <span className="item-name">
          {item.brand && name !== item.name && <b>{item.brand} </b>}
          {item.name}
        </span>
        <span className="item-pack">{item.pack}</span>
        {under && <span className="item-note">{under}</span>}
        <span className="item-ask">Ask</span>
      </button>
    </li>
  );
}

/** One line of an order, in their words, with what's listed for it. */
function OrderLine({ line, id, all, more, pick }: { line: Line; id: string; all: boolean; more: () => void; pick: (item: Item) => void }) {
  const [group] = line.near;
  const rows = line.list.length > 0 ? line.list : (group?.list ?? []);
  const label = line.list.length === 0 && group ? headingFor(group.why, line) : line.over ? "These come closest" : "";
  return (
    <section className="near order-line" aria-labelledby={id}>
      <h2 id={id}>
        “{line.said}”{label && <small>{label}</small>}
      </h2>
      <ul className="item-list">
        {(all ? rows : rows.slice(0, FIRST_LINE)).map((item) => (
          <ItemRow key={item.id} item={item} showShelf pick={pick} />
        ))}
      </ul>
      {!all && rows.length > FIRST_LINE && (
        <button type="button" className="more" onClick={more}>
          Show all {rows.length}
          <span className="sr"> for {line.said}</span>
        </button>
      )}
      {line.maybe && line.list.length > 0 && group && (
        <>
          <h3>{headingFor(group.why, line)}</h3>
          <ul className="item-list">
            {group.list.map((item) => (
              <ItemRow key={item.id} item={item} showShelf pick={pick} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** PDC's own offer, at the end of every search for a thing. */
function Source({ pick, unsure }: { pick: () => void; unsure?: boolean }) {
  return (
    <p className="source">
      {unsure ? "Your question goes as you typed it." : "Don’t see it? We’ll source it for you."}{" "}
      <button type="button" className="text-link" data-solo="" onClick={pick}>
        Ask the office
      </button>
    </p>
  );
}

const howMany = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;
/** "Red", "red and white", "red, white and green". */
const listed = (words: string[]) => [...new Set(words)].join(", ").replace(/, ([^,]+)$/, " and $1");
const CLOSEST = "These come closest. Your question goes as you typed it.";
const CLOSEST_LINES = "These come closest, line by line. Your question goes as you typed it.";
const UNSURE = "We can’t tell from here. Ask us.";
/** They want what no listing here claims, like "unsweetened". */
const SILENT = "The catalog doesn’t say. Ask us.";
/** The sentence has words we don't know, so it could mean the opposite. Nothing is listed until they ask to see it. */
const DOUBT = "We may have read that wrong, so we haven’t guessed.";

/** "Wings, no thighs, rice and eggs": is the rice wanted, or part of the no? Asked once, and they can change it. */
function Which({ asks, answer }: { asks: NonNullable<Found["asks"]>; answer: (answers: string) => void }) {
  const given = asks.map((one) => one.answer ?? "").join("");
  const next = asks[given.length];
  return (
    <>
      {asks.slice(0, given.length).map(({ said, answer: say }, i) => (
        <p key={said.join()} className="source which-said">
          {say === "y" ? `You want ${listed(said)}.` : `No ${listed(said)}.`}{" "}
          <button type="button" className="text-link" data-solo="" onClick={() => answer(given.slice(0, i))}>
            Change<span className="sr"> that</span>
          </button>
        </p>
      ))}
      {next && (
        <div className="which" role="group" aria-labelledby="which">
          <h2 id="which">
            Do you want {listed(next.said)}, or no {listed(next.said)}?
          </h2>
          <span>
            <button type="button" className="btn" data-line="" onClick={() => answer(`${given}y`)}>
              I want {listed(next.said)}
            </button>
            <button type="button" className="btn" data-line="" onClick={() => answer(`${given}n`)}>
              No {listed(next.said)}
            </button>
          </span>
        </div>
      )}
    </>
  );
}

/** Who does the work, and where it can start. One or two names are said outright, so a tap is their choice. */
function CutLinks({ cut, asked }: { cut: CutTo[]; asked?: boolean }) {
  const who = { meat: "Our meat plant cuts to your spec.", vegetables: "Our vegetable line trims and preps." };
  return (
    <div className={asked ? "say" : "cut-too"}>
      <p>{asked ? [...new Set(cut.map(({ kind }) => who[kind]))].join(" ") : "Need it cut?"}</p>
      <span className="cut-links">
        {cut.map(({ name, to }) => (
          <Link key={to} className={asked ? "btn" : "text-link"} data-dark={asked ? "" : undefined} data-solo={asked ? undefined : ""} to={to}>
            {cut.length > 1 ? name : "Cut to order"}
            {cut.length === 1 && <span className="sr">: {name}</span>}
          </Link>
        ))}
      </span>
    </div>
  );
}

const WIDE = "(min-width: 900px)";
const watchWide = (changed: () => void) => {
  const wide = window.matchMedia(WIDE);
  wide.addEventListener("change", changed);
  return () => wide.removeEventListener("change", changed);
};
/** Wide enough for the shelves to stand beside the list. */
const useWide = () => useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => false);

export function ItemsPage() {
  const wide = useWide();
  const openAsk = useAsk();
  const [params, setParams] = useSearchParams();
  const shelfId = params.get("shelf") ?? "";
  const roomId = params.get("room") ?? "";
  const [text, setText] = useState(params.get("q") ?? "");
  const asking = useDeferredValue(text.trim());
  const [items, setItems] = useState<Item[] | null>(() => (finding ? itemsNow() : null));
  const [failed, setFailed] = useState(false);
  const results = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const finder = useRef<HTMLDivElement>(null);
  const past = useScrolledPast();
  /** While they're in it, the box has a row to itself on a phone. It gives it back a moment after, so nothing moves under a tap. */
  const [inBox, setInBox] = useState(false);
  const leaving = useRef(0);
  const { open: menuOpen, setOpen: setMenu } = useMenu();

  useEffect(() => {
    let live = true;
    Promise.all([loadItems(), loadFinding()]).then(
      ([list]) => live && setItems(list),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  /**
   * The words go in the address, so Back and shared links land on the same list. Typing after
   * picking a room is a step of its own; more typing only updates that step.
   */
  const { key, state } = useLocation();
  const [opened, setOpened] = useState<string[]>(() => openedAt.get(key) ?? []);
  useEffect(() => void openedAt.set(key, opened), [key, opened]);
  const open = (id: string) => setOpened((now) => [...now, id]);
  const back = useNavigationType() === "POP";
  const pending = useRef(0);
  const typing = useRef(false);
  const typed = Boolean((state as { typed?: boolean } | null)?.typed);
  function address(words: string) {
    window.clearTimeout(pending.current);
    const next = new URLSearchParams(params);
    const q = words.trim();
    if ((next.get("q") ?? "") === q) return;
    if (q) next.set("q", q);
    else next.delete("q");
    setParams(next, { replace: typed, state: { typed: true }, preventScrollReset: true });
  }
  /** They're still typing, so a word that isn't whole yet is no reason to say we found nothing. */
  const [midWord, setMidWord] = useState(false);
  const pause = useRef(0);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  function type(words: string) {
    setText(words);
    setMidWord(true);
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(() => setMidWord(false), PAUSE);
    // A new search is a new sentence, so what they opened for the last one closes.
    setOpened((now) => (now.some((id) => /^(?:matched|asks):/.test(id)) ? now.filter((id) => !/^(?:matched|asks):/.test(id)) : now));
    typing.current = true;
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(() => address(words), 250);
  }
  /** The sheet keeps its own step in the history, so the words have to be in the address before it opens. */
  function ask(next: Ask) {
    address(text);
    openAsk(next);
  }
  // Every way in starts from what's in the box now, even if the list is a word behind. A row the new words
  // don't list, tapped before the list caught up, is a general question: never one about what they just ruled out.
  const pick = (item: Item) => {
    const now = findItems(items, text, midWord, answered(opened, text));
    const lists = (one: Found): boolean => [one, ...(one.lines ?? [])].some(({ list, near }) => list.includes(item) || near.some((group) => group.list.includes(item)));
    if (!lists(now) && !(now.doubt && opened.includes(`matched:${text.trim()}`) && lists(now.doubt))) return source();
    ask(askItem(item, text, finding?.isClosest(now, item)));
  };
  const source = () => {
    const { unsure, request, doubt, browse, only } = findItems(items, text, false, answered(opened, text));
    ask(finding?.askBrand(text) ?? askSource(text, only ? "brand" : unsure ? "diet" : request.topic || doubt || browse ? "office" : "item"));
  };
  useEffect(() => () => window.clearTimeout(pending.current), [key]);
  const inAddress = params.get("q") ?? "";
  const [seen, setSeen] = useState(key);
  if (seen !== key) {
    setSeen(key);
    if (back) {
      setText(inAddress);
      setOpened(openedAt.get(key) ?? []);
    }
  }

  const shelves = useMemo(
    () => ROOMS.filter((room) => !roomId || room.id === roomId).flatMap((room) => room.shelves.filter((shelf) => !shelfId || shelf.id === shelfId)),
    [roomId, shelfId],
  );
  // While someone is searching, the closest item comes first, whatever shelf it's on.
  const answers = answered(opened, asking);
  const read = useMemo(() => findItems(items, asking, midWord, answers), [items, asking, midWord, answers]);
  /** "What do you sell" is no search: it's the whole list by shelf, with the office above it. */
  const browsing = Boolean(read.browse);
  /** The words have changed, and the list under them hasn't yet. */
  const behind = Boolean(items) && asking !== text.trim();
  const query = browsing ? "" : asking;
  const brand = items ? finding?.namedBrand(query) : undefined;
  const showing = opened.includes(`matched:${query}`);
  const found = showing && read.doubt ? read.doubt : read;
  const doubt = Boolean(read.doubt) && !showing;
  const { list: matches, over, cut, asked, request, unsure, rest, going, also, several, without, foods, asks } = found;
  // A food that isn't here is said to be missing. Anything else they asked is only named.
  const [missing, besides] = useMemo(() => {
    const names = (also ?? []).map((said) => ({ said, name: items ? finding?.notHere(items, said) : undefined }));
    return [names.flatMap(({ name }) => name ?? []), names.filter(({ name }) => !name).map(({ said }) => said)];
  }, [also, items]);
  const [ranked, near, lines] = useMemo(() => {
    const ids = new Set(shelves.map((shelf) => shelf.id));
    const here = (list: Item[]) => list.filter((item) => ids.has(item.category));
    const close = (near: Found["near"]) => near.map((group) => ({ ...group, list: here(group.list) })).filter(({ list }) => list.length > 0);
    const byLine = found.lines?.map((line) => ({ ...line, list: here(line.list), near: close(line.near) })).filter(({ list, near }) => list.length + near.length > 0) ?? [];
    return [here(found.list), close(found.near), byLine.length > 1 ? byLine : []] as const;
  }, [found, shelves]);
  // On a phone the closed shelves only need the counts we already have.
  // Keep the same rows in place while the catalog and search code arrive.
  const preview = !items && !failed && !wide && !query && !shelfId && !roomId;
  const byShelf = useMemo(
    () => {
      if (query) return [];
      return shelves
        .map((shelf) => ({ shelf, items: ranked.filter((item) => item.category === shelf.id) }))
        .filter(({ shelf, items }) => (preview ? countShelf(shelf.id) : items.length) > 0);
    },
    [query, shelves, ranked, preview],
  );
  const count = ranked.length;
  const everywhere = query && count === 0 ? matches.length : 0;
  const nearElsewhere = query && count + near.length + matches.length === 0 ? found.near.length : 0;
  const { topic } = request;
  /** Nothing to list. The heading below says so, and the line above it is only for screen readers. */
  const { only } = found;
  const gone = only && !doubt
    ? `Everything we list for “${only.what}” is ${only.brand}. Ask us about another brand.`
    : request.diet && unsure && !doubt && !without?.length
    ? SILENT
    : found.gone && without && !doubt ? `We left out ${listed(without)} by name, and that was all we list for it. Ask us.` : "";
  /** With a question still open there's always something to do here, even with nothing listed yet. */
  const asksNow = Boolean(asks?.some(({ answer }) => !answer)) && Boolean(query);
  const none = Boolean(items && !asksNow && count === 0 && (near.length === 0 || everywhere > 0));
  const waiting = midWord && none && Boolean(query) && !topic && !brand;
  // The whole list is a long way down. On a phone it's names and counts until one is picked, and the range shows at once.
  // On a desktop the names are at the side already, so it opens on a few real items from each.
  const many = byShelf.length > 2;
  const folds = many && !wide;
  const filtered = Boolean(shelfId || roomId);
  const where = shelfOf(shelfId)?.label ?? ROOMS.find((room) => room.id === roomId)?.name;

  /**
   * Typing from the bottom of the list used to leave the answer above the screen. As soon as the list changes,
   * its top comes to just under the bar. Once it's in view nothing moves, so scrolling on while typing is fine.
   */
  function settle() {
    const top = results.current?.getBoundingClientRect().top ?? 0;
    if (top < (finder.current?.getBoundingClientRect().bottom ?? 0) - 1) results.current?.scrollIntoView();
  }
  // One line, until they paste or type more. Then whole lines, so none is ever cut through the middle.
  useLayoutEffect(() => {
    const box = input.current;
    const bar = finder.current;
    if (!box || !bar) return;
    const fitText = () => {
      box.style.height = "";
      if (!box.value) return;
      const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(box);
      const [line, around, one] = [parseFloat(lineHeight), parseFloat(paddingTop) + parseFloat(paddingBottom), box.offsetHeight];
      const most = past && !inBox ? 2 : Math.max(2, Math.min(6, Math.floor((window.innerHeight * 0.3) / line)));
      const lines = Math.round((box.scrollHeight - around) / line);
      if (box.scrollHeight > one + 1) box.style.height = `${around + line * Math.min(lines, most)}px`;
    };
    const fit = () => {
      fitText();
      // Keep the expanded bar's place in the document. Only the controls
      // stick, so the space they give back scrolls away with the list.
      bar.style.setProperty(past ? "--compact" : "--expanded", `${bar.offsetHeight}px`);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text, past, inBox]);
  useLayoutEffect(() => {
    if (!typing.current) return;
    typing.current = false;
    settle();
  }, [asking]);

  function toResults() {
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView();
  }

  function go(next: { shelf?: string; room?: string }) {
    window.clearTimeout(pending.current);
    const search = new URLSearchParams();
    if (text.trim()) search.set("q", text.trim());
    if (next.shelf) search.set("shelf", next.shelf);
    if (next.room) search.set("room", next.room);
    setParams(search, { preventScrollReset: true });
    requestAnimationFrame(settle);
  }

  const showAll = (
    <button
      type="button"
      className="text-link"
      data-solo=""
      onClick={() => {
        window.clearTimeout(pending.current);
        setText("");
        setParams({}, { preventScrollReset: true });
      }}
    >
      Show everything
    </button>
  );

  return (
    <div className="cream items">
      <div className="wrap items-head">
        <h1>Find an item</h1>
        <p>We’ve sorted {ABOUT_TOTAL} items by type. Pick an item to ask about it. Everything is available while supplies last.</p>
      </div>
      <div className="finder" ref={finder}>
        <form
          className="wrap"
          role="search"
          data-past={past || undefined}
          data-typing={inBox || undefined}
          onSubmit={(e) => {
            e.preventDefault();
            window.clearTimeout(pause.current);
            setMidWord(false);
            toResults();
          }}
        >
          {past && (
            <Link className="find-home" to={BASE} aria-label={`${NAME}, front page`}>
              PDC
            </Link>
          )}
          <label htmlFor="pdc-find" className="sr">
            Search by item, brand or pack size
          </label>
          <div className="find-box">
            <textarea
              ref={input}
              id="pdc-find"
              rows={1}
              enterKeyHint="search"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={past ? "Find an item" : "Item, brand or pack"}
              value={text}
              onChange={(e) => type(e.target.value)}
              onFocus={() => {
                window.clearTimeout(leaving.current);
                setInBox(true);
              }}
              onBlur={() => {
                leaving.current = window.setTimeout(() => setInBox(false), 350);
              }}
              onKeyDown={(e) => {
                // Enter searches. Shift and Enter starts another line, for an order.
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }}
            />
            {text && (
              <button
                type="button"
                className="find-clear"
                aria-label="Clear the search"
                onClick={() => {
                  type("");
                  input.current?.focus();
                }}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="m3 3 14 14M17 3 3 17" />
                </svg>
              </button>
            )}
          </div>
          <a
            className="find-skip"
            href="#pdc-results"
            onClick={(e) => {
              e.preventDefault();
              toResults();
            }}
          >
            Skip to results
          </a>
          <label htmlFor="pdc-shelf" className="sr">
            Type of item
          </label>
          <select
            id="pdc-shelf"
            value={shelfId ? `shelf:${shelfId}` : roomId ? `room:${roomId}` : ""}
            onChange={(e) => {
              const [kind, id] = e.target.value.split(":");
              go(kind === "shelf" ? { shelf: id } : kind === "room" ? { room: id } : {});
            }}
          >
            <option value="">Everything</option>
            {ROOMS.map((room) => (
              <optgroup key={room.id} label={room.name}>
                {room.shelves.length > 1 && <option value={`room:${room.id}`}>All {room.name.toLowerCase()}</option>}
                {room.shelves.map((shelf) => (
                  <option key={shelf.id} value={`shelf:${shelf.id}`}>
                    {shelf.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {/* The page's header is far above by now, so its links come down here. */}
          {past && (
            <nav className="find-links" aria-label="Main, while scrolling">
              <Link to={`${BASE}/cut`}>Cut to order</Link>
              <Link to={`${BASE}/contact`}>Contact</Link>
            </nav>
          )}
          {past && (
            <button type="button" className="find-menu" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenu(true)}>
              Menu
            </button>
          )}
        </form>
      </div>
      <div className="wrap items-body">
        <nav className="rooms" aria-label="Types of item">
          <button type="button" aria-current={!filtered || undefined} onClick={() => go({})}>
            Everything <span className="num">{TOTAL}</span>
          </button>
          {ROOMS.map((room) => (
            <div key={room.id} role="group" aria-label={room.name}>
              <button type="button" className="rooms-room" aria-current={roomId === room.id || undefined} onClick={() => go({ room: room.id })}>
                {room.name} <span className="num">{countRoom(room)}</span>
              </button>
              {room.shelves.length > 1 && (
                <ul>
                  {room.shelves.map((shelf) => (
                    <li key={shelf.id}>
                      <button type="button" aria-current={shelfId === shelf.id || undefined} onClick={() => go({ shelf: shelf.id })}>
                        {shelf.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>
        <div
          ref={results}
          id="pdc-results"
          className="results"
          tabIndex={-1}
          role="group"
          aria-label="Results"
          data-behind={behind || undefined}
          onClickCapture={(e) => {
            // These links have the last words in them.
            if (!behind || !(e.target as Element).closest(".cut-links a")) return;
            e.preventDefault();
            e.stopPropagation();
            source();
          }}
        >
          {behind && text.trim() && (
            <p className="source behind">
              Your question goes as you typed it.{" "}
              <button type="button" className="text-link" data-solo="" onClick={source}>
                Ask the office
              </button>
            </p>
          )}
          {query && !none && several && (
            <p className="whole-order">
              <button type="button" className="btn" data-dark="" onClick={source}>
                Ask about this whole order
              </button>
            </p>
          )}
          {query && asks && (
            <Which
              asks={asks}
              answer={(given) => {
                setOpened((now) => [...now.filter((id) => !id.startsWith("asks:")), `asks:${given}:${query}`]);
                // The button goes away, so the results take its place. They're already in view.
                results.current?.focus({ preventScroll: true });
              }}
            />
          )}
          <p className="results-count" role="status" data-none={(none && Boolean(query) && !waiting) || undefined}>
            <span className={none && query && !waiting ? "sr" : undefined}>
              {failed
                ? "The list didn’t load. Reload the page, or call the office."
                : !items
                  ? "Getting the list…"
                : waiting
                  ? "Keep typing, or ask us."
                  : topic && query
                    ? topic.title
                  : brand
                    ? `${brand} ${brand.includes(" and ") ? "aren’t" : "isn’t"} in the printed catalog`
                  : doubt && query
                    ? DOUBT
                  : asksNow && count + near.length === 0
                    ? "Nothing listed until you choose."
                  : unsure && query && count + near.length === 0
                    ? gone || UNSURE
                  : query && without && without.length > 0 && count + near.length > 0
                    ? `${count > 0 ? `${howMany(count)}. ` : ""}We left out ${listed(without)} by name.${unsure || foods ? " Ask us about ingredients or allergies." : ""}`
                  : unsure && query
                    ? `${count === 0 ? "" : request.diet || /gluten|celiac|coeliac|\bgf\b/i.test(query) ? `${howMany(count)} that ${count === 1 ? "says" : "say"} so. ` : `${howMany(count)}. `}Ask us about ingredients or allergies.`
                  : query && count + near.length === 0
                    ? `We couldn’t match that wording${where ? ` in ${where}` : ""}. Ask us.`
                  : query && lines.length > 0
                    ? count === 0 || over
                      ? CLOSEST_LINES
                      : `${howMany(count)}, line by line`
                  : query && (count === 0 || over)
                    ? CLOSEST
                  : `${howMany(count)}${where ? ` in ${where}` : ""}`}
            </span>
            {(query || filtered) && items && !(none && query) && showAll}
          </p>
          {browsing && items && (
            <p className="none-go browsing">
              <button type="button" className="btn" data-dark="" onClick={source}>
                Ask the office
              </button>
              <a className="text-link" data-solo="" href={OFFICE.tel}>
                Call {OFFICE.phone}
              </a>
            </p>
          )}
          {query && !none && going && <p className="going">{going}</p>}
          {query && !none && missing.length > 0 && <p className="going">Nothing we list is called “{missing.join("” or “")}”.</p>}
          {query && !none && besides.length > 0 && <p className="going">Also in your question: {besides.join(", ")}.</p>}
          {query && !none && asked && cut && <CutLinks cut={cut} asked />}
          {query && lines.map((line, i) => <OrderLine key={`${i} ${line.said}`} line={line} id={`line-${i}`} all={opened.includes(`line${i}:${query}`)} more={() => open(`line${i}:${query}`)} pick={pick} />)}
          {query && lines.length === 0 && count > 0 && (
            <>
              <h2 className="sr">Closest first</h2>
              <ul className="item-list found">
                {(opened.includes(`q:${query}`) ? ranked : ranked.slice(0, FIRST_FOUND)).map((item) => (
                  <ItemRow key={item.id} item={item} showShelf pick={pick} />
                ))}
              </ul>
              {count > FIRST_FOUND && !opened.includes(`q:${query}`) && (
                <button type="button" className="more" onClick={() => open(`q:${query}`)}>
                  Show all {count}
                </button>
              )}
            </>
          )}
          {query && !none && cut && !asked && <CutLinks cut={cut} />}
          {query && !none && rest && (
            <p className="source">
              For other cuts we can’t tell from here.{" "}
              <button type="button" className="text-link" data-solo="" onClick={source}>
                Ask us
              </button>
            </p>
          )}
          {query &&
            lines.length === 0 &&
            everywhere === 0 &&
            near.map(({ why, list }) => (
              <section key={why} className="near" aria-labelledby={`near-${why}`}>
                <h2 id={`near-${why}`}>{headingFor(why, found)}</h2>
                <ul className="item-list">
                  {(opened.includes(`${why}:${query}`) ? list : list.slice(0, FIRST)).map((item) => (
                    <ItemRow key={item.id} item={item} showShelf pick={pick} />
                  ))}
                </ul>
                {list.length > FIRST && !opened.includes(`${why}:${query}`) && (
                  <button type="button" className="more" onClick={() => open(`${why}:${query}`)}>
                    Show all {list.length}
                  </button>
                )}
              </section>
            ))}
          {query && !none && !rest && <Source pick={source} unsure={unsure} />}
          {byShelf.map(({ shelf, items: list }) => {
            const shut = folds && (preview || !opened.includes(`shelf:${shelf.id}`));
            const first = many && wide ? FIRST_OPEN : FIRST;
            const all = Boolean(shelfId) || opened.includes(shelf.id) || list.length <= first + (first === FIRST ? 2 : 1);
            return (
              <section key={shelf.id} aria-labelledby={`shelf-${shelf.id}`} data-shut={shut || undefined}>
                {folds ? (
                  <h2>
                    <button
                      type="button"
                      id={`shelf-${shelf.id}`}
                      aria-expanded={!shut}
                      onClick={() => setOpened((now) => (shut ? [...now, `shelf:${shelf.id}`] : now.filter((id) => id !== `shelf:${shelf.id}`)))}
                    >
                      {shelf.label}
                      <span className="num">
                        <Count of={preview ? countShelf(shelf.id) : list.length} />
                      </span>
                    </button>
                  </h2>
                ) : (
                  <h2 id={`shelf-${shelf.id}`}>
                    {shelf.label}
                    {many && (
                      <span className="num">
                        <Count of={list.length} />
                      </span>
                    )}
                  </h2>
                )}
                {!shut && (
                  <>
                    {shelf.id === "philippine" && <p className="rule">Order a week ahead, 25 lb or more. You can mix items. Subject to availability.</p>}
                    {shelf.id in CUTTABLE && (
                      <p className="cut-too">
                        Need a custom cut?{" "}
                        <Link className="text-link" data-solo="" to={`${BASE}/cut${CUTTABLE[shelf.id]}`}>
                          Cut to order
                        </Link>
                      </p>
                    )}
                    <ul className="item-list">
                      {(all ? list : list.slice(0, first)).map((item) => (
                        <ItemRow key={item.id} item={item} pick={pick} />
                      ))}
                    </ul>
                    {!all && (
                      <button type="button" className="more" onClick={() => (many ? go({ shelf: shelf.id }) : open(shelf.id))}>
                        {many ? `See all ${list.length} in ${shelf.label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` : `Show all ${list.length}`}
                      </button>
                    )}
                  </>
                )}
              </section>
            );
          })}
          {items && topic && query && (
            <div className="none">
              <h2>{topic.title}</h2>
              <p>{topic.answer} Your question goes as you typed it.</p>
              <span className="none-go">
                {topic.call && (
                  <a className="btn" href={OFFICE.tel}>
                    Call {OFFICE.phone}
                  </a>
                )}
                <button type="button" className="btn" data-line={topic.call ? "" : undefined} onClick={source}>
                  Ask the office
                </button>
                {!topic.call && (
                  <a className="text-link" data-solo="" href={OFFICE.tel}>
                    Call {OFFICE.phone}
                  </a>
                )}
              </span>
              {showAll}
            </div>
          )}
          {items && brand && (
            <div className="none">
              <h2>
                We list <span className="nowrap">{brand}</span> among our key brands
              </h2>
              <p>Ask what’s available.</p>
              <button
                type="button"
                className="btn"
                onClick={source}
              >
                Ask about {brand}
              </button>
              {showAll}
            </div>
          )}
          {waiting && !behind && <Source pick={source} unsure />}
          {none && query && !waiting && !brand && !topic && (
            <div className="none">
              <h2>{doubt ? DOUBT : unsure ? gone || UNSURE : everywhere + nearElsewhere > 0 ? `We couldn’t match that in ${where ?? "this part"}` : "We couldn’t match that wording. Ask us."}</h2>
              {!unsure && everywhere + nearElsewhere > 0 ? (
                <>
                  <p>
                    {everywhere === 0 ? "There’s something close" : everywhere === 1 ? "There’s 1 item" : `There are ${everywhere} items`} in the rest of the list.
                  </p>
                  <button type="button" className="btn" onClick={() => go({})}>
                    Look everywhere
                  </button>
                </>
              ) : (
                <>
                  <p>
                    {!unsure && !doubt && <b>Don’t see it? We’ll source it for you. </b>}
                    Your question goes as you typed it.
                  </p>
                  {doubt ? (
                    <span className="none-go">
                      <button type="button" className="btn" onClick={source}>
                        Ask the office
                      </button>
                      {/* Only the pieces that read plainly on their own. When none does, there's nothing safe to show. */}
                      {read.doubt && read.doubt.list.length + read.doubt.near.length > 0 && (
                        <button
                          type="button"
                          className="btn"
                          data-line=""
                          onClick={() => {
                            open(`matched:${query}`);
                            // The button goes away, so the results take its place. They're already in view.
                            results.current?.focus({ preventScroll: true });
                          }}
                        >
                          Show what we matched
                        </button>
                      )}
                    </span>
                  ) : (
                    <button type="button" className="btn" onClick={source}>
                      Ask the office
                    </button>
                  )}
                  <a className="text-link" data-solo="" href={OFFICE.tel}>
                    Call {OFFICE.phone}
                  </a>
                  {showAll}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
