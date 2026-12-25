import { useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import "./theme.css";
import { ContactPage } from "./ContactPage";
import { DeliveryPage } from "./DeliveryPage";
import { HomePage } from "./HomePage";
import { LinesPage } from "./LinesPage";
import { NotFoundPage } from "./NotFoundPage";
import { SiteChrome } from "./SiteChrome";
import { type AskDraft } from "./ask";

const ROUTE_TITLES: Record<string, string | undefined> = {
  "": undefined,
  lines: "What we carry",
  delivery: "Delivery & islands",
  contact: "Contact & hours",
};

export default function PacificGrocersSite() {
  const [ask, setAsk] = useState<AskDraft | null>(null);
  const { pathname } = useLocation();
  const sub = pathname.replace(/^\/pacific-grocers\/?/, "").replace(/\/+$/, "");
  const title = sub in ROUTE_TITLES ? ROUTE_TITLES[sub] : "Page not found";
  const isHome = sub === "";

  return (
    <SiteChrome title={title} ruledHeader={!isHome} ask={ask} onCloseAsk={() => setAsk(null)}>
      <Routes>
        <Route index element={<HomePage onAsk={setAsk} />} />
        <Route path="lines" element={<LinesPage onAsk={setAsk} />} />
        <Route path="delivery" element={<DeliveryPage onAsk={setAsk} />} />
        <Route path="contact" element={<ContactPage onAsk={setAsk} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteChrome>
  );
}
