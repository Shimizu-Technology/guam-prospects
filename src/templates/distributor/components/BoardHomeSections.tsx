import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { HomeSectionId, HomeTab } from "../types";
import { DesksBand, LanesBand, LookupBand, StoryBand, VisitBand } from "./HomeSections";

/** The board-split home under its first screen: the intro sections, then the rest stacked or as tabs. */
export function BoardHomeSections({ intro, tabs, tabbed }: { intro: HomeSectionId[]; tabs: HomeTab[]; tabbed: boolean }) {
  return (
    <>
      {intro.map((id) => (
        <HomeSection key={id} id={id} />
      ))}
      {tabbed ? <HomeTabs tabs={tabs} /> : tabs.flatMap((tab) => tab.sections).map((id) => <HomeSection key={id} id={id} />)}
    </>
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
