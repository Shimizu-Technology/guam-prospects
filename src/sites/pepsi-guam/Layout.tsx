import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { Phone } from "lucide-react";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { BUSINESS } from "./data";

export interface AskRequest {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

interface SiteFrameProps {
  title?: string;
  children: ReactNode;
}

export function SiteFrame({ title, children }: SiteFrameProps) {
  const header = (
    <header className="pg-header">
      <div className="pg-wrap pg-header-inner">
        <Link to="/pepsi-guam" className="pg-wordmark">
          <span className="pg-wordmark-name">Pepsi Guam Bottling</span>
        </Link>

        <nav className="pg-nav" aria-label="Primary">
          <NavLink to="/pepsi-guam" end>
            Counter
          </NavLink>
          <NavLink to="/pepsi-guam/fountain">Fountain</NavLink>
          <NavLink to="/pepsi-guam/range">Lineup</NavLink>
          <NavLink to="/pepsi-guam/harmon">Harmon</NavLink>
        </nav>

        <a className="pg-header-call" href={BUSINESS.phoneHref}>
          <Phone size={16} aria-hidden="true" />
          <span>{BUSINESS.phone}</span>
        </a>
      </div>
    </header>
  );

  const footer = (
    <footer className="pg-footer">
      <div className="pg-wrap pg-footer-inner">
        <nav aria-label="Footer" className="pg-footer-links">
          <Link to="/pepsi-guam">Counter</Link>
          <Link to="/pepsi-guam/fountain">Fountain &amp; CO2</Link>
          <Link to="/pepsi-guam/range">Full lineup</Link>
          <Link to="/pepsi-guam/harmon">Harmon &amp; contact</Link>
        </nav>

        <div className="pg-footer-bottom">
          <span>{BUSINESS.tradeName} · Demo only. Nothing is sent.</span>
          <ShimizuCredit slug="pepsi-guam" />
        </div>
      </div>
    </footer>
  );

  return (
    <ConceptShell
      slug="pepsi-guam"
      businessName={BUSINESS.tradeName}
      themeColor="#FFFFFF"
      title={title}
      header={header}
      footer={footer}
    >
      {children}
    </ConceptShell>
  );
}
