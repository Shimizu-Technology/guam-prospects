import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useSearchParams } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Drawing } from "../art/Drawing";
import { paintFocaccia, paintSliced } from "../art/scenes";
import { askAbout, askSearch, useAsk, type Ask } from "../ask";
import { BREADS, BUSINESS, GROUPS, packLine, type Bread, type GroupId } from "../data";
import { loadSearch, ready, refuses, soFar, type Find, type Found } from "../find";
import site from "../site.json";

const FIRST = 3;
const DIET = "Allergies or a special diet? This list doesn’t show ingredients, so ask us.";

const DRAWN: Partial<Record<GroupId, { paint: typeof paintSliced; label: string }>> = {
  loaves: { paint: paintSliced, label: "A drawing of a square loaf cut into sandwich slices." },
  flat: { paint: paintFocaccia, label: "A drawing of a whole sheet of focaccia in its pan, with a round focaccia on the counter beside it." },
};
/** Each photo carries the name of the bread in it. Croutons and crumbs share a frame, cropped so the two bags keep their real sizes beside each other. */
const PHOTOS: Partial<Record<GroupId, { name: string; of: string; alt: string }[]>> = {
  buns: [{ name: "hot-dog-buns-wide", of: "Hot Dog Buns", alt: "Hot dog buns in their bag" }],
  rolls: [{ name: "pan-de-sal-wide", of: "Pan de Sal", alt: "Pan de sal in its bag" }],
  sweet: [{ name: "cinnamon-rolls", of: "Cinnamon Rolls", alt: "Iced cinnamon rolls in a wrapped pack" }],
  crumbs: [
    { name: "croutons-bag", of: "Croutons", alt: "Croutons in their clear bag" },
    { name: "crumbs-bag", of: "Bread Crumbs", alt: "Bread crumbs in their clear bag" },
  ],
};

function GroupPicture({ id }: { id: GroupId }) {
  const drawn = DRAWN[id];
  if (drawn) return <Drawing className="ab-group-art" paint={drawn.paint} label={drawn.label} />;
  const photos = PHOTOS[id];
  if (!photos) return null;
  return (
    <div className="ab-group-art" data-photo={id}>
      {photos.map((photo) => (
        <SitePhoto key={photo.name} slug={site.slug} name={photo.name} alt={photo.alt} sizes={photos.length > 1 ? "(max-width: 899px) 50vw, 16vw" : "(max-width: 899px) 100vw, 32vw"} />
      ))}
      {photos.map((photo, i) => (
        <span key={photo.name} className="ab-group-of" style={{ left: `${(i * 100) / photos.length}%` }} aria-hidden="true">
          {photo.of}
        </span>
      ))}
    </div>
  );
}

/** In a search, each bread's message carries what was typed. */
function Rows({ items, typed, closest, open, old }: { items: Bread[]; typed?: string; closest?: boolean; open?: (ask: Ask) => void; old?: boolean }) {
  const ask = useAsk();
  return (
    <ul className="ab-rows" data-old={old || undefined}>
      {items.map((b) => (
        <li key={b.name}>
          <button type="button" disabled={old} onClick={() => (open ?? ask)(typed && refuses(typed, b) ? askSearch(typed) : askAbout(b, typed, closest))} aria-label={`Ask about ${b.name}, ${b.pack}`}>
            {/* "4-pack" stays on one line. */}
            <strong>{b.name.replace("-", "-\u2060")}</strong>
            <span>{packLine(b)}</span>
            <em aria-hidden="true">Ask</em>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Group({ id, whole }: { id: GroupId; whole: boolean }) {
  const [open, setOpen] = useState(false);
  const name = GROUPS.find((g) => g.id === id)!.name;
  const items = BREADS.filter((b) => b.group === id);
  const section = useRef<HTMLElement>(null);
  /** The button goes away, so the focus moves on to the first bread it showed. */
  const showRest = () => {
    flushSync(() => setOpen(true));
    section.current?.querySelector<HTMLButtonElement>(`li:nth-child(${FIRST + 1}) button`)?.focus({ preventScroll: true });
  };
  const more = !whole && !open && items.length > FIRST + 1;
  return (
    <section ref={section} className="ab-group" data-kind={id} data-few={items.length < 5 || undefined} data-more={more || undefined} aria-labelledby={`group-${id}`}>
      <div className="ab-group-head">
        <h2 id={`group-${id}`}>{name}</h2>
        <GroupPicture id={id} />
      </div>
      <div className="ab-group-list">
        <Rows items={items} />
        {more && (
          <button type="button" className="ab-more" onClick={showRest}>
            Show all {items.length} {name.toLowerCase()}
          </button>
        )}
      </div>
    </section>
  );
}

const NOTE = <p className="ab-wrap ab-photo-note">Bags and packs in our photos may look different today.</p>;

/** The whole list, one kind to a band. The four short ones, at the end, go two to a band. */
function Shelves() {
  const bands = [...GROUPS.slice(0, 3).map((g) => [g]), GROUPS.slice(3, 5), GROUPS.slice(5)];
  return bands.map((band, i) => (
    <div key={band[0]!.id} className={i % 2 ? "ab-ground" : undefined}>
      <div className="ab-wrap ab-row" data-pair={band.length > 1 ? (band.every((g) => DRAWN[g.id] ?? PHOTOS[g.id]) ? "halves" : "side") : undefined}>
        {band.map((g) => (
          <Group key={g.id} id={g.id} whole={false} />
        ))}
      </div>
    </div>
  ));
}

/** A search, narrowed to one kind. */
function ofKind(found: Found, show: GroupId): Found {
  const breads = found.breads.filter((b) => b.group === show), near = found.near.filter((b) => b.group === show);
  if (!(found.breads.length || found.near.length)) return found;
  const count = `${breads.length} ${breads.length === 1 ? "item" : "items"}`;
  const line = breads.length || near.length ? found.line.replace(/^\d+ items?/, count) : `None of these are under ${GROUPS.find((g) => g.id === show)!.short}. Tap All to see them.`;
  return { ...found, breads, near, line };
}

export function BreadPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id;

  const ask = useAsk();
  const navigate = useNavigate();
  // The box is what the page answers. After the first letter the address follows once typing pauses, because Safari stops a
  // page that changes its address more than 100 times in 10 seconds. When something else changes the
  // address (Back, or a link), the box follows it.
  const [box, setBox] = useState({ words: query, address: query });
  const settled = (new URLSearchParams(window.location.search).get("q") ?? "") === query;
  if (settled && box.address !== query) setBox({ words: query, address: query });
  const waiting = useRef<number | undefined>(undefined);
  const stopWaiting = () => {
    window.clearTimeout(waiting.current);
    waiting.current = undefined;
  };
  useEffect(() => {
    window.addEventListener("popstate", stopWaiting);
    return () => {
      stopWaiting();
      window.removeEventListener("popstate", stopWaiting);
    };
  }, []);

  // The first kind chosen, or the first letter typed, is one step on from this page. Trying others
  // replaces it, so a single Back always undoes it.
  const cameFrom = () => (window.history.state as { usr?: { narrowed?: "list" | "link" } } | null)?.usr?.narrowed;
  function set(next: { q?: string; show?: GroupId }) {
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.show) p.set("show", next.show);
    if (p.toString() === window.location.search.slice(1)) return;
    const from = cameFrom();
    setParams(p, { replace: !!from, state: { narrowed: from ?? (query || show ? "link" : "list") }, preventScrollReset: true });
  }
  const write = (words: string) => {
    stopWaiting();
    // A kind they chose for this search stays chosen while they change its words.
    set({ q: words, show: query ? show : undefined });
    setBox({ words, address: words });
  };
  const type = (words: string, how: string | undefined) => {
    stopWaiting();
    setTyping(!!how && !/paste|drop/i.test(how));
    // The first letter is the step Back undoes, so it's written at once.
    if (!cameFrom()) return write(words);
    setBox((b) => ({ ...b, words }));
    waiting.current = window.setTimeout(() => write(words), 250);
  };
  const catchUp = () => {
    if (waiting.current !== undefined) write(box.words);
  };
  /** The sheet adds its own step to the history, so the address has to be up to date first. */
  const openAsk = (next: Ask) => {
    catchUp();
    ask(next);
  };
  const choose = (show: GroupId) => {
    stopWaiting();
    // Beside a search, a kind narrows it. What they turned down stays away until they clear it.
    const words = box.words.trim() ? box.words : "";
    set({ q: words, show });
    setBox({ words, address: words });
  };
  const everyKind = () => {
    if (!box.words.trim()) return showAll();
    stopWaiting();
    set({ q: box.words });
    setBox({ words: box.words, address: box.words });
  };
  const showAll = () => {
    stopWaiting();
    if (cameFrom() === "list" && window.location.search) {
      setBox((b) => ({ ...b, words: "" }));
      navigate(-1);
    } else {
      set({});
      setBox({ words: "", address: "" });
    }
  };

  const input = useRef<HTMLTextAreaElement>(null);
  // One line tall until the words need more.
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [box.words]);
  const words = box.words.trim();
  // The beginning of a name can look like a word we don't know, so the page waits for a pause, or Enter, before it says so.
  // A pasted sentence is finished already.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!typing) return;
    const wait = window.setTimeout(() => setTyping(false), 800);
    return () => window.clearTimeout(wait);
  }, [box.words, typing]);
  // The search loads by itself. What's typed before it's here stays in the box, and is searched as soon as it is.
  const [find, setFind] = useState<Find | null>(ready);
  const [missing, setMissing] = useState(false);
  const [inBox, setInBox] = useState(false);
  const wanted = inBox || words !== "";
  useEffect(() => {
    if (find) return;
    let here = true;
    const load = () =>
      void loadSearch().then(
        (search) => here && setFind(() => search),
        () => here && setMissing(true),
      );
    // The page comes first. Words, or a tap on the box, don't wait for it.
    const later = window.setTimeout(load, wanted ? 0 : 3000);
    return () => {
      here = false;
      window.clearTimeout(later);
    };
  }, [find, wanted]);
  const { found: anyKind, unsure, old } = useMemo(() => {
    if (!words || !find) return { found: null, unsure: false, old: false };
    const now = typing ? soFar(words, find) : find(words);
    if (now) return { found: now, unsure: !!now.unsure, old: false };
    // Until then the old rows only keep their place. They can't be seen or tapped, because the new words may refuse them.
    const before = words.replace(/\s*\S+$/u, "");
    const then = before ? find(before) : null;
    return { found: then && !then.unsure ? then : null, unsure: false, old: true };
  }, [words, typing, find]);
  const found = useMemo(() => (anyKind && show ? ofKind(anyKind, show) : anyKind), [anyKind, show]);

  return (
    <div className="ab-range" data-searching={words !== "" || undefined}>
      <div className="ab-wrap ab-range-head">
        <h1>All {BREADS.length} breads, buns and pies</h1>
        <div>
          <div className="ab-search" role="search">
            <label htmlFor="ab-q">Find a bread</label>
            {/* A pasted order keeps its lines. Enter searches, and Shift and Enter start a new line. */}
            <textarea
              ref={input}
              id="ab-q"
              rows={1}
              value={box.words}
              placeholder="Try pan de sal"
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => type(e.target.value, (e.nativeEvent as InputEvent).inputType)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
                setTyping(false);
                catchUp();
                // On a phone the keyboard goes away, and the answer is under it.
                if (window.matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
              }}
              onFocus={() => setInBox(true)}
              onBlur={catchUp}
            />
            {box.words && (
              <button
                type="button"
                onClick={() => {
                  showAll();
                  input.current?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
          <p className="ab-diet">{DIET}</p>
        </div>
      </div>
      <div className="ab-wrap ab-chips" role="group" aria-label="Kinds of bread">
        <button type="button" aria-pressed={!show} onClick={everyKind}>
          All
        </button>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => choose(g.id)}>
            {g.short}
          </button>
        ))}
      </div>

      <div className="ab-wrap ab-count" role="status" data-unsure={unsure || undefined} data-head={(!old && found?.line.startsWith("Without")) || undefined}>
        {old && <p>Looking…</p>}
        {words && !find && <p>{missing ? "The search didn’t load. Ask us, or choose a kind above." : "Looking…"}</p>}
        {found && !old && <p>{found.line}</p>}
        {!old && found?.either && (
          <div className="ab-either">
            <p>
              Do you want {found.either.what}, or no {found.either.what}?
            </p>
            {([["We want", found.either.yes], ["Leave out", found.either.no]] as const).map(([label, order]) => (
              <button key={label} type="button" className="ab-more" onClick={() => (setTyping(false), write(order))}>
                {label} {found.either!.what}
              </button>
            ))}
          </div>
        )}
        {!old && found?.rest && <p className="ab-rest">{found.rest}</p>}
        {!old && found?.note && found.note !== found.line && <p>{found.note}</p>}
      </div>
      {!words && !show && <Shelves />}
      {!words && !show && NOTE}
      {!words && show && (
        <div className="ab-wrap ab-row">
          <Group key={show} id={show} whole />
        </div>
      )}
      {!words && show && PHOTOS[show] && NOTE}
      {words && (
        <div className="ab-wrap ab-found">
          <p className="ab-call">
            <button type="button" className="ab-button" onClick={() => openAsk(askSearch(words))}>
              Ask a question
            </button>
            <span>
              or call <a href={BUSINESS.tel}>{BUSINESS.phone}</a>
            </span>
          </p>
          {found && found.breads.length > 0 && <Rows items={found.breads} typed={words} open={openAsk} old={old} />}
          {found && found.breads.length > 0 && found.near.length > 0 && <h2 data-old={old || undefined}>Not the same, but close</h2>}
          {found && found.near.length > 0 && <Rows items={found.near} closest typed={words} open={openAsk} old={old} />}
          <p className="ab-diet">{DIET}</p>
          <button type="button" className="ab-more ab-every" onClick={showAll}>
            Clear the search and show all {BREADS.length}
          </button>
        </div>
      )}
    </div>
  );
}
