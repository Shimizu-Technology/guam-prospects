import fs from "node:fs";
import path from "node:path";

/**
 * The concepts under src/sites/, read from each site.json.
 *
 * `"held": true` keeps a concept out of every normal build: its code, its photos and its route.
 * A local review build includes held concepts with HELD_PREVIEW=1 and writes to
 * shots/private-preview, so the deploy folder only ever has the released ones. Netlify ignores
 * the switch. New concepts start held and lose the flag when they pass the design gate.
 */
export const SITES_DIR = path.resolve(import.meta.dirname, "../src/sites");
export const includeHeld = process.env.HELD_PREVIEW === "1" && !process.env.NETLIFY;
export const BUILD_DIR = includeHeld ? "shots/private-preview" : "dist";

export interface SiteEntry {
  slug: string;
  held: boolean;
  /** Paths under /<slug>/ to capture and check; "" is the home page. */
  routes: string[];
}

export function readSites(): SiteEntry[] {
  return fs
    .readdirSync(SITES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(SITES_DIR, entry.name, "index.tsx")))
    .map((entry) => {
      const site = JSON.parse(fs.readFileSync(path.join(SITES_DIR, entry.name, "site.json"), "utf8"));
      return { slug: entry.name, held: site.held === true, routes: Array.isArray(site.routes) ? site.routes : [""] };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function isExcluded(slug: string): boolean {
  if (includeHeld) return false;
  const site = readSites().find((entry) => entry.slug === slug.toLowerCase());
  // Staged photos with no matching site never ship either.
  return !site || site.held;
}

export function includedSites(): SiteEntry[] {
  return readSites().filter((site) => includeHeld || !site.held);
}
