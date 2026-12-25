import "@fontsource-variable/rokkitt/wght.css";
import "@fontsource-variable/cabin/wght.css";
import { useMemo, useState, type CSSProperties } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ConceptShell } from "../../kit/ConceptShell";
import { Ask } from "./Ask";
import { SiteFooter, Storefront } from "./Frame";
import { Home } from "./Home";
import { orderClockAt } from "./order-clock";
import { Breads, Cakes, Donuts, NotFound, Visit } from "./Pages";
import site from "./site.json";
import { lightAt, ShopContext, useGuamClock, type Asking, type Shop } from "./state";
import "./theme.css";

const TITLES: Record<string, string> = { "": "Call by 2 for bread tomorrow", breads: "Breads", donuts: "Donuts", cakes: "Cakes, pies and cookies", visit: "Visit" };

export default function CrownBakery() {
  const now = useGuamClock();
  const [trial, setTrial] = useState<number | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const page = useLocation().pathname.replace(/^\/[^/]+\/?/, "").replace(/\/$/, "");
  const home = page === "";
  const shown = home && trial !== null ? orderClockAt(now.today, trial) : now;

  const shop = useMemo<Shop>(
    () => ({
      now,
      shown,
      trial: home ? trial : null,
      setTrial,
      ask: (about) => {
        // The question always carries the real date, so the slider steps aside first.
        setTrial(null);
        setAsking(about);
      },
    }),
    [now, shown, trial, home],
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
        footer={<SiteFooter />}
      >
        <Routes>
          <Route index element={<Home />} />
          <Route path="breads" element={<Breads />} />
          <Route path="donuts" element={<Donuts />} />
          <Route path="cakes" element={<Cakes />} />
          <Route path="visit" element={<Visit />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        {asking && <Ask about={asking} now={now} onClose={() => setAsking(null)} />}
      </ConceptShell>
    </ShopContext.Provider>
  );
}
