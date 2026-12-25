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
    <section className="pg-band-light" style={{ minHeight: "56vh", display: "grid", alignItems: "center" }}>
      <div className="pg-wrap">
        <p className="pg-kicker" style={{ margin: "0 0 8px", color: "var(--pg-red-ink)" }}>
          404 · Page not found
        </p>
        <h1 className="pg-h2">That line isn&apos;t on this counter.</h1>
        <p style={{ margin: "14px 0 24px", maxWidth: "48ch", color: "var(--pg-muted)" }}>
          Go back to the 6-valve fountain wall, inspect the behind-the-counter BIB rack and CO2 tank, or search all
          26 verified lines.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <Link to="/pepsi-guam" className="pg-btn pg-btn-ink">
            Front of the counter
          </Link>
          <Link to="/pepsi-guam/fountain" className="pg-btn pg-btn-outline">
            Behind the counter
          </Link>
          <Link to="/pepsi-guam/range" className="pg-btn pg-btn-outline">
            Full 26-line directory
          </Link>
          <Link to="/pepsi-guam/harmon" className="pg-btn pg-btn-outline">
            Harmon plant &amp; contact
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
    setAsk({
      title: `Ask about ${product.shortName}`,
      about: [
        ["Line", `${product.code} · ${product.name}`],
        ["Brand", product.brand],
        ["Format", product.pack],
        ["Status", product.sourceLabel],
      ],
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
        "We'd like to ask about wholesale beverage supply, fountain BIBs/CO2, or Harmon local lines for our business on Guam.",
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
