import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { Canopy, Shade, Valance } from "./Awning";
import { CLOSES, OPENS } from "./order-clock";
import site from "./site.json";
import { useShop } from "./state";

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
  const open = now.minutes >= OPENS && now.minutes < CLOSES;
  return (
    <header className="cb-front" data-tall={tall || undefined} data-stir={trial === null ? undefined : shown.phase === "after-cutoff" ? "late" : "early"}>
      <div className="cb-sign">
        <p className="cb-sign-side">{open ? "Open now, until 8 pm" : "Closed now, opens 6 am"}</p>
        <Link to={BASE} className="cb-sign-name">
          <Wordmark />
        </Link>
        <a className="cb-sign-side cb-sign-call" href={`tel:${CALL.tel}`}>
          {CALL.label}
        </a>
      </div>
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

export function SiteFooter() {
  return (
    <footer className="cb-footer on-dark">
      <div className="cb-footer-stripe" aria-hidden="true" />
      <div className="cb-wrap cb-footer-grid">
        <p className="cb-footer-line">
          Call by 2 pm.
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

export function Photo({ name, alt, sizes, caption, className = "", fallback }: { name: string; alt: string; sizes: string; caption?: string; className?: string; fallback: ReactNode }) {
  return (
    <figure className={`cb-photo ${className}`}>
      <SitePhoto slug={site.slug} name={name} alt={alt} sizes={sizes} fallback={<div className="cb-photo-art">{fallback}</div>} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
