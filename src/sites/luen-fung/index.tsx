import siteData from "./site.json";
import { DistributorApp } from "../../templates/distributor/DistributorApp";
import type { CatalogData, DistributorSiteConfig } from "../../templates/distributor/types";

const site = siteData as DistributorSiteConfig;

async function loadCatalog(): Promise<CatalogData> {
  const mod = await import("./catalog.json");
  return mod.default as CatalogData;
}

export default function LuenFungSite() {
  return <DistributorApp site={site} basePath="/luen-fung" loadCatalog={loadCatalog} />;
}
