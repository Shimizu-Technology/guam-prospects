import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useInPlace } from "../../kit/useInPlace";
import { getPrivateImage } from "../../lib/privateAssets";
import { useGuamNow } from "../../kit/guam-clock";
import { ACCOUNTING, ADDRESS, AS_OF, askNext, COMPANY, dated, HOME, SALES, SLUG, TALL, TALL_SIZES, type Sheet } from "./data";
import site from "./site.json";

const motion = "(prefers-reduced-motion: reduce)";
/** Someone who asked for less motion gets the sheet's details without peeling. */
// eslint-disable-next-line react-refresh/only-export-components
export function useStill(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(motion);
      query.addEventListener("change", changed);
      return () => query.removeEventListener("change", changed);
    },
    () => window.matchMedia(motion).matches,
  );
}

/** Their own logo as a stencil, so it takes the text color of whatever it sits on. */
function Logo() {
  const mark = getPrivateImage(SLUG, "mark");
  const lockup = getPrivateImage(SLUG, "lockup");
  if (!mark || !lockup) return <span className="id-wordmark">International Distributors</span>;
  return <span className="id-logo" style={{ "--mark": `url("${mark.src}")`, "--lockup": `url("${lockup.src}")` } as CSSProperties} />;
}

const NAV = [
  { to: `${HOME}/sheets`, label: "Price sheets", short: "Sheets" },
  { to: `${HOME}/breads`, label: "Breads and pastries", short: "Breads" },
  { to: `${HOME}/contact`, label: "Hours and contact", short: "Contact" },
];

function Header() {
  return (
    <header className="id-header">
      <Link to={HOME} className="id-home" aria-label="International Distributors, home">
        <Logo />
      </Link>
      <nav aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} aria-label={n.label}>
            <span className="id-long">{n.label}</span>
            <span className="id-short">{n.short}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="id-footer">
      <div className="id-wrap id-footer-grid">
        <p className="id-footer-name">{COMPANY}</p>
        <address>
          {ADDRESS[0]}
          <br />
          {ADDRESS[1]}
        </address>
        <p>
          Sales
          <br />
          <a href={SALES.tel}>{SALES.phone}</a>
        </p>
        <p>
          Accounting
          <br />
          <a href={ACCOUNTING.tel}>{ACCOUNTING.phone}</a>
        </p>
      </div>
      <div className="id-wrap id-footer-base">
        <p>
          The food pictures are illustrations, not photos of our stock. Sheet dates checked {AS_OF.replace(" ", "\u00a0")}.
          <br />
          Brand names, logos and packages belong to their owners.
        </p>
        <ShimizuCredit slug={SLUG} />
      </div>
    </footer>
  );
}

export function Page({ title, sheet, children }: { title?: string; sheet?: Sheet; children: ReactNode }) {
  return (
    <ConceptShell
      slug={SLUG}
      businessName={site.businessName}
      themeColor={site.theme.navy}
      title={title}
      className={title ? "id-inner" : "id-front"}
      style={sheet ? ({ "--on": sheet.ink, "--ground": sheet.ground } as CSSProperties) : undefined}
      header={<Header />}
      footer={<Footer />}
    >
      {children}
    </ConceptShell>
  );
}

/** The sheet's own date, and once that's past, what to ask for. */
export function SheetDate({ sheet }: { sheet: Sheet }) {
  const today = useGuamNow().date;
  const next = askNext(sheet, today);
  return (
    <span data-sheet={sheet.id}>
      {dated(sheet, today)}
      {next && <span className="next"> {next}</span>}
    </span>
  );
}

/** One of the seven food pictures. `tall` says which screens get the upright one. `away` hides it and keeps its place, so nothing moves while they type. Without the private files, its flat color stands in. */
export function Surface({ sheet, wideOnly = false, priority = false, away = false, sizes = "100vw", tall = TALL }: { sheet: Sheet; wideOnly?: boolean; priority?: boolean; away?: boolean; sizes?: string; tall?: string }) {
  const wide = getPrivateImage(SLUG, `${sheet.art}-wide`);
  const phone = wideOnly ? null : getPrivateImage(SLUG, `${sheet.art}-phone`);
  const img = useInPlace(wide?.src);
  if (!wide) return null;
  // The first food on the site is there from the start, out of focus.
  const soft = priority && wide.placeholder && phone?.placeholder ? ({ "--soft-wide": `url("${wide.placeholder}")`, "--soft-tall": `url("${phone.placeholder}")` } as CSSProperties) : undefined;
  return (
    <picture>
      {phone?.srcSets.map((s) => (
        <source key={s.type} media={tall} type={s.type} srcSet={s.srcSet} sizes={TALL_SIZES} />
      ))}
      {wide.srcSets.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        ref={img}
        className="surface"
        style={soft}
        data-away={away || undefined}
        alt={sheet.picture}
        width={wide.width}
        height={wide.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        draggable={false}
      />
    </picture>
  );
}

/** The head of an inner page: a strip of one surface, with the page's title straight on it. `low` keeps it short, above a list. `away` leaves only the flat color. */
export function Strip({ sheet, title, low = false, away = false, children }: { sheet: Sheet; title: ReactNode; low?: boolean; away?: boolean; children?: ReactNode }) {
  return (
    <div className={low ? "strip strip-low" : "strip"} data-sheet={sheet.id}>
      <Surface sheet={sheet} priority away={away} tall="(max-width: 559px)" />
      <div className="id-wrap strip-text">
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
