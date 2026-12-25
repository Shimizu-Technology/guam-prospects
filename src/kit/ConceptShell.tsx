import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useLocation } from "react-router";
import "./kit.css";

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
  const { pathname } = useLocation();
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
    // The first load keeps the browser's own focus and scroll position.
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={`kit-root ${className}`} data-site={slug} style={style}>
      <a className="kit-skip" href="#content">
        Skip to content
      </a>
      <div className="kit-notice" role="note" aria-label="Concept preview notice">
        Concept by Shimizu Technology, not the official {businessName} site.
      </div>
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
