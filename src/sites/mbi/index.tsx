import "@fontsource-variable/sofia-sans/index.css";
import "@fontsource-variable/sofia-sans-extra-condensed/index.css";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal, preload } from "react-dom";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { AskContext } from "./ask";
import { rememberedIsland, rememberIsland, type Island } from "./island";
import { currentTable } from "./guamTime";
import { ADDRESS, CNMI, GUAM, hourAt } from "./hours";
import { painting } from "./light";
import { islandIn, type Ask } from "./message";
import { AboutPage } from "./pages/About";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Home";
import { MissingPage } from "./pages/Missing";
import { RangePage } from "./pages/Range";
import site from "./site.json";
import type { Shown } from "./Table";
import "./theme.css";

// The painting for this hour is the first screen, so ask for it before React starts drawing.
if (/^\/mbi\/?$/.test(window.location.pathname)) {
  const picture = window.matchMedia("(max-width: 759px)").matches ? "phone" : "desktop";
  const { src, srcSets } = painting(`${picture}-${currentTable()}`);
  const best = srcSets[0];
  preload(src, { as: "image", fetchPriority: "high", ...(best && { imageSrcSet: best.srcSet, imageSizes: "100vw", type: best.type }) });
}

const NAV = [
  { to: "/mbi/range", label: "What we carry" },
  { to: "/mbi/since-1974", label: "Since 1974" },
  { to: "/mbi/contact", label: "Contact" },
];

function Header({ onWall, dark }: { onWall: boolean; dark: boolean }) {
  const { pathname } = useLocation();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      document.getElementById("mbi-menu-button")?.focus();
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="mbi-header" data-wall={(onWall && !open) || undefined} data-dark={!onWall || open || dark || undefined}>
      <div className="mbi-wrap">
        <Link to="/mbi" className="mbi-brand" aria-label="MBI, Micronesian Brokers, home">
          <SitePhoto slug={site.slug} name="logo" alt="" sizes="48px" priority fallback={<b aria-hidden="true">MBI</b>} />
          <span>Micronesian Brokers</span>
        </Link>
        <button id="mbi-menu-button" type="button" aria-expanded={open} aria-controls="mbi-nav" onClick={() => setOpenAt(open ? null : pathname)}>
          {open ? "Close" : "Menu"}
        </button>
        <nav id="mbi-nav" data-open={open || undefined} aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={n.to === "/mbi/contact" ? "mbi-nav-narrow" : undefined} onClick={() => setOpenAt(null)}>
              {n.label}
            </NavLink>
          ))}
          <Link to="/mbi/contact" className="mbi-nav-wide" onClick={() => setOpenAt(null)}>
            Call Guam or Saipan
          </Link>
          {[
            { name: "Guam", ...GUAM },
            { name: "Saipan and the Northern Marianas", ...CNMI },
          ].map(({ name, tel, phone }) => (
            <a key={tel} href={tel} className="mbi-nav-call">
              <span>{name}</span> {phone}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

function Footer({ phones }: { phones: boolean }) {
  return (
    <footer className="mbi-footer">
      <div className="mbi-wrap">
        {phones && (
          <div className="mbi-footer-call">
            <p>
              <span>Guam</span>
              <a href={GUAM.tel}>{GUAM.phone}</a>
            </p>
            <p>
              <span>Saipan and the Northern Marianas</span>
              <a href={CNMI.tel}>{CNMI.phone}</a>
            </p>
          </div>
        )}
        <div className="mbi-footer-end">
          <p>
            Micronesian Brokers, Inc.
            <br />
            {ADDRESS.street}
            <br />
            {ADDRESS.town}
          </p>
          <nav aria-label="Footer">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to}>
                {n.label}
              </Link>
            ))}
          </nav>
          <p>
            Paintings made for this concept. Packs are drawn plain.
            <br />
            <ShimizuCredit slug={site.slug} />
          </p>
        </div>
      </div>
    </footer>
  );
}

const ISLANDS: { id: Island; name: string }[] = [
  { id: "guam", name: "Guam" },
  { id: "cnmi", name: "Saipan and the Northern Marianas" },
];

/** The shared sheet, with one question of ours at the top: which office answers. The number follows, and the form waits for it. */
function AskAt({ ask, island, onIsland, onClose }: { ask: Ask; island: Island | null; onIsland: (island: Island) => void; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const office = island && (island === "cnmi" ? CNMI : GUAM);
  const contact = office ? { label: office.label, phone: office.phone.replace(" ", "\u00a0") } : { label: "The island you pick above" };

  useLayoutEffect(() => {
    const place = document.createElement("div");
    root.current?.querySelector(".kit-panel-body")?.prepend(place);
    setSlot(place);
    // Joins our question to the form below it, so the browser asks for it first.
    root.current?.querySelector("form")?.setAttribute("id", "mbi-ask-form");
    return () => place.remove();
  }, []);

  return (
    <div ref={root} data-site={site.slug} className="mbi-ask">
      <AskSheet title={ask.title} about={ask.about} question={ask.question} contact={contact} onClose={onClose} />
      {slot &&
        createPortal(
          <fieldset className="mbi-island">
            <legend>Where are you?</legend>
            {ISLANDS.map(({ id, name }) => (
              <label key={id}>
                <input type="radio" name="island" required form="mbi-ask-form" checked={island === id} onChange={() => onIsland(id)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>,
          slot,
        )}
    </div>
  );
}

export default function MbiSite() {
  const { pathname } = useLocation();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [island, setIsland] = useState<Island | null>(rememberedIsland);
  const [hour, setHour] = useState(currentTable);
  const [scene, setScene] = useState<Shown>(() => ({ shown: hour, dark: hourAt(hour).dark, painted: false }));
  const pickIsland = useCallback((next: Island) => {
    setIsland(next);
    rememberIsland(next);
  }, []);
  const openAsk = useCallback(
    (next: Ask) => {
      if (next.island) pickIsland(next.island);
      // "Ketchup for Saipan" with Guam kept from last time: ask again, don't guess.
      else setIsland((kept) => (kept && (islandIn(next.question) ?? kept) !== kept ? null : kept));
      setAsk(next);
    },
    [pickIsland],
  );
  const path = pathname.replace(/\/+$/, "");
  const home = path === "/mbi";
  const title = NAV.find((n) => n.to === path)?.label ?? (home ? undefined : "Page not found");

  return (
    <AskContext value={openAsk}>
      <ConceptShell
        slug={site.slug}
        businessName={site.shortName}
        themeColor={site.theme.brown}
        title={title}
        header={<Header onWall={home} dark={scene.dark} />}
        footer={<Footer phones={path !== "/mbi/contact"} />}
      >
        <Routes>
          <Route index element={<HomePage hour={hour} onHour={setHour} scene={scene} onScene={setScene} />} />
          <Route path="range" element={<RangePage />} />
          <Route path="since-1974" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<MissingPage />} />
        </Routes>
      </ConceptShell>
      {ask && <AskAt ask={ask} island={island} onIsland={pickIsland} onClose={() => setAsk(null)} />}
    </AskContext>
  );
}
