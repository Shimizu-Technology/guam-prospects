import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { ASK_CONTACT, CONTACT } from "./data";
import type { AskPayload } from "./useAskState";

export function QualityLayout({
  title,
  children,
  ask,
  onCloseAsk,
}: {
  title?: string;
  children: ReactNode;
  ask: AskPayload | null;
  onCloseAsk: () => void;
}) {
  const { pathname } = useLocation();
  const base = "/quality-distributors";
  const isCurrent = (sub: string) => {
    const target = sub ? `${base}/${sub}` : base;
    return pathname.replace(/\/$/, "") === target;
  };

  const header = (
    <header className="qd-header">
      <div className="qd-wrap qd-header-inner">
        <div className="qd-header-row1">
          <Link to={base} className="qd-wordmark">
            {CONTACT.businessName}
          </Link>
          <a href={CONTACT.phoneHref} className="qd-header-phone">
            {CONTACT.phone}
          </a>
        </div>
        <nav className="qd-nav" aria-label="Primary">
          <Link to={`${base}/holds`} className="qd-nav-link" aria-current={isCurrent("holds") ? "page" : undefined}>
            Four holds
          </Link>
          <Link to={`${base}/story`} className="qd-nav-link" aria-current={isCurrent("story") ? "page" : undefined}>
            History
          </Link>
          <Link to={`${base}/contact`} className="qd-nav-link" aria-current={isCurrent("contact") ? "page" : undefined}>
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );

  const footer = (
    <footer className="qd-footer">
      <div className="qd-wrap">
        <div className="qd-footer-grid">
          <div>
            <p className="qd-footer-brand">{CONTACT.businessName}</p>
            <p className="qd-prose qd-muted-on-dark" style={{ maxWidth: "34ch" }}>
              Wholesale food and kitchen supplies for Guam and Saipan out of Harmon Industrial Park.
            </p>
          </div>
          <div>
            <p style={{ margin: "0 0 8px", fontWeight: 700 }}>Harmon warehouse &amp; sales</p>
            <p style={{ margin: "0 0 8px", color: "#dce7f3" }}>{CONTACT.streetAddress}</p>
            <p style={{ margin: "0 0 12px", color: "#c9d9eb", fontSize: "0.95rem" }}>Mailing: {CONTACT.mailingAddress}</p>
            <p style={{ margin: "0 0 6px" }}>
              <a href={CONTACT.phoneHref} style={{ textDecoration: "underline", textUnderlineOffset: "4px", fontWeight: 600 }}>
                {CONTACT.phone}
              </a>
            </p>
            <p style={{ margin: 0 }}>
              <a
                href={CONTACT.emailHref}
                style={{ textDecoration: "underline", textUnderlineOffset: "4px", fontWeight: 600, overflowWrap: "anywhere" }}
              >
                {CONTACT.email}
              </a>
            </p>
          </div>
          <nav className="qd-footer-links" aria-label="Footer">
            <Link to={base}>Home</Link>
            <Link to={`${base}/holds`}>Four holds</Link>
            <Link to={`${base}/story`}>History</Link>
            <Link to={`${base}/contact`}>Contact</Link>
          </nav>
        </div>

        <div className="qd-footer-bottom">
          <ShimizuCredit slug="quality-distributors" />
          <span>Harmon, Guam</span>
        </div>
      </div>
    </footer>
  );

  return (
    <ConceptShell
      slug="quality-distributors"
      businessName={CONTACT.businessName}
      themeColor="#0B2545"
      title={title}
      header={header}
      footer={footer}
    >
      {children}
      {ask && (
        <AskSheet
          title={ask.title}
          about={ask.about}
          contact={ASK_CONTACT}
          question={ask.question}
          onClose={onCloseAsk}
        />
      )}
    </ConceptShell>
  );
}
