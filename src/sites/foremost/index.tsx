import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Phone } from "lucide-react";
import { Link, NavLink, Route, Routes, useLocation, useSearchParams } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { SitePhoto } from "../../kit/SitePhoto";
import { useSiteIcon } from "../../kit/useSiteIcon";
// Listens for the button that opens a sheet. The sheet itself loads later, too late to hear the first tap.
import "../../templates/distributor/useModalFocus";
import { CowArt, Spot } from "./art/art";
import cow from "./art/cow.json";
import { contactsFor, GUAM, SAIPAN, SLUG, tel, whole } from "./places";
import { useKeep, useKeepHome, usePlace } from "./useAsk";
import { HomePage } from "./pages/HomePage";
import { ProductsPage } from "./pages/ProductsPage";
import { loadSearch } from "./pages/search";
import site from "./site.json";
import "./theme.css";
import "./foremost.css";

// These load on their own, so the opening and the product search show fast on a slow phone.
const later = {
  ask: () =>
    import("./ask").then((m) => {
      loadedAsk = m.AskHost;
      return m;
    }),
  search: loadSearch,
  cow: () => import("./pages/ChamooritaPage"),
  contact: () => import("./pages/ContactPage"),
};
const LazyAsk = lazy(() => later.ask().then((m) => ({ default: m.AskHost })));
/** Once it's loaded, the inquiry opens at once. React holds anything lazy back for 300 ms. */
let loadedAsk: ComponentType | undefined;
function AskHost() {
  const [Host] = useState<ComponentType>(() => loadedAsk ?? LazyAsk);
  return <Host />;
}
const ChamooritaPage = lazy(() => later.cow().then((m) => ({ default: m.ChamooritaPage })));
const ContactPage = lazy(() => later.contact().then((m) => ({ default: m.ContactPage })));

/** The browser tab shows the patch on her shoulder. */
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#fff"/><path fill="#121214" transform="translate(3.5 3.5) scale(.25)" d="${cow.spots.shoulder.d}"/></svg>`;

const NAV = [
  { to: "products", label: "Products" },
  { to: "chamoorita", label: "Our cow" },
  { to: "contact", label: "Contact" },
];

/** The number for the place they picked, with its office named. Two offices don't fit, so those go to Contact. */
function Call() {
  const place = usePlace();
  const keep = useKeep();
  const offices = contactsFor(place, "both");
  const [office] = offices;
  if (!office || offices.length > 1)
    return (
      <Link className="hd-call" to={keep(`/${SLUG}/contact`)}>
        Call Guam or Saipan
      </Link>
    );
  return (
    <a className="hd-call" href={tel(office.phone)}>
      <span>{office.office}</span> {whole(office.phone)}
    </a>
  );
}

/** On a phone it calls their office, once a place with one office is picked. Until then it opens Contact. */
function Dial() {
  const place = usePlace();
  const keep = useKeep();
  const [office, second] = contactsFor(place, "both");
  const receiver = <Phone size={21} strokeWidth={2.5} aria-hidden="true" />;
  if (!office || second)
    return (
      <Link className="hd-dial" to={keep(`/${SLUG}/contact`)} aria-label="Call Guam or Saipan">
        {receiver}
      </Link>
    );
  return (
    <a className="hd-dial" href={tel(office.phone)} aria-label={`Call ${office.office}, ${office.phone}`}>
      {receiver}
      <span>{office.office.replace(" office", "")}</span>
    </a>
  );
}

function Header() {
  const keep = useKeep();
  const home = useKeepHome();
  return (
    <header className="hd">
      <Link to={home(`/${SLUG}`)} className="hd-logo" aria-label="Foremost, home">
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
      <Call />
      <Dial />
    </header>
  );
}

function Footer() {
  const { pathname } = useLocation();
  const keep = useKeep();
  return (
    <footer className="ft on-dark">
      <div className="ft-in">
        {/* Contact opens with both numbers, so they aren't said again under it. */}
        {!pathname.endsWith("/contact") && (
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
        )}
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
          <p>Brand names, logos and packages belong to their owners.</p>
          <ShimizuCredit slug={SLUG} className="ft-credit" />
        </div>
        {!pathname.endsWith("/chamoorita") && <CowArt className="ft-cow" />}
      </div>
    </footer>
  );
}

function Page({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  useOneTap();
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
  const keep = useKeep();
  const home = useKeepHome();
  return (
    <section className="lost">
      <Spot shape="shoulder" />
      <div>
        <h1>She’s not in this field.</h1>
        <p>That page doesn’t exist. Try the product list, or go back to the start.</p>
        <p className="btns">
          <Link className="btn-red" to={keep(`/${SLUG}/products`)}>
            Find a product
          </Link>
          <Link className="btn-line" to={home(`/${SLUG}`)}>
            Home
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function Foremost() {
  useSiteIcon(ICON);
  // Fetch the inquiry as soon as the page is idle, or the moment a finger lands, so the first tap doesn't wait. Then the other pages.
  useEffect(() => {
    const ask = () => {
      void later.ask().catch(() => {});
      void later.search().catch(() => {});
    };
    const all = () => Object.values(later).forEach((load) => void load().catch(() => {}));
    let idle = 0;
    const settled = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(ask, { timeout: 1500 });
      else ask();
    };
    if (document.readyState === "complete") settled();
    else window.addEventListener("load", settled, { once: true });
    const rest = window.setTimeout(all, 2500);
    const events = ["pointerdown", "keydown"] as const;
    events.forEach((name) => window.addEventListener(name, ask, { once: true, passive: true }));
    return () => {
      window.removeEventListener("load", settled);
      events.forEach((name) => window.removeEventListener(name, ask));
      window.clearTimeout(rest);
      if (idle) window.cancelIdleCallback(idle);
    };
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
