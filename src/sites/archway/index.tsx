import "@fontsource/solway/latin-500.css";
import "@fontsource/solway/latin-800.css";
import "@fontsource-variable/figtree/index.css";
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { EmptyCup } from "./art/EmptyCup";
import { AskContext, type Ask } from "./ask";
import { BUSINESS, CREAM, ESPRESSO, LAYERS } from "./data";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Home";
import { MachinesPage } from "./pages/Machines";
import { MissingPage } from "./pages/Missing";
import { PrintingPage } from "./pages/Printing";
import { RangePage } from "./pages/Range";
import site from "./site.json";
import "./theme.css";

const NAV: { to: string; label: string; color: string; on: string }[] = [
  { to: "/archway/range", label: "What we carry", color: "#A3173A", on: CREAM },
  { to: "/archway/printing", label: "Cups & printing", color: CREAM, on: ESPRESSO },
  { to: "/archway/machines", label: "Machines & service", color: "#C9C5BA", on: ESPRESSO },
  { to: "/archway/contact", label: "Contact", color: "#F6BC45", on: ESPRESSO },
];

function Mark() {
  return (
    <span className="tbs-mark">
      <SitePhoto
        slug={site.slug}
        name="emblem"
        alt=""
        sizes="(min-width: 1024px) 46px, 40px"
        priority
        fallback={
          <svg viewBox="0 0 44 44" aria-hidden="true">
            {LAYERS.map((l, i) => (
              <path key={l.id} d={`M${4 + i} ${4 + i * 7.4}H${40 - i}L${39.2 - i} ${11 + i * 7.4}H${4.8 + i}Z`} fill={l.color} />
            ))}
          </svg>
        }
      />
    </span>
  );
}

function Header() {
  const { pathname } = useLocation();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      document.getElementById("tbs-menu-button")?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="tbs-header">
      <div className="tbs-wrap tbs-header-row">
        <Link to="/archway" className="tbs-brand" aria-label="The Beverage Source, home">
          <Mark />
          <span>The Beverage Source</span>
        </Link>
        <button
          id="tbs-menu-button"
          type="button"
          className="tbs-menu-button"
          aria-expanded={open}
          aria-controls="tbs-nav"
          onClick={() => setOpenAt(open ? null : pathname)}
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav id="tbs-nav" className="tbs-nav" data-open={open || undefined} aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} style={{ "--band": n.color, "--on": n.on } as CSSProperties} onClick={() => setOpenAt(null)}>
              {n.label}
            </NavLink>
          ))}
          <a className="tbs-nav-call" href={BUSINESS.tel}>
            {BUSINESS.phone}
          </a>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="tbs-footer">
      <div className="tbs-wrap tbs-footer-grid">
        <div className="tbs-footer-main">
          <h2>Running low?</h2>
          <a className="tbs-footer-phone" href={BUSINESS.tel}>
            {BUSINESS.phone}
          </a>
          <a className="tbs-footer-mail" href={`mailto:${BUSINESS.email}`}>
            {BUSINESS.email}
          </a>
          <p>
            {BUSINESS.street}, {BUSINESS.town}
            <br />
            {BUSINESS.hours}
            <br />
            {BUSINESS.lunch}
          </p>
          <nav aria-label="Footer">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to}>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
        <EmptyCup className="tbs-footer-cup" />
      </div>
      <div className="tbs-wrap tbs-footer-base">
        <span>The Beverage Source is a division of Archway, Inc.</span>
        <ShimizuCredit slug={site.slug} />
      </div>
    </footer>
  );
}

function Page({ title, children }: { title?: string; children: ReactNode }) {
  // The shell learns where an entry is scrolled to from scroll events. Opening a layer or picking a filter
  // adds an entry without one, so tell it, or Back would go to the top.
  const { key } = useLocation();
  useEffect(() => {
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event("scroll")));
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return (
    <ConceptShell slug={site.slug} businessName={site.shortName} themeColor={ESPRESSO} title={title} header={<Header />} footer={<Footer />}>
      {children}
    </ConceptShell>
  );
}

export default function ArchwaySite() {
  const [ask, setAsk] = useState<Ask | null>(null);
  const open = useCallback((next: Ask) => setAsk(next), []);

  return (
    <AskContext.Provider value={open}>
      <Routes>
        <Route index element={<Page><HomePage /></Page>} />
        <Route path="range" element={<Page title="What we carry"><RangePage /></Page>} />
        <Route path="printing" element={<Page title="Cups and printing"><PrintingPage /></Page>} />
        <Route path="machines" element={<Page title="Machines and service"><MachinesPage /></Page>} />
        <Route path="contact" element={<Page title="Contact"><ContactPage /></Page>} />
        <Route path="*" element={<Page title="Page not found"><MissingPage /></Page>} />
      </Routes>
      {ask && (
        <div data-site={site.slug} className="kit-root tbs-ask">
          <AskSheet
            title={ask.title}
            about={ask.about}
            question={ask.question}
            contact={{ label: BUSINESS.name, email: BUSINESS.email, phone: BUSINESS.phone }}
            onClose={() => setAsk(null)}
          />
        </div>
      )}
    </AskContext.Provider>
  );
}
