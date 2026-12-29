import { screenHeight } from "../../screenHeight";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { Band } from "./art/Cup";
import { MachineDrawing } from "./art/Machine";
import { half } from "./art/geometry";
import { LABEL_Y, VIEW } from "./art/view";
import { askProduct, useAsk } from "./ask";
import { countIn, ESPRESSO, LAYERS, MACHINE_BRANDS, PRODUCTS, product, warnings, type BandId, type Layer } from "./data";
import { PackPhoto, packsToWarm } from "./pics";
import { PRINTABLE } from "./print";
import { warmPhotos } from "../../kit/warmPhotos";
import { placesOf, slideFrom, stopSliding, type Places } from "./settle";

const ORDER: BandId[] = ["cups", ...LAYERS.map((l) => l.id), "machines"];

const pct = (n: number) => `${((n / 480) * 100).toFixed(3)}%`;

/** Bands overlap by the depth of one curved edge, so the closed drink has no seams. */
function overlap(i: number): string {
  if (i === 0) return "0";
  const here = ORDER[i];
  const above = ORDER[i - 1];
  return here && above ? pct(VIEW[here].top - VIEW[above].bottom) : "0";
}

/** On wide screens the drink comes apart inside this much room, in pixels above and below where it stands shut. */
const ROOM = { up: 36, down: 44 };

/** Where one layer sits when layer `at` is held at `y`: the rest move off it, and never past the room there is. */
function place(i: number, at: number, y: number): number {
  if (at < 0 || i === at) return y;
  return Math.round(i < at ? y - (y + ROOM.up) * 0.66 : y + (ROOM.down - y) * 0.52);
}

/** Space added over the drink on a phone, by history entry, so Back finds the page the height it was. */
const spaces = new Map<string, number>();

const WIDE = "(min-width: 768px)";

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

function LayerDetail({ layer, wide }: { layer: Layer; wide: boolean }) {
  const ask = useAsk();
  const total = countIn(layer.id);
  const brands = [...new Set(PRODUCTS.filter((p) => p.layer === layer.id).map((p) => p.brand))];
  return (
    <>
      {wide && <p className="tbs-detail-line">{layer.line}</p>}
      <ul className="tbs-picks">
        {layer.first.map((id, i) => {
          const p = product(id);
          return (
            <li key={id} style={{ "--i": i } as CSSProperties}>
              <button type="button" onClick={() => ask(askProduct(p))}>
                <span className="tbs-pick-name">{p.name}</span>
                <span className="tbs-pick-meta">
                  {p.brand}
                  {` · ${p.pack || "Ask for sizes"}`}
                  {warnings(p).map((line) => (
                    <span key={line} className="tbs-row-warn">
                      {line}
                    </span>
                  ))}
                </span>
                <PackPhoto p={p} />
                <span className="tbs-pick-ask">Ask</span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* On a phone the items come first, so one is on the screen as soon as the layer opens. */}
      {!wide && <p className="tbs-detail-line">{layer.line}</p>}
      {brands.length > 3 && <p className="tbs-detail-brands">{brands.join(", ")}</p>}
      {total > layer.first.length ? (
        <Link className="tbs-go" to={`/archway/range?layer=${layer.id}`}>
          See all {total} {layer.noun}
        </Link>
      ) : (
        <Link className="tbs-go" to="/archway/range">
          See everything we carry
        </Link>
      )}
    </>
  );
}

const PRINTED = "Your café’s logo, printed on any of these.";

function detailFor(id: BandId, wide: boolean): { title: string; body: ReactNode } {
  if (id === "cups")
    return {
      title: "The cup, printed",
      body: (
        <>
          {wide && <p className="tbs-detail-line">{PRINTED}</p>}
          <ul className="tbs-prints">
            {PRINTABLE.map(({ item, label }, i) => (
              <li key={item} style={{ "--i": i } as CSSProperties}>
                <Link to={`/archway/printing?item=${item}`}>{label}</Link>
              </li>
            ))}
          </ul>
          {!wide && <p className="tbs-detail-line">{PRINTED}</p>}
          <Link className="tbs-go" to="/archway/printing">
            Try your café’s name on them
          </Link>
        </>
      ),
    };
  const toMachines = (
    <Link className="tbs-go" to="/archway/machines">
      Ask about a machine or service
    </Link>
  );
  if (id === "machines")
    return {
      title: "The machine behind it",
      body: (
        <>
          {!wide && toMachines}
          <p className="tbs-detail-line">
            Coffee machines, blenders and rapid ovens. We sell and install them, and factory-trained technicians service them.
          </p>
          <p className="tbs-detail-brands">{MACHINE_BRANDS.join(", ")}</p>
          {wide && toMachines}
          <div className="tbs-detail-art" aria-hidden="true">
            <MachineDrawing />
          </div>
        </>
      ),
    };
  const layer = LAYERS.find((l) => l.id === id)!;
  return { title: layer.name, body: <LayerDetail layer={layer} wide={wide} /> };
}

interface Lettering {
  label: string;
  on: string;
  count?: number;
  hint: string;
}

const LABELS = {
  cups: { label: "Cups & printing", on: ESPRESSO, hint: "Cups & printing" },
  machines: { label: "Machines & service", on: ESPRESSO, hint: "Machines & service" },
  ...Object.fromEntries(
    LAYERS.map((l) => [l.id, { label: l.short, on: l.on, count: countIn(l.id), hint: `${l.name}, ${countIn(l.id)} items` }]),
  ),
} as Record<BandId, Lettering>;

/** Beside the shut cup on wide screens: how many things are in each layer. It belongs to the layer, so it opens it too. */
function Callout({ id }: { id: BandId }) {
  const layer = LAYERS.find((l) => l.id === id);
  if (!layer) return null;
  const { top, bottom } = VIEW[id];
  const y = LABEL_Y[layer.id] - 8;
  return (
    <span className="tbs-callout" aria-hidden="true" style={{ "--at": `${((y - top) / (bottom - top)) * 100}%`, "--edge": (240 + half(y) + 16) / 480 } as CSSProperties}>
      <b>{countIn(layer.id)}</b> {layer.noun}
    </span>
  );
}

/** Up and Down step through the layers, whatever is open between them. */
function step(e: KeyboardEvent<HTMLDivElement>) {
  const buttons = [...e.currentTarget.querySelectorAll<HTMLElement>(".tbs-band-button")];
  const at = buttons.indexOf(e.target as HTMLElement);
  if (at < 0) return;
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: buttons.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  buttons[to]?.focus();
}

/** The opening: a drink that comes apart. Phones open the gap in place; wide screens pull the layer out. */
export function Drink() {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const root = useRef<HTMLDivElement>(null);
  const tapped = useRef<{ band: HTMLElement; top: number; places: Places } | null>(null);
  // The open layer lives in the address, so Back puts the last one back.
  const open = ORDER.find((id) => id === params.get("layer")) ?? null;
  const at = open ? ORDER.indexOf(open) : -1;
  // The picked layer stays under the pointer, wherever the last pick had left it. The others move.
  const [stand, setStand] = useState({ at, y: 0 });
  if (stand.at !== at) setStand({ at, y: at < 0 ? stand.y : place(at, stand.at, stand.y) });

  /** Everything on a phone that has to slide when a layer opens or shuts: the layers, and what's on either side of the drink. */
  function movers(): HTMLElement[] {
    const drink = root.current;
    const hero = drink?.closest("section");
    if (!drink || !hero) return [];
    return [...drink.querySelectorAll<HTMLElement>(".tbs-band"), ...hero.querySelectorAll<HTMLElement>(".tbs-hero-copy, .tbs-hero-more"), hero.nextElementSibling].filter((el) => el instanceof HTMLElement);
  }

  function pick(id: BandId, button: HTMLElement) {
    const band = button.parentElement!;
    const places = placesOf(wide ? [band] : movers());
    tapped.current = { band, top: places.get(band)!, places };
    // Tell the shell where this entry is scrolled to before leaving it; a busy phone may not have said yet.
    window.dispatchEvent(new Event("scroll"));
    setParams(id === open ? {} : { layer: id }, { preventScrollReset: true });
  }

  // On wide screens the picked layer slides out from under the pointer's exact spot, and its neighbor can edge onto it.
  // Another click in the same place still means the same layer.
  const spot = useRef<{ id: BandId; x: number; y: number } | null>(null);
  useEffect(() => {
    if (!wide) return;
    document.addEventListener("click", again, true);
    return () => document.removeEventListener("click", again, true);
  });
  function again(e: MouseEvent) {
    const at = e.target as Element;
    if (e.detail === 0 || at.closest("a, input, [role=dialog], button:not(.tbs-band-button)")) return;
    const x = e.clientX + window.scrollX;
    const y = e.clientY + window.scrollY;
    const last = spot.current;
    const button = last && root.current?.querySelector<HTMLElement>(`[data-band="${last.id}"] .tbs-band-button`);
    if (last && button && (open === null || open === last.id) && Math.hypot(x - last.x, y - last.y) < 8) {
      e.stopPropagation();
      pick(last.id, button);
      return;
    }
    const id = at.closest<HTMLElement>(".tbs-band-button")?.parentElement?.dataset.band;
    spot.current = id ? { id: id as BandId, x, y } : null;
  }

  // Escape puts the open layer back, from the cup or from what's beside it.
  useEffect(() => {
    if (!open) return;
    const close = (e: globalThis.KeyboardEvent) => {
      const at = e.target as Element | null;
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
      // Safari doesn't focus a clicked button; it focuses whatever is around it, up to the page itself.
      const inside = root.current?.contains(at);
      if (!inside && !at?.contains(root.current)) return;
      const button = root.current?.querySelector<HTMLElement>(`[data-band="${open}"] .tbs-band-button`);
      if (!button) return;
      if (inside) button.focus({ preventScroll: true });
      pick(open, button);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  });

  // On a phone the layer above shuts as this one opens. Do both at once, and hold the tapped layer where the thumb is.
  const { key } = useLocation();
  const how = useNavigationType();
  const last = useRef({ key, open });
  useLayoutEffect(() => {
    const drink = root.current;
    const held = tapped.current;
    const before = last.current;
    tapped.current = null;
    last.current = { key, open };
    if (!drink) return;
    const space = spaces.get(key);
    if (!wide && !held && space) drink.style.paddingTop = `${space}px`;
    if (before.open === open) return;
    if (!wide) {
      // The page is at its full height at once, so Back can return to the right place on it. Then the layers slide there.
      stopSliding();
      if (held || !space) drink.style.paddingTop = "";
      const moved = () => (held?.band ?? drink).getBoundingClientRect().top - (held?.top ?? 0);
      const by = moved();
      if (held && Math.abs(by) > 1) window.scrollBy({ top: by, behavior: "instant" });
      // The page can't scroll above its top, so there the lid comes down to the layer instead.
      const short = held ? -moved() : 0;
      if (short > 1) {
        drink.style.paddingTop = `${short}px`;
        spaces.set(key, short);
      }
      // The page never moves after that. A second tap in the same place is the same layer, and what's below it is a scroll away.
      const hero = drink.closest<HTMLElement>("section");
      if (held && hero) {
        hero.dataset.moving = "";
        slideFrom(held.places, () => delete hero.dataset.moving);
      }
    }
    // Back and Forward leave focus on the layer they changed.
    if (!held && how === "POP" && before.key !== key) drink.querySelector<HTMLElement>(`[data-band="${open ?? before.open}"] .tbs-band-button`)?.focus({ preventScroll: true });
  }, [open, wide, key, how]);

  // Low on a phone, a layer can open with its contents still off the screen. Then the layer itself says where they are.
  const [below, setBelow] = useState(false);
  useEffect(() => {
    if (wide || !open) return;
    const look = () => {
      const inner = root.current?.querySelector(`[data-band="${open}"] .tbs-detail-inner`);
      setBelow(inner !== null && inner !== undefined && inner.getBoundingClientRect().top + 56 > window.innerHeight);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      setBelow(false);
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [open, wide]);

  // On its side, a phone shows the list from the layer they tapped. A long one from a low layer needs more page under it.
  useLayoutEffect(() => {
    const drink = root.current;
    if (!drink) return;
    const fit = () => {
      drink.style.marginBottom = "";
      const list = open && window.matchMedia("(min-width: 768px)").matches && screenHeight() <= 480 ? drink.querySelector(`#tbs-detail-${open} .tbs-detail-inner`) : null;
      const over = list ? list.getBoundingClientRect().bottom - drink.getBoundingClientRect().bottom : 0;
      if (over > 0) drink.style.marginBottom = `${Math.ceil(over) + 44}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, wide]);

  // Once they've scrolled past it, trade that space for scroll. Nothing on screen moves.
  useEffect(() => {
    let idle = 0;
    const settle = () => {
      const space = parseFloat(root.current?.style.paddingTop || "0");
      if (!root.current || space === 0 || window.scrollY < space) return;
      root.current.style.paddingTop = "";
      spaces.delete(window.history.state?.key ?? "default");
      window.scrollBy({ top: -space, behavior: "instant" });
    };
    const later = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 180);
    };
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("scroll", later);
    };
  }, []);

  // What each layer opens on, here before the first tap.
  useEffect(() => warmPhotos("archway", packsToWarm(LAYERS.flatMap((l) => l.first))), []);

  const detail = (id: BandId) => {
    const { title, body } = detailFor(id, wide);
    const { count } = LABELS[id];
    return (
      <div
        key={id}
        className="tbs-detail"
        id={`tbs-detail-${id}`}
        data-for={id}
        data-open={id === open || undefined}
        role="region"
        aria-label={title}
        inert={id !== open}
      >
        <div className="tbs-detail-inner">
          <h2>
            {title}
            {count !== undefined && <span>{count}</span>}
          </h2>
          {body}
        </div>
      </div>
    );
  };

  return (
    <div className="tbs-drink" data-open={open ?? undefined} ref={root} onKeyDown={step}>
      {ORDER.map((id, i) => {
        const isOpen = id === open;
        const { label, on, hint } = LABELS[id];
        const color = LAYERS.find((l) => l.id === id)?.color;
        return (
          <div
            key={id}
            className="tbs-band"
            data-band={id}
            data-state={at < 0 ? "still" : isOpen ? "open" : i < at ? "above" : "below"}
            style={{ marginTop: overlap(i), zIndex: ORDER.length - i, "--layer": color, "--y": `${place(i, stand.at, stand.y)}px`, "--from": (VIEW[id].top - VIEW.cups.top) / 480 } as CSSProperties}
          >
            <button
              type="button"
              className="tbs-band-button"
              aria-expanded={isOpen}
              aria-controls={`tbs-detail-${id}`}
              aria-label={hint}
              onClick={(e) => pick(id, e.currentTarget)}
            >
              <Band id={id} label={label} on={on} open={isOpen} below={isOpen && below} />
              {wide && <Callout id={id} />}
            </button>
            {/* Beside the drink on wide screens, but still next in line for Tab. */}
            {detail(id)}
          </div>
        );
      })}
    </div>
  );
}

/** The same drink, small, as the filter on the full list. */
export function DrinkFilter({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  return (
    <div className="tbs-mini" role="group" aria-label="Filter by layer">
      <div className="tbs-mini-lid" aria-hidden="true">
        <Band id="cups" label="" on={ESPRESSO} lettered={false} />
      </div>
      {LAYERS.map((l, i) => (
        <button
          key={l.id}
          type="button"
          aria-pressed={value === l.id}
          aria-label={`${l.name}, ${countIn(l.id)} items`}
          data-dim={value !== "" && value !== l.id ? "" : undefined}
          style={{ marginTop: pct(VIEW[l.id].top - VIEW[LAYERS[i - 1]?.id ?? "cups"].bottom), zIndex: 9 - i }}
          onClick={() => onPick(value === l.id ? "" : l.id)}
        >
          <Band id={l.id} label={`${l.short} ${countIn(l.id)}`} on={l.on} />
        </button>
      ))}
    </div>
  );
}
