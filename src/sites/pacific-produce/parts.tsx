import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { getPrivateImage } from "../../lib/privateAssets";
import { CONTACT, SLUG, tel } from "./data";

const home = `/${SLUG}`;

/** The name, stamped into a small steel plate. Without the drawing, the same thing in plain type. */
function Plate() {
  const plate = getPrivateImage(SLUG, "name");
  if (!plate) return <span className="plate">Pacific Produce</span>;
  return (
    <picture style={{ display: "contents" }}>
      {plate.srcSets.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} sizes="(min-width: 1000px) 216px, 142px" />
      ))}
      <img src={plate.src} alt="" width={plate.width} height={plate.height} className="plate-art" />
    </picture>
  );
}

export function Page({ title, name, children }: { title?: string; name: string; children: ReactNode }) {
  return (
    <ConceptShell
      slug={SLUG}
      businessName="Pacific Produce"
      themeColor="#243b4b"
      title={title}
      className={`pp page-${name}`}
      header={
        <header className="top">
          <Link to={home} className="name" aria-label="Pacific Produce, home">
            <Plate />
          </Link>
          <nav aria-label="Main">
            <NavLink to={`${home}/list`}>Food list</NavLink>
            <NavLink to={`${home}/origins`} className="top-wide">
              Where it comes from
            </NavLink>
            <NavLink to={`${home}/contact`} className="top-contact">
              Contact
            </NavLink>
            <a href={tel(CONTACT.phone)} aria-label={`Call ${CONTACT.phone}`}>
              <span className="top-call">Call</span>
              <span className="top-wide">{CONTACT.phone}</span>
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
            <span>The pictures on this site are computer drawings, not photos. The apples and bananas were drawn from 3D scans of real fruit by Poly Haven.</span>
            <ShimizuCredit slug={SLUG} />
          </p>
        </footer>
      }
    >
      {children}
    </ConceptShell>
  );
}
