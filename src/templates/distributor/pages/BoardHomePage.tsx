import { lazy, Suspense, useEffect, useState } from "react";
import { useDistributor } from "../context";
import { BOARD_PHOTO_SIZES } from "../components/Board";
import { IslandCodes } from "../components/IslandCodes";
import { Photo } from "../components/Photo";
import { afterFirstPaint } from "../utils";

// Everything under the first screen (the sections and the phone tabs) loads as its own chunk.
const BoardHomeSections = lazy(() => import("../components/BoardHomeSections").then((m) => ({ default: m.BoardHomeSections })));

const WIDE = "(min-width: 1024px)";

function useWide(): boolean {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return wide;
}

/**
 * The `board-split` home. The board (in the frame) is the first thing read; this is the column
 * beside it. Desktop opens on the fleet photo with the headline over its sky, then stacks every
 * section. Phones, whose board opens on that photo, get the headline on paper, the intro
 * sections, then the rest as tabs. The board and the hero fill the first screen, so the
 * sections under them render just after the first paint (or on the first scroll).
 */
export function BoardHomePage() {
  const { site } = useDistributor();
  const wide = useWide();
  const intro = site.homeSections ?? [];
  const tabs = site.homeTabs ?? [];
  const [renderStart] = useState(() => performance.now());
  const [showRest, setShowRest] = useState(false);

  useEffect(() => {
    const reveal = () => {
      window.removeEventListener("scroll", reveal);
      setShowRest(true);
    };
    window.addEventListener("scroll", reveal, { passive: true, once: true });
    const cancel = afterFirstPaint(reveal, renderStart);
    return () => {
      cancel();
      window.removeEventListener("scroll", reveal);
    };
  }, [renderStart]);

  return (
    <div>
      <BoardHero />
      {showRest ? (
        <Suspense fallback={<div aria-hidden="true" className="min-h-[100svh]" />}>
          <BoardHomeSections intro={intro} tabs={tabs} tabbed={!wide && tabs.length > 1} />
        </Suspense>
      ) : (
        // Holds the space below the first screen until the rest renders, so nothing visible shifts.
        <div aria-hidden="true" className="min-h-[100svh]" />
      )}
    </div>
  );
}

/** Desktop: the fleet photo, full height of the column, the headline set in its sky. Phones: the headline on paper. */
function BoardHero() {
  const { site } = useDistributor();
  const hero = site.imagery.hero;
  return (
    <section className="board-hero relative isolate overflow-hidden bg-paper-2 lg:bg-brand-deep lg:text-white" aria-labelledby="hero-heading">
      <div className="absolute inset-0 -z-10 hidden lg:block">
        <Photo photo={{ ...hero, media: WIDE }} priority sizes={BOARD_PHOTO_SIZES} className="block h-full w-full" />
        <div aria-hidden="true" className="board-hero-scrim absolute inset-0" />
      </div>
      <div className="wrap flex flex-col justify-between gap-10 pb-10 pt-10 lg:min-h-[calc(100dvh-2.5rem)] lg:pb-7 lg:pt-12">
        <div>
          <p className="eyebrow text-accent-ink lg:text-white/85">{site.copy.heroEyebrow}</p>
          <h1 id="hero-heading" className="display display-xl mt-4 max-w-[9.5em] text-ink lg:max-w-[8.6em] lg:text-[clamp(3rem,4.4vw,4.9rem)] lg:text-white">
            {site.heroHeadline} <span className="text-brand lg:text-paper-2">{site.heroHeadlineAccent}</span>
          </h1>
          <p className="lede mt-5 max-w-[32rem] text-ink-2 lg:text-white/90">{site.heroSubheadline}</p>
        </div>
        <div className="hidden items-center justify-between gap-4 border-t border-white/25 pt-4 lg:flex">
          <IslandCodes className="text-white" />
          {hero.caption ? <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-white/75">{hero.caption}</p> : null}
        </div>
      </div>
    </section>
  );
}
