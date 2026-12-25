import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/gabarito/wght.css";
import { Route, Routes } from "react-router";
import { AskProvider } from "./ask";
import { BreadsPage } from "./pages/Breads";
import { ContactPage } from "./pages/Contact";
import { HomePage } from "./pages/Home";
import { MissingPage } from "./pages/Missing";
import { SheetsPage } from "./pages/Sheets";
import "./theme.css";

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
