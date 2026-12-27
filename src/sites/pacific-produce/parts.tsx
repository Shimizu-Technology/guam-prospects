import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { getPrivateImage } from "../../lib/privateAssets";
import { CONTACT, SLUG, tel } from "./data";

const home = `/${SLUG}`;

/** The tray, small: one wide compartment over two. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="1" y="4" width="30" height="24" rx="5" fill="#c9d1d8"/><g fill="#243b4b"><rect x="4.5" y="7.5" width="23" height="7" rx="2.5"/><rect x="4.5" y="17.5" width="13" height="7" rx="2.5"/><rect x="20.5" y="17.5" width="7" height="7" rx="2.5"/></g></svg>';

/** The name on a small steel plate. The plate is drawn, and the name is live type on it, so it's sharp at every size. */
function Plate() {
  const plate = getPrivateImage(SLUG, "name");
  const src = plate?.src;
  const img = useRef<HTMLImageElement>(null);
  // Set in place, so Safari loads one file. See Art.
  useLayoutEffect(() => {
    if (src && img.current) img.current.src = src;
  }, [src]);
  if (!plate) return <span className="plate">Pacific Produce</span>;
  return (
    <span className="plate-drawn">
      <picture style={{ display: "contents" }}>
        {plate.srcSets.map((s) => (
          <source key={s.type} type={s.type} srcSet={s.srcSet} sizes="(min-width: 1000px) 216px, (min-width: 375px) 142px, 116px" />
        ))}
        <img ref={img} alt="" width={plate.width} height={plate.height} className="plate-art" />
      </picture>
      <span>Pacific Produce</span>
    </span>
  );
}

export function Page({ title, name, className = "", children }: { title?: string; name: string; className?: string; children: ReactNode }) {
  useSiteIcon(ICON);
  return (
    <ConceptShell
      slug={SLUG}
      businessName="Pacific Produce"
      themeColor="#243b4b"
      title={title}
      className={`pp page-${name} ${className}`}
      header={
        <header className="top">
          <Link to={home} className="name" aria-label="Pacific Produce, home">
            <Plate />
          </Link>
          <nav aria-label="Main">
            <NavLink to={`${home}/list`}>Food list</NavLink>
            <NavLink to={`${home}/origins`} className="top-origins">
              Where it comes from
            </NavLink>
            <NavLink to={`${home}/contact`}>Contact</NavLink>
            <a href={tel(CONTACT.phone)} aria-label={`Call ${CONTACT.phone}`}>
              <span className="top-call">Call</span>
              <span className="top-number">{CONTACT.phone}</span>
            </a>
          </nav>
        </header>
      }
      footer={
        <footer className="foot">
          <div className="foot-main">
            <p className="foot-call">
              <a href={tel(CONTACT.phone)}>{CONTACT.phone}</a>
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </p>
            <address>
              Pacific Produce Corporation
              <br />
              {CONTACT.street}
              <br />
              {CONTACT.town}
            </address>
            <nav aria-label="Footer">
              <Link to={`${home}/list`}>Food list</Link>
              <Link to={`${home}/origins`}>Where it comes from</Link>
              <Link to={`${home}/contact`}>Contact</Link>
            </nav>
          </div>
          <p className="foot-note">
            <span>The food in the trays and open cans is from photos of real food, not Pacific Produce’s own. The name plate, trays, cans, cartons, containers and cold store are computer drawings.{" "}
              <span className="foot-credit">
                <a href="https://commons.wikimedia.org/wiki/File:Kuvani_paradajz.jpg" target="_blank" rel="noopener noreferrer">
                  Tomato sauce photo: Momcilostokanovic
                </a>
                <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
                  CC BY-SA 4.0, cropped and recolored
                </a>
              </span>
            </span>
            <ShimizuCredit slug={SLUG} />
          </p>
        </footer>
      }
    >
      {children}
    </ConceptShell>
  );
}
