import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../../kit/ConceptShell";
import { AskContext } from "../ask";
import { BASE, BRANCH } from "../data";
import type { AskAbout } from "../questions";
import { AskForm } from "./AskForm";

const NAV = [
  { to: `${BASE}/products`, label: "Products" },
  { to: `${BASE}/ranges`, label: "Ranges" },
  { to: `${BASE}/contact`, label: "Contact" },
];

export function Layout({ title, page }: { title?: string; page: ReactNode }) {
  const [current, setCurrent] = useState<AskAbout | null>(null);

  return (
    <ConceptShell
      slug="ecolab-guam"
      businessName={BRANCH.legalName}
      themeColor="#0062C4"
      title={title}
      header={
        <header className="eg-header">
          <Link to={BASE} className="eg-brand">
            {BRANCH.name}
          </Link>
          <nav className="eg-nav" aria-label="Main">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
          </nav>
          <a className="eg-header-phone" href={BRANCH.phoneHref}>
            {BRANCH.phone}
          </a>
        </header>
      }
      footer={
        <footer className="eg-footer">
          <nav aria-label="Footer">
            <Link to={BASE}>Strip check</Link>
            {NAV.map(({ to, label }) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
          <ShimizuCredit slug="ecolab-guam" />
        </footer>
      }
    >
      <AskContext value={setCurrent}>{page}</AskContext>
      {current && <AskForm ask={current} onClose={() => setCurrent(null)} />}
    </ConceptShell>
  );
}
