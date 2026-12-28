import { Link, Route, Routes } from "react-router";
import "./theme.css";
import { BASE } from "./data";
import { ContactPage } from "./pages/ContactPage";
import { HoldsPage } from "./pages/HoldsPage";
import { HomePage } from "./pages/HomePage";
import { Shell } from "./Shell";

function NotFound() {
  return (
    <section className="qd-wrap qd-lost">
      <h1 className="qd-h1">There’s no page here.</h1>
      <p>
        Look through <Link to={`${BASE}/holds`}>the food from our 2007 to 2014 orders</Link>, or go back to <Link to={BASE}>the front page</Link>.
      </p>
    </section>
  );
}

export default function QualityDistributorsSite() {
  return (
    <Shell>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="holds" element={<HoldsPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Shell>
  );
}
