import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { ContactPage } from "./pages/ContactPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProductsPage } from "./pages/ProductsPage";
import { RangesPage } from "./pages/RangesPage";
import "./theme.css";

export default function EcolabGuamSite() {
  return (
    <Routes>
      <Route index element={<Layout page={<HomePage />} />} />
      <Route path="products" element={<Layout title="Products" page={<ProductsPage />} />} />
      <Route path="ranges" element={<Layout title="Sanitizer ranges" page={<RangesPage />} />} />
      <Route path="contact" element={<Layout title="Contact" page={<ContactPage />} />} />
      <Route path="*" element={<Layout title="Page not found" page={<NotFoundPage />} />} />
    </Routes>
  );
}
