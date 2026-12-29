import "@fontsource-variable/rokkitt/wght.css";
import "@fontsource-variable/cabin/wght.css";
import { useEffect, useMemo, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ConceptShell } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { warmPhotos } from "../../kit/warmPhotos";
import { SiteFooter, Storefront } from "./Frame";
import { Home } from "./Home";
import { Breads, Cakes, Donuts, NotFound, Visit } from "./Pages";
import site from "./site.json";
import { ShopContext, useFirstPaint, useGuamClock, type Asking, type Shop } from "./state";
import { loadAsk, loadSearch, useAsk } from "./use-search";
import "./theme.css";

const TITLES: Record<string, string> = { "": "Bread, donuts and cakes in Barrigada", breads: "Breads", donuts: "Donuts", cakes: "Cakes, pies and pastries", visit: "Visit" };

/** The photo at the top of each page, fetched before anyone taps its name. */
const LEADS = ["window-bread", "donuts", "haupia", "shop"].map((name) => ({ name, sizes: "(max-width: 699px) 100vw, 560px" }));

/** The awning over the door, in three scallops. */
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#114734"/><path fill="#f6ecd2" d="M6 7h5.6L11 20.5a4 4 0 0 1-8 0zM13.2 7h5.6l1.2 13.5a4 4 0 0 1-8 0zM20.4 7H26l3 13.5a4 4 0 0 1-8 0z"/></svg>`;

export default function CrownBakery() {
  useSiteIcon(ICON);
  useOneTap();
  const now = useGuamClock();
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
  useEffect(() => warmPhotos(site.slug, LEADS), []);
  const page = useLocation().pathname.replace(/^\/[^/]+\/?/, "").replace(/\/$/, "");
  const home = page === "";

  const shop = useMemo<Shop>(() => ({ now, ask: setAsking }), [now]);

  return (
    <ShopContext.Provider value={shop}>
      <ConceptShell
        slug={site.slug}
        businessName={site.businessName}
        themeColor={site.theme.crown}
        title={TITLES[page] ?? "Page not found"}
        className="cb"
        header={<Storefront home={home} />}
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
