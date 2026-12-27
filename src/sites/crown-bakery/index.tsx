import "@fontsource-variable/rokkitt/wght.css";
import "@fontsource-variable/cabin/wght.css";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ConceptShell } from "../../kit/ConceptShell";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { SiteFooter, Storefront } from "./Frame";
import { Home } from "./Home";
import { sliderClock } from "./order-clock";
import { Breads, Cakes, Donuts, NotFound, Visit } from "./Pages";
import { sliderDay } from "./opening";
import site from "./site.json";
import { lightAt, ShopContext, useFirstPaint, useGuamClock, type Asking, type Shop, type Trial } from "./state";
import { loadAsk, loadSearch, useAsk } from "./use-search";
import "./theme.css";

const TITLES: Record<string, string> = { "": "Bread, donuts and cakes in Barrigada", breads: "Breads", donuts: "Donuts", cakes: "Cakes, pies and pastries", visit: "Visit" };

/** The awning over the door, in three scallops. */
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#114734"/><path fill="#f6ecd2" d="M6 7h5.6L11 20.5a4 4 0 0 1-8 0zM13.2 7h5.6l1.2 13.5a4 4 0 0 1-8 0zM20.4 7H26l3 13.5a4 4 0 0 1-8 0z"/></svg>`;

export default function CrownBakery() {
  useSiteIcon(ICON);
  const now = useGuamClock();
  const [trial, setTrial] = useState<Trial | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const sheet = useAsk(asking !== null);
  const painted = useFirstPaint();
  useEffect(() => {
    if (!painted) return;
    const timer = window.setTimeout(() => {
      // The sheet and the search read whole sentences, so they come after the first screen.
      loadSearch().catch(() => {});
      loadAsk().catch(() => {});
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
        {asking && sheet && <sheet.Ask about={asking} onClose={() => setAsking(null)} />}
      </ConceptShell>
    </ShopContext.Provider>
  );
}
