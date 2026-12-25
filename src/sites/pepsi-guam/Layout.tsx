import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { BUSINESS } from "./data";

const LINKS = [
  ["/pepsi-guam", "Counter"],
  ["/pepsi-guam/fountain", "Fountain"],
  ["/pepsi-guam/range", "Drinks"],
  ["/pepsi-guam/harmon", "Contact"],
] as const;

export function SiteFrame({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <ConceptShell
      slug="pepsi-guam"
      businessName={BUSINESS.tradeName}
      themeColor="#0d2464"
      title={title}
      header={
        <header className="pg-header">
          <div className="pg-wrap pg-header-in">
            <Link to="/pepsi-guam" className="pg-mark">
              Pepsi Guam Bottling
            </Link>
            <nav aria-label="Main">
              {LINKS.map(([to, label]) => (
                <NavLink key={to} to={to} end>
                  {label}
                </NavLink>
              ))}
            </nav>
            <a className="pg-tel" href={BUSINESS.phoneHref}>
              {BUSINESS.phone}
            </a>
          </div>
        </header>
      }
      footer={
        <footer className="pg-footer">
          <div className="pg-wrap pg-footer-in">
            <p>
              {BUSINESS.tradeName}
              <br />
              {BUSINESS.street}, {BUSINESS.city}
            </p>
            <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
            <ShimizuCredit slug="pepsi-guam" className="pg-credit" />
          </div>
        </footer>
      }
    >
      {children}
    </ConceptShell>
  );
}
