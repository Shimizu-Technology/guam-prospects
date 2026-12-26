import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps } from "react";
import { Search, X } from "lucide-react";
import { useLocation, useSearchParams } from "react-router";
import { Coke, Patch, Spot, type SpotShape } from "../art/art";
import type { Cutout as Pack } from "../art/Cutout";
import { GROUPS, isCoke, type Group, type GroupId, type Product } from "../data";
import { searchProducts } from "../find";
import { islandFor } from "../places";
import { useAsk } from "../useAsk";

// The outlines are the heaviest part of the page, so the words and the search box don't wait for them.
const Outlined = lazy(() => import("../art/Cutout").then((m) => ({ default: m.Cutout })));
const Cutout = (props: ComponentProps<typeof Pack>) => (
  <Suspense fallback={null}>
    <Outlined {...props} />
  </Suspense>
);

const SHAPES: SpotShape[] = ["shoulder", "cheek", "knee"];

function Shelf({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="shelf" data-shelf={items[0]?.group}>
      {items.map((p, i) => (
        <li key={p.id} className={p.lead ? "shelf-lead" : undefined}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="shelf-art">
              <Spot shape={SHAPES[i % SHAPES.length] ?? "cheek"} flip={i % 2 === 1} />
              {p.cut && <Cutout name={p.cut} tint={p.tint} alt="" style={{ height: `${p.tall}%` }} />}
            </span>
            <strong>{p.name}</strong>
            <span className="shelf-pack">{p.pack}</span>
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const FORM: Partial<Record<GroupId, string>> = { fountain: "Fountain", packaged: "Cans or bottles" };
/** The same drink comes for a fountain and in cans, so a search says which one each row is. */
function detail(p: Product, searching: boolean) {
  const form = searching ? FORM[p.group] : undefined;
  if (p.id === "dispensers" || p.id === "co2") return p.kind ?? "";
  const size = p.pack ? (p.group === "fountain" ? `${p.pack} syrup` : p.pack) : "";
  if (form && size) return p.group === "fountain" ? `${form}, ${size}` : size;
  if (form) return p.group === "packaged" && p.kind ? p.kind : p.kind ? `${form}, ${p.kind.replace(/^Fountain /, "").toLowerCase()}` : form;
  return size || p.kind || "Ask about sizes";
}

function Rows({ items, thumbs = false }: { items: Product[]; thumbs?: boolean }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="rows-text">
              <strong>{thumbs ? (p.full ?? p.name) : p.name}</strong>
              <span>{detail(p, thumbs)}</span>
            </span>
            {thumbs && p.cut && <Cutout name={p.cut} tint={p.tint} alt="" className="rows-cut" />}
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Brands with no published items or sizes: only names, and the note above says what a tap does. */
function Names({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="tap">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            {p.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Section({ group, items }: { group: Group; items: Product[] }) {
  const packs = items.filter((p) => p.cut);
  const names = group.id === "more" ? items : group.id === "dairy" ? items.filter((p) => !p.cut) : [];
  return (
    <section className="grp" aria-labelledby={`g-${group.id}`}>
      <div className="grp-head">
        <h2 id={`g-${group.id}`}>
          <Patch name={group.id} hug>
            {group.title}
          </Patch>
        </h2>
        {group.note && <p>{group.note}</p>}
      </div>
      {packs.length > 0 && <Shelf items={packs} />}
      {group.id === "dairy" && names.length > 0 && <p className="grp-also">We also carry two dairy brands. Tap one to ask which items we bring in.</p>}
      {names.length > 0 && <Names items={names} />}
      {packs.length === 0 && names.length === 0 && <Rows items={items} />}
    </section>
  );
}

export function ProductsPage() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const chips = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fromUrl = params.get("q") ?? "";
  // The box keeps its own text, so the cursor stays put while the address catches up.
  const [q, setQ] = useState(fromUrl);
  const { key: visit, state } = useLocation();
  const [seen, setSeen] = useState(visit);
  if (seen !== visit) {
    setSeen(visit);
    // Came from a link or the Back button, not from this page's own controls.
    if (!(state as { own?: boolean } | null)?.own) setQ(fromUrl);
  }
  const typed = q.trim();
  const show = GROUPS.find((g) => g.id === params.get("show"))?.id ?? null;
  const { items: found, near, say, flavor } = searchProducts(typed, show);
  const elsewhere = show && typed && found.length === 0 ? searchProducts(typed, null) : null;
  const short = typed.length > 24 ? `${typed.slice(0, 24)}…` : typed;
  const place = islandFor(params.get("place"));

  function drop(...keys: string[]) {
    const next = new URLSearchParams(window.location.search);
    keys.forEach((key) => next.delete(key));
    setParams(next, { replace: true, state: { own: true } });
  }
  function set(key: "q" | "show", value: string) {
    if (key === "q") setQ(value);
    // Read the live address: params can be one render behind when typing or tapping fast.
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, state: { own: true } });
  }

  // Keep the chosen filter in view in the sideways row.
  useEffect(() => {
    const row = chips.current;
    const on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - 20 });
  }, [show]);

  // Changing the search or filter from halfway down starts the new list at its top.
  const last = useRef(`${typed}|${show}`);
  useEffect(() => {
    const now = `${typed}|${show}`;
    if (last.current === now) return;
    last.current = now;
    const top = (start.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  }, [typed, show]);

  // The bar takes the dark ground while the Coca-Cola half is under it.
  const [dark, setDark] = useState(false);
  const half = useRef<HTMLDivElement>(null);
  const listing = !typed;
  useEffect(() => {
    const el = half.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setDark(Boolean(entry?.isIntersecting)), { rootMargin: "0px 0px -96% 0px" });
    watch.observe(el);
    return () => {
      watch.disconnect();
      setDark(false);
    };
  }, [listing, show]);

  const sides = (["foremost", "coke"] as const).map((side) => ({
    side,
    groups: GROUPS.filter((g) => g.side === side)
      .map((group) => ({ group, items: found.filter((p) => p.group === group.id) }))
      .filter((g) => g.items.length > 0),
  }));

  const chip = (id: GroupId | null, label: string) => (
    <button key={label} type="button" aria-pressed={show === id} onClick={() => set("show", id ?? "")}>
      {label}
    </button>
  );

  return (
    <div className="products" data-searching={typed ? "" : undefined}>
      <div className="find">
        <h1>What we supply</h1>
        <p>Find a product, tap it, and ask us about it.</p>
      </div>
      <div ref={start} />
      <div className={dark ? "bar on-dark" : "bar"} data-dark={dark ? "" : undefined}>
        <div className="find-box">
          <Search size={22} aria-hidden="true" />
          <input ref={input} type="search" aria-label="Search products" placeholder="Try milk, Sprite or 5 gal" value={q} onChange={(e) => set("q", e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                set("q", "");
                input.current?.focus();
              }}
            >
              <X size={22} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="chips" ref={chips} role="group" aria-label="Show only">
          {chip(null, "All")}
          {GROUPS.map((g) => chip(g.id, g.short))}
        </div>
      </div>
      {place && (
        <p className="for">
          Your questions will say <strong>{place.name}</strong>.{" "}
          <button type="button" onClick={() => drop("place")}>
            Clear
          </button>
        </p>
      )}
      <p className="count" role="status">
        {typed || show ? (found.length === 0 ? "No matches" : say ? `No “${typed}” on this list.` : flavor ? `“${typed}” is only a flavor here:` : near ? `No exact match for “${typed}”. The closest we list:` : `${found.length} ${found.length === 1 ? "match" : "matches"}`) : ""}
      </p>

      {found.length === 0 && (
        <div className="none">
          <h2>No “{typed}” on this list.</h2>
          {elsewhere && elsewhere.items.length > 0 ? (
            <>
              <p>{elsewhere.near ? "There’s something close" : `There ${elsewhere.items.length === 1 ? "is 1 match" : `are ${elsewhere.items.length} matches`}`} in our other lines.</p>
              <p className="btns">
                <button type="button" className="btn-red" onClick={() => set("show", "")}>
                  Search everything
                </button>
              </p>
            </>
          ) : (
            <>
              <p>The list isn’t everything. Ask us and we’ll tell you if we carry it.</p>
              <p className="btns">
                <button type="button" className="btn-red" onClick={() => ask(`find:${typed}`)}>
                  Ask about “{short}”
                </button>
                <button
                  type="button"
                  className="btn-line"
                  onClick={() => {
                    setQ("");
                    drop("q", "show");
                  }}
                >
                  See the whole list
                </button>
              </p>
            </>
          )}
          <Spot shape="cheek" />
        </div>
      )}

      {typed
        ? found.length > 0 && (
            <div className="hits">
              {say && <p className="hits-say">{say}</p>}
              <Rows items={found} thumbs />
              <p>
                {near ? "Not what you need?" : "Don’t see a size or flavor?"}{" "}
                <button type="button" onClick={() => ask(`find:${typed}`)}>
                  Ask about “{short}”
                </button>
              </p>
              {found.some(isCoke) && (
                <p>
                  Questions about <Coke /> lines go to Foremost and <Coke /> Guam. They share one number.
                </p>
              )}
            </div>
          )
        : sides.map(
            ({ side, groups }) =>
              groups.length > 0 && (
                <div key={side} ref={side === "coke" ? half : undefined} id={side === "coke" ? "coca-cola" : "foremost"} className={`side side-${side}${side === "coke" ? " on-dark" : ""}`}>
                  {side === "coke" && (
                    <p className="side-note">
                      <Coke /> lines we supply. Your question goes to Foremost and <Coke /> Guam, who share one number.
                    </p>
                  )}
                  {groups.map(({ group, items }) => (
                    <Section key={group.id} group={group} items={items} />
                  ))}
                </div>
              ),
          )}
    </div>
  );
}
