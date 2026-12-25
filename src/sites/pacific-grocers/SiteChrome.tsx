import { type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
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
          <SitePhoto
            slug="pacific-grocers"
            name="logo"
            sizes="293px"
            priority
            alt="Pacific Grocers"
            className="pg-logo-img"
            fallback={<span className="pg-wordmark-text">Pacific Grocers</span>}
          />
        </Link>
        <nav className="pg-nav" aria-label="Main navigation">
          <NavLink to={`${BASE}/lines`}>Featured items</NavLink>
          <NavLink to={`${BASE}/delivery`}>Delivery</NavLink>
          <NavLink to={`${BASE}/contact`}>Contact</NavLink>
        </nav>
      </div>
    </header>
  );

  const footer = (
    <footer className="pg-footer pg-dark">
      <div className="pg-wrap pg-footer-inner">
        <div className="pg-footer-id">
          <span className="pg-footer-brand">Pacific Grocers</span>
          <span className="pg-footer-tagline">{CONTACT.tagline}</span>
          <span className="pg-footer-legal">Barrigada, Guam &amp; As Lito, Saipan</span>
        </div>
        <nav className="pg-footer-nav" aria-label="Footer navigation">
          <Link to={BASE}>Home</Link>
          <Link to={`${BASE}/lines`}>Featured items</Link>
          <Link to={`${BASE}/delivery`}>Delivery</Link>
          <Link to={`${BASE}/contact`}>Contact</Link>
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
