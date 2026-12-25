import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { Coke, Cow, Spot, type SpotShape } from "../art/art";
import { useAsk } from "../useAsk";
import { GUAM, HOME_ISLAND, ISLANDS, SAIPAN, SLUG, tel, type Island } from "../data";

/** Left, top and width of each spot, as a percentage of the hide: phone, then desktop. */
interface Place {
  shape: SpotShape;
  turn?: number;
  flip?: boolean;
  ratio: number;
  /** Moves the name to the widest part of the spot, in em. */
  nudge?: number;
  m: [number, number, number];
  d: [number, number, number];
}
const PLACES: Record<string, Place> = {
  saipan: { shape: "cheek", ratio: 1.2, m: [70, 1, 25], d: [55, 3, 9.6] },
  tinian: { shape: "shoulder", turn: 180, ratio: 1.15, nudge: 0.35, m: [43, 0.9, 21], d: [46, 7, 8.4] },
  rota: { shape: "flank", turn: -46, ratio: 1.05, m: [17, 0.9, 22], d: [36, 1.5, 8.6] },
  palau: { shape: "flank", turn: -46, ratio: 1.05, m: [2, 54.5, 25], d: [2.5, 81, 9.4] },
  yap: { shape: "cheek", flip: true, ratio: 1.15, m: [4, 65.5, 20], d: [17, 85, 7.4] },
  chuuk: { shape: "shoulder", ratio: 1.1, m: [3, 76, 24], d: [32, 81.5, 9] },
  pohnpei: { shape: "flank", turn: 46, flip: true, ratio: 1.05, m: [3, 88.5, 27], d: [45, 76, 11.5] },
  kosrae: { shape: "cheek", turn: 90, ratio: 1.2, m: [77, 61.6, 20], d: [91.4, 64, 8.4] },
  majuro: { shape: "shoulder", flip: true, ratio: 1.05, m: [77, 48.6, 26], d: [89.5, 22, 11.4] },
};

function place({ m, d, ratio }: Place): CSSProperties {
  return {
    "--mx": `${m[0]}%`, "--my": `${m[1]}%`, "--mw": `${m[2]}%`,
    "--dx": `${d[0]}%`, "--dy": `${d[1]}%`, "--dw": `${d[2]}%`,
    aspectRatio: ratio,
  } as CSSProperties;
}

function Grown({ island, from, onClose }: { island: Island; from: DOMRect; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ask = useAsk();
  const office = island.id === "saipan" ? SAIPAN : GUAM;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current?.focus({ preventScroll: true });
    // From the lowest spots on a phone, the name can open above the screen.
    if ((heading.current?.getBoundingClientRect().top ?? 0) < 0) heading.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    if (still) return;
    // The spot starts exactly over the one that was touched, then grows into the open panel.
    const to = el.getBoundingClientRect();
    const spot = el.querySelector(".grown-spot");
    spot?.animate(
      [
        {
          transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
        },
        { transform: "none" },
      ],
      { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
  }, [island.id, from]);

  return (
    <div
      ref={box}
      className="grown"
      role="group"
      aria-label={island.name}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <Spot shape="cheek" className="grown-spot" />
      <div className="grown-text on-dark">
        <h2 ref={heading} tabIndex={-1}>
          {island.name}
        </h2>
        <p>{island.id === "guam" || island.id === "saipan" ? island.area : `${island.area ? `${island.area}. ` : ""}One of the ten islands we supply.`}</p>
        <button type="button" className="btn-white" onClick={() => ask(`island:${island.id}`)}>
          Ask about ordering
        </button>
        <div className="grown-links">
          <a href={tel(office.phone)}>{office.phone}</a>
          <button type="button" className="grown-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/** The opening: her hide, with one spot for each island. */
export function HideMap() {
  const [open, setOpen] = useState<{ island: Island; from: DOMRect } | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  function show(island: Island, button: HTMLButtonElement) {
    opener.current = button;
    setOpen({ island, from: button.getBoundingClientRect() });
  }
  function close() {
    setOpen(null);
    opener.current?.focus({ preventScroll: true });
  }

  return (
    <section className="hide" data-open={open ? "" : undefined}>
      <div className="hide-in">
        <div className="big on-dark">
          <Spot shape="cheek" className="big-spot" />
          <div className="big-text">
            <h1>
              Milk, water, ice cream and <Coke /> for ten islands.
            </h1>
            <p>Foremost Foods and Coca-Cola Beverage Co. (Guam) supply restaurants and stores from our warehouse in Barrigada Heights.</p>
            <div className="btns">
              <Link className="btn-red" to={`/${SLUG}/products`}>
                Find a product
              </Link>
              <button type="button" className="big-guam" onClick={(e) => show(HOME_ISLAND, e.currentTarget)}>
                Guam
              </button>
            </div>
          </div>
        </div>
        <Spot shape="flank" turn={-40} className="hide-ground" />
        <ul className="isles" aria-label="Islands we supply">
          {ISLANDS.map((island) => {
            const p = PLACES[island.id];
            if (!p) return null;
            return (
              <li key={island.id}>
                <button type="button" style={place(p)} data-away={open?.island.id === island.id ? "" : undefined} onClick={(e) => show(island, e.currentTarget)}>
                  <Spot shape={p.shape} flip={p.flip} turn={p.turn} />
                  <span style={p.nudge ? { top: `${p.nudge}em` } : undefined}>{island.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {open && <Grown key={open.island.id} island={open.island} from={open.from} onClose={close} />}
        <Cow className="hide-cow" alt="Chamoorita, the black and white cow statue outside our Barrigada Heights office" sizes="(max-width: 639px) 80vw, 520px" />
        <p className="hide-hint">Pick your island.</p>
      </div>
    </section>
  );
}
