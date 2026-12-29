import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router";
import { sites } from "virtual:sites";
import { CrashGuard } from "./kit/CrashGuard";
import { steadyPictures } from "./kit/steadyPictures";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ShimizuLanding } from "./pages/ShimizuLanding";

const SITE_ROUTES = sites.map(({ slug, load }) => ({ slug, Site: lazy(load) }));

function SiteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading concept preview"
      className="flex min-h-[var(--screen-h)] items-center justify-center bg-[#f6f8fb] px-4 text-sm font-medium text-slate-600"
    >
      Loading concept preview…
    </div>
  );
}

/** Catches what a page's own guard can't: an error in the site's outer frame. */
function SiteGuard({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <CrashGuard place={pathname + search} onStartOver={() => navigate(pathname, { replace: true })}>
      {children}
    </CrashGuard>
  );
}

export function App() {
  useEffect(steadyPictures, []);
  return (
    <Suspense fallback={<SiteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<ShimizuLanding />} />
        {SITE_ROUTES.map(({ slug, Site }) => (
          <Route key={slug} path={`/${slug}/*`} element={<SiteGuard><Site /></SiteGuard>} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
