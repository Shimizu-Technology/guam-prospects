import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { AskSheet } from "../../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../../kit/ConceptShell";
import { BRANCH, PADS } from "../data";
import type { AskPayload } from "./StripReader";

const BASE = "/ecolab-guam";

const NAV_ITEMS = [
  { to: BASE, label: "Strip check", mobileLabel: "Strip", match: (p: string) => p === BASE || p === `${BASE}/` },
  { to: `${BASE}/programs`, label: "Programs", mobileLabel: "Programs", match: (p: string) => p.startsWith(`${BASE}/programs`) },
  { to: `${BASE}/ranges`, label: "Label ranges", mobileLabel: "Ranges", match: (p: string) => p.startsWith(`${BASE}/ranges`) },
  { to: `${BASE}/branch`, label: "Harmon branch", mobileLabel: "Branch", match: (p: string) => p.startsWith(`${BASE}/branch`) },
];

export function Layout({
  title,
  ask,
  onCloseAsk,
  children,
}: {
  title?: string;
  ask: AskPayload | null;
  onCloseAsk: () => void;
  children: ReactNode;
}) {
  const { pathname } = useLocation();

  const header = (
    <header className="eg-header">
      <div className="eg-wrap eg-header-inner">
        <Link to={BASE} className="eg-brand" aria-label="Ecolab Guam — Strip check home">
          <span className="eg-brand-pads" aria-hidden="true">
            {PADS.map((p) => (
              <span key={p.id} style={{ background: p.color }} />
            ))}
          </span>
          <span>
            <span className="eg-brand-name">ECOLAB GUAM</span>
            <span className="eg-brand-sub">Harmon Industrial Park</span>
          </span>
        </Link>

        <nav className="eg-nav eg-nav-desktop" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link key={item.to} to={item.to} aria-current={item.match(pathname) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>

        <a className="eg-header-phone" href={BRANCH.phoneHref}>
          {BRANCH.phoneDisplay}
        </a>
      </div>

      <nav className="eg-mobile-bar" aria-label="Primary mobile navigation">
        {NAV_ITEMS.map((item) => (
          <Link key={item.to} to={item.to} aria-current={item.match(pathname) ? "page" : undefined}>
            {item.mobileLabel}
          </Link>
        ))}
      </nav>
    </header>
  );

  const footer = (
    <footer className="eg-footer">
      <div className="eg-wrap">
        <div className="eg-footer-grid">
          <div>
            <p className="eg-display" style={{ margin: 0, fontSize: "1.25rem", fontWeight: 700, color: "#FFFFFF" }}>
              {BRANCH.legalName}
            </p>
            <p style={{ margin: "10px 0 0", fontSize: "0.9375rem", maxWidth: "38ch" }}>
              {BRANCH.streetAddress}
              <br />
              {BRANCH.mailingAddress}
            </p>
            <p className="eg-mono" style={{ margin: "12px 0 0", fontSize: "0.875rem", lineHeight: 1.7 }}>
              Local tel: <a href={BRANCH.phoneHref}>{BRANCH.phoneDisplay}</a>
              <br />
              Local fax: {BRANCH.faxDisplay}
              <br />
              24/7/365 U.S. line: <a href={BRANCH.hotlineHref}>{BRANCH.hotlineDisplay}</a>
            </p>
          </div>

          <div>
            <p className="eg-mono" style={{ margin: 0, fontSize: "0.75rem", color: "#9EC0E6", letterSpacing: "0.08em" }}>
              PAGES
            </p>
            <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "grid", gap: "6px" }}>
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} style={{ display: "inline-block", paddingBlock: "4px", fontSize: "0.9375rem" }}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eg-mono" style={{ margin: 0, fontSize: "0.75rem", color: "#9EC0E6", letterSpacing: "0.08em" }}>
              NOTICE
            </p>
            <p style={{ margin: "10px 0 0", fontSize: "0.875rem", lineHeight: 1.55, color: "#C2D4E8" }}>
              Independent reference concept built from public filings, EPA product labels, and Ecolab program sheets.
              Not affiliated with or endorsed by Ecolab Inc. or Ecolab (Guam) LLC. Always follow the product label and
              local health inspector rules.
            </p>
          </div>
        </div>

        <div className="eg-footer-bottom">
          <ShimizuCredit slug="ecolab-guam" />
          <span className="eg-mono" style={{ fontSize: "0.8rem" }}>
            Forms on this preview are demo only — nothing is sent.
          </span>
        </div>
      </div>
    </footer>
  );

  return (
    <ConceptShell
      slug="ecolab-guam"
      businessName={BRANCH.legalName}
      themeColor="#0A2240"
      title={title}
      header={header}
      footer={footer}
    >
      {children}
      {ask && (
        <AskSheet
          title={ask.title}
          about={ask.about}
          contact={BRANCH.askContact}
          question={ask.question}
          onClose={onCloseAsk}
        />
      )}
    </ConceptShell>
  );
}
