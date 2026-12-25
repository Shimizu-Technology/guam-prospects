import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { croutonsAndCrumbs, mixedBuns, twoLoaves, type Picture } from "../art/groupScenes";
import { Still } from "../art/Still";
import { askAbout, useAsk } from "../ask";
import { BREADS, BUSINESS, GROUPS, type Bread, type GroupId } from "../data";
import { find } from "../search";
import site from "../site.json";

const FIRST = 3;

const DRAWN: Partial<Record<GroupId, { make: () => Picture; label: string }>> = {
  loaves: { make: twoLoaves, label: "Drawing of a wheat loaf and a white loaf, both sliced." },
  crumbs: { make: croutonsAndCrumbs, label: "Drawing of a pile of croutons beside a heap of bread crumbs." },
  buns: { make: mixedBuns, label: "Drawing of a King bun, a seeded bun and three hot dog buns." },
};
const PHOTOS: Partial<Record<GroupId, { name: string; alt: string; bag?: boolean }>> = {
  rolls: { name: "butter-roll", alt: "A tray of butter rolls in its wrapper", bag: true },
  flat: { name: "focaccia", alt: "A round focaccia in its bag", bag: true },
  sweet: { name: "cinnamon-wide", alt: "Iced cinnamon rolls on a baking tray" },
};

function GroupPicture({ id }: { id: GroupId }) {
  const drawn = DRAWN[id];
  if (drawn) return <Still className="ab-group-art" make={drawn.make} label={drawn.label} />;
  const photo = PHOTOS[id];
  if (!photo) return null;
  return (
    <figure>
      <div className="ab-group-art" data-photo={id}>
        <SitePhoto slug={site.slug} name={photo.name} alt={photo.alt} sizes="(max-width: 900px) 100vw, 45vw" />
      </div>
      {photo.bag && <figcaption className="ab-photo-note">Bags may look different today.</figcaption>}
    </figure>
  );
}

function Rows({ items }: { items: Bread[] }) {
  const ask = useAsk();
  return (
    <ul className="ab-rows">
      {items.map((b) => (
        <li key={b.name}>
          <button type="button" onClick={() => ask(askAbout(b))} aria-label={`Ask about ${b.name}, ${b.pack}`}>
            <strong>{b.name}</strong>
            <span>{b.pack}</span>
            <em aria-hidden="true">Ask</em>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Group({ id, whole, also, children }: { id: GroupId; whole: boolean; also?: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const name = GROUPS.find((g) => g.id === id)!.name;
  const items = BREADS.filter((b) => b.group === id);
  const more = !whole && !open && items.length > FIRST + 1;
  return (
    <section className={also ? "ab-group-also" : "ab-group"} data-more={more || undefined} aria-labelledby={`group-${id}`}>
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
        {children}
      </div>
    </section>
  );
}

/** The whole list. Long shelves stand alone, short ones share a row. */
function Shelves() {
  return (
    <>
      <div className="ab-wrap ab-row">
        <Group id="loaves" whole={false} />
      </div>
      <div className="ab-ground">
        <div className="ab-wrap ab-row">
          <Group id="buns" whole={false} />
        </div>
      </div>
      <div className="ab-wrap ab-row">
        <Group id="rolls" whole={false} />
      </div>
      <div className="ab-ground">
        <div className="ab-wrap ab-row ab-pair">
          <Group id="crumbs" whole={false} />
          <Group id="flat" whole={false} />
        </div>
      </div>
      <div className="ab-wrap ab-row">
        <Group id="sweet" whole={false}>
          <Group id="pies" whole={false} also />
        </Group>
      </div>
    </>
  );
}

export function BreadPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id;

  const navigate = useNavigate();
  // The box keeps its own words, because the page can lag a few letters behind fast typing. Once the
  // page has caught up with the address (or Back or a link changed it), the box follows.
  const [box, setBox] = useState({ words: query, address: query });
  const settled = (new URLSearchParams(window.location.search).get("q") ?? "") === query;
  if (settled && box.address !== query) setBox({ words: query, address: query });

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
  const type = (words: string) => {
    setBox((b) => ({ ...b, words }));
    set({ q: words });
  };
  const showAll = () => (cameFrom() === "list" && window.location.search ? navigate(-1) : set({}));

  const words = query.trim();
  const found = useMemo(() => (words ? find(words) : null), [words]);
  const count = found?.breads.length ?? 0;

  // On a phone the kinds run off the side, so the one chosen comes into view.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, [show]);

  return (
    <div className="ab-range">
      <div className="ab-wrap ab-range-head">
        <h1>All {BREADS.length} breads, buns and pies</h1>
        <div className="ab-search" role="search">
          <label htmlFor="ab-q">Find a bread</label>
          <input id="ab-q" type="search" value={box.words} placeholder="pan de sal, 24 oz" autoComplete="off" onChange={(e) => type(e.target.value)} />
          {box.words && (
            <button type="button" onClick={showAll}>
              Clear
            </button>
          )}
        </div>
      </div>
      <div ref={chips} className="ab-wrap ab-chips" role="group" aria-label="Kinds of bread">
        <button type="button" aria-pressed={!show} onClick={showAll}>
          All
        </button>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => set({ show: g.id })}>
            {g.short}
          </button>
        ))}
      </div>

      <p className="ab-wrap ab-count" role="status">
        {!count ? "" : found?.nearest ? `We don’t list “${words}”. Closest we list:` : `${count} of all ${BREADS.length} breads ${count === 1 ? "matches" : "match"} “${words}”`}
      </p>
      {!found && !show && <Shelves />}
      {!found && show && (
        <div className="ab-wrap ab-row">
          <Group key={show} id={show} whole />
        </div>
      )}
      {found && (
        <div className="ab-wrap ab-row">
          {count ? (
            <Rows items={found.breads} />
          ) : (
            <div className="ab-none">
              <h2>We don’t list “{words}” online</h2>
              <p>
                {found.baked ? "We say we bake these, but they aren’t in our online list. Call and ask:" : "Call and ask:"} <a href={BUSINESS.tel}>{BUSINESS.phone}</a>
              </p>
              <button type="button" className="ab-button" onClick={showAll}>
                Show every bread
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
