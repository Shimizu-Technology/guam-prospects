import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Drawing } from "../art/Drawing";
import { paintBags, paintSliced } from "../art/scenes";
import { askAbout, askSearch, useAsk, type Ask } from "../ask";
import { BREADS, BUSINESS, GROUPS, type Bread, type GroupId } from "../data";
import { loadSearch, ready, type Find } from "../find";
import site from "../site.json";

const FIRST = 3;

const DRAWN: Partial<Record<GroupId, { paint: typeof paintBags; label: string }>> = {
  loaves: { paint: paintSliced, label: "A drawing of a square loaf cut into sandwich slices." },
  crumbs: { paint: paintBags, label: "A drawing of a bag of croutons and a bag of bread crumbs." },
};
const PHOTOS: Partial<Record<GroupId, { name: string; alt: string }>> = {
  buns: { name: "hot-dog-buns-wide", alt: "Hot dog buns in their bag" },
  rolls: { name: "pan-de-sal-wide", alt: "Pan de sal in its bag" },
  flat: { name: "focaccia", alt: "A round focaccia in its bag" },
  sweet: { name: "cinnamon-rolls", alt: "Iced cinnamon rolls in a wrapped pack" },
};

function GroupPicture({ id }: { id: GroupId }) {
  const drawn = DRAWN[id];
  if (drawn) return <Drawing className="ab-group-art" paint={drawn.paint} label={drawn.label} />;
  const photo = PHOTOS[id];
  if (!photo) return null;
  return (
    <div className="ab-group-art" data-photo={id}>
      <SitePhoto slug={site.slug} name={photo.name} alt={photo.alt} sizes="(max-width: 899px) 100vw, 32vw" />
    </div>
  );
}

/** In a search, each bread's message carries what was typed. */
function Rows({ items, typed, closest, open }: { items: Bread[]; typed?: string; closest?: boolean; open?: (ask: Ask) => void }) {
  const ask = useAsk();
  return (
    <ul className="ab-rows">
      {items.map((b) => (
        <li key={b.name}>
          <button type="button" onClick={() => (open ?? ask)(askAbout(b, typed, closest))} aria-label={`Ask about ${b.name}, ${b.pack}`}>
            <strong>{b.name}</strong>
            <span>{b.pack}</span>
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
  const more = !whole && !open && items.length > FIRST + 1;
  return (
    <section className="ab-group" data-kind={id} data-few={items.length < 5 || undefined} data-more={more || undefined} aria-labelledby={`group-${id}`}>
      <div className="ab-group-head">
        <h2 id={`group-${id}`}>{name}</h2>
        <GroupPicture id={id} />
      </div>
      <div className="ab-group-list">
        <Rows items={items} />
        {more && (
          <button type="button" className="ab-more" onClick={() => setOpen(true)}>
            Show all {items.length} {name.toLowerCase()}
          </button>
        )}
      </div>
    </section>
  );
}

const NOTE = <p className="ab-wrap ab-photo-note">Bags and packs in our photos may look different today.</p>;

/** The whole list, one kind to a band. The two shortest, at the end, share theirs. */
function Shelves() {
  const bands = [...GROUPS.slice(0, -2).map((g) => [g]), GROUPS.slice(-2)];
  return bands.map((band, i) => (
    <div key={band[0]!.id} className={i % 2 ? "ab-ground" : undefined}>
      <div className="ab-wrap ab-row" data-pair={band.length > 1 || undefined}>
        {band.map((g) => (
          <Group key={g.id} id={g.id} whole={false} />
        ))}
      </div>
    </div>
  ));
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
    set({ q: words });
    setBox({ words, address: words });
  };
  const type = (words: string) => {
    stopWaiting();
    setOpened("");
    setByLetter(words.length - box.words.length === 1);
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
    set({ show });
    setBox({ words: "", address: "" });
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
  // "Show what we matched" is for these words only. Any other search closes it again.
  const [opened, setOpened] = useState("");
  // While a word is still being typed it can look like one we don't know, so the page waits for a pause before it says so.
  // A pasted sentence is finished already.
  const [byLetter, setByLetter] = useState(false);
  const [paused, setPaused] = useState(words);
  useEffect(() => {
    const wait = window.setTimeout(() => setPaused(words), 600);
    return () => window.clearTimeout(wait);
  }, [words]);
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
  const { found, unsure } = useMemo(() => {
    if (!words || !find) return { found: null, unsure: false };
    const now = find(words);
    if (!now.unsure) return { found: now, unsure: false };
    if (now.matched && opened === words) return { found: now.matched, unsure: false };
    if (byLetter && paused !== words && /[\p{L}]$/u.test(box.words)) {
      // Until then it keeps the answer to the words before it, which was already on the page.
      const before = words.replace(/\s*\S+$/u, "");
      const then = before ? find(before) : null;
      if (then && !then.unsure) return { found: then, unsure: false };
    }
    return { found: now, unsure: true };
  }, [words, opened, paused, byLetter, box.words, find]);
  const matches = useRef<HTMLDivElement>(null);
  const showMatches = () => {
    setOpened(words);
    // The button goes, so the next Tab starts from the matches.
    matches.current?.focus({ preventScroll: true });
  };

  // On a phone the kinds run off the side, so the one chosen comes into view.
  const chips = useRef<HTMLDivElement>(null);
  const showChosen = () => {
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  };
  useEffect(showChosen, [show]);

  return (
    <div className="ab-range">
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
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                e.preventDefault();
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
          <p className="ab-diet">Allergies or a special diet? This list doesn’t show ingredients, so ask us.</p>
        </div>
      </div>
      <div ref={chips} className="ab-wrap ab-chips" role="group" aria-label="Kinds of bread" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && showChosen()}>
        <button type="button" aria-pressed={!show} onClick={showAll}>
          All
        </button>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => choose(g.id)}>
            {g.short}
          </button>
        ))}
      </div>

      <div className="ab-wrap ab-count" role="status" data-unsure={unsure || undefined}>
        {words && !find && <p>{missing ? "The search didn’t load. Ask us, or choose a kind above." : "Looking…"}</p>}
        {found && <p>{found.line}</p>}
        {found?.rest && <p className="ab-rest">{found.rest}</p>}
        {found?.note && found.note !== found.line && <p>{found.note}</p>}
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
        <div ref={matches} className="ab-wrap ab-found" tabIndex={-1}>
          <p className="ab-call">
            <button type="button" className="ab-button" onClick={() => openAsk(askSearch(words))}>
              Ask a question
            </button>
            <span>
              or call <a href={BUSINESS.tel}>{BUSINESS.phone}</a>
            </span>
          </p>
          {unsure && found?.matched && (
            <button type="button" className="ab-more" onClick={showMatches}>
              Show what we matched
            </button>
          )}
          {found && found.breads.length > 0 && <Rows items={found.breads} typed={words} open={openAsk} />}
          {found && found.breads.length > 0 && found.near.length > 0 && <h2>Not the same, but close</h2>}
          {found && found.near.length > 0 && <Rows items={found.near} closest typed={words} open={openAsk} />}
          {!found?.matched && (
            <button type="button" className="ab-more ab-every" onClick={showAll}>
              Show all {BREADS.length} items
            </button>
          )}
        </div>
      )}
    </div>
  );
}
