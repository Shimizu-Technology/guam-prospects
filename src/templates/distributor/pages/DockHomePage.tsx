import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useDistributor } from "../context";
import { afterFirstPaint } from "../utils";
import { BrandStrip, CounterBand, DoorsBand, TeamBand, ZoneIndexBand } from "../components/DockSections";
import type { DistributorSiteConfig, HomeSectionId } from "../types";

// The route map (and Guam's coastline) sits a few screens down: its code loads as it comes near.
const DeliveryRoute = lazy(() => import("../components/DeliveryRoute").then((m) => ({ default: m.DeliveryRoute })));

/**
 * The `search-dock` home: the counter over the warehouse photo, then the sections the site lists.
 * The counter fills the first screen, so the sections under it render just after the first paint:
 * the photo and the search show without waiting on the route map, the doors and the team band.
 */
export function DockHomePage() {
  const { site } = useDistributor();
  const sections = site.homeSections ?? [];
  const [first, ...rest] = sections;
  const [showRest, setShowRest] = useState(false);

  const [renderStart] = useState(() => performance.now());

  useEffect(() => {
    const reveal = () => {
      window.removeEventListener("scroll", reveal);
      setShowRest(true);
    };
    // Scrolling first reveals the rest at once.
    window.addEventListener("scroll", reveal, { passive: true, once: true });
    const cancel = afterFirstPaint(reveal, renderStart);
    return () => {
      cancel();
      window.removeEventListener("scroll", reveal);
    };
  }, [renderStart]);

  return (
    <div>
      {first ? <HomeSection id={first} /> : null}
      {/* Holds the space below the first screen until the rest renders, so nothing visible shifts. */}
      {showRest ? rest.map((id) => <HomeSection key={id} id={id} />) : <div aria-hidden="true" className="min-h-[var(--screen-h)]" />}
    </div>
  );
}

function HomeSection({ id }: { id: HomeSectionId }) {
  const { site } = useDistributor();
  switch (id) {
    case "counter":
      return <CounterBand />;
    case "zones":
      return <ZoneIndexBand />;
    case "doors":
      return <DoorsBand />;
    case "route":
      return site.deliveryRoute ? <RouteWhenNear config={site.deliveryRoute} /> : null;
    case "team":
      return <TeamBand />;
    case "brands":
      return <BrandStrip />;
    default:
      return null;
  }
}

/** Holds the route band's space on its navy ground until it is within a screen of view. */
function RouteWhenNear({ config }: { config: NonNullable<DistributorSiteConfig["deliveryRoute"]> }) {
  const holdRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = holdRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The text is in the page from the start for screen readers; only the map and its motion wait.
  const hold = (
    <section ref={holdRef} aria-labelledby="route-hold-heading" className="min-h-[var(--screen-h)] bg-brand-deep">
      <div className="sr-only">
        <h2 id="route-hold-heading">{config.heading}</h2>
        <p>{config.lede}</p>
        <ol>
          {config.stops.map((stop) => (
            <li key={stop.id}>
              {stop.label}: {stop.detail}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
  return near ? (
    <Suspense fallback={hold}>
      <DeliveryRoute config={config} />
    </Suspense>
  ) : (
    hold
  );
}
