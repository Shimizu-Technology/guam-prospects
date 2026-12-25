import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { type AskDraft } from "./ask";
import { CONTACT, telHref } from "./data";

const BASE = "/pacific-grocers";

function Header() {
  const { key } = useLocation();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === key; // any navigation closes the menu
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="pg-header">
      <div className="pg-wrap">
        <Link to={BASE} className="pg-logo" aria-label="Pacific Grocers, home">
          <SitePhoto slug="pacific-grocers" name="logo" sizes="293px" priority alt="" fallback={<span>Pacific Grocers</span>} />
        </Link>
        <button ref={button} type="button" className="pg-menu" aria-expanded={open} aria-controls="pg-nav" onClick={() => setOpenAt(open ? null : key)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav id="pg-nav" aria-label="Main" data-open={open}>
          <NavLink to={`${BASE}/lines`}>Featured items</NavLink>
          <NavLink to={`${BASE}/contact`}>Hours and contact</NavLink>
          <a href={telHref(CONTACT.primaryPhone)}>{CONTACT.primaryPhone}</a>
        </nav>
      </div>
    </header>
  );
}

export function SiteChrome({ title, ask, onCloseAsk, children }: { title?: string; ask: AskDraft | null; onCloseAsk: () => void; children: ReactNode }) {
  return (
    <ConceptShell
      slug="pacific-grocers"
      businessName={CONTACT.businessName}
      themeColor="#0a3e87"
      title={title}
      header={<Header />}
      footer={
        <footer className="pg-footer">
          <div className="pg-wrap">
            <Link to={BASE}>Pacific Grocers</Link>
            <Link to={`${BASE}/lines`}>Featured items</Link>
            <Link to={`${BASE}/contact`}>Hours and contact</Link>
            <ShimizuCredit slug="pacific-grocers" className="pg-credit" />
          </div>
        </footer>
      }
    >
      {children}
      {ask && (
        <AskSheet
          title={ask.title}
          about={ask.about}
          contact={{ label: CONTACT.businessName, email: CONTACT.email, phone: CONTACT.primaryPhone }}
          question={ask.question}
          questionLabel={ask.questionLabel}
          onClose={onCloseAsk}
        />
      )}
    </ConceptShell>
  );
}
