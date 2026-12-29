import { useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import "@fontsource-variable/jost/wght.css";
import "./theme.css";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { COMPANY, CONTACT, contact, home, missing, opening, range, store, ui, type Pair } from "./copy";
import { SiteContext, useLanguage, useSite, type Subject } from "./lang";
import { SiteLink } from "./SiteLink";
import { Ask } from "./Ask";
import { Home } from "./pages/Home";
import { Range } from "./pages/Range";
import { Store } from "./pages/Store";
import { Opening } from "./pages/Opening";
import { Contact } from "./pages/Contact";
import { Missing } from "./pages/Missing";

const NAV: [string, Pair][] = [
  ["range", ui.range],
  ["tokyo-mart", ui.store],
  ["new-restaurant", ui.opening],
  ["contact", ui.contact],
];

const TITLES: Record<string, Pair> = {
  "": home.title,
  range: range.title,
  "tokyo-mart": store.title,
  "new-restaurant": opening.title,
  contact: contact.title,
};

// The horizon from the first screen: a plane above it, a ship below.
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#8fb3d3"/><path d="M0 17h32v10a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5z" fill="#1f4a78"/><path d="M4 12.5 7 4h4l4 5h11a3.5 3.5 0 0 1 0 5H8z" fill="#ffffff"/><path d="M4 20h24l-5 8H8z" fill="#f7db2e"/></svg>';

export default function SpeSite() {
  const { lang, setLang } = useLanguage();
  useSiteIcon(ICON);
  useOneTap();
  const [subject, setSubject] = useState<Subject | null>(null);
  return (
    <SiteContext.Provider value={{ lang, setLang, ask: setSubject }}>
      <Shell />
      {subject && (
        <div data-site="spe" lang={lang} className="spe-sheet">
          <Ask subject={subject} onClose={() => setSubject(null)} />
        </div>
      )}
    </SiteContext.Provider>
  );
}

function Shell() {
  const { lang, t, plain } = useSite();
  const page = useLocation().pathname.replace(/^\/spe\/?|\/$/g, "");

  // The kit's own notice and skip link are in English. Say so, and put the skip link in the page's language.
  useEffect(() => {
    document.querySelector(".kit-notice")?.setAttribute("lang", "en");
    // The kit joins every title with a Latin dot and ends it with an English word.
    if (lang === "ja") document.title = document.title.replace(/ · Concept$/, " · 提案用サイト").replaceAll(" · ", "｜");
    const skip = document.querySelector(".kit-skip");
    if (skip) skip.textContent = plain(ui.skip);
  });

  return (
    <ConceptShell slug="spe" businessName={COMPANY} themeColor="#16304a" title={plain(TITLES[page] ?? missing.title)} header={<Header key={page} />} footer={<Footer />}>
      <Routes>
        <Route index element={<Home />} />
        <Route path="range" element={<Range />} />
        <Route path="tokyo-mart" element={<Store />} />
        <Route path="new-restaurant" element={<Opening />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<Missing />} />
      </Routes>
      {lang === "ja" && <p className="spe-notice-ja">{t(ui.notice)}</p>}
    </ConceptShell>
  );
}

function LanguageSwitch() {
  const { lang, setLang, plain } = useSite();
  return (
    <div className="spe-lang" role="group" aria-label={plain(ui.language)}>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        English
      </button>
      <button type="button" lang="ja" aria-pressed={lang === "ja"} onClick={() => setLang("ja")}>
        日本語
      </button>
    </div>
  );
}

const menuOpen = () => (window.history.state as { speMenu?: boolean } | null)?.speMenu === true;

function Header() {
  const { t, plain, lang } = useSite();
  // Open is an entry of its own in the history, so Back closes the menu before it leaves the page.
  const [open, setOpen] = useState(menuOpen);
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** The tap that closed the menu from outside it. */
  const shut = useRef({ x: 0, y: 0, at: -Infinity });

  useEffect(() => {
    const pop = () => setOpen(menuOpen());
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  // The language can change under an open menu, and that is a new entry too.
  useEffect(() => {
    if (open && !menuOpen()) window.history.pushState({ ...window.history.state, speMenu: true }, "");
  }, [open, lang]);
  const close = () => {
    setOpen(false);
    if (menuOpen()) window.history.back();
  };

  // Open, the menu starts at its first link. Escape closes it from anywhere, and so does going on to something behind it.
  useEffect(() => {
    if (!open) return;
    header.current?.querySelector<HTMLElement>("nav a")?.focus({ preventScroll: true });
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    const away = (e: Event) => {
      if (header.current?.contains(e.target as Node)) return;
      if (e instanceof PointerEvent) shut.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      close();
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", away);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", away);
      document.removeEventListener("pointerdown", away);
    };
  }, [open]);

  // A tap beside the open menu only closes it, and a double tap there is still one tap: neither presses what's under it.
  useEffect(() => {
    const spent = (e: MouseEvent) => {
      const { x, y, at } = shut.current;
      if (e.detail === 0 || e.timeStamp - at > 600 || Math.hypot(e.clientX - x, e.clientY - y) > 40) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("mousedown", spent, true);
    window.addEventListener("click", spent, true);
    return () => {
      window.removeEventListener("mousedown", spent, true);
      window.removeEventListener("click", spent, true);
    };
  }, []);

  return (
    <header ref={header} className="spe-header" data-open={open || undefined}>
      <SiteLink to="" className="spe-name">
        {COMPANY}
      </SiteLink>
      <nav id="spe-nav" aria-label={plain(ui.mainNav)}>
        {NAV.map(([to, label]) => (
          <SiteLink key={to} to={to} nav replace={open} onClick={() => setOpen(false)}>
            {t(label)}
          </SiteLink>
        ))}
      </nav>
      <LanguageSwitch />
      <button ref={button} type="button" className="spe-menu-button" aria-expanded={open} aria-controls="spe-nav" onClick={() => (open ? close() : setOpen(true))}>
        <span className="spe-menu-lines" aria-hidden="true" />
        <span className="spe-visually-hidden">{t(ui.menu)}</span>
      </button>
    </header>
  );
}

function Footer() {
  const { t, plain } = useSite();
  return (
    <footer className="spe-footer">
      <div className="spe-footer-main">
        <p className="spe-footer-name">{COMPANY}</p>
        <p>
          <a className="spe-footer-phone" href={CONTACT.phoneHref}>
            {CONTACT.phone}
          </a>
        </p>
        <p>{CONTACT.address}</p>
      </div>
      <nav aria-label={plain(ui.footNav)}>
        {NAV.map(([to, label]) => (
          <SiteLink key={to} to={to}>
            {t(label)}
          </SiteLink>
        ))}
      </nav>
      <p className="spe-credit" lang="en">
        <ShimizuCredit slug="spe" />
      </p>
    </footer>
  );
}
