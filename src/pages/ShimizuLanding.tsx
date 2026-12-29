import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { showcase } from "virtual:showcase";
import { Finder, useFound } from "./landing/Finder";
import { Ideas } from "./landing/Ideas";
import { EMAIL, PHONE, PHONE_HREF } from "./landing/contact";
import { toPieces } from "./landing/pieces";
import { Swell } from "./landing/Swell";
import { useKeptPlace } from "./landing/useKeptPlace";
import { WaveMark } from "./landing/WaveMark";
import { Who } from "./landing/Who";
import { BREAK_UI_MODES, showcaseFixture, type BreakUiMode, type ShowcaseEntry } from "./showcaseFixtures";
import "./landing.css";

/**
 * Shimizu Technology's front page at `/`: every site we've made, as the thing it grew out of, all
 * riding one swell (our wave mark). The entries come from git-ignored studio data at build time
 * (`virtual:showcase`) and their drawings from each site's card (`virtual:cards`).
 */

/** Live data, or in dev a `?data=` break-ui fixture. */
function useShowcase(): { entries: ShowcaseEntry[]; mode: BreakUiMode | null } {
  const [params] = useSearchParams();
  const asked = import.meta.env.DEV ? params.get("data") : null;
  const mode = BREAK_UI_MODES.find((m) => m === asked) ?? null;
  const entries = useMemo(() => (import.meta.env.DEV && mode ? showcaseFixture(mode, showcase) : showcase), [mode]);
  return { entries, mode };
}

function BreakUiSwitch({ mode }: { mode: BreakUiMode | null }) {
  const [, setParams] = useSearchParams();
  if (!import.meta.env.DEV || mode === null) return null;
  return (
    <div className="cs-breakui" role="region" aria-label="Development stress-test data switcher">
      {BREAK_UI_MODES.map((m) => (
        <button key={m} type="button" aria-pressed={m === mode} onClick={() => setParams({ data: m })}>
          {m}
        </button>
      ))}
    </div>
  );
}

export function ShimizuLanding() {
  const { entries, mode } = useShowcase();
  const [params, setParams] = useSearchParams();
  const inAddress = (params.get("find") ?? "").slice(0, 80);
  const [query, setQuery] = useState(inAddress);
  const pieces = useMemo(() => toPieces(entries), [entries]);
  const [opening] = useState(query);
  // Everything stays up until the first answer, unless the page opened on a search. Then nothing does, so it doesn't flash by.
  const found = useFound(pieces, query) ?? (opening.trim() ? null : pieces);
  useKeptPlace(found !== null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = "Every one of these is a website · Shimizu Technology";
  }, []);

  // The search is kept in the address, so Back from a site returns to the same results. It waits for a
  // pause in the typing: Safari refuses a page that rewrites its address too often.
  const written = useRef(inAddress);
  const last = useRef(inAddress);
  useEffect(() => {
    const moved = inAddress !== last.current;
    last.current = inAddress;
    if (moved && inAddress !== written.current) {
      // Back or Forward, so the page follows the address.
      written.current = inAddress;
      setQuery(inAddress);
      return;
    }
    if (query === inAddress) return;
    const wait = window.setTimeout(() => {
      written.current = query;
      const next = new URLSearchParams(params);
      if (query) next.set("find", query);
      else next.delete("find");
      setParams(next, { replace: true, preventScrollReset: true });
    }, 250);
    // Off to a site before the pause is over.
    const leave = (e: Event) => {
      if (e.type === "click" && !(e.target instanceof Element && e.target.closest("a"))) return;
      const url = new URL(window.location.href);
      if (query) url.searchParams.set("find", query);
      else url.searchParams.delete("find");
      window.history.replaceState(window.history.state, "", url);
    };
    document.addEventListener("click", leave, true);
    window.addEventListener("pagehide", leave);
    return () => {
      window.clearTimeout(wait);
      document.removeEventListener("click", leave, true);
      window.removeEventListener("pagehide", leave);
    };
  }, [query, inAddress, params, setParams]);

  // Large text can leave the first result below the screen. Then the field goes to the top, with the results under it.
  const typed = useRef(false);
  useEffect(() => {
    if (!typed.current || !query.trim() || !found?.length) return;
    const frame = requestAnimationFrame(() => {
      const from = top.current?.getBoundingClientRect().top ?? 0;
      const name = document.querySelector(".swl li b")?.getBoundingClientRect();
      if (from <= 0 || !name || name.bottom <= (window.visualViewport?.height ?? window.innerHeight)) return;
      window.scrollBy({ top: from, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [query, found]);

  function find(text: string) {
    typed.current = true;
    setQuery(text);
    // Fewer results make a shorter page. Keep the first of them in view under the field.
    const from = top.current?.getBoundingClientRect().top ?? 0;
    if (from < 0) window.scrollBy({ top: from, behavior: "instant" });
  }

  return (
    <div className="cs">
      <header className="cs-bar cs-wrap">
        <p>
          <WaveMark />
          Shimizu Technology
        </p>
        <a href="#who">Who we are</a>
      </header>
      <main>
        <div className="cs-head cs-wrap">
          <h1>
            {pieces.length > 0 ? "Every one of these" : "Every site we make"} <em>{pieces.length > 0 ? "is a website." : "starts with the business."}</em>
          </h1>
          <p>
            Built in Guam by Shimizu Technology. Unless it’s labeled, a site here is our own concept, not the business’s
            official one.
          </p>
        </div>
        {pieces.length > 0 && (
          <div className="cs-all">
            <div ref={top} />
            {pieces.length > 5 && (
              <div className="cs-find-bar">
                <Finder value={query} onChange={find} total={pieces.length} found={found?.length ?? 0} />
              </div>
            )}
            {found === null ? (
              <div className="cs-wait" />
            ) : found.length > 0 ? (
              <Swell pieces={found} />
            ) : (
              <div className="cs-none">
                <p>Nothing here matches “{query.trim().length > 40 ? `${query.trim().slice(0, 40)}…` : query.trim()}”.</p>
                <button type="button" onClick={() => find("")}>
                  Show all {pieces.length}
                </button>
                <div className="cs-none-ask">
                  <p>Email or call us and we’ll help.</p>
                  <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                  <a href={PHONE_HREF}>{PHONE}</a>
                </div>
              </div>
            )}
          </div>
        )}
        <Ideas pieces={pieces} />
        <Who pieces={pieces} />
      </main>
      <BreakUiSwitch mode={mode} />
    </div>
  );
}
