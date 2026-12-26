import { useEffect, useRef, type CSSProperties } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Coke, Cow, Spot, type SpotShape } from "../art/art";
import { pickPlace, useAsk, useKeep } from "../useAsk";
import site from "../site.json";
import { aboutPlace, contactsFor, islandFor, ISLANDS, SLUG, tel, type Island } from "../places";

/** Left, top and width of each spot, as a percentage of the hide: phone, then desktop. */
interface Place {
  shape: SpotShape;
  turn?: number;
  flip?: boolean;
  /** Turns the patch and fits it to its box, for places with longer names. */
  fit?: number[];
  ratio: number;
  /** The roomiest point inside the patch, in percent. The name is centered on it. */
  at: [number, number];
  m: [number, number, number];
  d: [number, number, number];
  /** Left and width on the smallest phones, where the names are large beside their spots. */
  s: [number, number];
}
const KNEE_FLIP = [-0.3901, -0.8865, -0.7838, 0.5937, 108.8953, 69.6868];
const KNEE_UP = [0.5002, 0.6909, -1.0051, 0.4628, 72.9289, -7.4521];
const SHOULDER = [-0.5305, 0.8757, -1.0131, -0.5574, 117.1462, 31.1785];
const PLACES: Record<string, Place> = {
  guam: { shape: "cheek", ratio: 1.3, at: [50, 58], m: [78.4, 31.4, 19.6], d: [42, 42.5, 8.8], s: [75, 23.5] },
  saipan: { shape: "cheek", ratio: 1.2, at: [48, 54], m: [75, 1.2, 22.5], d: [55, 3, 9.6], s: [67, 28] },
  tinian: { shape: "shoulder", turn: 180, ratio: 1.15, at: [50, 62], m: [52, 0.6, 20], d: [45.8, 7, 8.4], s: [34, 26.5] },
  rota: { shape: "knee", fit: KNEE_UP, ratio: 1.2, at: [52, 50], m: [29.5, 0.8, 18.5], d: [36, 1.5, 8.6], s: [6, 22] },
  palau: { shape: "knee", fit: KNEE_FLIP, ratio: 1.35, at: [52, 58], m: [3.4, 62.4, 20.4], d: [3, 86.5, 9.4], s: [3, 25.5] },
  yap: { shape: "cheek", flip: true, ratio: 1.3, at: [52, 58], m: [5, 71.2, 15], d: [17, 87.6, 7.4], s: [4, 20] },
  chuuk: { shape: "shoulder", ratio: 1.3, at: [48, 38], m: [2.4, 78.8, 21], d: [31, 85, 9], s: [2, 26.5] },
  pohnpei: { shape: "knee", fit: KNEE_UP, ratio: 1.35, at: [52, 50], m: [3.4, 88.4, 24.4], d: [44, 82, 11.5], s: [3, 30] },
  kosrae: { shape: "cheek", turn: 90, ratio: 1.2, at: [48.5, 46], m: [72, 61.8, 23], d: [90, 65.5, 8.9], s: [69.5, 28] },
  majuro: { shape: "shoulder", flip: true, ratio: 1.15, at: [50, 38], m: [74.5, 49.5, 24], d: [87, 22, 11], s: [71, 27] },
};

function place({ m, d, s, ratio }: Place): CSSProperties {
  return {
    "--mx": `${m[0]}%`, "--my": `${m[1]}%`, "--mw": `${m[2]}%`,
    "--dx": `${d[0]}%`, "--dy": `${d[1]}%`, "--dw": `${d[2]}%`,
    "--sx": `${s[0]}%`, "--sw": `${s[1]}%`,
    aspectRatio: ratio,
  } as CSSProperties;
}

/** The red patch: one shape on a phone, another on a wide screen. */
const Red = ({ className }: { className: string }) => (
  <>
    <Spot shape="shoulder" m={SHOULDER} className={`red-spot on-phone ${className}`} />
    <Spot shape="cheek" className={`red-spot on-wide ${className}`} />
  </>
);

function Grown({ island, from, after, onClose }: { island: Island; from?: DOMRect; after: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const ask = useAsk();
  const keep = useKeep();
  const offices = contactsFor(island, "both");

  useEffect(() => {
    const el = box.current;
    if (!el || !text.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.current?.focus({ preventScroll: true });
    // From the lowest spots on a phone, the panel can open above the screen. Bring all of it back.
    const { top, bottom } = text.current.getBoundingClientRect();
    const spare = 20;
    const by = top < spare ? top - spare : bottom > window.innerHeight - spare ? Math.min(bottom - window.innerHeight + spare, top - spare) : 0;
    if (by !== 0) window.scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
    if (still || !from) return;
    // The spot starts exactly over the one that was touched, then grows into the open panel.
    const to = el.getBoundingClientRect();
    for (const spot of el.querySelectorAll(".grown-spot")) {
      spot.animate(
        [
          { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
          { transform: "none" },
        ],
        { duration: 300, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
      );
    }
  }, [island.id, from]);

  return (
    <div ref={box} id="place" className="grown" data-flies={from ? "" : undefined} role="group" aria-label={island.name}>
      {after && <Red className="under-spot" />}
      <Red className="grown-spot" />
      <div ref={text} className="grown-text on-dark">
        <h2 ref={heading} tabIndex={-1}>
          {island.name}
        </h2>
        <p>{aboutPlace(island)}</p>
        <div className="grown-row">
          <button type="button" className="btn-white" onClick={() => ask(`island:${island.id}`)}>
            Ask about ordering
          </button>
        </div>
        <div className="grown-row">
          {offices.map((office) => (
            <a key={office.phone} href={tel(office.phone)}>
              {(offices.length > 1 || office.office.endsWith("office")) && <small>{office.office.endsWith("office") ? `Suggested: ${office.office}` : office.office}</small>}
              <span>{office.phone}</span>
            </a>
          ))}
        </div>
        <div className="grown-row">
          <Link to={keep(`/${SLUG}/products`)}>See products</Link>
          <button type="button" className="grown-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/** The opening: her hide, with one spot for each place. */
export function HideMap() {
  const keep = useKeep();
  const navigate = useNavigate();
  const { pathname, state } = useLocation();
  const [params, setParams] = useSearchParams();
  const isles = useRef<HTMLUListElement>(null);
  const from = useRef<DOMRect | undefined>(undefined);
  // The open place lives in the address (?place=...), so the phone's Back button closes it first.
  const open = islandFor(params.get("place"));
  const asking = params.has("ask");
  const opened = (state as { opened?: boolean } | null)?.opened === true;

  function show(island: Island, button: HTMLButtonElement) {
    if (open?.id === island.id) return close();
    // The spot they touch now is their place, whatever an earlier inquiry said.
    pickPlace(null);
    from.current = button.getBoundingClientRect();
    // Going from one place to the next keeps a single step to go back.
    navigate(`${pathname}?place=${island.id}`, { replace: Boolean(open), state: { opened: open ? opened : true }, preventScrollReset: true });
  }
  function close() {
    if (opened) navigate(-1);
    else setParams({}, { replace: true, preventScrollReset: true });
  }
  // Escape works from anywhere on the page. An inquiry on top closes first.
  const leave = useRef(close);
  useEffect(() => {
    leave.current = close;
  });
  const isOpen = Boolean(open);
  useEffect(() => {
    if (!isOpen || asking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) leave.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, asking]);

  const last = useRef<string | undefined>(undefined);
  const after = Boolean(open && last.current && last.current !== open.id);
  const wasOpen = useRef(false);
  useEffect(() => {
    // Back to the spot it grew from, even when they opened it before going to another page.
    if (wasOpen.current && !open) isles.current?.querySelector<HTMLButtonElement>(`[data-isle="${last.current}"]`)?.focus({ preventScroll: true });
    wasOpen.current = Boolean(open);
    last.current = open?.id;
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
              <Link className="btn-red" to={keep(`/${SLUG}/products`)}>
                Find a product
              </Link>
            </div>
          </div>
        </div>
        <p className="hide-hint">Pick a spot to find an office.</p>
        <ul ref={isles} className="isles" aria-label="Places we supply">
          {ISLANDS.map((island) => {
            const p = PLACES[island.id];
            if (!p) return null;
            return (
              <li key={island.id} className={island.id === "guam" ? "isle-home" : undefined}>
                <button
                  type="button"
                  data-isle={island.id}
                  style={place(p)}
                  aria-expanded={open?.id === island.id}
                  aria-controls={open?.id === island.id ? "place" : undefined}
                  data-away={open?.id === island.id ? "" : undefined}
                  tabIndex={open?.id === island.id ? -1 : undefined}
                  onClick={(e) => show(island, e.currentTarget)}
                >
                  <Spot shape={p.shape} flip={p.flip} turn={p.turn} m={p.fit} />
                  <span style={{ left: `${p.at[0]}%`, top: `${p.at[1]}%` }}>{island.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {open && <Grown key={open.id} island={open} from={from.current} after={after} onClose={close} />}
        <Cow className="hide-cow" alt="Chamoorita, the black and white cow statue outside our Barrigada Heights office" sizes={site.imagery.hero.sizes} />
      </div>
    </section>
  );
}
