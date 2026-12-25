import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { Band } from "./art/Cup";
import { MachineDrawing } from "./art/Machine";
import { PrintedSet } from "./art/Printed";
import { VIEW } from "./art/view";
import { askProduct, useAsk } from "./ask";
import { countIn, ESPRESSO, LAYERS, MACHINE_BRANDS, PRODUCTS, product, type BandId, type Layer } from "./data";

const ORDER: BandId[] = ["cups", ...LAYERS.map((l) => l.id), "machines"];

const pct = (n: number) => `${((n / 480) * 100).toFixed(3)}%`;

/** Bands overlap by the depth of one curved edge, so the closed drink has no seams. */
function overlap(i: number): string {
  if (i === 0) return "0";
  const here = ORDER[i];
  const above = ORDER[i - 1];
  return here && above ? pct(VIEW[here].top - VIEW[above].bottom) : "0";
}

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
                  {p.pack && ` · ${p.pack}`}
                </span>
                <span className="tbs-pick-ask">Ask</span>
              </button>
            </li>
          );
        })}
      </ul>
      {brands.length > 3 && <p className="tbs-detail-brands">{brands.join(", ")}</p>}
      <Link className="tbs-go" to={`/archway/range?layer=${layer.id}`}>
        See all {total} {layer.noun}
      </Link>
    </>
  );
}

function detailFor(id: BandId): { title: string; body: ReactNode } {
  if (id === "cups")
    return {
      title: "The cup, printed",
      body: (
        <>
          <p className="tbs-detail-line">
            Your logo on disposable cups, tumblers, napkins, java jackets and other packaging.
          </p>
          <Link className="tbs-go" to="/archway/printing">
            Try your café’s name on a cup
          </Link>
          <div className="tbs-detail-art" aria-hidden="true">
            <PrintedSet name="Your café" />
          </div>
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

/** The opening: a drink that comes apart. Phones open the gap in place; wide screens pull the layer out. */
export function Drink() {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const root = useRef<HTMLDivElement>(null);
  const tapped = useRef<{ button: HTMLElement; top: number } | null>(null);
  // The open layer lives in the address, so Back puts the last one back.
  const picked = ORDER.find((id) => id === params.get("layer"));
  const open = picked ?? (wide ? "coffee" : null);
  const at = open ? ORDER.indexOf(open) : -1;

  function pick(id: BandId, button: HTMLElement) {
    if (wide && id === open) return;
    tapped.current = { button, top: button.getBoundingClientRect().top };
    setParams(id === open ? {} : { layer: id }, { preventScrollReset: true });
  }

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
  }, [open, wide]);

  return (
    <div className="tbs-drink" data-open={open ?? undefined} ref={root}>
      {ORDER.map((id, i) => {
        const isOpen = id === open;
        const { label, on, count, hint } = LABELS[id];
        const detail = detailFor(id);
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
            <div className="tbs-detail" id={`tbs-detail-${id}`} role="region" aria-label={detail.title} inert={!isOpen}>
              <div className="tbs-detail-clip">
                <div className="tbs-detail-inner">
                  <h2>
                    {detail.title}
                    {count !== undefined && <span>{count}</span>}
                  </h2>
                  {detail.body}
                </div>
              </div>
            </div>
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
