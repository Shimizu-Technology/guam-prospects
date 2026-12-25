import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { sites } from "virtual:sites";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ShimizuLanding } from "./pages/ShimizuLanding";

const SITE_ROUTES = sites.map(({ slug, load }) => ({ slug, Site: lazy(load) }));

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
        {SITE_ROUTES.map(({ slug, Site }) => (
          <Route key={slug} path={`/${slug}/*`} element={<Site />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
