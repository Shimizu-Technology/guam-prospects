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

let written = 0;
for (const concept of concepts) {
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

fs.rmSync(CAPTURE_DIR, { recursive: true, force: true });
console.log(
  `Studio data ready: ${concepts.length} concepts, ${(data.pipeline ?? []).length} in the pipeline, ${written} thumbnails.` +
    " Run `npm run build` to emit the private index.",
);
