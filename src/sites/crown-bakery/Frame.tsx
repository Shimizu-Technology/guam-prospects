import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { Canopy, Shade, Valance } from "./Awning";
import { breadHoliday, doorsNote } from "./opening";
import { doors } from "./order-clock";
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

/** The shopfront: sign board on top, awning under it, and the menu lettered on the valance. */
export function Storefront({ tall }: { tall: boolean }) {
  const { shown, now, trial } = useShop();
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
            <NavLink key={path} to={`${BASE}/${path}`}>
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
const CLOSING: Record<string, string> = { donuts: "Ask about a dozen.", cakes: "Ask about a cake." };

export function SiteFooter({ page }: { page: string }) {
  const { now } = useShop();
  const bread = breadHoliday(now) === null ? "Order by 2 pm to be sure of bread." : "Call to check pickup days.";
  return (
    <footer className="cb-footer on-dark">
      <div className="cb-footer-stripe" aria-hidden="true" />
      <div className="cb-wrap cb-footer-grid">
        <p className="cb-footer-line">
          {CLOSING[page] ?? bread}
          <a href={`tel:${CALL.tel}`}>{CALL.label}</a>
        </p>
        <nav aria-label="Pages, again">
          {NAV.map(([path, label]) => (
            <Link key={path} to={`${BASE}/${path}`}>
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

export function Photo({ name, alt, sizes, className = "", fallback, priority, later }: { name: string; alt: string; sizes: string; className?: string; fallback: ReactNode; priority?: boolean; /** Far down the page: fetched once the first screen is drawn. */ later?: boolean }) {
  const painted = useFirstPaint();
  if (later && !painted) return <figure className={`cb-photo cb-photo-later ${className}`} />;
  return (
    <figure className={`cb-photo ${className}`}>
      <SitePhoto slug={site.slug} name={name} alt={alt} sizes={sizes} priority={priority} fallback={<div className="cb-photo-art">{fallback}</div>} />
    </figure>
  );
}
