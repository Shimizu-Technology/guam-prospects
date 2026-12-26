import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import { CrashGuard } from "./CrashGuard";
import "./kit.css";
// Loaded with the page, not with the first sheet: it has to see the tap that opens that sheet.
import "../templates/distributor/useModalFocus";

/** Where each history entry was scrolled to, so Back returns the visitor to the same place. */
const scrollByEntry = new Map<string, number>();

/** A section's id from the address. A stray "%" there isn't an error worth stopping for. */
function sectionName(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}

/** The entry last shown. Kept outside the component because a site may mount a shell per page. */
let shown: { key: string; pathname: string; search: string; hash: string } | null = null;

/**
 * The outer frame of a bespoke concept: skip link, concept notice, and the title, theme color,
 * scroll and focus handling on each route change. Header, footer and everything visual belong
 * to the site. `children` goes inside <main>.
 */
export function ConceptShell({
  slug,
  businessName,
  themeColor,
  title,
  className = "",
  style,
  header,
  footer,
  children,
}: {
  slug: string;
  businessName: string;
  themeColor: string;
  /** This page's own title, without the business name. */
  title?: string;
  className?: string;
  style?: CSSProperties;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { pathname, search, hash, key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const main = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const previous = document.title;
    document.title = `${title ? `${title} · ` : ""}${businessName} · Concept`;
    return () => {
      document.title = previous;
    };
  }, [title, businessName]);

  useEffect(() => {
    const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => ({
      meta,
      previous: meta.content,
    }));
    metas.forEach(({ meta }) => (meta.content = themeColor));
    return () => metas.forEach(({ meta, previous }) => (meta.content = previous));
  }, [themeColor]);

  useEffect(() => {
    // The browser would scroll the old page before the new one renders. A reload still uses its own.
    const auto = () => (window.history.scrollRestoration = "auto");
    window.history.scrollRestoration = "manual";
    window.addEventListener("pagehide", auto);
    return () => {
      auto();
      window.removeEventListener("pagehide", auto);
    };
  }, []);

  useEffect(() => {
    // Between a link being followed and its page appearing, the address is already the next entry's.
    const remember = () => {
      if ((window.history.state?.key ?? "default") === key) scrollByEntry.set(key, window.scrollY);
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [key]);

  // A layout effect, so it runs before the page's own effects. A page that goes to one of its parts
  // when it opens would otherwise be sent back to the top.
  useLayoutEffect(() => {
    const before = shown;
    shown = { key, pathname, search, hash };
    if (before?.key === key) return;
    const named = hash ? document.getElementById(sectionName(hash)) : null;
    if (!before) {
      // The first load keeps the browser's own focus and scroll position. But the browser looked for a
      // linked section before the page was there, so a link straight to one has to be followed here.
      const [arrival] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (!named || arrival?.type !== "navigate") return;
      const go = () => named.scrollIntoView({ behavior: "instant" });
      go();
      const frame = requestAnimationFrame(go);
      return () => cancelAnimationFrame(frame);
    }
    const newPage = before.pathname !== pathname;
    // Typing in a search while the address still names a section isn't a request to go back to that section.
    const onlySearch = !newPage && before.hash === hash && before.search !== search;
    const section = cameBack || onlySearch ? null : named;
    // A filter or search that changes only the address leaves the visitor where they are. Nothing
    // scrolls, so record the place here or Back to this entry would go to the top.
    if (!newPage && !cameBack && !section) {
      scrollByEntry.set(key, window.scrollY);
      return;
    }
    const top = cameBack ? (scrollByEntry.get(key) ?? 0) : 0;
    const go = () => {
      if (section) section.scrollIntoView({ behavior: "instant" });
      else window.scrollTo(0, top);
      // Safari doesn't always report a scroll the page makes itself, and Back would then go to the top.
      if (section) scrollByEntry.set(key, window.scrollY);
    };
    go();
    if (newPage) main.current?.focus({ preventScroll: true });
    if (!section && top === 0) return;
    // A long page may not be at full height yet on the first frame.
    const frame = requestAnimationFrame(go);
    return () => cancelAnimationFrame(frame);
  }, [pathname, search, hash, key, cameBack]);

  return (
    <div className={`kit-root ${className}`} data-site={slug} style={style}>
      <a className="kit-skip" href="#content">
        Skip to content
      </a>
      <aside className="kit-notice" aria-label="Concept preview notice">
        Concept by Shimizu Technology, not the official {businessName} site.
      </aside>
      {header}
      <main id="content" ref={main} tabIndex={-1} className="kit-main">
        <CrashGuard place={pathname + search} onStartOver={() => navigate(pathname, { replace: true })}>
          {children}
        </CrashGuard>
      </main>
      {footer}
    </div>
  );
}

/** The footer credit every concept keeps. */
export function ShimizuCredit({ slug, className }: { slug: string; className?: string }) {
  return (
    <span className={className}>
      Concept by{" "}
      <a
        href={`https://shimizu-technology.com/?utm_source=poc-${slug}&utm_medium=referral&utm_campaign=site-credit`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Shimizu Technology
      </a>
    </span>
  );
}
