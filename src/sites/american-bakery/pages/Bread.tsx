import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { croutonsAndCrumbs, mixedBuns, pie, twoLoaves, type Picture } from "../art/groupScenes";
import { Still } from "../art/Still";
import { askAbout, useAsk } from "../ask";
import { BREADS, BUSINESS, GROUPS, type Bread, type GroupId } from "../data";
import site from "../site.json";

const tidy = (s: string) => s.toLowerCase().replace(/hot\s*dogs?/g, "hotdog").replace(/(\d)\s*(oz|inch|in)\b/g, "$1$2").replace(/[^a-z0-9]+/g, " ").trim();
const words = (b: Bread) => tidy(`${b.name} ${b.pack} ${b.also ?? ""} ${GROUPS.find((g) => g.id === b.group)?.name ?? ""}`);
const INDEX = BREADS.map((b) => ({ bread: b, text: words(b) }));
const FIRST = 4;

function find(query: string) {
  // "buns" should find "bun", and the other way around.
  const terms = tidy(query).split(" ").filter(Boolean).map((t) => (t.length > 3 ? t.replace(/(es|s)$/, "") : t));
  return INDEX.filter(({ text }) => terms.every((t) => text.includes(t))).map(({ bread }) => bread);
}

const DRAWN: Partial<Record<GroupId, { make: () => Picture; label: string }>> = {
  loaves: { make: twoLoaves, label: "Drawing of a wheat loaf and a white loaf, both sliced." },
  crumbs: { make: croutonsAndCrumbs, label: "Drawing of a pile of croutons beside a heap of bread crumbs." },
  buns: { make: mixedBuns, label: "Drawing of a King bun, a seeded bun and three hot dog buns." },
  pies: { make: pie, label: "Drawing of a pumpkin pie with a crimped crust." },
};
const PHOTOS: Partial<Record<GroupId, { name: string; alt: string }>> = {
  rolls: { name: "pan-de-sal", alt: "Pan de sal in its bag" },
  flat: { name: "focaccia", alt: "A round focaccia in its bag" },
  sweet: { name: "cinnamon", alt: "Iced cinnamon rolls on a baking tray" },
};

function GroupPicture({ id }: { id: GroupId }) {
  const drawn = DRAWN[id];
  const picture = useMemo(() => drawn?.make(), [drawn]);
  if (drawn && picture) return <Still className="ab-group-art" scene={picture.scene} camera={picture.camera} label={drawn.label} />;
  const photo = PHOTOS[id];
  if (!photo) return null;
  return (
    <div className="ab-group-art" data-photo={id}>
      <SitePhoto slug={site.slug} name={photo.name} alt={photo.alt} sizes="(max-width: 900px) 100vw, 30vw" />
    </div>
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

function Group({ id, name, items, whole }: { id: GroupId; name: string; items: Bread[]; whole: boolean }) {
  const [open, setOpen] = useState(false);
  const more = !whole && !open && items.length > FIRST + 1;
  return (
    <section className="ab-group" data-more={more || undefined} data-short={items.length < 5 || undefined} aria-labelledby={`group-${id}`}>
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

export function BreadPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id;
  const chips = useRef<HTMLDivElement>(null);

  function set(next: { q?: string; show?: GroupId }) {
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.show) p.set("show", next.show);
    setParams(p, { replace: true, preventScrollReset: true });
  }

  useEffect(() => {
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && on) row.scrollTo({ left: on.offsetLeft - 20 });
  }, [show]);

  const found = useMemo(() => (query.trim() ? find(query) : null), [query]);

  return (
    <div className="ab-range">
      <div className="ab-wrap ab-range-head">
        <h1>All {BREADS.length} breads, buns and pies</h1>
        <div className="ab-search" role="search">
          <label htmlFor="ab-q">Find a bread</label>
          <input id="ab-q" type="search" value={query} placeholder="burger, 24 oz, pan de sal" autoComplete="off" onChange={(e) => set({ q: e.target.value })} />
          {query && (
            <button type="button" onClick={() => set({})}>
              Clear
            </button>
          )}
        </div>
      </div>
      <div className="ab-chips" ref={chips} role="group" aria-label="Kinds of bread">
        <button type="button" aria-pressed={!show && !query} onClick={() => set({})}>
          All
        </button>
        {GROUPS.map((g) => (
          <button key={g.id} type="button" aria-pressed={show === g.id} onClick={() => set({ show: g.id })}>
            {g.short}
          </button>
        ))}
      </div>

      <div className="ab-wrap ab-range-body">
        <p className="ab-count" role="status">
          {found ? (found.length ? `${found.length} ${found.length === 1 ? "bread matches" : "breads match"} “${query.trim()}”` : "") : ""}
        </p>
        {found ? (
          found.length ? (
            <Rows items={found} />
          ) : (
            <div className="ab-none">
              <h2>No bread here called “{query.trim()}”</h2>
              <p>
                Try a shorter word like “bun” or “wheat”, or call us and ask for it: <a href={BUSINESS.tel}>{BUSINESS.phone}</a>
              </p>
              <button type="button" className="ab-button" onClick={() => set({})}>
                Show every bread
              </button>
            </div>
          )
        ) : (
          GROUPS.filter((g) => !show || g.id === show).map((g) => <Group key={g.id} id={g.id} name={g.name} items={BREADS.filter((b) => b.group === g.id)} whole={!!show} />)
        )}
      </div>
    </div>
  );
}
