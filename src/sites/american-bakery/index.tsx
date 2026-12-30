import { type FormEvent, useCallback, useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { SitePhoto } from "../../kit/SitePhoto";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { AskContext, type Ask } from "./ask";
import { BUSINESS, STORES } from "./data";
import { BreadPage } from "./pages/Bread";
import { HomePage } from "./pages/Home";
import { KitchensPage } from "./pages/Kitchens";
import { MissingPage } from "./pages/Missing";
import { reopener } from "./reopen";
import { StillAsking } from "./StillAsking";
import { StoresPage } from "./pages/Stores";
import { Stripes } from "./Stripes";
import { useBreadAt } from "./useBreadAt";
import site from "./site.json";
import "./theme.css";

/** A slice from the loaf, for the browser's tab. */
const SLICE = "M8 29.5Q4.5 29.5 4.5 26V15.5Q1.5 13.5 1.5 9.5C1.5 4 7 2 16 2S30.5 4 30.5 9.5Q30.5 13.5 27.5 15.5V26Q27.5 29.5 24 29.5Z";
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="${SLICE}" fill="#b46427"/><path d="${SLICE}" fill="#fbe9c4" transform="translate(3.7 3.7) scale(.769)"/></svg>`;

const LIST = "/american-bakery/bread";
const NAV = [
  { to: LIST, label: "Our bread" },
  { to: "/american-bakery/kitchens", label: "For kitchens" },
  { to: "/american-bakery/stores", label: "Stores" },
];

function Header() {
  const breadAt = useBreadAt();
  const { pathname } = useLocation();
  // The open menu is a step of its own, so Back closes it before it leaves the page.
  const [openAt, setOpenAt] = useState<string | null>(() => (window.history.state?.abMenu ? pathname : null));
  const open = openAt === pathname;
  const show = () => {
    window.history.pushState({ ...window.history.state, abMenu: true }, "");
    setOpenAt(pathname);
  };
  const close = () => (window.history.state?.abMenu ? window.history.back() : setOpenAt(null));

  useEffect(() => {
    const step = () => setOpenAt(window.history.state?.abMenu ? window.location.pathname : null);
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !window.history.state?.abMenu) return;
      window.history.back();
      document.getElementById("ab-menu-button")?.focus();
    };
    window.addEventListener("popstate", step);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("popstate", step);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  return (
    <header className="ab-header">
      <div className="ab-wrap ab-header-row">
        <Link to="/american-bakery" className="ab-brand" aria-label="American Bakery, home">
          <SitePhoto slug={site.slug} name="logo" alt="" sizes="(min-width: 900px) 60px, 48px" priority />
          <span>American Bakery</span>
        </Link>
        <button id="ab-menu-button" type="button" className="ab-menu-button" aria-expanded={open} aria-controls="ab-nav" onClick={open ? close : show}>
          {open ? "Close" : "Menu"}
        </button>
        <nav id="ab-nav" className="ab-nav" data-open={open || undefined} aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to === LIST ? breadAt() : n.to}
              // From the menu, the next page takes the menu's step in the history.
              replace={open}
              onClick={(e) => {
                if (!open) return;
                if (n.to !== pathname) return setOpenAt(null);
                e.preventDefault();
                close();
              }}
            >
              {n.label}
            </NavLink>
          ))}
          <a className="ab-nav-login" href={BUSINESS.login}>
            Wholesale log in
          </a>
          <a className="ab-nav-phone" href={BUSINESS.tel}>
            {BUSINESS.phone}
          </a>
        </nav>
        {/* A button, so the second tap of a double tap on it doesn’t press what it covered. The Menu button closes it too. */}
        {open && <button type="button" className="ab-scrim" onClick={close} tabIndex={-1} aria-hidden="true" />}
      </div>
    </header>
  );
}

function Footer() {
  const breadAt = useBreadAt();
  // The Stores page ends with both addresses and the phone number, so its footer doesn't start over.
  const short = useLocation().pathname.replace(/\/$/, "").endsWith("/stores");
  return (
    <footer>
      <Stripes />
      <div className="ab-footer" data-short={short || undefined}>
      <div className="ab-wrap ab-footer-grid">
        <div>
          <p className="ab-motto">“Our daily bread” since 1919.</p>
          {!short && (
            <a className="ab-phone" href={BUSINESS.tel}>
              {BUSINESS.phone}
            </a>
          )}
        </div>
        {!short && STORES.map((s) => (
          <div key={s.name}>
            <h2>{s.name}</h2>
            <p>
              {s.address[0]}
              <br />
              {s.address[1]}
              <br />
              {s.hours}
            </p>
          </div>
        ))}
        <nav aria-label="Footer">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to === LIST ? breadAt() : n.to}>
              {n.label}
            </Link>
          ))}
          <a href={BUSINESS.login}>Wholesale log in</a>
        </nav>
      </div>
      <div className="ab-wrap ab-footer-base">
        <p className="ab-photo-credit">
          Photos: American Bakery’s website. We removed old contact details and dates from some labels and changed some backgrounds. Shimizu Technology made the drawings.
        </p>
        <ShimizuCredit slug={site.slug} />
      </div>
      </div>
    </footer>
  );
}

function Page({ title, children }: { title?: string; children: ReactNode }) {
  useOneTap();
  return (
    <ConceptShell slug={site.slug} businessName={site.businessName} themeColor={site.theme.ringBlue} title={title} header={<Header />} footer={<Footer />}>
      {children}
    </ConceptShell>
  );
}

export default function AmericanBakerySite() {
  useSiteIcon(ICON);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [reopen] = useState(reopener);
  const close = useCallback(() => {
    reopen.closing();
    setAsk(null);
  }, [reopen]);
  // The step that Back undoes is there before the sheet is, so a quick Back can't leave the page. The kit's sheet takes this step over as its own.
  const open = useCallback((next: Ask) => {
    if (!window.history.state?.kitSheet) window.history.pushState({ ...window.history.state, kitSheet: `ask-${Date.now()}` }, "");
    setAsk(reopen.opening(next));
  }, [reopen]);
  useEffect(() => {
    const back = () => !window.history.state?.kitSheet && close();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [close]);
  const { pathname } = useLocation();
  // Back closes the sheet along with the page it was opened on.
  useEffect(() => close(), [pathname, close]);

  /** The words beside each empty field (theme.css) stand in for the browser's own bubble, which only shows one and then goes. */
  const sayWhatsMissing = (e: FormEvent<HTMLElement>) => {
    e.preventDefault();
    const field = e.target as HTMLInputElement;
    if (field === field.form?.querySelector(":invalid")) field.focus();
  };

  /**
   * From the list, the box opens with our question. The first tap or Tab into it picks that question up whole, so a buyer who
   * starts with their own words writes over it, and the sheet then offers ours as "Add". After that it's an ordinary box.
   */
  const untouched = useRef(false);
  useEffect(() => {
    untouched.current = !!ask && !ask.typed && !!ask.question && ask.question === ask.suggest;
  }, [ask]);
  const pickUp = (e: SyntheticEvent<HTMLElement>, done: boolean) => {
    const box = e.target;
    if (!(box instanceof HTMLTextAreaElement)) {
      // Remove, Put back and Add move the cursor there themselves.
      if (done) untouched.current &&= !(box instanceof Element && box.closest(".kit-remove, .kit-suggest"));
      return;
    }
    if (untouched.current && box.value === ask?.suggest) {
      box.select();
      // Safari puts the cursor where the finger was after this, so it's done once more.
      if (done) window.setTimeout(() => box.value === ask?.suggest && document.activeElement === box && box.select(), 30);
    }
    if (done) untouched.current = false;
  };

  return (
    <AskContext.Provider value={open}>
      <Routes>
        <Route index element={<Page><HomePage /></Page>} />
        <Route path="bread" element={<Page title="Our bread"><BreadPage /></Page>} />
        <Route path="kitchens" element={<Page title="For kitchens"><KitchensPage /></Page>} />
        <Route path="stores" element={<Page title="Stores"><StoresPage /></Page>} />
        <Route path="*" element={<Page title="Page not found"><MissingPage /></Page>} />
      </Routes>
      {ask && (
        <div data-site={site.slug} className="kit-root ab-sheet-root" onInvalidCapture={sayWhatsMissing} onFocusCapture={(e) => pickUp(e, false)} onClickCapture={(e) => (reopen.onTap(e), pickUp(e, true))} onInputCapture={() => (untouched.current = false)}>
          <StillAsking key={JSON.stringify([ask.title, ask.about, ask.question])} ask={ask} onPreview={reopen.onPreview}>
            <AskSheet title={ask.title} about={ask.about} question={ask.question} suggest={ask.suggest} typed={ask.typed} messageLabel="Question from the website:" contact={{ label: BUSINESS.name, phone: BUSINESS.phone }} onClose={close} />
          </StillAsking>
        </div>
      )}
    </AskContext.Provider>
  );
}
