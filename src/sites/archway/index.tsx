import "@fontsource/solway/latin-500.css";
import "@fontsource/solway/latin-800.css";
import "@fontsource-variable/figtree/index.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { SitePhoto } from "../../kit/SitePhoto";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { EmptyCup } from "./art/EmptyCup";
import { AskContext, type Ask } from "./ask";
import { AskForm } from "./AskForm";
import { BUSINESS, CREAM, ESPRESSO } from "./data";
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

/** The cup from the home page: a lid and two of its layers, which is as much as 16 px holds. Each color shows on a light tab and a dark one. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M2 2h28v8H2z" fill="#C2264C"/><path d="M4 10h24l-1.4 10H5.4z" fill="#F6BC45"/><path d="M5.4 20h21.2L25 31H7z" fill="#94552B"/></svg>';

/** Their own mark, large enough for all four pictures in it to read. */
const Emblem = () => (
  <div className="tbs-emblem">
    <SitePhoto slug={site.slug} name="emblem" alt="The Beverage Source emblem: coffee beans, gears, a drop and a steaming cup" sizes="104px" fallback={null} />
  </div>
);

function Header() {
  const at = useLocation();
  const { pathname } = at;
  const state = at.state as { menu?: true } | null;
  const navigate = useNavigate();
  // The open menu is an entry of its own, so Back on a phone closes it instead of leaving the page.
  const open = state?.menu === true;
  const closing = useRef(false);
  useEffect(() => {
    closing.current = false;
  }, [at.key]);
  const shut = useCallback(() => {
    // Two quick taps on Close are still one Back.
    if (closing.current) return;
    closing.current = true;
    navigate(-1);
  }, [navigate]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      shut();
      document.getElementById("tbs-menu-button")?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open, shut]);

  return (
    <header className="tbs-header">
      <div className="tbs-wrap tbs-header-row">
        <Link to="/archway" replace={open} className="tbs-brand" aria-label="The Beverage Source, home">
          The Beverage Source
        </Link>
        <button
          id="tbs-menu-button"
          type="button"
          className="tbs-menu-button"
          aria-expanded={open}
          aria-controls="tbs-nav"
          onClick={() => (open ? shut() : navigate(at, { state: { ...state, menu: true }, preventScrollReset: true }))}
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav id="tbs-nav" className="tbs-nav" data-open={open || undefined} aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              replace={open}
              style={{ "--band": n.color, "--on": n.on } as CSSProperties}
              onClick={(e) => {
                if (!open || n.to !== pathname) return;
                e.preventDefault();
                shut();
              }}
            >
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
  // The contact page has the email, address and hours at the top already.
  const there = useLocation().pathname.replace(/\/$/, "").endsWith("/contact");
  return (
    <footer className="tbs-footer" data-short={there || undefined}>
      <div className="tbs-wrap tbs-footer-grid">
        <div className="tbs-footer-main">
          <h2>Running low?</h2>
          <a className="tbs-footer-phone" href={BUSINESS.tel}>
            {BUSINESS.phone}
          </a>
          {!there && (
            <>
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
            </>
          )}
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
        <div className="tbs-division">
          <Emblem />
          <span>The Beverage Source is a division of Archway, Inc.</span>
        </div>
        <span>Brand names, logos and packages belong to their owners.</span>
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
  useSiteIcon(ICON);
  useOneTap();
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
          <AskForm ask={ask} onClose={() => setAsk(null)} />
        </div>
      )}
    </AskContext.Provider>
  );
}
