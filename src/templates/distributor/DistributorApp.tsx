import { useEffect, type CSSProperties } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { DistributorLayout } from "./components/DistributorLayout";
import { AccountPage } from "./pages/AccountPage";
import { AdminPreviewPage } from "./pages/AdminPreviewPage";
import { CatalogPage } from "./pages/CatalogPage";
import { ContactPage } from "./pages/ContactPage";
import { HomePage } from "./pages/HomePage";
import { LocationsPage } from "./pages/LocationsPage";
import { SpecialsPage } from "./pages/SpecialsPage";
import { DistributorProvider } from "./state";
import type { CatalogData, DistributorSiteConfig } from "./types";

export function DistributorApp({
  site,
  basePath,
  loadCatalog,
}: {
  site: DistributorSiteConfig;
  basePath: string;
  loadCatalog: () => Promise<CatalogData>;
}) {
  const location = useLocation();
  const isAdminRoute = location.pathname.endsWith("/admin");

  useEffect(() => {
    const suffix = location.pathname.replace(basePath, "").replace(/^\/+/, "");
    const pageTitleMap: Record<string, string> = {
      "": `${site.businessName} · Concept Preview`,
      catalog: `Catalog · ${site.businessName} Concept`,
      contact: `Who to Contact · ${site.businessName} Concept`,
      account: `Open an Account · ${site.businessName} Concept`,
      specials: `Monthly Specials · ${site.businessName} Concept`,
      locations: `Locations & Hours · ${site.businessName} Concept`,
      admin: `Admin Preview · ${site.businessName} Concept`,
    };
    document.title = pageTitleMap[suffix] ?? `${site.businessName} · Concept Preview`;
  }, [basePath, location.pathname, site.businessName]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  const themeVars = {
    "--dist-navy": site.theme.brandNavy,
    "--dist-navy-dark": site.theme.brandNavyDark,
    "--dist-primary": site.theme.brandPrimary,
    "--dist-primary-hover": site.theme.brandPrimaryHover,
    "--dist-accent": site.theme.brandAccent,
    "--dist-page": site.theme.surfacePage,
    "--dist-tint": site.theme.surfaceTint,
    "--dist-card": site.theme.surfaceCard,
    "--dist-ink": site.theme.ink,
    "--dist-muted": site.theme.inkMuted,
    "--dist-border": site.theme.border,
  } as CSSProperties;

  return (
    <div style={themeVars}>
      <DistributorProvider site={site} basePath={basePath} loadCatalog={loadCatalog}>
        <DistributorLayout isAdminRoute={isAdminRoute}>
          <Routes>
            <Route index element={<HomePage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="specials" element={<SpecialsPage />} />
            <Route path="locations" element={<LocationsPage />} />
            <Route path="admin" element={<AdminPreviewPage />} />
            <Route path="*" element={<Navigate to={basePath} replace />} />
          </Routes>
        </DistributorLayout>
      </DistributorProvider>
    </div>
  );
}
