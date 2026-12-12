#!/usr/bin/env node
/**
 * Summarizes a site's catalog.json into catalog-meta.json (item count, per-category
 * counts, distinct brands) so pages can show real numbers without loading the full
 * catalog. The hygiene check fails if the two files drift apart.
 *
 * Usage: node scripts/catalog-meta.mjs <slug>
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function summarizeCatalog(catalog) {
  const byCategory = {};
  const brands = new Set();
  for (const item of catalog.items) {
    byCategory[item.category] = (byCategory[item.category] ?? 0) + 1;
    if (item.brand.trim()) brands.add(item.brand.trim());
  }
  return {
    importedAt: catalog.importedAt,
    total: catalog.items.length,
    byCategory,
    brandCount: brands.size,
  };
}

export function metaPathFor(slug) {
  return path.resolve(process.cwd(), "src/sites", slug, "catalog-meta.json");
}

export function writeCatalogMeta(slug) {
  const catalogPath = path.resolve(process.cwd(), "src/sites", slug, "catalog.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const meta = summarizeCatalog(catalog);
  fs.writeFileSync(metaPathFor(slug), JSON.stringify(meta, null, 2) + "\n", "utf8");
  return meta;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const slug = process.argv[2];
  if (!slug) {
    console.error("Usage: node scripts/catalog-meta.mjs <slug>");
    process.exit(1);
  }
  const meta = writeCatalogMeta(slug);
  console.log(`Wrote catalog-meta.json for ${slug}: ${meta.total} items`);
}
