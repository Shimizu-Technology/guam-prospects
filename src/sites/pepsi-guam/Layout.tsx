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
  onAskGeneral: () => void;
}

export function SiteFrame({ title, children, onAskGeneral }: SiteFrameProps) {
  const header = (
    <header className="pg-header">
      <div className="pg-wrap pg-header-inner">
        <Link to="/pepsi-guam" className="pg-wordmark">
          <span className="pg-wordmark-bars" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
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
          <Phone size={15} aria-hidden="true" />
          <span>{BUSINESS.phone}</span>
        </a>
      </div>
    </header>
  );

  const footer = (
    <footer className="pg-footer">
      <div className="pg-wrap">
        <div className="pg-footer-grid">
          <div>
            <p className="pg-footer-brand">{BUSINESS.legalName}</p>
            <p className="pg-footer-copy">
              {BUSINESS.address}. Part of {BUSINESS.parentGroup}
            </p>
            <p className="pg-footer-phone">
              <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
            </p>
          </div>

          <nav aria-label="Footer" className="pg-footer-links">
            <Link to="/pepsi-guam">Front &amp; behind the counter</Link>
            <Link to="/pepsi-guam/fountain">Fountain syrups &amp; CO2</Link>
            <Link to="/pepsi-guam/range">Full 26-line lineup</Link>
            <Link to="/pepsi-guam/harmon">Harmon plant &amp; contact</Link>
          </nav>

          <div className="pg-footer-ask">
            <p className="pg-footer-copy">
              Questions on fountain accounts, case sizes, Harmon drinks, or Pacific export orders?
            </p>
            <button type="button" className="pg-btn pg-btn-ghost-dark" onClick={onAskGeneral}>
              Ask Pepsi Guam Bottling
            </button>
          </div>
        </div>

        <div className="pg-footer-bottom">
          <span>{BUSINESS.tradeName} · Demo inquiries only, nothing is sent.</span>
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
