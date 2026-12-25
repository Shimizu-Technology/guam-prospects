import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { Band } from "./art/Cup";
import { MachineDrawing } from "./art/Machine";
import { VIEW } from "./art/view";
import { askProduct, useAsk } from "./ask";
import { countIn, ESPRESSO, LAYERS, MACHINE_BRANDS, PRODUCTS, product, type BandId, type Layer } from "./data";
import { PRINTABLE } from "./print";

const ORDER: BandId[] = ["cups", ...LAYERS.map((l) => l.id), "machines"];

const pct = (n: number) => `${((n / 480) * 100).toFixed(3)}%`;

/** Bands overlap by the depth of one curved edge, so the closed drink has no seams. */
function overlap(i: number): string {
  if (i === 0) return "0";
  const here = ORDER[i];
  const above = ORDER[i - 1];
  return here && above ? pct(VIEW[here].top - VIEW[above].bottom) : "0";
}

const SHUT = "none";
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

function LayerDetail({ layer }: { layer: Layer }) {
  const ask = useAsk();
  const total = countIn(layer.id);
  const brands = [...new Set(PRODUCTS.filter((p) => p.layer === layer.id).map((p) => p.brand))];
  return (
    <>
      <p className="tbs-detail-line">{layer.line}</p>
      <ul className="tbs-picks">
        {layer.first.map((id) => {
          const p = product(id);
          return (
            <li key={id}>
              <button type="button" onClick={() => ask(askProduct(p))}>
                <span className="tbs-pick-name">{p.name}</span>
                <span className="tbs-pick-meta">
                  {p.brand}
                  {` · ${p.pack || "Ask for sizes"}`}
                </span>
                <span className="tbs-pick-ask">Ask</span>
              </button>
            </li>
          );
        })}
      </ul>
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

/** Beside the closed cup on wide screens: the whole drink at a glance. */
function Overview({ shown }: { shown: boolean }) {
  return (
    <div className="tbs-detail" data-for="all" data-open={shown || undefined} role="region" aria-label="The whole cup" inert={!shown}>
      <div className="tbs-detail-clip">
        <div className="tbs-detail-inner">
          <h2>
            The whole cup<span>{PRODUCTS.length}</span>
          </h2>
          <p className="tbs-detail-line">Everything we list, by layer. Pick one on the cup to pull it out.</p>
          <ul className="tbs-overview">
            {LAYERS.map((l) => (
              <li key={l.id}>
                <Link to={`/archway/range?layer=${l.id}`} style={{ "--layer": l.color } as CSSProperties}>
                  {l.name} <span>{countIn(l.id)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="tbs-go" to="/archway/range">
            See all {PRODUCTS.length} items
          </Link>
        </div>
      </div>
    </div>
  );
}

function detailFor(id: BandId): { title: string; body: ReactNode } {
  if (id === "cups")
    return {
      title: "The cup, printed",
      body: (
        <>
          <p className="tbs-detail-line">
            Your café’s logo, printed on any of these.
          </p>
          <ul className="tbs-prints">
            {PRINTABLE.map(({ item, label }) => (
              <li key={item}>{label}</li>
            ))}
          </ul>
          <Link className="tbs-go" to="/archway/printing">
            Try your café’s name on them
          </Link>
        </>
      ),
    };
  if (id === "machines")
    return {
      title: "The machine behind it",
      body: (
        <>
          <p className="tbs-detail-line">
            Coffee machines, blenders and rapid ovens. We sell and install them, and factory-trained technicians service them.
          </p>
          <p className="tbs-detail-brands">{MACHINE_BRANDS.join(", ")}</p>
          <Link className="tbs-go" to="/archway/machines">
            Ask about a machine or service
          </Link>
          <div className="tbs-detail-art" aria-hidden="true">
            <MachineDrawing />
          </div>
        </>
      ),
    };
  const layer = LAYERS.find((l) => l.id === id)!;
  return { title: layer.name, body: <LayerDetail layer={layer} /> };
}

interface Lettering {
  label: string;
  on: string;
  count?: number;
  hint: string;
}

const LABELS = {
  cups: { label: "Cups & printing", on: ESPRESSO, hint: "Cups and printing" },
  machines: { label: "Machines & service", on: ESPRESSO, hint: "Machines and service" },
  ...Object.fromEntries(
    LAYERS.map((l) => [l.id, { label: l.short, on: l.on, count: countIn(l.id), hint: `${l.name}, ${countIn(l.id)} items` }]),
  ),
} as Record<BandId, Lettering>;

/**
 * A layer low on a phone opens below the screen. Bring its description and first two items up
 * (for the machines, the makers and the link), and leave everything where it is when they can already be seen.
 */
function reveal(button: HTMLElement, detail: HTMLElement) {
  const items = detail.querySelectorAll("li");
  const enough = items[1] ?? detail.querySelector(".tbs-go");
  const first = items[0] ?? enough;
  if (!first || !enough || first.getBoundingClientRect().bottom <= window.innerHeight) return;
  const short = enough.getBoundingClientRect().bottom + 20 - window.innerHeight;
  const room = button.getBoundingClientRect().top - 12;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top: Math.min(short, room), behavior: still ? "instant" : "smooth" });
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
  const tapped = useRef<{ button: HTMLElement; top: number } | null>(null);
  // The open layer lives in the address, so Back puts the last one back.
  const picked = ORDER.find((id) => id === params.get("layer"));
  // Wide screens start with coffee pulled out, so a closed cup has to say so.
  const open = picked ?? (wide && params.get("layer") !== SHUT ? "coffee" : null);
  const at = open ? ORDER.indexOf(open) : -1;

  function pick(id: BandId, button: HTMLElement) {
    tapped.current = { button, top: button.getBoundingClientRect().top };
    const shut: Record<string, string> = wide ? { layer: SHUT } : {};
    setParams(id === open ? shut : { layer: id }, { preventScrollReset: true });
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

  // On a phone the layer above shuts as this one opens. Shut it at once and hold the tapped layer where the thumb is.
  useLayoutEffect(() => {
    const drink = root.current;
    const held = tapped.current;
    tapped.current = null;
    if (!drink || !held || wide) return;
    drink.dataset.swap = "";
    const moved = held.button.getBoundingClientRect().top - held.top;
    if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
    delete drink.dataset.swap;
    const detail = open && document.getElementById(`tbs-detail-${open}`);
    if (detail) reveal(held.button, detail);
  }, [open, wide]);

  const detail = (id: BandId) => {
    const { title, body } = detailFor(id);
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
        <div className="tbs-detail-clip">
          <div className="tbs-detail-inner">
            <h2>
              {title}
              {count !== undefined && <span>{count}</span>}
            </h2>
            {body}
          </div>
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
            style={{ marginTop: overlap(i), zIndex: ORDER.length - i, "--layer": color } as CSSProperties}
          >
            <button
              type="button"
              className="tbs-band-button"
              aria-expanded={isOpen}
              aria-controls={`tbs-detail-${id}`}
              onClick={(e) => pick(id, e.currentTarget)}
            >
              <span className="sr-only">{hint}</span>
              <Band id={id} label={label} on={on} open={isOpen} />
            </button>
            {!wide && detail(id)}
          </div>
        );
      })}
      {/* Beside the drink, the contents come after all seven layers, so Tab goes layer to layer. */}
      {wide && ORDER.map(detail)}
      {wide && <Overview shown={!open} />}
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
          data-dim={value !== "" && value !== l.id ? "" : undefined}
          style={{ marginTop: pct(VIEW[l.id].top - VIEW[LAYERS[i - 1]?.id ?? "cups"].bottom), zIndex: 9 - i }}
          onClick={() => onPick(value === l.id ? "" : l.id)}
        >
          <span className="sr-only">
            {l.name}, {countIn(l.id)} items
          </span>
          <Band id={l.id} label={l.short} on={l.on} />
        </button>
      ))}
    </div>
  );
}
