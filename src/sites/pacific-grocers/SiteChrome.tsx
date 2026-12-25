import { type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { type AskDraft } from "./ask";
import { CONTACT } from "./data";

const BASE = "/pacific-grocers";

export function SiteChrome({
  title,
  ruledHeader = true,
  ask,
  onCloseAsk,
  children,
}: {
  title?: string;
  ruledHeader?: boolean;
  ask: AskDraft | null;
  onCloseAsk: () => void;
  children: ReactNode;
}) {
  const header = (
    <header className={`pg-header${ruledHeader ? " pg-header-ruled" : ""}`}>
      <div className="pg-wrap pg-header-inner">
        <Link to={BASE} className="pg-wordmark">
          Pacific Grocers
        </Link>
        <nav className="pg-nav" aria-label="Main navigation">
          <NavLink to={`${BASE}/lines`}>What we carry</NavLink>
          <NavLink to={`${BASE}/delivery`}>Delivery</NavLink>
          <NavLink to={`${BASE}/contact`}>Contact</NavLink>
        </nav>
      </div>
    </header>
  );

  const footer = (
    <footer className="pg-footer pg-dark">
      <div className="pg-wrap pg-footer-inner">
        <div>
          <span className="pg-footer-brand">Pacific Grocers</span>
          <span className="pg-footer-legal">{CONTACT.legalName} · Barrigada, Guam &amp; As Lito, Saipan</span>
        </div>
        <nav className="pg-footer-nav" aria-label="Footer navigation">
          <Link to={BASE}>Home</Link>
          <Link to={`${BASE}/lines`}>What we carry</Link>
          <Link to={`${BASE}/delivery`}>Delivery &amp; islands</Link>
          <Link to={`${BASE}/contact`}>Contact &amp; hours</Link>
        </nav>
        <ShimizuCredit slug="pacific-grocers" className="pg-footer-credit" />
      </div>
    </footer>
  );

  return (
    <ConceptShell
      slug="pacific-grocers"
      businessName={CONTACT.businessName}
      themeColor="#0A3E87"
      title={title}
      header={header}
      footer={footer}
    >
      {children}
      {ask && (
        <AskSheet
          title={ask.title}
          about={ask.about}
          contact={{
            label: CONTACT.businessName,
            email: CONTACT.email,
            phone: CONTACT.primaryPhone,
          }}
          question={ask.question}
          questionLabel={ask.questionLabel}
          onClose={onCloseAsk}
        />
      )}
    </ConceptShell>
  );
}
