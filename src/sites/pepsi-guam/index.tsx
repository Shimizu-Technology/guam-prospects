import { useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { FountainPage } from "./FountainPage";
import { HarmonPage } from "./HarmonPage";
import { HomePage } from "./HomePage";
import { SiteFrame } from "./Layout";
import { RangePage } from "./RangePage";
import { ASK_CONTACT, type Product } from "./data";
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

function requestFor(p: Product): AskRequest {
  const kind = p.packed ? "Pack" : p.id === "gatorade" ? "Flavor" : "Kind";
  const detail = p.detail.replace(/\.? ?(Ask|Launched) .*$/, "");
  return { title: `Ask about ${p.name}`, about: detail ? [["Product", p.name], [kind, detail]] : [["Product", p.name]], question: p.question };
}

function NotFound() {
  return (
    <section className="pg-lost">
      <div className="pg-wrap">
        <h1 className="pg-title">Nothing on this shelf.</h1>
        <p>That page isn&rsquo;t here. The drinks are.</p>
        <p>
          <Link className="pg-btn" to="/pepsi-guam/range">
            Look up a drink
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function PepsiGuamSite() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  const [ask, setAsk] = useState<AskRequest | null>(null);
  const onAsk = (p: Product) => setAsk(requestFor(p));

  return (
    <SiteFrame title={path in TITLES ? TITLES[path] : "Page not found"}>
      <Routes>
        <Route index element={<HomePage onAsk={onAsk} />} />
        <Route path="fountain" element={<FountainPage onAsk={onAsk} onAskAbout={setAsk} />} />
        <Route path="range" element={<RangePage onAsk={onAsk} onAskAbout={setAsk} />} />
        <Route path="harmon" element={<HarmonPage onAskAbout={setAsk} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {ask && <AskSheet title={ask.title} about={ask.about} contact={ASK_CONTACT} question={ask.question} onClose={() => setAsk(null)} />}
    </SiteFrame>
  );
}
