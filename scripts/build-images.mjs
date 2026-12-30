#!/usr/bin/env node
/**
 * Builds a concept's photos and logos from original files into git-ignored
 * assets-private/<slug>/ (AVIF and WebP at each width, plus images.json).
 *
 * src/sites/<slug>/images.config.json names the picks:
 *   { "hero": { "file": "warehouse.jpg", "kind": "photo", "widths": [640, 1080, 1600],
 *               "extract": { "left": 0, "top": 0, "width": 1600, "height": 900 } },
 *     "logo": { "file": "logo.png", "kind": "logo", "widths": [240, 480] } }
 *
 * Originals never go in git. They come from ASSET_SOURCES/<slug>/assets-src/.
 *
 * Usage: ASSET_SOURCES=/path/to/prospects npm run images -- <slug>   (no slug: every site with a config)
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { readSites, SITES_DIR } from "./sites.ts";

const SOURCES = process.env.ASSET_SOURCES;
const only = process.argv[2];

async function build(slug) {
  const configPath = path.join(SITES_DIR, slug, "images.config.json");
  if (!fs.existsSync(configPath)) {
    if (only) throw new Error(`${slug} has no images.config.json`);
    return;
  }
  if (!SOURCES) throw new Error("Set ASSET_SOURCES to the folder that holds <slug>/assets-src/.");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const srcDir = path.join(SOURCES, slug, "assets-src");
  const outDir = path.resolve("assets-private", slug);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const manifest = {};
  for (const [name, entry] of Object.entries(config)) {
    const file = path.resolve(srcDir, entry.file);
    if (!file.startsWith(srcDir + path.sep)) throw new Error(`${slug}/${name}: file must stay inside assets-src`);
    let image = sharp(await sharp(file).rotate().toBuffer());
    if (entry.extract) image = sharp(await image.extract(entry.extract).toBuffer());
    if (entry.kind === "logo") image = sharp(await image.trim({ threshold: 6 }).toBuffer());
    const { data, info } = await image.toBuffer({ resolveWithObject: true });
    const widths = [...new Set(entry.widths.map((w) => Math.min(w, info.width)))].sort((a, b) => a - b);
    const formats = entry.kind === "photo" ? ["avif", "webp"] : ["webp"];
    for (const w of widths) {
      const sized = sharp(data).resize({ width: w });
      if (formats.includes("avif")) await sized.clone().avif({ quality: entry.quality ?? 52, effort: 6 }).toFile(path.join(outDir, `${name}-${w}.avif`));
      await sized.clone().webp({ quality: entry.kind === "photo" ? 74 : 90 }).toFile(path.join(outDir, `${name}-${w}.webp`));
    }
    manifest[name] = { kind: entry.kind, width: info.width, height: info.height, widths, formats };
    // About 300 bytes that travel with the page: its colors and shapes, out of focus, until the picture itself is there.
    if (entry.placeholder) manifest[name].placeholder = `data:image/webp;base64,${(await sharp(data).resize({ width: 40 }).webp({ quality: 45 }).toBuffer()).toString("base64")}`;
  }
  fs.writeFileSync(path.join(outDir, "images.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${slug}: ${Object.keys(manifest).length} images`);
}

for (const slug of only ? [only] : readSites().map((s) => s.slug)) await build(slug);
