import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useDistributor } from "../context";
import { BOARD_PHOTO_SIZES } from "../components/Board";
import { DesksBand, IslandCodes, LanesBand, LookupBand, StoryBand, VisitBand } from "../components/HomeSections";
import { Photo } from "../components/Photo";
import type { HomeSectionId, HomeTab } from "../types";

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
 * sections, then the rest as tabs.
 */
export function BoardHomePage() {
  const { site } = useDistributor();
  const wide = useWide();
  const intro = site.homeSections ?? [];
  const tabs = site.homeTabs ?? [];

  return (
    <div>
      <BoardHero />
      {intro.map((id) => (
        <HomeSection key={id} id={id} />
      ))}
      {wide || tabs.length < 2 ? tabs.flatMap((tab) => tab.sections).map((id) => <HomeSection key={id} id={id} />) : <HomeTabs tabs={tabs} />}
    </div>
  );
}

function HomeSection({ id }: { id: HomeSectionId }) {
  switch (id) {
    case "story":
      return <StoryBand />;
    case "lanes":
      return <LanesBand />;
    case "lookup":
      return <LookupBand />;
    case "desks":
      return <DesksBand />;
    case "visit":
      return <VisitBand />;
    default:
      return null;
  }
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

/**
 * The rest of the home as a menu board of tabs (phones): arrow keys move between tabs and
 * select as they go, Home and End jump to the ends. Every panel stays mounted, so a search
 * typed in one survives switching away and back.
 */
function HomeTabs({ tabs }: { tabs: HomeTab[] }) {
  const baseId = useId();
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((t) => t.id === active);
    let next = index;
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    const tab = tabs[next];
    if (!tab) return;
    setActive(tab.id);
    tabRefs.current[next]?.focus();
  }

  return (
    <section aria-label="More from the board">
      <div className="border-y-[1.5px] border-ink bg-paper">
        <div role="tablist" aria-label="Sheets, breads, desks and hours" onKeyDown={onKeyDown} className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map((tab, i) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                className="home-tab"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className="focus-visible:outline-offset-[-3px]"
        >
          {tab.sections.map((id) => (
            <HomeSection key={id} id={id} />
          ))}
        </div>
      ))}
    </section>
  );
}
