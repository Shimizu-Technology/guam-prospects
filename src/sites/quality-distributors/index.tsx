import { Link, Route, Routes } from "react-router";
import "./theme.css";
import { QualityLayout } from "./Layout";
import { useAskState } from "./useAskState";
import { ContactPage } from "./pages/ContactPage";
import { HoldsPage } from "./pages/HoldsPage";
import { HomePage } from "./pages/HomePage";
import { StoryPage } from "./pages/StoryPage";

function SiteNotFound() {
  const { ask, closeAsk } = useAskState();
  return (
    <QualityLayout title="Not found" ask={ask} onCloseAsk={closeAsk}>
      <section className="qd-band qd-band-paper">
        <div className="qd-wrap" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h1 className="qd-h1">That page isn’t on this chart.</h1>
          <p className="qd-prose qd-muted">Head back to the four-hold cutaway or go straight to Harmon sales contact details.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "8px" }}>
            <Link to="/quality-distributors" className="qd-btn qd-btn-primary">
              Back to home
            </Link>
            <Link to="/quality-distributors/holds" className="qd-btn qd-btn-outline">
              Four holds
            </Link>
            <Link to="/quality-distributors/contact" className="qd-btn qd-btn-outline">
              Contact
            </Link>
          </div>
        </div>
      </section>
    </QualityLayout>
  );
}

export default function QualityDistributorsSite() {
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="holds" element={<HoldsPage />} />
      <Route path="story" element={<StoryPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="*" element={<SiteNotFound />} />
    </Routes>
  );
}
