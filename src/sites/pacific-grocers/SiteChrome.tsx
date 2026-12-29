import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { AskTag } from "./AskTag";
import { type AskDraft } from "./ask";
import { CONTACT, telHref } from "./data";
import { oncePressed } from "./oncePressed";
import { useArrived } from "./Pack";

const BASE = "/pacific-grocers";

/** A can that tipped over, big enough to read at 16 px. */
const TIPPED_CAN =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#0a3e87"/><g transform="rotate(-16 16 15)"><path d="M8 6.5h17a4 8.5 0 0 1 0 17H8z" fill="#ffd21f"/><path d="M13.5 6.5h6.5a4 8.5 0 0 1 0 17h-6.5a4 8.5 0 0 0 0-17z" fill="#fff"/><ellipse cx="8" cy="15" rx="4.6" ry="8.5" fill="#fff"/><ellipse cx="8" cy="15" rx="2.6" ry="5.6" fill="#c3d0e4" stroke="#0a3e87" stroke-width="1.2"/></g></svg>';

/** The page comes with one bar color for light and one for dark. Ours is blue in both, so there's one tag while this site is open. */
function useOneBarColor() {
  useEffect(() => {
    const [first, ...others] = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    if (!first || others.length === 0) return;
    const media = first.media;
    first.removeAttribute("media");
    for (const each of others) each.remove();
    return () => {
      first.media = media;
      first.after(...others);
    };
  }, []);
}

function Header() {
  const { key } = useLocation();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === key; // any navigation closes the menu
  const button = useRef<HTMLButtonElement>(null);
  const logo = useArrived<HTMLAnchorElement>("logo");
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
        <Link ref={logo.box} to={BASE} className="pg-logo" data-lost={logo.lost} aria-label="Pacific Grocers, home">
          {!logo.arrived && getPrivateImage("pacific-grocers", "logo") && <span>Pacific Grocers</span>}
          <SitePhoto slug="pacific-grocers" name="logo" mobileName="logo-phone" sizes="(max-width: 699px) 280px, 360px" priority alt="" fallback={<span>Pacific Grocers</span>} />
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
  useSiteIcon(TIPPED_CAN);
  useOneBarColor();
  useEffect(oncePressed, []);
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
            <p>Brand names, logos and packages belong to their owners.</p>
          </div>
        </footer>
      }
    >
      {children}
      {ask && <AskTag ask={ask} onClose={onCloseAsk} />}
    </ConceptShell>
  );
}
