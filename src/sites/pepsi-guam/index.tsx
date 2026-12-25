import { useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { FountainPage } from "./FountainPage";
import { HarmonPage } from "./HarmonPage";
import { HomePage } from "./HomePage";
import { SiteFrame, type AskRequest } from "./Layout";
import { RangePage } from "./RangePage";
import { ASK_CONTACT, BUSINESS, type ProductLine } from "./data";
import "./theme.css";

function pageTitleFor(pathname: string): string | undefined {
  const clean = pathname.replace(/\/+$/, "");
  if (clean.endsWith("/fountain")) return "Fountain & CO2";
  if (clean.endsWith("/range")) return "Full lineup";
  if (clean.endsWith("/harmon")) return "Harmon plant & contact";
  if (clean.endsWith("/pepsi-guam")) return undefined;
  return "Page not found";
}

function NotFoundInsideSite() {
  return (
    <section className="pg-band-white pg-not-found">
      <div className="pg-wrap">
        <h1 className="pg-h2">That page isn&apos;t on this counter.</h1>
        <p className="pg-body-lead">
          Return to the soda fountain counter, inspect the behind-the-counter syrup boxes and CO2 tank, or search
          the full beverage and ice lineup.
        </p>
        <div className="pg-inline-actions">
          <Link to="/pepsi-guam" className="pg-btn pg-btn-ink">
            Front of the counter
          </Link>
          <Link to="/pepsi-guam/fountain" className="pg-btn pg-btn-outline">
            Behind the counter
          </Link>
          <Link to="/pepsi-guam/range" className="pg-btn pg-btn-outline">
            Full lineup
          </Link>
          <Link to="/pepsi-guam/harmon" className="pg-btn pg-btn-outline">
            Harmon &amp; contact
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function PepsiGuamSite() {
  const { pathname } = useLocation();
  const [ask, setAsk] = useState<AskRequest | null>(null);

  function handleAskProduct(product: ProductLine) {
    const about: [string, string][] = [
      ["Product", product.name],
      ["Brand", product.brand],
    ];
    if (product.pack) {
      about.push(["Format", product.pack]);
    }
    if (product.seal) {
      about.push(["Local seal", "2026 Guam Product Seal"]);
    }
    setAsk({
      title: `Ask about ${product.shortName}`,
      about,
      question: product.defaultQuestion,
    });
  }

  function handleAskGeneral() {
    setAsk({
      title: "Ask Pepsi Guam Bottling",
      about: [
        ["Plant", BUSINESS.shortAddress],
        ["Phone", BUSINESS.phone],
      ],
      question:
        "We'd like to ask about wholesale beverage supply, fountain syrups and CO2, or Harmon-bottled drinks for our business on Guam.",
    });
  }

  return (
    <SiteFrame title={pageTitleFor(pathname)} onAskGeneral={handleAskGeneral}>
      <Routes>
        <Route index element={<HomePage onAskProduct={handleAskProduct} onAsk={setAsk} />} />
        <Route path="fountain" element={<FountainPage onAskProduct={handleAskProduct} onAsk={setAsk} />} />
        <Route path="range" element={<RangePage onAskProduct={handleAskProduct} onAsk={setAsk} />} />
        <Route path="harmon" element={<HarmonPage onAskProduct={handleAskProduct} onAsk={setAsk} />} />
        <Route path="*" element={<NotFoundInsideSite />} />
      </Routes>

      {ask && (
        <AskSheet
          title={ask.title}
          about={ask.about}
          contact={ASK_CONTACT}
          question={ask.question}
          onClose={() => setAsk(null)}
        />
      )}
    </SiteFrame>
  );
}
