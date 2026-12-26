import { useRef, useState } from "react";
import { home as copy } from "./copy";
import { line } from "./goods";
import { useSite } from "./lang";
import { Goods, type GoodsId } from "./art/Goods";
import { Plane, Ship } from "./art/Vehicles";
import { Cloud, Harmon, Tokyo } from "./art/Places";
import { SiteLink } from "./SiteLink";

const HEADER = 60;
const PICKS: GoodsId[] = ["fish", "produce", "rice", "soy", "noodles", "tofu", "seaweed", "frozen-foods"];

/**
 * One view cut by the horizon. The still picture is the arrival: both vehicles at the Harmon end.
 * Picking an ingredient restarts the trip from Tokyo with that ingredient in the holds.
 */
export function Scene() {
  const { t, plain, ask } = useSite();
  const scene = useRef<HTMLElement>(null);
  const [picked, setPicked] = useState<GoodsId | null>(null);
  const [trip, setTrip] = useState(0);
  const item = picked ? line(picked) : null;

  function pick(id: GoodsId) {
    setPicked(id);
    setTrip((n) => n + 1);
    show();
  }

  /** Scrolled down to the shelf, the reader would miss the trip. Bring back as much of it as fits above the shelf. */
  function show() {
    const box = scene.current?.getBoundingClientRect();
    if (!box) return;
    const top = box.top + window.scrollY;
    const shelfAtFoot = box.bottom + window.scrollY - window.innerHeight;
    const target = window.innerHeight < 560 ? top - HEADER : Math.max(0, shelfAtFoot);
    if (window.scrollY <= target + 8) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: target, behavior: still ? "auto" : "smooth" });
  }

  const planeCargo: GoodsId[] = picked ? [picked, picked, picked] : ["fish", "produce", "tofu"];
  const shipCargo: GoodsId[] = picked ? [picked, picked, picked, picked] : ["rice", "soy", "noodles", "seaweed"];

  return (
    <section ref={scene} className="spe-scene" data-place="scene" data-trip={trip > 0 || undefined}>
      <div className="spe-view">
        <h1 className="spe-h1">
          <span>{t(copy.air)} </span>
          <span>{t(copy.sea)}</span>
        </h1>
        <div className="spe-picture" role="img" aria-label={plain(copy.scene)}>
          <Cloud className="spe-cloud spe-cloud-a" />
          <Cloud className="spe-cloud spe-cloud-b" />
          <Tokyo className="spe-tokyo" />
          <Harmon key={`h${trip}`} className="spe-harmon" arrived={picked ?? undefined} />
          <span className="spe-glint" />
          <div key={`p${trip}`} className="spe-plane">
            <Plane cargo={planeCargo} />
          </div>
          <div key={`s${trip}`} className="spe-ship">
            <Ship cargo={shipCargo} />
          </div>
        </div>
        <p className="spe-place spe-place-tokyo">{t(copy.tokyo)}</p>
        <p className="spe-place">{t(copy.harmon)}</p>
      </div>

      <div className="spe-say" aria-live="polite" data-picked={picked ?? undefined}>
        {item ? (
          <>
            <h2>{t(item.name)}</h2>
            <p>{t(copy.picked)}</p>
            <button type="button" className="spe-button" onClick={() => ask({ line: item.id })}>
              {t(copy.ask)}
            </button>
          </>
        ) : (
          <>
            <p className="spe-lead">{t(copy.service)}</p>
            <p>{t(copy.buyers)}</p>
          </>
        )}
      </div>

      <div className="spe-pick">
        <div className="spe-pick-head">
          <h2 id="pick">{t(copy.pick)}</h2>
          <p>
            <SiteLink to="range" className="spe-link">
              {t(copy.search)}
            </SiteLink>
            <button type="button" className="spe-link" onClick={() => ask({ topic: "general" })}>
              {t(copy.ask)}
            </button>
          </p>
        </div>
        <ul aria-labelledby="pick" onFocus={(e) => e.target.matches(":focus-visible") && e.target.scrollIntoView({ block: "nearest", inline: "center" })}>
          {PICKS.map((id) => (
            <li key={id}>
              <button type="button" aria-pressed={picked === id} onClick={() => pick(id)}>
                <Goods id={id} />
                <span>{t(line(id).short)}</span>
              </button>
            </li>
          ))}
          <li className="spe-pick-all">
            <SiteLink to="range">{t(copy.all)}</SiteLink>
          </li>
        </ul>
        <p className="spe-pick-note">{t(copy.pickNote)}</p>
      </div>
    </section>
  );
}
