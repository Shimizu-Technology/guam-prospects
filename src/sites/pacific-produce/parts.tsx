import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { CONTACT, SLUG, tel } from "./data";

const home = `/${SLUG}`;

export function Page({ title, name, children }: { title?: string; name: string; children: ReactNode }) {
  return (
    <ConceptShell
      slug={SLUG}
      businessName="Pacific Produce"
      themeColor="#0d2440"
      title={title}
      className={`pp page-${name}`}
      header={
        <header className="top">
          <Link to={home} className="name" aria-label="Pacific Produce, home">
            Pacific Produce
          </Link>
          <nav aria-label="Main">
            <NavLink to={`${home}/list`}>Food list</NavLink>
            <NavLink to={`${home}/origins`} className="top-wide">
              Where it comes from
            </NavLink>
            <NavLink to={`${home}/contact`}>Contact</NavLink>
            <a href={tel(CONTACT.phone)} className="top-wide top-phone">
              {CONTACT.phone}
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
            <span>The tray, food, cans and cold store on this site are drawings, not photos.</span>
            <ShimizuCredit slug={SLUG} />
          </p>
        </footer>
      }
    >
      {children}
    </ConceptShell>
  );
}
