/**
 * The public concept gallery on `/`.
 *
 * `npm run studio` writes the gallery into git-ignored `assets-private/_studio/showcase.json`
 * and `_studio/showcase/*.webp`. vite.config.ts reads it through `readShowcase()`, which keeps
 * only the public fields, and `assertPublicSafe()` refuses anything that looks like the
 * private index. With no data the gallery is empty and the root page has no gallery section.
 */
import fs from "node:fs";
import path from "node:path";
import { readStudioData, STUDIO_DIR } from "./concept-index.ts";
import { readSites } from "./sites.ts";

export const SHOWCASE_DIR = path.join(STUDIO_DIR, "showcase");

/** Widths `npm run studio` writes for each thumbnail; src/pages/landing asks for the phone ones by name. */
export const SHOWCASE_WIDTHS = { phone: [240, 400], desktop: [480, 800, 1280] } as const;

export interface ShowcaseItem {
  id: string;
  name: string;
  kind: string;
  href: string;
  external: boolean;
  phone: boolean;
  desktop: boolean;
}

const ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const INTERNAL_HREF_RE = /^\/[a-z0-9][a-z0-9-]{0,79}\/$/;
const EXTERNAL_HREF_RE = /^https:\/\/[^\s"<>\\]+$/;

export function showcaseFiles(item: Pick<ShowcaseItem, "id" | "phone" | "desktop">): string[] {
  return (["phone", "desktop"] as const).flatMap((kind) =>
    item[kind] ? SHOWCASE_WIDTHS[kind].map((w) => `${item.id}-${kind}-${w}.webp`) : [],
  );
}

/** Names studio.json marks `showcase: true` today, by link. The generated file can be older than that choice. */
function listedNames(): Map<string, string> {
  const file = path.join(STUDIO_DIR, "studio.json");
  const listed = new Map<string, string>();
  if (!fs.existsSync(file)) return listed;
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const held = new Set(readSites().filter((site) => site.held).map((site) => site.slug));
  for (const c of Array.isArray(raw?.concepts) ? raw.concepts : []) {
    if (c?.showcase === true && !held.has(c.slug)) listed.set(`/${c.slug}/`, String(c.name).trim());
  }
  for (const e of Array.isArray(raw?.showcaseExternal) ? raw.showcaseExternal : []) {
    if (e?.showcase === true) listed.set(e.href, String(e.name).trim());
  }
  return listed;
}

/** The gallery entries, public fields only. A thumbnail counts only when every width exists. */
export function readShowcase(): ShowcaseItem[] {
  const file = path.join(STUDIO_DIR, "showcase.json");
  if (!fs.existsSync(file)) return [];
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const listed = listedNames();
  const items: ShowcaseItem[] = [];
  for (const e of Array.isArray(raw?.items) ? raw.items : []) {
    if (typeof e?.id !== "string" || !ID_RE.test(e.id)) continue;
    if (typeof e.name !== "string" || !e.name.trim() || typeof e.kind !== "string") continue;
    const external = e.external === true;
    if (typeof e.href !== "string" || !(external ? EXTERNAL_HREF_RE : INTERNAL_HREF_RE).test(e.href)) continue;
    if (listed.get(e.href) !== e.name.trim()) {
      throw new Error(`showcase: "${e.id}" is not marked showcase: true in studio.json, or its concept is held. Run \`npm run studio\`.`);
    }
    const has = (kind: "phone" | "desktop") =>
      e[kind] === true &&
      SHOWCASE_WIDTHS[kind].every((w) => fs.existsSync(path.join(SHOWCASE_DIR, `${e.id}-${kind}-${w}.webp`)));
    items.push({
      id: e.id,
      name: e.name.trim(),
      kind: e.kind.trim(),
      href: e.href,
      external,
      phone: has("phone"),
      desktop: has("desktop"),
    });
  }
  return items;
}

/** Throws when serialized gallery data could expose the private index. */
export function assertPublicSafe(serialized: string): void {
  if (/studio-/i.test(serialized)) throw new Error("showcase: gallery data contains `studio-`; refusing to publish it");
  const studio = readStudioData();
  if (studio && serialized.includes(studio.path)) throw new Error("showcase: gallery data contains the private index path");
  if (/"status(Note)?"\s*:/.test(serialized)) throw new Error("showcase: gallery data contains a status field");
}
