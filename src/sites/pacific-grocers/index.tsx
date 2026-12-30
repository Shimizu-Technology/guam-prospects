import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { warmPhotos } from "../../kit/warmPhotos";
import "./theme.css";
import { ContactPage } from "./ContactPage";
import { HomePage } from "./HomePage";
import { LinesPage } from "./LinesPage";
import { NotFoundPage } from "./NotFoundPage";
import { SiteChrome } from "./SiteChrome";
import { type AskDraft } from "./ask";
import { BRAND_GROUPS, PUBLISHED_ITEMS } from "./data";
import { brandMark } from "./Pack";
import { packSizes } from "./sizes";

const TITLES: Record<string, string | undefined> = {
  "": undefined,
  lines: "Featured items",
  delivery: undefined,
  contact: "Hours and contact",
};

export default function PacificGrocersSite() {
  const [ask, setAsk] = useState<AskDraft | null>(null);
  const { pathname } = useLocation();
  const sub = pathname.replace(/^\/pacific-grocers\/?/, "").replace(/\/+$/, "");
  // Every package and logo is on the phone before anyone opens one.
  useEffect(() => warmPhotos("pacific-grocers", [...PUBLISHED_ITEMS.map((item) => ({ name: `pack-${item.id}`, sizes: packSizes(item.id) })), ...BRAND_GROUPS.map((group) => brandMark(group.brand))]), []);
  const title = sub in TITLES ? TITLES[sub] : "Page not found";

  return (
    <SiteChrome title={title} ask={ask} onCloseAsk={() => setAsk(null)}>
      <Routes>
        <Route index element={<HomePage onAsk={setAsk} />} />
        <Route path="lines" element={<LinesPage onAsk={setAsk} />} />
        <Route path="delivery" element={<Navigate to="/pacific-grocers#delivery" replace />} />
        <Route path="contact" element={<ContactPage onAsk={setAsk} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteChrome>
  );
}
