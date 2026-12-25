import { useState } from "react";
import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import type { AskPayload } from "./components/StripReader";
import { BranchPage } from "./pages/BranchPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ProgramsPage } from "./pages/ProgramsPage";
import { RangesPage } from "./pages/RangesPage";
import "./theme.css";

export default function EcolabGuamSite() {
  const [ask, setAsk] = useState<AskPayload | null>(null);
  const closeAsk = () => setAsk(null);

  return (
    <Routes>
      <Route
        index
        element={
          <Layout ask={ask} onCloseAsk={closeAsk}>
            <HomePage onAsk={setAsk} />
          </Layout>
        }
      />
      <Route
        path="programs"
        element={
          <Layout title="Programs & pick codes" ask={ask} onCloseAsk={closeAsk}>
            <ProgramsPage onAsk={setAsk} />
          </Layout>
        }
      />
      <Route
        path="ranges"
        element={
          <Layout title="EPA label ranges" ask={ask} onCloseAsk={closeAsk}>
            <RangesPage onAsk={setAsk} />
          </Layout>
        }
      />
      <Route
        path="branch"
        element={
          <Layout title="Harmon branch" ask={ask} onCloseAsk={closeAsk}>
            <BranchPage onAsk={setAsk} />
          </Layout>
        }
      />
      <Route
        path="*"
        element={
          <Layout title="Page not found" ask={ask} onCloseAsk={closeAsk}>
            <NotFoundPage />
          </Layout>
        }
      />
    </Routes>
  );
}
