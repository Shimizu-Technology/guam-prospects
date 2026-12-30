import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { warmPhotos } from "../../../kit/warmPhotos";
import { Art, Spread } from "../Art";
import { askSearch } from "../ask";
import { CutStage, StageText } from "../CutStage";
import { FILMED, SHOWN, type Shown } from "../cuts";
import { BASE, BRANDS, CAB, cutById, CUTS, SLUG } from "../data";
import site from "../site.json";
import { Arrow } from "../Star";

const { hero, stills } = site.imagery;
const first = SHOWN[0] as Shown;
const cutOf = (id: string) => SHOWN.find((c) => c.id === id) ?? first;
/** Every cut has the same two pictures: the dish and the raw cut, each with a closer crop for a phone. */
const photosOf = ({ id }: Shown) => (id === "tenderloin" ? { dish: { name: hero.image, mobileName: hero.mobileImage }, raw: { name: hero.raw, mobileName: hero.mobileRaw } } : { dish: { name: `${id}-dish`, mobileName: `${id}-dish-phone` }, raw: { name: `${id}-cut`, mobileName: `${id}-cut-phone` } });

const Dish = ({ cut }: { cut: Shown }) =>
  cut.dish === "tenderloin" ? (
    <SitePhoto slug={SLUG} {...photosOf(cut).dish} alt={hero.alt} sizes={hero.sizes} priority className="fs-photo" fallback={<Spread lazy={false} />} />
  ) : (
    <SitePhoto slug={SLUG} {...photosOf(cut).dish} alt={stills[cut.dish]} sizes={hero.sizes} priority className="fs-photo" fallback={cut.id === "strip" ? null : <Art name={cut.id === "brisket" ? "brisket-smoked" : "tomahawk-grilled"} className="fs-plate" lazy={false} />} />
  );
const Raw = ({ cut }: { cut: Shown }) => (
  <SitePhoto slug={SLUG} {...photosOf(cut).raw} alt={stills[cut.raw]} sizes={hero.sizes} priority={cut !== first} className="fs-photo" fallback={cut.id === "strip" ? null : <Art name={cut.id === "tenderloin" ? "tenderloin" : `${cut.id}-raw`} className="fs-fixed" lazy={false} />} />
);

const SIDES = ["dish", "under"] as const;
type Side = (typeof SIDES)[number];
type Photo = `${Shown["id"]}-${Side}`;

/** Whether a picture can be drawn, once it's here. Turning the phone swaps the file halfway, and then the new one decides. */
const drawn = (img: HTMLImageElement) =>
  img.decode().then(
    () => true,
    () =>
      img.complete
        ? img.naturalWidth > 0
        : new Promise<boolean>((tell) => {
            img.addEventListener("load", () => tell(true), { once: true });
            img.addEventListener("error", () => tell(false), { once: true });
          }),
  );

/**
 * The picture they picked, over the one before it. The old one stays until both of the new ones can be
 * drawn, then the new one fades in over it. If either can't be, the old one stays and `missed` is the cut to try again.
 */
function useShown() {
  const [picked, setPicked] = useState(first.id);
  const [shown, setShown] = useState(first.id);
  const [before, setBefore] = useState<Shown["id"] | null>(null);
  const [missed, setMissed] = useState<Shown["id"] | null>(null);
  /** Photos that aren't here, though their cut is showing. The cut's name takes their place on the navy, so nobody sees the browser's broken picture. */
  const [gone, setGone] = useState<readonly Photo[]>([]);
  /** How many times each cut's photos were asked for again. */
  const [rounds, setRounds] = useState<Partial<Record<Shown["id"], number>>>({});
  const round = rounds[shown];
  const stage = useRef<HTMLElement>(null);
  useEffect(() => {
    let on = true;
    const stops = SIDES.flatMap((side) => {
      const tell = (here: boolean) => on && setGone((was) => (was.includes(`${shown}-${side}`) === !here ? was : here ? was.filter((p) => p !== `${shown}-${side}`) : [...was, `${shown}-${side}`]));
      return [...(stage.current?.querySelectorAll<HTMLImageElement>(`.fs-${side} .fs-layer[data-cut="${shown}"] img`) ?? [])].map((img) => {
        const came = () => tell(true);
        const failed = () => tell(false);
        void drawn(img).then(tell);
        // The page asks again by itself, and a turned phone asks for another file.
        img.addEventListener("load", came);
        img.addEventListener("error", failed);
        return () => {
          img.removeEventListener("load", came);
          img.removeEventListener("error", failed);
        };
      });
    });
    return () => {
      on = false;
      stops.forEach((stop) => stop());
    };
  }, [shown, round]);
  useEffect(() => {
    if (picked === shown) return;
    let on = true;
    const next = [...(stage.current?.querySelectorAll<HTMLImageElement>(`.fs-layer[data-cut="${picked}"] img`) ?? [])];
    void Promise.all(next.map(drawn)).then((all) => {
      if (!on) return;
      if (all.includes(false)) {
        setMissed(picked);
        setPicked(shown);
        return;
      }
      setMissed(null);
      setBefore(shown);
      setGone((was) => was.filter((p) => !p.startsWith(`${picked}-`)));
      setShown(picked);
    });
    return () => {
      on = false;
    };
  }, [picked, shown]);
  useEffect(() => {
    if (!before) return;
    const timer = window.setTimeout(() => setBefore(null), 300);
    return () => window.clearTimeout(timer);
  }, [before, shown]);
  useEffect(() => warmPhotos(SLUG, SHOWN.slice(1).flatMap((c) => Object.values(photosOf(c)).map((p) => ({ ...p, sizes: hero.sizes })))), []);
  const layers = SHOWN.filter((c) => c.id === picked || c.id === shown || c.id === before);
  const lost = gone.some((p) => p.startsWith(`${shown}-`));
  const pick = (id: Shown["id"]) => {
    if (id !== missed) setMissed(null);
    // Its photos are fetched again.
    if (id === shown && lost) setRounds((was) => ({ ...was, [id]: (was[id] ?? 0) + 1 }));
    setPicked(id);
  };
  return { picked, pick, shown, before, missed: missed ?? (lost ? shown : null), gone, rounds, layers, stage };
}

function Opening() {
  const [at, setAt] = useState(0);
  const turned = at > 0.5;
  const { picked, pick, shown, before, missed, gone, rounds, layers, stage } = useShown();
  const cut = cutOf(shown);
  const sold = cutById(cut.id);
  const layer = (c: Shown, side: Side) => ({ className: "fs-layer", "data-cut": c.id, "data-on": c.id === shown ? "" : undefined, "data-before": c.id === before ? "" : undefined, "data-gone": gone.includes(`${c.id}-${side}`) ? "" : undefined, "aria-hidden": c.id !== shown || undefined });
  return (
    <section ref={stage} className="fs-opening" data-cut={shown} aria-label={sold.name}>
      <CutStage
        at={at}
        onAt={setAt}
        label={cut.label}
        hint={cut === first && gone.length === 0 ? "Drag the star right to see it raw" : undefined}
        says={cut.says}
        dish={layers.map((c) => (
          <div key={`${c.id}-${rounds[c.id] ?? 0}`} {...layer(c, "dish")}>
            <Dish cut={c} />
            {gone.includes(`${c.id}-dish`) && <p className="fs-gone">{cutById(c.id).name}</p>}
          </div>
        ))}
        under={layers.map((c) => (
          <div key={`${c.id}-${rounds[c.id] ?? 0}`} {...layer(c, "under")}>
            <Raw cut={c} />
          </div>
        ))}
        credit={FILMED && !gone.includes(`${cut.id}-${turned ? "under" : "dish"}`) && (turned || cut !== first ? "Meat Minutes" : "Hyatt Regency Guam chefs, Meat Minutes")}
      >
        <StageText
          className="fs-text"
          turned={turned}
          cut={sold}
          first={cut === first ? { says: "Ask sales", ask: () => askSearch(false) } : undefined}
          see="See it raw"
          back={FILMED || cut !== first ? cut.back : "See the dishes"}
          onTurn={() => setAt(turned ? 0 : 1)}
          before={
            <>
              <h1 className={cut === first ? undefined : "sr-only"}>
                Meat and <br className="fs-br" />
                groceries, <br className="fs-br" />
                wholesale, for <br className="fs-br" />
                Guam and Saipan.
              </h1>
              {cut === first ? (
                <p className="fs-lead-in">Ask about price and pack sizes.</p>
              ) : (
                <>
                  <h2 className="fs-dish-name">{cut.title}</h2>
                  <p className="fs-dish-text">{cut.text}</p>
                </>
              )}
            </>
          }
          after={
            <>
              <h2>{sold.name}</h2>
              <p>
                {CAB}
                <span className="fs-cooked">. Watch it cooked:</span>
              </p>
              <p className="fs-watch">
                {sold.dishes
                  .filter((d) => cut.watch.includes(d.name))
                  .map((d) => (
                    <a key={d.watch} href={d.watch} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${d.name} on YouTube`}>
                      {d.name}
                    </a>
                  ))}
              </p>
            </>
          }
        />
      </CutStage>
      <div className="fs-missed-photos" role="status">
        {missed && (
          <p>
            The {cutById(missed).said} photos didn’t load.{" "}
            <button
              type="button"
              onClick={() => {
                // This button goes once they're here, so the keyboard waits on the cut itself.
                stage.current?.querySelector<HTMLButtonElement>(`[data-pick="${missed}"]`)?.focus({ preventScroll: true });
                pick(missed);
              }}
            >
              Try again
            </button>
          </p>
        )}
      </div>
      <div className="fs-picks" role="group" aria-label="Pick a cut">
        {SHOWN.map((c) => (
          <button key={c.id} type="button" aria-pressed={picked === c.id} data-pick={c.id} onClick={() => pick(c.id)}>
            <span>{cutById(c.id).name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const COUNT: Record<number, string> = { 10: "Ten", 13: "thirteen" };

/** The names themselves are on Cuts & brands, once. */
function Names() {
  return (
    <section className="fs-names" aria-labelledby="names">
      <div className="fs-wrap">
        <h2 id="names">
          {COUNT[CUTS.length] ?? CUTS.length} beef items and {COUNT[BRANDS.length] ?? BRANDS.length} brands to ask about.
        </h2>
        <ul className="fs-grid">
          <li>
            <Link to={`${BASE}/cuts`}>
              <span>Search every cut and brand</span>
              <Arrow />
            </Link>
          </li>
          <li>
            <Link to={`${BASE}/cuts#brands`}>
              <span>See the brands</span>
              <Arrow />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Who() {
  return (
    <section className="fs-who" aria-labelledby="who">
      <div className="fs-wrap">
        <h2 id="who">We supply hotels, restaurants and grocery stores.</h2>
        <div>
          <p>Triple J’s Institutional Food Services division is an approved supplier for military food service.</p>
          <Link className="fs-link" to={`${BASE}/who-we-supply`}>
            Who we supply
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Opening />
      <Names />
      <Who />
    </>
  );
}
