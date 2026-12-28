import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { showcase } from "virtual:showcase";
import { Finder, useFound } from "./landing/Finder";
import { Ideas } from "./landing/Ideas";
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
  const [query, setQuery] = useState(() => params.get("find") ?? "");
  const pieces = useMemo(() => toPieces(entries), [entries]);
  const found = useFound(pieces, query);
  useKeptPlace();
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = "Shimizu Technology · Sites we’ve made in Guam";
  }, []);

  // The search is kept in the address, so Back from a site returns to the same results. It waits for a
  // pause in the typing: Safari refuses a page that rewrites its address too often.
  useEffect(() => {
    if (query === (params.get("find") ?? "")) return;
    const wait = window.setTimeout(() => {
      const next = new URLSearchParams(params);
      if (query) next.set("find", query);
      else next.delete("find");
      setParams(next, { replace: true, preventScrollReset: true });
    }, 250);
    return () => window.clearTimeout(wait);
  }, [query, params, setParams]);

  function find(text: string) {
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
            Designed and built in Guam by Shimizu Technology. Most are concepts we made as examples, not the
            businesses’ official sites.
          </p>
        </div>
        {pieces.length > 0 && (
          <div className="cs-all">
            <div ref={top} />
            {pieces.length > 5 && (
              <div className="cs-find-bar">
                <Finder value={query} onChange={find} total={pieces.length} found={found.length} />
              </div>
            )}
            {found.length > 0 ? (
              <Swell pieces={found} />
            ) : (
              <div className="cs-none">
                <p>Nothing here matches “{query.trim()}”.</p>
                <button type="button" onClick={() => find("")}>
                  Show all {pieces.length}
                </button>
              </div>
            )}
          </div>
        )}
        <Ideas pieces={pieces} />
        <Who />
      </main>
      <BreakUiSwitch mode={mode} />
    </div>
  );
}
