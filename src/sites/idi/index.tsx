import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/gabarito/wght.css";
import { lazy } from "react";
import { Route, Routes } from "react-router";
import { AskProvider } from "./ask";
import { HomePage } from "./pages/Home";
import "./theme.css";

const SheetsPage = lazy(() => import("./pages/Sheets"));
const BreadsPage = lazy(() => import("./pages/Breads"));
const ContactPage = lazy(() => import("./pages/Contact"));
const MissingPage = lazy(() => import("./pages/Missing"));

export default function IdiSite() {
  return (
    <AskProvider>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="sheets" element={<SheetsPage />} />
        <Route path="breads" element={<BreadsPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<MissingPage />} />
      </Routes>
    </AskProvider>
  );
}
