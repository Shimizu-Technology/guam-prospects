import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ShimizuLanding } from "./pages/ShimizuLanding";

const LuenFungSite = lazy(() => import("./sites/luen-fung"));
const IdiSite = lazy(() => import("./sites/idi"));
const FiveStarSite = __FIVE_STAR_PREVIEW__ ? lazy(() => import("./sites/triple-j-five-star")) : null;

function SiteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading concept preview"
      className="flex min-h-[100dvh] items-center justify-center bg-[#f6f8fb] px-4 text-sm font-medium text-slate-600"
    >
      Loading concept preview…
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<SiteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<ShimizuLanding />} />
        <Route path="/luen-fung/*" element={<LuenFungSite />} />
        <Route path="/idi/*" element={<IdiSite />} />
        {FiveStarSite && <Route path="/triple-j-five-star/*" element={<FiveStarSite />} />}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
