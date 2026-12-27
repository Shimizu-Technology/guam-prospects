import "@fontsource/grenze/latin-800.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { AskContext, askSearch, useAsk, type Ask } from "./ask";
import { AskSales } from "./AskSales";
import { BASE, SERIES, SLUG } from "./data";
import { AskPage } from "./pages/AskPage";
import { CutsPage } from "./pages/Cuts";
import { HomePage } from "./pages/Home";
import { MissingPage } from "./pages/Missing";
import { SupplyPage } from "./pages/Supply";
import { readKept } from "./search";
import site from "./site.json";
import { Star } from "./Star";
import "./theme.css";

/** The Ask page hears about it when it was opened from the cuts page, so a search goes along only from there. */
const useCuts = () => useLocation().pathname.replace(/\/$/, "") === `${BASE}/cuts`;

function Header() {
  const onCuts = useCuts();
  return (
    <header className="fs-header">
      <div className="fs-wrap">
        <Link to={BASE} className="fs-brandmark">
          <Star />
          <span>
            <b>Triple J</b> <b>Five Star</b> <small>Wholesale Foods</small>
          </span>
        </Link>
        <nav aria-label="Main">
          <NavLink to={`${BASE}/cuts`}>
            <span>
              Cuts<span> & brands</span>
            </span>
          </NavLink>
          <NavLink to={`${BASE}/who-we-supply`}>
            Who we supply
          </NavLink>
          <NavLink to={`${BASE}/ask`} state={{ onCuts }}>
            Ask
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  const ask = useAsk();
  const { pathname } = useLocation();
  const onCuts = useCuts();
  return (
    <footer className="fs-footer">
      <div className="fs-wrap">
        {pathname.replace(/\/$/, "") !== `${BASE}/ask` && (
          <div className="fs-footer-ask">
            <p>What are you cooking?</p>
            <button type="button" className="fs-btn" onClick={() => ask(askSearch(onCuts))}>
              Ask sales
            </button>
          </div>
        )}
        <nav aria-label="Footer">
          <Link to={`${BASE}/cuts`}>Cuts & brands</Link>
          <Link to={`${BASE}/who-we-supply`}>Who we supply</Link>
          <Link to={`${BASE}/ask`} state={{ onCuts }}>
            Ask sales
          </Link>
          <a href={SERIES} target="_blank" rel="noopener noreferrer">
            Meat Minutes
          </a>
        </nav>
        <p className="fs-foot">
          <span>Triple J Five Star Wholesale Foods, Guam and Saipan</span>
          <ShimizuCredit slug={SLUG} />
        </p>
      </div>
    </footer>
  );
}

function Page({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <ConceptShell slug={SLUG} businessName={site.shortName} themeColor={site.theme.deep} title={title} header={<Header />} footer={<Footer />}>
      {children}
    </ConceptShell>
  );
}

/** The shared page carries a stand-in icon. This one is our gold star on navy, for as long as the site is open. */
const ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#0b1e3f" d="M0 0h32v32H0z"/><path fill="#f2b32b" d="M16 4l3 9.1h9.6l-7.7 5.7 2.9 9.1-7.8-5.6-7.8 5.6 2.9-9.1-7.7-5.7H13z"/></svg>',
)}`;

export default function FiveStarSite() {
  const [ask, setAsk] = useState<Ask | null>(null);
  const { pathname } = useLocation();
  useEffect(() => setAsk(null), [pathname]);
  useEffect(() => readKept(), []);
  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) return;
    const previous = icon.href;
    icon.href = ICON;
    return () => void (icon.href = previous);
  }, []);

  return (
    <AskContext.Provider value={setAsk}>
      <Routes>
        <Route index element={<Page><HomePage /></Page>} />
        <Route path="cuts" element={<Page title="Cuts & brands"><CutsPage /></Page>} />
        <Route path="who-we-supply" element={<Page title="Who we supply"><SupplyPage /></Page>} />
        <Route path="ask" element={<Page title="Ask sales"><AskPage /></Page>} />
        <Route path="*" element={<Page title="Page not found"><MissingPage /></Page>} />
      </Routes>
      {ask && (
        <div data-site={SLUG} className="kit-root fs-sheet">
          <AskSales ask={ask} onClose={() => setAsk(null)} />
        </div>
      )}
    </AskContext.Provider>
  );
}
