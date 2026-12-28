import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { Canopy, Shade, Valance } from "./Awning";
import { custom as customCake } from "./menu";
import { breadHoliday, cakeHoliday, closing, dayName, doorsNote, holidayNote, TERMS } from "./opening";
import { CLOSES, doors, holidayOn, nextShopDay } from "./order-clock";
import { useRestriction, type Restriction } from "./restriction";
import site from "./site.json";
import { useFirstPaint, useShop } from "./state";

export const BASE = "/crown-bakery";
export const CALL = site.contact.phones[0]!;

const NAV = [
  ["breads", "Breads"],
  ["donuts", "Donuts"],
  ["cakes", "Cakes"],
  ["visit", "Visit"],
] as const;

function Wordmark() {
  return (
    <SitePhoto
      slug={site.slug}
      name="logo"
      alt="Crown Bakery, home"
      sizes="(max-width: 699px) 250px, 380px"
      priority
      className="cb-logo"
      fallback={<span className="cb-wordmark">Crown Bakery</span>}
    />
  );
}

/** A search with a no in it goes with them to the next list, and only Clear ends it. */
const kept = (path: string, { words, state }: Restriction) => ({ to: `${BASE}/${path}${words && path !== "visit" ? `?q=${encodeURIComponent(words)}` : ""}`, state: words && path !== "visit" ? state : undefined });

/** The shopfront: sign board on top, awning under it, and the menu lettered on the valance. */
export function Storefront({ tall }: { tall: boolean }) {
  const { shown, now, trial } = useShop();
  const limits = useRestriction();
  const state = doors(now);
  const status = doorsNote(now);
  return (
    <header className="cb-front" data-tall={tall || undefined} data-stir={trial === null ? undefined : shown.phase === "after-cutoff" ? "late" : "early"}>
      <div className="cb-sign">
        <p className="cb-sign-side">{status}</p>
        <Link to={BASE} className="cb-sign-name">
          <Wordmark />
        </Link>
        <a className="cb-sign-side cb-sign-call" href={`tel:${CALL.tel}`}>
          {CALL.label}
        </a>
      </div>
      {!tall && state !== "open" && <p className="cb-shut">{status}</p>}
      <div className="cb-awning">
        <Canopy />
        <span className="cb-sunpatch" />
        <span className="cb-dusk" />
        <Valance />
        <nav className="cb-valance" aria-label="Pages">
          {NAV.map(([path, label]) => (
            <NavLink key={path} {...kept(path, limits)}>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="cb-shade">
        <Shade />
      </div>
    </header>
  );
}

/** Each page closes with its own rule; the 2 pm one is only about bread. */
const CLOSING: Record<string, string> = { "": "Ask about bread.", visit: "Ask about bread.", donuts: "Ask about a dozen.", cakes: "Ask about a cake." };

export function SiteFooter({ page }: { page: string }) {
  const { now } = useShop();
  const limits = useRestriction();
  return (
    <footer className="cb-footer on-dark">
      <div className="cb-footer-stripe" aria-hidden="true" />
      <div className="cb-wrap cb-footer-grid">
        <p className="cb-footer-line">
          {CLOSING[page] ?? closing(now)}
          {!CLOSING[page] && breadHoliday(now) === null && <small>{TERMS}</small>}
          <a href={`tel:${CALL.tel}`}>{CALL.label}</a>
        </p>
        <nav aria-label="Pages, again">
          {NAV.map(([path, label]) => (
            <Link key={path} {...kept(path, limits)}>
              {label}
            </Link>
          ))}
        </nav>
        <p>
          {site.contact.street}
          <br />
          {site.contact.place}
          <br />
          {site.contact.hours}
        </p>
        <p className="cb-credit">
          <ShimizuCredit slug={site.slug} />
        </p>
      </div>
    </footer>
  );
}

/** To a section of the same page, with an entry of its own in the history, so Back returns to where they were. */
export function Jump({ to, className, onClick, children }: { to: string; className?: string; onClick?: () => void; children: ReactNode }) {
  return (
    <Link
      to={{ hash: to }}
      className={className}
      onClick={() => {
        onClick?.();
        // The next Tab carries on from the section, as it does after a plain anchor.
        requestAnimationFrame(() => {
          const section = document.getElementById(to);
          section?.setAttribute("tabindex", "-1");
          section?.focus({ preventScroll: true });
        });
      }}
    >
      {children}
    </Link>
  );
}

/** The search box on Breads, Donuts and Cakes. There's one to a page. */
export const SEARCH_ID = "cb-find";

/** Straight to the search box, ready to type. */
export function FindLink() {
  return (
    <button
      type="button"
      className="cb-textlink"
      onClick={() => {
        const box = document.getElementById(SEARCH_ID);
        box?.closest(".cb-search")?.previousElementSibling?.scrollIntoView();
        box?.focus({ preventScroll: true });
      }}
    >
      Find a flavor
    </button>
  );
}

/** "Need a cake today?" and what to do about it, at the top of the Cakes page. */
export function CakeToday() {
  const { ask, now } = useShop();
  const day = nextShopDay(now);
  const holiday = holidayOn(day);
  const near = cakeHoliday(now);
  const shut = doors(now) === "closed";
  const when = dayName(day, now.today);
  const early = shut && now.minutes < CLOSES;
  return (
    <>
      <h1>Need a cake {when}?</h1>
      <p>
        {holiday ? `${holidayNote(day, now.today)}, so call${shut ? " after 6 am" : ""} to check they’re open. ` : near !== null ? `${holidayNote(near, now.today)}, so call to check pickup days. ` : early ? "The shop opens at 6 am. " : ""}
        Most flavors are ready made as <span className="cb-nowrap">9-inch</span> rounds. Pick one out and they can write on it.{!holiday && " Cupcakes and jelly rolls are in the shop too."}
      </p>
      <div className="cb-act cb-act-pair">
        {!shut && (
          <a className="cb-button" href={`tel:${CALL.tel}`}>
            Call {CALL.label}
          </a>
        )}
        <button type="button" className={shut ? "cb-button" : "cb-textlink"} onClick={() => ask({ kind: "item", item: customCake })}>
          Ask about a custom cake
        </button>
        <FindLink />
      </div>
    </>
  );
}

export function Photo({ name, alt, sizes, className = "", fallback, priority, later }: { name: string; alt: string; sizes: string; className?: string; fallback: ReactNode; priority?: boolean; /** Far down the page: fetched once the first screen is drawn. */ later?: boolean }) {
  const painted = useFirstPaint();
  if (later && !painted) return <figure className={`cb-photo cb-photo-later ${className}`} />;
  return (
    <figure className={`cb-photo ${className}`}>
      <SitePhoto slug={site.slug} name={name} alt={alt} sizes={sizes} priority={priority} fallback={<div className="cb-photo-art">{fallback}</div>} />
    </figure>
  );
}
