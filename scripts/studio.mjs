#!/usr/bin/env node
/**
 * Copies Leon's private concept index data from the vault into git-ignored
 * `assets-private/_studio/`, so the build can emit the private index page.
 *
 * Usage:
 *   npm run studio                           # vault at the default path below
 *   npm run studio -- /path/to/guam-prospects
 *   STUDIO_VAULT=/path/to/guam-prospects npm run studio
 *   npm run studio -- --capture              # also run scripts/shots.mjs (needs a build in dist/)
 *   npm run studio -- --clean                # remove assets-private/_studio/
 *
 * Writes:
 *   assets-private/_studio/studio.json            (copied as is)
 *   assets-private/_studio/t/<slug>-phone.webp    (180x320, top of the home page at 390px)
 *   assets-private/_studio/t/<slug>-desktop.webp  (480x300, top of the home page at 1280px)
 *   assets-private/_studio/showcase.json          (the public gallery on `/`: name, kind and link only)
 *   assets-private/_studio/showcase/<id>-{phone-240,phone-400,desktop-480,desktop-800,desktop-1280}.webp
 *
 * The gallery takes `concepts[]` and `showcaseExternal[]` entries with `showcase: true`.
 * It never carries the private path, statuses or notes; vite.config.ts checks that again.
 *
 * Shots come from `<vault>/<concept.shots>/<slug>-home-{mobile-390x844,desktop-1280x800}.png`,
 * then from the repo's `shots/` (written by `npm run shots`). With neither, the page
 * draws a typographic card instead.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { readSites } from "./sites.ts";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "assets-private/_studio");
const DEFAULT_VAULT = path.join(os.homedir(), "Desktop/ShimizuTechnology/Brain-Dump/work/shimizu-tech/guam-prospects");

const args = process.argv.slice(2).filter((a) => a !== "--");
const flags = new Set(args.filter((a) => a.startsWith("--")));
const vault = path.resolve(args.find((a) => !a.startsWith("--")) ?? process.env.STUDIO_VAULT ?? DEFAULT_VAULT);

if (flags.has("--clean")) {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  console.log("Removed assets-private/_studio/.");
  process.exit(0);
}

const sourceFile = path.join(vault, "studio.json");
if (!fs.existsSync(sourceFile)) {
  console.error(`No studio.json in ${vault}. Pass the vault's guam-prospects folder or set STUDIO_VAULT.`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
if (typeof data.path !== "string" || !/^[a-z0-9-]{20,80}$/.test(data.path)) {
  console.error("studio.json `path` must be 20-80 characters of a-z, 0-9 and dashes.");
  process.exit(1);
}
const concepts = [];
for (const c of Array.isArray(data.concepts) ? data.concepts : []) {
  // Same rule as scripts/concept-index.ts, which drops anything else from the page.
  if (typeof c?.slug === "string" && /^[a-z0-9][a-z0-9-]{0,79}$/.test(c.slug) && typeof c.name === "string") {
    concepts.push(c);
  } else {
    console.warn(`Skipping concept ${JSON.stringify(c?.slug ?? c?.name)}: needs a name and a slug of a-z, 0-9 and dashes.`);
  }
}

const CAPTURE_DIR = path.join(OUT_DIR, ".capture");
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT_DIR, "t"), { recursive: true });
fs.copyFileSync(sourceFile, path.join(OUT_DIR, "studio.json"));

if (flags.has("--capture")) {
  console.log("Capturing shots with scripts/shots.mjs (vite preview of dist/)...");
  try {
    execFileSync(process.execPath, [path.join(ROOT, "scripts/shots.mjs")], {
      stdio: "inherit",
      env: { ...process.env, SHOTS_DIR: CAPTURE_DIR },
    });
  } catch {
    console.warn("shots.mjs reported issues; using whatever it captured.");
  }
}

const SHOTS = {
  phone: { file: "home-mobile-390x844", crop: { width: 780, height: 1387 }, size: { width: 180, height: 320 } },
  desktop: { file: "home-desktop-1280x800", crop: { width: 1280, height: 800 }, size: { width: 480, height: 300 } },
};

function findShot(concept, kind) {
  const name = `${concept.slug}-${SHOTS[kind].file}.png`;
  const dirs = [
    typeof concept.shots === "string" ? path.resolve(vault, concept.shots) : null,
    CAPTURE_DIR,
    path.join(ROOT, "shots"),
  ].filter(Boolean);
  for (const dir of dirs) {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

// A held concept isn't in the public build, so it can't be in the index or the gallery either, whatever studio.json says.
const heldSlugs = new Set(readSites().filter((site) => site.held).map((site) => site.slug));
let written = 0;
for (const concept of concepts) {
  if (heldSlugs.has(concept.slug)) continue;
  for (const kind of ["phone", "desktop"]) {
    const src = findShot(concept, kind);
    if (!src) continue;
    const { crop, size } = SHOTS[kind];
    const image = sharp(src, { limitInputPixels: false });
    const meta = await image.metadata();
    // Top of the page only, scaled to the shot's own width.
    const width = Math.min(meta.width ?? crop.width, crop.width);
    const height = Math.min(meta.height ?? crop.height, Math.round((crop.height * width) / crop.width));
    await image
      .extract({ left: 0, top: 0, width, height })
      .resize(size.width, size.height, { fit: "cover", position: "top" })
      .webp({ quality: 72 })
      .toFile(path.join(OUT_DIR, "t", `${concept.slug}-${kind}.webp`));
    written += 1;
  }
}

// ---------- Public gallery on `/` ----------
// Each size is the top screen of the page: a 390x844 phone or a 1280x800 desktop, at any pixel density.
const GALLERY_SIZES = {
  phone: { ratio: 844 / 390, widths: [240, 400] },
  desktop: { ratio: 800 / 1280, widths: [480, 800, 1280] },
};
const ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

function galleryId(entry) {
  let host = "";
  try {
    host = new URL(entry.href).hostname;
  } catch {
    // Not a URL: fall back to the name.
  }
  const sub = host.endsWith(".shimizu-technology.com") ? host.split(".")[0] : "";
  return (sub || entry.name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const gallery = [];
for (const c of concepts) {
  if (c.showcase !== true || heldSlugs.has(c.slug)) continue;
  gallery.push({
    name: c.name,
    // The lane is a private grouping. Only the one that is also a kind of business may be shown.
    kind: typeof c.kind === "string" ? c.kind : c.lane === "Distributor" ? "Distributor concept" : "Concept",
    href: `/${c.slug}/`,
    id: c.slug,
    phone: findShot(c, "phone"),
    desktop: findShot(c, "desktop"),
  });
}
for (const e of Array.isArray(data.showcaseExternal) ? data.showcaseExternal : []) {
  if (e?.showcase !== true) continue;
  if (typeof e.name !== "string" || typeof e.kind !== "string" || !/^https:\/\/[^\s"<>]+$/.test(e.href ?? "")) {
    console.warn(`Skipping gallery entry ${JSON.stringify(e?.name)}: needs a name, a kind and an https href.`);
    continue;
  }
  const thumb = (kind) => {
    const rel = e.thumbs?.[kind];
    const file = typeof rel === "string" ? path.resolve(vault, rel) : null;
    return file && file.startsWith(vault + path.sep) && fs.existsSync(file) ? file : null;
  };
  gallery.push({ name: e.name, kind: e.kind, href: e.href, id: galleryId(e), external: true, phone: thumb("phone"), desktop: thumb("desktop") });
}

// Distributor work leads, because the businesses this run pitches are distributors. Within that,
// sites already live come before this run's concepts; the rest keep studio.json's order.
const sorted = [...gallery.filter((g) => g.external), ...gallery.filter((g) => !g.external)];
sorted.sort((a, b) => Number(!/distributor/i.test(a.kind)) - Number(!/distributor/i.test(b.kind)));

const GALLERY_DIR = path.join(OUT_DIR, "showcase");
fs.mkdirSync(GALLERY_DIR, { recursive: true });
const used = new Set();
const items = [];
let galleryThumbs = 0;
for (const g of sorted) {
  const base = ID_RE.test(g.id) ? g.id.slice(0, 70) : "concept";
  let id = base;
  for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
  used.add(id);
  const item = { id, name: g.name, kind: g.kind, href: g.href, external: g.external === true, phone: false, desktop: false };
  for (const kind of ["phone", "desktop"]) {
    if (!g[kind]) continue;
    const { ratio, widths } = GALLERY_SIZES[kind];
    const meta = await sharp(g[kind], { limitInputPixels: false }).metadata();
    const width = meta.width ?? 0;
    const height = Math.min(meta.height ?? 0, Math.round(width * ratio));
    if (!width || !height) continue;
    for (const w of widths) {
      await sharp(g[kind], { limitInputPixels: false })
        .extract({ left: 0, top: 0, width, height })
        .resize(w, Math.round(w * ratio), { fit: "cover", position: "top" })
        .webp({ quality: w > 600 ? 66 : 72 })
        .toFile(path.join(GALLERY_DIR, `${id}-${kind}-${w}.webp`));
      galleryThumbs += 1;
    }
    item[kind] = true;
  }
  items.push(item);
}
fs.writeFileSync(path.join(OUT_DIR, "showcase.json"), JSON.stringify({ items }, null, 2) + "\n");

fs.rmSync(CAPTURE_DIR, { recursive: true, force: true });
console.log(
  `Studio data ready: ${concepts.length} concepts, ${(data.pipeline ?? []).length} in the pipeline, ${written} thumbnails.` +
    ` Gallery: ${items.length} entries, ${galleryThumbs} images.` +
    " Run `npm run build` to emit the private index and the gallery.",
);
