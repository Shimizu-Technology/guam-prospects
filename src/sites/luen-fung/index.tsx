import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { warmPhotos } from "../../kit/warmPhotos";
import { AskContext, type Ask } from "./ask";
import { ADDRESS, BASE, COMPANY, EMAIL, HOURS, TEL } from "./facts";
import { AboutPage, ContactPage, HomeBelow, MissingPage } from "./pages";
import { SIZES } from "./photos";
import { Truck, Wordmark } from "./Truck";
import site from "./site.json";
import "./theme.css";

const NAV = [
  { to: `${BASE}/list`, label: "The list" },
  { to: `${BASE}/about`, label: "About" },
  { to: `${BASE}/contact`, label: "Contact" },
];

/** The blue top of their building. Away from the door, their name hangs under it. */
function Header({ signed, listing }: { signed: boolean; listing: boolean }) {
  const here = useLocation().pathname.replace(/\/+$/, "");
  return (
    <header>
      <div className="lf-top">
        <div className="lf-wrap">
          <nav aria-label="Main">
            {NAV.map((n) => (
              // A search from the home page opens the list there.
              <Link key={n.to} to={n.to} aria-current={(n.to.endsWith("/list") ? listing : here === n.to) ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <a className="lf-top-phone" href={TEL}>
            646-7072
          </a>
        </div>
      </div>
      {signed && (
        <div className="lf-mast">
          <Link to={BASE} aria-label={`${COMPANY}, home`}>
            <Wordmark sizes="300px" />
          </Link>
        </div>
      )}
    </header>
  );
}

function Ways() {
  return (
    <>
      <a className="lf-ground-phone" href={TEL}>
        646-7072
      </a>
      <a className="lf-ground-mail" href={`mailto:${EMAIL}`}>
        {EMAIL}
      </a>
    </>
  );
}
function Around() {
  return (
    <>
      <nav aria-label="Footer">
        {NAV.map((n) => (
          <Link key={n.to} to={n.to}>
            {n.label}
          </Link>
        ))}
      </nav>
      <ShimizuCredit slug={site.slug} />
    </>
  );
}
/** `brief` on the contact page, which has already given the address and the hours. */
function Footer({ brief }: { brief: boolean }) {
  if (brief)
    return (
      <footer className="lf-ground" data-brief>
        <div className="lf-wrap lf-ground-base">
          <Ways />
          <Around />
        </div>
      </footer>
    );
  return (
    <footer className="lf-ground">
      <div className="lf-wrap lf-ground-grid">
        <div>
          <Ways />
        </div>
        <address>
          {ADDRESS[0]}
          <br />
          {ADDRESS[1]}
        </address>
        <dl>
          {HOURS.map((h) => (
            <div key={h.days}>
              <dt>{h.days}</dt>
              <dd>{h.time}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="lf-wrap lf-ground-base">
        <Around />
      </div>
    </footer>
  );
}

/** The slip you ask on. */
function Slip({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  // A line that's tapped afresh is on the slip, even if it was taken off the last time. What they'd written stays.
  useLayoutEffect(() => {
    const at = document.activeElement;
    const back = [...document.querySelectorAll<HTMLButtonElement>("[role=dialog] .kit-suggest")].find((b) => /^Put back/.test(b.textContent));
    back?.click();
    if (back && at instanceof HTMLElement) at.focus({ preventScroll: true });
  }, []);
  // It comes with the search. If it can't be fetched, the form still works, and it's a person who reads the message.
  const [turnsDown, setTurnsDown] = useState<typeof import("./lastcheck").turnsDown | null>(null);
  useEffect(() => {
    let open = true;
    if (ask.item) void import("./lastcheck").then((it) => open && setTurnsDown(() => it.turnsDown), () => undefined);
    return () => void (open = false);
  }, [ask.item]);
  const { item } = ask;
  return (
    <div data-site={site.slug} className="kit-root lf lf-slip">
      <AskSheet
        title={ask.title}
        about={ask.about}
        question={ask.question}
        suggest={ask.suggest}
        // Whatever the box opens with, they typed it.
        typed={ask.question !== ""}
        nameLabel="Your name or business"
        messageLabel="Question from the website:"
        // The address is part of the name, so Preview says where the message goes too.
        contact={{ label: `${COMPANY} (${ask.to ?? EMAIL})`, phone: "+1 671-646-7072" }}
        refused={item && turnsDown ? (text) => turnsDown(text, item) : undefined}
        onClose={onClose}
      />
    </div>
  );
}

/** The button Ask was opened from: itself, and how to find it again if the page has been drawn afresh since. */
interface Opener {
  button: HTMLElement;
  /** The item's number and which of the rows with that number it was, or which button by its words. */
  find: () => HTMLElement | undefined;
}
function whereFrom(button: HTMLElement | null): Opener | null {
  if (!button) return null;
  const same = () => [...document.querySelectorAll<HTMLElement>(button.dataset.item ? `[data-item="${button.dataset.item}"]` : ".lf main button, .lf main a")];
  const says = button.textContent;
  const alike = () => same().filter((b) => button.dataset.item || b.textContent === says);
  const nth = Math.max(0, alike().indexOf(button));
  return { button, find: () => alike()[nth] ?? alike()[0] };
}
/** Puts the keyboard back on it, once the rows are there again. */
function backTo(from: Opener | null, tries = 40) {
  if (!from) return;
  window.setTimeout(() => {
    const at = document.activeElement;
    // They've gone on to something else already.
    if (at && at !== document.body && at.id !== "content" && at.isConnected) return;
    const button = from.button.isConnected ? from.button : from.find();
    if (button) button.focus({ preventScroll: true });
    if (document.activeElement !== button && tries > 0) backTo(from, tries - 1);
  }, 50);
}

/** The truck's roll-up door, half open. */
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#124f80"/><rect x="5" y="5" width="22" height="22" fill="#1b2541"/><path d="M5 5h22v4H5zM5 10h22v4H5zM5 15h22v4H5z" fill="#fff"/><path d="M13 20h6v2.5h-6z" fill="#f2b0c8"/></svg>';
/** The first concept's addresses, which may still be in someone's messages. */
const OLD: Record<string, string> = { catalog: "list", specials: "list", locations: "contact", account: "", admin: "" };

export default function LuenFung() {
  const { pathname, search } = useLocation();
  const old = pathname.replace(/^\/luen-fung\/?/, "").replace(/\/+$/, "");
  return old in OLD ? <Navigate replace to={`/luen-fung/${OLD[old]}${old === "catalog" ? search : ""}`} /> : <Site />;
}

function Site() {
  useSiteIcon(ICON);
  useOneTap();
  const [ask, setAsk] = useState<Ask | null>(null);
  const opener = useRef<Opener | null>(null);
  // Safari doesn't focus a button that's tapped, so what was pressed is kept here.
  const pressed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const press = (e: MouseEvent) => (pressed.current = e.target instanceof Element ? e.target.closest<HTMLElement>("button, a") : null);
    document.addEventListener("click", press, true);
    return () => document.removeEventListener("click", press, true);
  }, []);
  const open = useCallback((next: Ask) => {
    opener.current = whereFrom(pressed.current);
    setAsk(next);
  }, []);
  const close = useCallback(() => {
    setAsk(null);
    backTo(opener.current);
  }, []);
  const { pathname, search } = useLocation();
  const page = pathname.replace(/^\/luen-fung\/?/, "").replace(/\/+$/, "");
  const truck = page === "" || page === "list";
  // The first photo on each of the other pages is a tap away.
  useEffect(
    () =>
      warmPhotos(site.slug, [
        { name: "forklift", sizes: SIZES.forklift },
        { name: "sign", sizes: SIZES.sign },
        ...(page === "" ? [] : [{ name: "truck", mobileName: "truck-phone", sizes: SIZES.truck }]),
      ]),
    [page]
  );
  const listing = page === "list" || new URLSearchParams(search).has("q");
  const title = listing ? "The list" : { "": undefined, about: "About", contact: "Contact" }[page as "" | "about" | "contact"];

  return (
    <AskContext.Provider value={open}>
      <ConceptShell
        slug={site.slug}
        businessName={site.businessName}
        themeColor="#124f80"
        title={truck || page === "about" || page === "contact" ? title : "Page not found"}
        className="lf"
        header={<Header signed={!truck || listing} listing={listing} />}
        footer={<Footer brief={page === "contact"} />}
      >
        {truck ? (
          <Truck home={page === ""}>
            <HomeBelow />
          </Truck>
        ) : page === "about" ? (
          <AboutPage />
        ) : page === "contact" ? (
          <ContactPage />
        ) : (
          <MissingPage />
        )}
      </ConceptShell>
      {ask && <Slip ask={ask} onClose={close} />}
    </AskContext.Provider>
  );
}
