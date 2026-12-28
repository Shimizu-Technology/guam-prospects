import "@fontsource-variable/overpass";
import "@fontsource-variable/overpass-mono";
import { useCallback, useMemo, useState, type CSSProperties } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell } from "../../kit/ConceptShell";
import { getPrivateImage } from "../../lib/privateAssets";
import { ContactPage } from "./Contact";
import { CutPage } from "./Cut";
import { BASE, NAME, OFFICE, SLUG } from "./data";
import { HomePage } from "./Home";
import { ItemsPage } from "./Items";
import { AskContext, leftFor, MenuContext, sheetStep, type Ask } from "./hooks";
import { Footer, Header } from "./parts";
import { KeepDraft } from "./KeepDraft";
import { isTyped, opensWith } from "./ourWords";
import { PickCheck } from "./PickCheck";
import { SheetCut } from "./SheetCut";
import { useSiteIcon } from "../../kit/useSiteIcon";
import "./theme.css";

const TITLES: Record<string, string | undefined> = {
  "": undefined,
  items: "Find an item",
  cut: "Cut to order",
  contact: "Contact",
};

/** Their own floor, as a texture behind the painted sections. Plain concrete without it. */
const FLOOR = (() => {
  const image = getPrivateImage(SLUG, "floor");
  if (!image) return undefined;
  const options = image.srcSets.map(({ srcSet, type }) => `url("${srcSet.split(" ")[0]}") type("${type}")`);
  return { "--floor-photo": `image-set(${options.join(", ")})` } as CSSProperties;
})();

function NoRoom() {
  return (
    <section className="noroom cream">
      <div className="wrap">
        <h1>There’s no room here</h1>
        <p>This door doesn’t go anywhere. Try the front page, or find an item.</p>
        <Link className="btn" data-dark="" to={BASE}>
          Back to the front
        </Link>
        <Link className="text-link" data-solo="" to={`${BASE}/items`}>
          Find an item
        </Link>
      </div>
    </section>
  );
}

/** The yellow dock door, part way up. */
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#22333b" d="M0 0h32v32H0z"/><path fill="#ffd040" d="M4 4h24v6H4zM4 12h24v6H4z"/><path fill="#e3ae32" d="M4 18h24v2H4z"/><path fill="#fffdf8" d="M4 28h24v4H4z"/></svg>';

export default function PdcWholesale() {
  useSiteIcon(ICON);
  const page = useLocation().pathname.slice(BASE.length).replace(/^\/|\/$/g, "");
  const [asking, setAsking] = useState<(Ask & { on: string }) | null>(null);
  const ask = useCallback((next: Ask) => setAsking({ ...next, on: page }), [page]);
  // Leaving the page (by the sheet's own link to the cutting form) closes the sheet for good.
  if (asking && asking.on !== page) setAsking(null);
  // Back from the cutting form: the sheet they left is still the newest step here, so it opens as it was.
  const { key } = useLocation();
  const [at, setAt] = useState(key);
  if (at !== key) {
    setAt(key);
    const left = leftFor.get(sheetStep() ?? "");
    if (left) setAsking({ ...left, on: page });
  }
  const [open, setOpen] = useState(false);
  const menu = useMemo(() => ({ open, setOpen }), [open]);
  return (
    <AskContext.Provider value={ask}>
      <MenuContext.Provider value={menu}>
      <ConceptShell slug={SLUG} businessName={NAME} themeColor="#0F2327" style={FLOOR} title={page in TITLES ? TITLES[page] : "Page not found"} header={<Header />} footer={<Footer />}>
        <Routes>
          <Route index element={<HomePage />} />
          <Route path="items" element={<ItemsPage />} />
          <Route path="cut" element={<CutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<NoRoom />} />
        </Routes>
        {asking && (
          <>
          <AskSheet
            title={asking.title}
            about={asking.about}
            question={opensWith(asking)}
            suggest={asking.suggest}
            typed={isTyped(asking)}
            messageLabel="Question from the website:"
            removable={!asking.built}
            contact={{ label: OFFICE.label, email: OFFICE.email, phone: OFFICE.phone }}
            onClose={() => setAsking(null)}
          />
          <KeepDraft ask={asking} />
          {!asking.built && <PickCheck ask={asking} />}
          {asking.cut && <SheetCut ask={asking} to={asking.cut} />}
          </>
        )}
      </ConceptShell>
      </MenuContext.Provider>
    </AskContext.Provider>
  );
}
