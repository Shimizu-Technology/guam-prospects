import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useLocation, useNavigationType } from "react-router";
import "./kit.css";

/** Where each history entry was scrolled to, so Back returns the visitor to the same place. */
const scrollByEntry = new Map<string, number>();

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
  const { pathname, key } = useLocation();
  const cameBack = useNavigationType() === "POP";
  const main = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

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
    const remember = () => scrollByEntry.set(key, window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [key]);

  useEffect(() => {
    // The first load keeps the browser's own focus and scroll position.
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const top = cameBack ? (scrollByEntry.get(key) ?? 0) : 0;
    window.scrollTo(0, top);
    main.current?.focus({ preventScroll: true });
    if (top === 0) return;
    // A long page may not be at full height yet on the first frame.
    const frame = requestAnimationFrame(() => window.scrollTo(0, top));
    return () => cancelAnimationFrame(frame);
  }, [pathname, key, cameBack]);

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
        {children}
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
