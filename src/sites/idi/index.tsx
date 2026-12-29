import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/gabarito/wght.css";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { AskProvider } from "./ask";
import { BreadsPage } from "./pages/Breads";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Home";
import { MissingPage } from "./pages/Missing";
import { SheetsPage } from "./pages/Sheets";
import "./theme.css";

/** An orange with its leaf and a small sticker. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="18" r="14" fill="#f28a1e"/><path d="M15 7C16 1 21-.5 27 .5 27 6 21 9 15 7Z" fill="#2f8a3b"/><ellipse cx="17" cy="19" rx="8.6" ry="6.6" fill="#fff" transform="rotate(-14 17 19)"/><path d="M10.6 18.6 22.4 15.6 23.4 19.4 11.6 22.4Z" fill="#17307c"/></svg>';

/** The first concept's addresses, which may still be in someone's messages. */
function Old({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate replace to={`/idi/${to}${to === "breads" ? search : ""}`} />;
}

export default function IdiSite() {
  useSiteIcon(ICON);
  return (
    <AskProvider>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="sheets" element={<SheetsPage />} />
        <Route path="breads" element={<BreadsPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="catalog" element={<Old to="breads" />} />
        <Route path="updates" element={<Old to="sheets" />} />
        <Route path="locations" element={<Old to="contact" />} />
        <Route path="account" element={<Old to="" />} />
        <Route path="admin" element={<Old to="" />} />
        <Route path="*" element={<MissingPage />} />
      </Routes>
    </AskProvider>
  );
}
