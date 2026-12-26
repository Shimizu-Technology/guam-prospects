import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Link, NavLink, Route, Routes, useLocation, useSearchParams } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
// Listens for the button that opens a sheet. The sheet itself loads later, too late to hear the first tap.
import "../../templates/distributor/useModalFocus";
import { CowArt, Spot } from "./art/art";
import { GUAM, SAIPAN, SLUG, tel, whole } from "./places";
import { useKeep } from "./useAsk";
import { HomePage } from "./pages/HomePage";
import { ProductsPage } from "./pages/ProductsPage";
import site from "./site.json";
import "./theme.css";
import "./foremost.css";

// These load on their own, so the opening and the product search show fast on a slow phone.
const later = {
  ask: () => import("./ask"),
  cow: () => import("./pages/ChamooritaPage"),
  contact: () => import("./pages/ContactPage"),
};
const AskHost = lazy(() => later.ask().then((m) => ({ default: m.AskHost })));
const ChamooritaPage = lazy(() => later.cow().then((m) => ({ default: m.ChamooritaPage })));
const ContactPage = lazy(() => later.contact().then((m) => ({ default: m.ContactPage })));

const NAV = [
  { to: "products", label: "Products" },
  { to: "chamoorita", label: "Our cow" },
  { to: "contact", label: "Contact" },
];

function Header() {
  const keep = useKeep();
  return (
    <header className="hd">
      <Link to={`/${SLUG}`} className="hd-logo" aria-label="Foremost, home">
        <SitePhoto slug={SLUG} name="logo" alt="Foremost" sizes="84px" priority fallback={<span className="hd-word">Foremost</span>} />
      </Link>
      <nav aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={keep(`/${SLUG}/${n.to}`)}>
            <Spot shape="cheek" />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <a className="hd-call" href={tel(GUAM.phone)}>
        {GUAM.phone}
      </a>
    </header>
  );
}

function Footer() {
  const { pathname } = useLocation();
  const keep = useKeep();
  return (
    <footer className="ft on-dark">
      <div className="ft-in">
        <div className="ft-call">
          <p>
            <span>Guam</span>
            <a href={tel(GUAM.phone)}>{GUAM.phone}</a>
            <small>{whole(GUAM.letters)}</small>
          </p>
          <p>
            <span>Saipan</span>
            <a href={tel(SAIPAN.phone)}>{SAIPAN.phone}</a>
            <small>{whole(SAIPAN.letters)}</small>
          </p>
        </div>
        <div className="ft-small">
          <p>
            Foremost Foods, Inc.
            <br />
            Coca-Cola Beverage Co. (Guam), Inc.
            <br />
            {GUAM.address[0]}
            <br />
            {GUAM.address[1]}
          </p>
          <nav aria-label="Footer">
            {NAV.map((n) => (
              <Link key={n.to} to={keep(`/${SLUG}/${n.to}`)}>
                {n.label}
              </Link>
            ))}
          </nav>
          <ShimizuCredit slug={SLUG} className="ft-credit" />
        </div>
        {!pathname.endsWith("/chamoorita") && <CowArt className="ft-cow" />}
      </div>
    </footer>
  );
}

function Page({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  const [params] = useSearchParams();
  return (
    <ConceptShell slug={SLUG} businessName={site.shortName} themeColor="#ffffff" title={title} className={className} header={<Header />} footer={<Footer />}>
      {children}
      {params.has("ask") && (
        <Suspense fallback={null}>
          <AskHost />
        </Suspense>
      )}
    </ConceptShell>
  );
}

function NotFound() {
  return (
    <section className="lost">
      <Spot shape="shoulder" />
      <div>
        <h1>She’s not in this field.</h1>
        <p>That page doesn’t exist. Try the product list, or go back to the start.</p>
        <p className="btns">
          <Link className="btn-red" to={`/${SLUG}/products`}>
            Find a product
          </Link>
          <Link className="btn-line" to={`/${SLUG}`}>
            Home
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function Foremost() {
  // Fetch the other pages once this one has settled, so the first tap doesn't wait.
  useEffect(() => {
    const timer = window.setTimeout(() => Object.values(later).forEach((load) => void load().catch(() => {})), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <Routes>
      <Route index element={<Page><HomePage /></Page>} />
      <Route path="products" element={<Page title="Products"><ProductsPage /></Page>} />
      <Route path="chamoorita" element={<Page title="Chamoorita"><ChamooritaPage /></Page>} />
      <Route path="contact" element={<Page title="Contact"><ContactPage /></Page>} />
      <Route path="*" element={<Page title="Page not found"><NotFound /></Page>} />
    </Routes>
  );
}
