import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import type { FrameDefinition } from "./frames";
import { CatalogPage } from "./pages/CatalogPage";
import { DistributorProvider } from "./state";
import type { CatalogData, CatalogMeta, DistributorSiteConfig } from "./types";
import { afterFirstPaint, whenIdle } from "./utils";

// Home and catalog are where visitors land, so they ship in the site chunk. The rest
// load on demand and are warmed once the browser is idle after the first paint.
const loadAccount = () => import("./pages/AccountPage").then((m) => ({ default: m.AccountPage }));
const loadAdmin = () => import("./pages/AdminPreviewPage").then((m) => ({ default: m.AdminPreviewPage }));
const loadContact = () => import("./pages/ContactPage").then((m) => ({ default: m.ContactPage }));
const loadLocations = () => import("./pages/LocationsPage").then((m) => ({ default: m.LocationsPage }));
const loadSpecials = () => import("./pages/SpecialsPage").then((m) => ({ default: m.SpecialsPage }));
const loadUpdates = () => import("./pages/UpdatesPage").then((m) => ({ default: m.UpdatesPage }));
const AccountPage = lazy(loadAccount);
const AdminPreviewPage = lazy(loadAdmin);
const ContactPage = lazy(loadContact);
const LocationsPage = lazy(loadLocations);
const SpecialsPage = lazy(loadSpecials);
const UpdatesPage = lazy(loadUpdates);

function PageFallback() {
  return <div className="min-h-[calc(var(--screen-h)*0.7)]" role="status" aria-label="Loading page" />;
}

export function DistributorApp({
  site,
  frame,
  basePath,
  catalogMeta,
  loadCatalog,
}: {
  site: DistributorSiteConfig;
  /** The site's frame, imported by its entry so its bundle carries only that frame. */
  frame: FrameDefinition;
  basePath: string;
  catalogMeta: CatalogMeta;
  loadCatalog: () => Promise<CatalogData>;
}) {
  const location = useLocation();
  const updatesPath = site.updatesPage?.path;
  const isAdminRoute = location.pathname.endsWith("/admin");
  // A theme can set its secondary text in metric-matched fallbacks until the first screen is
  // painted (`[data-fonts="ready"]`), so those font files don't compete with it for the network.
  const [renderStart] = useState(() => performance.now());
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => afterFirstPaint(() => setFontsReady(true), renderStart), [renderStart]);

  useEffect(() => {
    const suffix = location.pathname.replace(basePath, "").replace(/^\/+/, "");
    const pageTitleMap: Record<string, string> = {
      "": `${site.businessName} · Concept Preview`,
      catalog: `Catalog · ${site.businessName} Concept`,
      contact: `Who to Contact · ${site.businessName} Concept`,
      account: `Open an Account · ${site.businessName} Concept`,
      specials: `Monthly Specials · ${site.businessName} Concept`,
      locations: `Locations & Hours · ${site.businessName} Concept`,
      ...(site.updatesPage ? { [site.updatesPage.path]: `${site.updatesPage.navLabel} · ${site.businessName} Concept` } : {}),
      admin: `Admin Preview · ${site.businessName} Concept`,
    };
    document.title = pageTitleMap[suffix] ?? `${site.businessName} · Concept Preview`;
  }, [basePath, location.pathname, site.businessName, site.updatesPage]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  useEffect(
    () =>
      whenIdle(() => {
        for (const load of [loadContact, loadLocations, loadAccount, updatesPath ? loadUpdates : loadSpecials]) void load();
      }),
    [updatesPath],
  );

  // Match the browser chrome to the concept while it is open.
  useEffect(() => {
    const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
    const previous = metas.map((m) => m.content);
    for (const m of metas) m.content = site.theme.themeColor;
    return () => {
      metas.forEach((m, i) => {
        m.content = previous[i] ?? m.content;
      });
    };
  }, [site.theme.themeColor]);

  if (import.meta.env.DEV && frame.structure !== site.structure) {
    console.warn(`${site.slug}: site.json declares "${site.structure}" but its entry renders the "${frame.structure}" frame`);
  }
  const { Layout, Home } = frame;

  const t = site.theme;
  const themeVars = {
    "--d-paper": t.paper,
    "--d-paper-2": t.paper2,
    "--d-ice": t.ice,
    "--d-ink": t.ink,
    "--d-ink-2": t.inkMuted,
    "--d-brand": t.brand,
    "--d-brand-deep": t.brandDeep,
    "--d-accent": t.accent,
    "--d-accent-ink": t.accentInk,
    "--d-signal": t.signal,
    "--d-kraft": t.kraft,
    "--d-kraft-ink": t.kraftInk,
    "--d-line": t.line,
    "--d-line-strong": t.lineStrong,
  } as CSSProperties;

  return (
    <div
      data-site={site.slug}
      data-structure={site.structure}
      data-fonts={fontsReady ? "ready" : "first-paint"}
      className="site-root"
      style={themeVars}
    >
      <DistributorProvider site={site} basePath={basePath} catalogMeta={catalogMeta} loadCatalog={loadCatalog}>
        <Layout isAdminRoute={isAdminRoute}>
          <Suspense fallback={<PageFallback />}>
            <Routes>
            <Route index element={<Home />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="account" element={<AccountPage />} />
            {updatesPath ? (
              <Route path={updatesPath} element={<UpdatesPage />} />
            ) : (
              <Route path="specials" element={<SpecialsPage />} />
            )}
            <Route path="locations" element={<LocationsPage />} />
            <Route path="admin" element={<AdminPreviewPage />} />
            <Route path="*" element={<Navigate to={basePath} replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </DistributorProvider>
    </div>
  );
}
