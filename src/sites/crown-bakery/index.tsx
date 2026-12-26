import "@fontsource-variable/rokkitt/wght.css";
import "@fontsource-variable/cabin/wght.css";
import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ConceptShell } from "../../kit/ConceptShell";
import { SiteFooter, Storefront } from "./Frame";
import { Home } from "./Home";
import { sliderClock } from "./order-clock";
import { Breads, Cakes, Donuts, NotFound, Visit } from "./Pages";
import { sliderDay } from "./opening";
import site from "./site.json";
import { lightAt, ShopContext, useFirstPaint, useGuamClock, type Asking, type Shop, type Trial } from "./state";
import { loadSearch } from "./use-search";
import "./theme.css";

/** The sheet and the search read whole sentences, so they come after the first screen. */
type AskSheet = { default: typeof import("./Ask").Ask };
const loadAsk = (): Promise<AskSheet> =>
  import("./Ask").then(
    ({ Ask }) => ({ default: Ask }),
    // No signal for a moment.
    () => new Promise((resolve) => window.setTimeout(resolve, 2000)).then(loadAsk),
  );
const Ask = lazy(loadAsk);

const TITLES: Record<string, string> = { "": "Bread, donuts and cakes in Barrigada", breads: "Breads", donuts: "Donuts", cakes: "Cakes, pies and pastries", visit: "Visit" };

export default function CrownBakery() {
  const now = useGuamClock();
  const [trial, setTrial] = useState<Trial | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const painted = useFirstPaint();
  useEffect(() => {
    if (!painted) return;
    const timer = window.setTimeout(() => {
      loadSearch().catch(() => {});
      void loadAsk();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [painted]);
  const page = useLocation().pathname.replace(/^\/[^/]+\/?/, "").replace(/\/$/, "");
  const home = page === "";
  // A day the slider no longer offers (the shop has closed, or midnight has passed) falls back to now.
  const trying = home && trial && sliderDay(now) === trial.day ? trial : null;
  const shown = useMemo(() => (trying ? sliderClock(trying.day, trying.minutes) : now), [trying, now]);

  const shop = useMemo<Shop>(
    () => ({
      now,
      shown,
      trial: trying,
      setTrial,
      ask: setAsking,
    }),
    [now, shown, trying],
  );

  return (
    <ShopContext.Provider value={shop}>
      <ConceptShell
        slug={site.slug}
        businessName={site.businessName}
        themeColor={site.theme.crown}
        title={TITLES[page] ?? "Page not found"}
        className="cb"
        style={lightAt(shown.minutes) as CSSProperties}
        header={<Storefront tall={home} />}
        footer={<SiteFooter page={page} />}
      >
        <Routes>
          <Route index element={<Home />} />
          <Route path="breads" element={<Breads />} />
          <Route path="donuts" element={<Donuts />} />
          <Route path="cakes" element={<Cakes />} />
          <Route path="visit" element={<Visit />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Suspense fallback={null}>{asking && <Ask about={asking} onClose={() => setAsking(null)} />}</Suspense>
      </ConceptShell>
    </ShopContext.Provider>
  );
}
