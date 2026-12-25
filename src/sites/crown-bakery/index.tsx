import "@fontsource-variable/rokkitt/wght.css";
import "@fontsource-variable/cabin/wght.css";
import { useMemo, useState, type CSSProperties } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ConceptShell } from "../../kit/ConceptShell";
import { Ask } from "./Ask";
import { SiteFooter, Storefront } from "./Frame";
import { Home } from "./Home";
import { sliderClock } from "./order-clock";
import { Breads, Cakes, Donuts, NotFound, Visit } from "./Pages";
import { sliderDays } from "./opening";
import site from "./site.json";
import { lightAt, ShopContext, useGuamClock, type Asking, type Shop, type Trial } from "./state";
import "./theme.css";

const TITLES: Record<string, string> = { "": "Order by 2 to be sure of bread tomorrow", breads: "Breads", donuts: "Donuts", cakes: "Cakes, pies and pastries", visit: "Visit" };

export default function CrownBakery() {
  const now = useGuamClock();
  const [trial, setTrial] = useState<Trial | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const page = useLocation().pathname.replace(/^\/[^/]+\/?/, "").replace(/\/$/, "");
  const home = page === "";
  // A day the slider no longer offers (the shop has closed, or midnight has passed) falls back to now.
  const trying = home && trial && sliderDays(now).includes(trial.day) ? trial : null;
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
        {asking && <Ask about={asking} onClose={() => setAsking(null)} />}
      </ConceptShell>
    </ShopContext.Provider>
  );
}
