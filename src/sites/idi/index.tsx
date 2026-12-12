import siteData from "./site.json";
import catalogMeta from "./catalog-meta.json";
import "./theme.css";
import { DistributorApp } from "../../templates/distributor/DistributorApp";
import type { CatalogData, CatalogMeta, DistributorSiteConfig } from "../../templates/distributor/types";

const site = siteData as DistributorSiteConfig;

async function loadCatalog(): Promise<CatalogData> {
  const mod = await import("./catalog.json");
  return mod.default as CatalogData;
}

export default function IdiSite() {
  return (
    <DistributorApp site={site} basePath="/idi" catalogMeta={catalogMeta as CatalogMeta} loadCatalog={loadCatalog} />
  );
}
