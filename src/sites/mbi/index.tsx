import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal, preload } from "react-dom";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { useGuamNow } from "../../kit/guam-clock";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { AskContext } from "./ask";
import { rememberedIsland, rememberIsland, type Island } from "./island";
import { currentTable, tableHour } from "./guamTime";
import { ADDRESS, CNMI, GUAM, hourAt, PRODUCTS } from "./hours";
import { painting } from "./light";
import type { Ask } from "./message";
import { AboutPage } from "./pages/About";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Home";
import { MissingPage } from "./pages/Missing";
import type { Place } from "./places";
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

// Only the list page needs its own code, so Home doesn't wait for it.
const loadRange = () => import("./pages/Range");
const RangePage = lazy(() => loadRange().then(({ RangePage: Page }) => ({ default: Page })));
if (window.location.pathname.startsWith("/mbi/range")) void loadRange().catch(() => {});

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
        <Link
          to="/mbi/range"
          state={{ search: true }}
          className="mbi-header-search"
          onClick={(e) => {
            setOpenAt(null);
            // Already there: the cursor goes in the box and the page stays put.
            const box = document.getElementById("mbi-find");
            if (!box || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            box.focus();
          }}
        >
          Search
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
          <NavLink to="/mbi/contact" className="mbi-nav-wide" onClick={() => setOpenAt(null)}>
            Call Guam or Saipan
          </NavLink>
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

const officeName = (island: Island) => (island === "cnmi" ? "Saipan and the Northern Marianas" : "Guam");
const ISLANDS: { id: Island; name: string }[] = [
  { id: "guam", name: "Guam" },
  { id: "cnmi", name: "Saipan and the Northern Marianas" },
];

/** The choice, and what the message said about a place when they made it. */
interface Office {
  island: Island | null;
  /** They chose it for this message, by the button that opened it or on the sheet. */
  chosen?: boolean;
  saidThen?: string;
}

/** "Not Guam" isn't what "Guam" was, so an office picked for one is asked again for the other. */
const saidAs = (place: Place | undefined) => place && `${place.no ? "not " : ""}${place.name}`;

/** The office each draft was written for, so opening it for the other office can say so. */
const writtenFor = new Map<string, Island>();

/** The office this message goes to. A place in the message beats an office picked earlier, unless they picked it knowing that. Their own details only suggest one. */
function officeFor({ island, chosen, saidThen }: Office, place: Place | undefined, suggested: boolean): Island | null {
  if (!place || saidThen === saidAs(place) || (suggested && chosen)) return island;
  if (place.office === "either") return null;
  return island === null || island === place.office ? place.office : null;
}

// Reading a place out of a message takes the kit's word lists, so they come once a sheet could open, not with the page.
type Reader = typeof import("./places");
let reader: Reader | undefined;
const loadReader = () => import("./places").then((loaded) => (reader = loaded));

// Reading a "no" takes the search, which comes the same way.
let searcher: typeof import("./last") | undefined;
const loadSearch = () => import("./last").then((loaded) => (searcher = loaded));

/** They picked an item, then wrote that they don't want it. The message can't say both, so it asks. */
function StillWanted({ root, ask, text, attached, tried }: { root: RefObject<HTMLDivElement | null>; ask: Ask; text: string; attached: boolean; tried: number }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [read, setRead] = useState(() => searcher);
  const [kept, setKept] = useState<string>();
  const keep = useRef<HTMLButtonElement>(null);
  const words = useDeferredValue(text);
  useEffect(() => {
    if (!read) void loadSearch().then(setRead, () => {});
  }, [read]);
  useEffect(() => {
    // Under the box. The form comes and goes with Preview, so it's put back each time.
    const at = document.createElement("div");
    const place = () => {
      const field = root.current?.querySelector("textarea")?.closest("label");
      if (field && field.nextSibling !== at) field.after(at);
    };
    place();
    setSlot(at);
    const watch = new MutationObserver(place);
    if (root.current) watch.observe(root.current, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      at.remove();
    };
  }, [root]);
  const out = useMemo(() => {
    try {
      return Boolean(attached && ask.item && read && words !== ask.question && read.turnsDown(PRODUCTS, ask.item, words));
    } catch {
      return false;
    }
  }, [attached, ask, read, words]);
  const asking = out && kept !== words;
  const inside = useMemo(() => {
    try {
      return Boolean(attached && ask.item && read && words !== ask.question && read.asksInside(words));
    } catch {
      return false;
    }
  }, [attached, ask, read, words]);
  useLayoutEffect(() => {
    root.current?.toggleAttribute("data-asking", asking);
  }, [root, asking]);
  useEffect(() => {
    if (tried > 0) keep.current?.focus();
  }, [tried]);
  const name = ask.about[0]?.[1] ?? "it";
  const back = () => root.current?.querySelector("textarea")?.focus();
  return (
    slot &&
    createPortal(
      <div className="mbi-still" role="status">
        {asking && (
          <>
            <p>Still asking about {name}?</p>
            <button
              ref={keep}
              type="button"
              onClick={() => {
                setKept(words);
                back();
              }}
            >
              Keep it
            </button>
            <button
              type="button"
              onClick={() => {
                root.current?.querySelector<HTMLButtonElement>(".kit-remove")?.click();
                back();
              }}
            >
              Remove it
            </button>
          </>
        )}
        {inside && !asking && <p>We can’t tell what’s in it from here, so MBI has to check.</p>}
      </div>,
      slot,
    )
  );
}

/** The shared sheet, with one question of ours at the top: which office answers. The number follows, and the form waits for it. */
function AskAt({ ask, picked, onPick, onClose }: { ask: Ask; picked: Office; onPick: (office: Office) => void; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [text, setText] = useState(ask.question);
  const [asked, setAsked] = useState(false);
  const [attached, setAttached] = useState(true);
  const [tried, setTried] = useState(0);
  // The last two fields, for a question that names no place.
  const [details, setDetails] = useState({ business: "", reply: "" });
  const [places, setPlaces] = useState(() => reader);
  useEffect(() => {
    if (places) return;
    let here = true;
    loadReader().then(
      (loaded) => here && setPlaces(loaded),
      () => {},
    );
    return () => {
      here = false;
    };
  }, [places]);
  const said = places?.placeIn(text);
  const place = said ?? places?.placeOf(details.business, details.reply);
  const island = officeFor(picked, place, !said);
  const office = island && (island === "cnmi" ? CNMI : GUAM);
  const contact = office ? { label: office.label, phone: office.phone.replace(" ", "\u00a0") } : { label: "The office you pick above" };
  // They named a place the kept choice doesn't cover, or pressed Preview without choosing.
  const unsure = !island && (picked.island !== null || place !== undefined);
  // Drafts are kept by their title and item, so one written for Guam can open under "Write to Saipan".
  const draft = JSON.stringify([ask.title, ask.about, ask.question]);
  const [wasFor] = useState(() => writtenFor.get(draft));
  const [kept, setKept] = useState(false);
  const moved = kept && wasFor && ask.island && wasFor !== ask.island ? `You started this message for ${officeName(wasFor)}.` : "";
  const why = island || !(asked || unsure) ? "" : place ? `Your ${said ? "message" : "details"} ${said?.no ? "mentions" : said ? "says" : "say"} ${place.name}. Pick the office that should reply.` : "Pick the office that should reply.";
  const note = [moved, why].filter(Boolean).join(" ");

  // Tapping Ask on an item means they want it, even if they took it off the last time. What they wrote stays as they left it.
  useLayoutEffect(() => {
    const at = document.activeElement;
    const back = [...(root.current?.querySelectorAll<HTMLButtonElement>(".kit-suggest") ?? [])].find((button) => /^Put back/.test(button.textContent));
    back?.click();
    if (back && at instanceof HTMLElement) at.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    const place_ = document.createElement("div");
    const box = root.current?.querySelector("textarea");
    root.current?.querySelector(".kit-panel-body")?.prepend(place_);
    setSlot(place_);
    const field = (name: string) => root.current?.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.value ?? "";
    setDetails({ business: field("organization"), reply: field("reply") });
    // A draft kept from earlier in the visit opens with its own words.
    if (box) setText(box.value);
    setKept(Boolean(box && box.value !== ask.question && box.value.trim()));
    return () => place_.remove();
  }, [ask.question]);
  useEffect(() => {
    if (island && text.trim()) writtenFor.set(draft, island);
  }, [draft, island, text]);

  const stop = useEffectEvent((e: Event) => {
    const asking = root.current?.hasAttribute("data-asking");
    if (island && !asking) return rememberIsland(island);
    e.preventDefault();
    e.stopPropagation();
    if (island) return setTried((n) => n + 1);
    setAsked(true);
    root.current?.querySelector<HTMLInputElement>(".mbi-island input")?.focus();
  });
  useEffect(() => {
    const at = root.current;
    if (!at) return;
    // Before the browser's own check, so the first thing asked for is the first thing on the sheet.
    const onClick = (e: Event) => {
      if ((e.target as HTMLElement).closest?.("button[type=submit]")) stop(e);
    };
    at.addEventListener("click", onClick, true);
    return () => at.removeEventListener("click", onClick, true);
  }, []);

  return (
    <div
      ref={root}
      data-site={site.slug}
      className="mbi-ask"
      onClick={() => queueMicrotask(() => {
        // Remove, Put back and "Add" change the box without anyone typing in it.
        const box = root.current?.querySelector("textarea");
        if (box) setText(box.value);
        setAttached(Boolean(root.current?.querySelector(".kit-remove")));
      })}
      onInput={(e) => {
        if (e.target instanceof HTMLTextAreaElement) setText(e.target.value);
        else if (e.target instanceof HTMLInputElement && e.target.type === "text") {
          const { name, value } = e.target;
          setDetails((now) => ({ ...now, [name === "organization" ? "business" : "reply"]: value }));
        }
      }}
    >
      <StillWanted root={root} ask={ask} text={text} attached={attached} tried={tried} />
      <AskSheet title={ask.title} about={ask.about} question={ask.question} suggest={ask.suggest} typed={ask.typed} messageLabel="Question from the website:" contact={contact} onClose={onClose} />
      {slot &&
        createPortal(
          <fieldset className="mbi-island" aria-describedby={note ? "mbi-island-note" : undefined}>
            <legend>Which office should reply?</legend>
            {ISLANDS.map(({ id, name }) => (
              <label key={id}>
                <input type="radio" name="island" checked={island === id} onChange={() => onPick({ island: id, chosen: true, saidThen: saidAs(place) })} />
                <span>{name}</span>
              </label>
            ))}
            <p id="mbi-island-note" role="alert">
              {note}
            </p>
          </fieldset>,
          slot,
        )}
    </div>
  );
}

/** The window over the table, small: sun, sea and a cross bar. */
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#341B0F"/><path fill="#fcee3b" d="M4 4h24v24H4z"/><circle cx="16" cy="19" r="8.5" fill="#f07a1c"/><path fill="#1f7f8c" d="M4 20h24v8H4z"/><path stroke="#341B0F" stroke-width="2.5" d="M16 4v24"/></svg>';

export default function MbiSite() {
  const { pathname } = useLocation();
  const [ask, setAsk] = useState<Ask | null>(null);
  const [office, setOffice] = useState<Office>(() => ({ island: rememberedIsland() }));
  // The table keeps Guam's time until the visitor picks an hour of their own.
  const clock = tableHour(Math.floor(useGuamNow().minutes / 60));
  const [picked, setPicked] = useState<number | null>(null);
  const hour = picked ?? clock;
  const [scene, setScene] = useState<Shown>(() => ({ shown: hour, dark: hourAt(hour).dark, painted: false }));
  const pickOffice = useCallback((next: Office) => {
    setOffice(next);
    if (next.island) rememberIsland(next.island);
  }, []);
  const openAsk = useCallback((next: Ask) => {
    // What the last message said about a place doesn't carry over to this one, and neither does an office they only opened.
    setOffice(next.island ? { island: next.island, chosen: true } : { island: rememberedIsland() });
    setAsk(next);
  }, []);
  // Fetched once this page is up, so the list opens at once.
  useEffect(() => {
    const later = window.setTimeout(() => void Promise.all([loadReader(), loadRange(), loadSearch()]).catch(() => {}), 3000);
    return () => window.clearTimeout(later);
  }, []);
  const path = pathname.replace(/\/+$/, "");
  const home = path === "/mbi";
  useSiteIcon(ICON);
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
          <Route index element={<HomePage hour={hour} now={clock} onHour={setPicked} scene={scene} onScene={setScene} />} />
          <Route
            path="range"
            element={
              <Suspense fallback={<div className="mbi-wait" />}>
                <RangePage />
              </Suspense>
            }
          />
          <Route path="since-1974" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<MissingPage />} />
        </Routes>
      </ConceptShell>
      {ask && <AskAt ask={ask} picked={office} onPick={pickOffice} onClose={() => setAsk(null)} />}
    </AskContext>
  );
}
