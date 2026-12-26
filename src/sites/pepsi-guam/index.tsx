import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { FountainPage } from "./FountainPage";
import { HarmonPage } from "./HarmonPage";
import { HomePage } from "./HomePage";
import { SiteFrame } from "./Layout";
import { RangePage } from "./RangePage";
import { ASK_CONTACT, type Product } from "./data";
import { requestFor } from "./lookup";
import "./theme.css";

export interface AskRequest {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

const TITLES: Record<string, string | undefined> = {
  "/pepsi-guam": undefined,
  "/pepsi-guam/fountain": "Fountain",
  "/pepsi-guam/range": "Drinks",
  "/pepsi-guam/harmon": "Contact",
};

function NotFound() {
  return (
    <section className="pg-lost">
      <div className="pg-wrap">
        <h1 className="pg-title">Nothing on this shelf.</h1>
        <p>That page isn&rsquo;t here. The drinks are.</p>
        <p>
          <Link className="pg-btn" to="/pepsi-guam/range">
            Find a drink
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function PepsiGuamSite() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  const [ask, setAsk] = useState<AskRequest | null>(null);
  // The sheet's step in the history is made with the tap, so Back closes the sheet even while it is still opening.
  // AskSheet takes over an entry marked this way instead of adding its own.
  const open = (request: AskRequest) => {
    if (!window.history.state?.kitSheet) window.history.pushState({ ...window.history.state, kitSheet: `ask-${Date.now()}` }, "");
    setAsk(request);
  };
  useEffect(() => {
    const onPop = () => {
      if (!window.history.state?.kitSheet) setAsk(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // The sheet's two contact boxes say what they hold, but a browser offers saved details more readily when they have names.
  useEffect(() => {
    if (!ask) return;
    for (const box of document.querySelectorAll<HTMLInputElement>(".kit-panel input[autocomplete]")) box.name ||= box.autocomplete;
  }, [ask]);
  const onAsk = (p: Product) => open(requestFor(p));

  return (
    <SiteFrame title={path in TITLES ? TITLES[path] : "Page not found"}>
      <Routes>
        <Route index element={<HomePage onAsk={onAsk} />} />
        <Route path="fountain" element={<FountainPage onAsk={onAsk} onAskAbout={open} />} />
        <Route path="range" element={<RangePage onAskAbout={open} />} />
        <Route path="harmon" element={<HarmonPage onAskAbout={open} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {ask && <AskSheet title={ask.title} about={ask.about} contact={ASK_CONTACT} question={ask.question} messageLabel="Question from the website:" onClose={() => setAsk(null)} />}
    </SiteFrame>
  );
}
