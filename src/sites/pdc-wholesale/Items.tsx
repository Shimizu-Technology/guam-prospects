import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { ABOUT_TOTAL, countRoom, fullName, loadItems, OFFICE, ROOMS, shelfOf, TOTAL, type Item } from "./data";
import { findItems, namedBrand } from "./find";
import { useAsk } from "./hooks";

const FIRST = 8;
/** Enough to scan on a search. The rest is one tap away. */
const FIRST_FOUND = 40;

function ItemRow({ item, showShelf }: { item: Item; showShelf?: boolean }) {
  const ask = useAsk();
  const name = fullName(item);
  const shelf = shelfOf(item.category);
  return (
    <li>
      <button
        type="button"
        className="item"
        onClick={() =>
          ask({
            title: `Ask about ${name}`,
            about: [
              ["Item", name],
              ...(item.pack ? ([["Pack", item.pack]] as [string, string][]) : []),
              ...(shelf ? ([["Listed under", shelf.label]] as [string, string][]) : []),
              ...(item.category === "philippine" ? ([["Order rule", "1 week ahead, 25 lb or more, can be mixed"]] as [string, string][]) : []),
            ],
            question: item.pack ? "Is this available, and what’s the case price?" : "What sizes does this come in, and what’s the price?",
          })
        }
      >
        <span className="item-name">
          {item.brand && name !== item.name && <b>{item.brand} </b>}
          {item.name}
          {showShelf ? <i>{[shelf?.label, item.note].filter(Boolean).join(". ")}</i> : item.note && item.category !== "philippine" && <i>{item.note}</i>}
        </span>
        <span className="item-pack">{item.pack}</span>
        <span className="item-ask">Ask</span>
      </button>
    </li>
  );
}

export function ItemsPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const shelfId = params.get("shelf") ?? "";
  const roomId = params.get("room") ?? "";
  const [text, setText] = useState(params.get("q") ?? "");
  const query = useDeferredValue(text.trim());
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [opened, setOpened] = useState<string[]>([]);
  const results = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    loadItems().then(
      (list) => live && setItems(list),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  // Keep the words in the address so Back and shared links land on the same list.
  useEffect(() => {
    setParams(
      (now) => {
        if ((now.get("q") ?? "") === query) return now;
        const next = new URLSearchParams(now);
        if (query) next.set("q", query);
        else next.delete("q");
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [query, setParams]);

  const shelves = useMemo(
    () => ROOMS.filter((room) => !roomId || room.id === roomId).flatMap((room) => room.shelves.filter((shelf) => !shelfId || shelf.id === shelfId)),
    [roomId, shelfId],
  );
  const brand = namedBrand(query);
  // While someone is searching, the closest item comes first, whatever shelf it's on.
  const { list: matches, close } = useMemo(() => findItems(items ?? [], query), [items, query]);
  const ranked = useMemo(() => {
    const ids = new Set(shelves.map((shelf) => shelf.id));
    return matches.filter((item) => ids.has(item.category));
  }, [matches, shelves]);
  const byShelf = useMemo(
    () => (query ? [] : shelves.map((shelf) => ({ shelf, items: ranked.filter((item) => item.category === shelf.id) })).filter((group) => group.items.length > 0)),
    [query, shelves, ranked],
  );
  const count = ranked.length;
  const everywhere = query && count === 0 ? matches.length : 0;
  const filtered = Boolean(shelfId || roomId);
  const where = shelfOf(shelfId)?.label ?? ROOMS.find((room) => room.id === roomId)?.name;

  function go(next: { shelf?: string; room?: string }) {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (next.shelf) search.set("shelf", next.shelf);
    if (next.room) search.set("room", next.room);
    setParams(search, { preventScrollReset: true });
    requestAnimationFrame(() => {
      const top = results.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) results.current?.scrollIntoView();
    });
  }

  return (
    <div className="cream items">
      <div className="wrap items-head">
        <h1>Find an item</h1>
        <p>We list {ABOUT_TOTAL} items by the room they belong in. Pick an item to ask about it. Everything is available while supplies last.</p>
      </div>
      <div className="finder">
        <form className="wrap" role="search" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="pdc-find" className="sr">
            Search by item, brand or pack size
          </label>
          <input
            id="pdc-find"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Item, brand or pack"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <label htmlFor="pdc-shelf" className="sr">
            Room or shelf
          </label>
          <select
            id="pdc-shelf"
            value={shelfId ? `shelf:${shelfId}` : roomId ? `room:${roomId}` : ""}
            onChange={(e) => {
              const [kind, id] = e.target.value.split(":");
              go(kind === "shelf" ? { shelf: id } : kind === "room" ? { room: id } : {});
            }}
          >
            <option value="">All rooms</option>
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
        </form>
      </div>
      <div className="wrap items-body">
        <nav className="rooms" aria-label="Rooms">
          <button type="button" aria-current={!filtered || undefined} onClick={() => go({})}>
            All rooms <span className="num">{TOTAL}</span>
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
                        {shelf.label.replace("Philippine seafood", "Philippine")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>
        <div ref={results} className="results">
          <p className="results-count" role="status">
            {failed
              ? "The list didn’t load. Reload the page, or call the office."
              : !items
                ? "Getting the list…"
                : brand
                  ? `${brand} isn’t in the printed catalog`
                : query || filtered
                  ? `${count} ${count === 1 ? "item" : "items"}${query ? ` ${close ? "close to" : "for"} “${query}”` : ""}${where ? ` in ${where}` : ""}`
                  : `${count} items`}
            {(query || filtered) && items && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setText("");
                  setParams({}, { preventScrollReset: true });
                }}
              >
                Show everything
              </button>
            )}
          </p>
          {query && count > 0 && (
            <>
              <h2 className="sr">Closest first</h2>
              <ul className="item-list found">
                {(opened.includes(`q:${query}`) ? ranked : ranked.slice(0, FIRST_FOUND)).map((item) => (
                  <ItemRow key={item.id} item={item} showShelf />
                ))}
              </ul>
              {count > FIRST_FOUND && !opened.includes(`q:${query}`) && (
                <button type="button" className="more" onClick={() => setOpened((now) => [...now, `q:${query}`])}>
                  Show all {count}
                </button>
              )}
            </>
          )}
          {byShelf.map(({ shelf, items: list }) => {
            const all = Boolean(shelfId) || opened.includes(shelf.id) || list.length <= FIRST + 2;
            return (
              <section key={shelf.id} aria-labelledby={`shelf-${shelf.id}`}>
                <h2 id={`shelf-${shelf.id}`}>{shelf.label}</h2>
                {shelf.id === "philippine" && <p className="rule">Order a week ahead, 25 lb or more. You can mix items. Subject to availability.</p>}
                <ul className="item-list">
                  {(all ? list : list.slice(0, FIRST)).map((item) => (
                    <ItemRow key={item.id} item={item} />
                  ))}
                </ul>
                {!all && (
                  <button type="button" className="more" onClick={() => setOpened((now) => [...now, shelf.id])}>
                    Show all {list.length}
                  </button>
                )}
              </section>
            );
          })}
          {items && brand && (
            <div className="none">
              <h2>
                PDC names <span className="nowrap">{brand}</span> among its brands
              </h2>
              <p>The printed catalog doesn’t list its items, so ask the office about it.</p>
              <button
                type="button"
                className="btn"
                onClick={() => ask({ title: `Ask about ${brand}`, about: [["Brand", brand]], question: `Which ${brand} items can I get, and in what case sizes?` })}
              >
                Ask about {brand}
              </button>
            </div>
          )}
          {items && count === 0 && !brand && (
            <div className="none">
              <h2>{everywhere > 0 ? `No “${query}” in ${where ?? "this room"}` : `“${query}” isn’t in the catalog`}</h2>
              {everywhere > 0 ? (
                <>
                  <p>
                    There {everywhere === 1 ? "is 1 match" : `are ${everywhere} matches`} in the rest of the building.
                  </p>
                  <button type="button" className="btn" onClick={() => go({})}>
                    Look in all rooms
                  </button>
                </>
              ) : (
                <>
                  <p>Try a shorter word, or ask the office if they can help. We’ll carry over what you typed.</p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      ask({
                        title: `Ask about “${query}”`,
                        about: [["Looking for", query]],
                        question: `I didn’t see “${query}” in the catalog. Is it something you can get?`,
                      })
                    }
                  >
                    Ask about “{query}”
                  </button>
                  <a className="text-link" data-solo="" href={OFFICE.tel}>
                    Call {OFFICE.phone}
                  </a>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
