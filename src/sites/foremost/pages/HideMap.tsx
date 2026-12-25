import { useEffect, useRef, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Coke, Cow, Spot, type SpotShape } from "../art/art";
import { useAsk } from "../useAsk";
import { ISLANDS, officesFor, SLUG, tel, type Island } from "../places";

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
  guam: { shape: "cheek", ratio: 1.3, m: [75, 32.6, 19], d: [43.6, 43.5, 8.8] },
  saipan: { shape: "cheek", ratio: 1.2, m: [75, 1.2, 22.5], d: [55, 3, 9.6] },
  tinian: { shape: "shoulder", turn: 180, ratio: 1.15, nudge: 0.35, m: [53, 0.6, 20], d: [46, 7, 8.4] },
  rota: { shape: "flank", turn: -46, ratio: 1.05, m: [28.6, 1.1, 20.5], d: [36, 1.5, 8.6] },
  palau: { shape: "flank", turn: -46, ratio: 1.05, m: [6.6, 59.8, 26], d: [4, 81, 9.4] },
  yap: { shape: "cheek", flip: true, ratio: 1.15, m: [6, 69.5, 18], d: [17, 85, 7.4] },
  chuuk: { shape: "shoulder", ratio: 1.1, m: [3, 78.6, 21], d: [32, 81.5, 9] },
  pohnpei: { shape: "flank", turn: 46, flip: true, ratio: 1.05, m: [6, 88.4, 25], d: [45, 76, 11.5] },
  kosrae: { shape: "cheek", turn: 90, ratio: 1.2, m: [73, 61, 21.5], d: [90, 65.5, 8.9] },
  majuro: { shape: "shoulder", flip: true, ratio: 1.05, m: [74.5, 49.5, 24], d: [87, 22, 11] },
};

function place({ m, d, ratio }: Place): CSSProperties {
  return {
    "--mx": `${m[0]}%`, "--my": `${m[1]}%`, "--mw": `${m[2]}%`,
    "--dx": `${d[0]}%`, "--dy": `${d[1]}%`, "--dw": `${d[2]}%`,
    aspectRatio: ratio,
  } as CSSProperties;
}

function Grown({ island, from, onClose }: { island: Island; from?: DOMRect; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ask = useAsk();
  const offices = officesFor(island.id);
  const home = island.id === "guam" || island.id === "saipan";

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current?.focus({ preventScroll: true });
    // From the lowest spots on a phone, the name can open above the screen.
    if ((heading.current?.getBoundingClientRect().top ?? 0) < 0) heading.current?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    if (still || !from) return;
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
        <p>{home ? island.area : `${island.area ? `${island.area}. ` : ""}One of ten places we supply across Micronesia.`}</p>
        <div className="grown-act">
          <button type="button" className="btn-white" onClick={() => ask(`island:${island.id}`)}>
            Ask about ordering
          </button>
          <button type="button" className="grown-close" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="grown-links">
          {offices.map((office) => (
            <a key={office.phone} href={tel(office.phone)}>
              {offices.length > 1 ? `${office.label.split(", ")[1]}\u00a0${office.phone}` : office.phone}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The opening: her hide, with one spot for each place. */
export function HideMap() {
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const [params, setParams] = useSearchParams();
  const opener = useRef<HTMLButtonElement | null>(null);
  const from = useRef<DOMRect | undefined>(undefined);
  // The open place lives in the address (?place=...), so the phone's Back button closes it first.
  const open = ISLANDS.find((i) => i.id === params.get("place"));
  const opened = (state as { opened?: boolean } | null)?.opened === true;

  function show(island: Island, button: HTMLButtonElement) {
    opener.current = button;
    from.current = button.getBoundingClientRect();
    // Going from one place to the next keeps a single step to go back.
    navigate(`${pathname}?place=${island.id}`, { replace: Boolean(open), state: { opened: open ? opened : true }, preventScrollReset: true });
  }
  function close() {
    if (opened) navigate(-1);
    else setParams({}, { replace: true, preventScrollReset: true });
  }
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) opener.current?.focus({ preventScroll: true });
    wasOpen.current = Boolean(open);
  }, [open]);

  return (
    <section className="hide" data-open={open?.id}>
      <div className="hide-in">
        <div className="big on-dark">
          <Spot shape="cheek" className="big-spot" />
          <div className="big-text">
            <h1>
              Milk, water, ice cream and <Coke /> for Guam and Micronesia.
            </h1>
            <p>Foremost Foods and Coca-Cola Beverage Co. (Guam), with a warehouse in Barrigada Heights and a branch in Saipan.</p>
            <div className="btns">
              <Link className="btn-red" to={`/${SLUG}/products`}>
                Find a product
              </Link>
            </div>
          </div>
        </div>
        <div className="hide-ground" />
        <p className="hide-hint">Where are you?</p>
        <ul className="isles" aria-label="Places we supply">
          {ISLANDS.map((island) => {
            const p = PLACES[island.id];
            if (!p) return null;
            return (
              <li key={island.id} className={island.id === "guam" ? "isle-home" : undefined}>
                <button type="button" style={place(p)} data-away={open?.id === island.id ? "" : undefined} onClick={(e) => show(island, e.currentTarget)}>
                  <Spot shape={p.shape} flip={p.flip} turn={p.turn} />
                  <span style={p.nudge ? { top: `${p.nudge}em` } : undefined}>{island.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {open && <Grown key={open.id} island={open} from={from.current} onClose={close} />}
        <Cow className="hide-cow" alt="Chamoorita, the black and white cow statue outside our Barrigada Heights office" sizes="490px" />
      </div>
    </section>
  );
}
