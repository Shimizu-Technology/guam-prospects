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
          <span className="pg-wordmark-text">
            <span className="pg-wordmark-name">Pepsi Guam Bottling</span>
            <span className="pg-wordmark-sub">Harmon Industrial Park · Guam</span>
          </span>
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
          <Phone size={14} aria-hidden="true" />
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
            <p className="pg-display" style={{ margin: 0, fontSize: "1.65rem", color: "#ffffff" }}>
              {BUSINESS.legalName}
            </p>
            <p style={{ margin: "8px 0 0", maxWidth: "42ch", fontSize: "0.92rem" }}>
              Operating as {BUSINESS.tradeName} from {BUSINESS.address}. Part of {BUSINESS.parentGroup}
            </p>
            <p style={{ margin: "12px 0 0" }}>
              <a href={BUSINESS.phoneHref} className="pg-mono" style={{ fontWeight: 500, fontSize: "1rem" }}>
                {BUSINESS.phone}
              </a>
            </p>
          </div>

          <div>
            <p className="pg-kicker" style={{ margin: "0 0 10px", color: "#93a9d4" }}>
              Pages
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "8px", fontSize: "0.92rem" }}>
              <li>
                <Link to="/pepsi-guam">Front &amp; behind the counter</Link>
              </li>
              <li>
                <Link to="/pepsi-guam/fountain">Fountain BIBs &amp; CO2</Link>
              </li>
              <li>
                <Link to="/pepsi-guam/range">Full 26-line directory</Link>
              </li>
              <li>
                <Link to="/pepsi-guam/harmon">Harmon plant, fleet &amp; contact</Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="pg-kicker" style={{ margin: "0 0 10px", color: "#93a9d4" }}>
              Wholesale questions
            </p>
            <p style={{ margin: "0 0 12px", fontSize: "0.9rem" }}>
              Ask about case counts, BIB fountain supply, CO2 swaps, Guam Product Seal lines, or Pacific export orders.
            </p>
            <button type="button" className="pg-btn pg-btn-ghost-dark" onClick={onAskGeneral}>
              Ask about an account
            </button>
          </div>
        </div>

        <div className="pg-footer-bottom">
          <span>
            {BUSINESS.tradeName} · {BUSINESS.usdot} · Demo inquiries only, nothing is sent.
          </span>
          <ShimizuCredit slug="pepsi-guam" />
        </div>
      </div>
    </footer>
  );

  return (
    <ConceptShell
      slug="pepsi-guam"
      businessName={BUSINESS.tradeName}
      themeColor="#121B38"
      title={title}
      header={header}
      footer={footer}
    >
      {children}
    </ConceptShell>
  );
}
