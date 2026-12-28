import "@fontsource-variable/special-gothic/standard.css";
import { lazy } from "react";
import { Route, Routes } from "react-router";
import { AskProvider } from "./ask";
import Home from "./pages/Home";
import "./theme.css";

const List = lazy(() => import("./pages/List"));
const Origins = lazy(() => import("./pages/Origins"));
const Contact = lazy(() => import("./pages/Contact"));
const Missing = lazy(() => import("./pages/Missing"));

export default function PacificProduce() {
  return (
    <AskProvider>
      <Routes>
        <Route index element={<Home />} />
        <Route path="list" element={<List />} />
        <Route path="origins" element={<Origins />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<Missing />} />
      </Routes>
    </AskProvider>
  );
}
