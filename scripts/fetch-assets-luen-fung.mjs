#!/usr/bin/env node
/**
 * Downloads Luen Fung Enterprises' public photos and logos from
 * www.luenfungent.com into git-ignored `assets-private/luen-fung/` and writes
 * optimized AVIF/WebP renditions plus an `images.json` manifest the build reads.
 *
 * Nothing this script writes is committed (AGENTS.md: no business photos or
 * logos in git). The concept still builds without these files.
 *
 * Note: www.luenfungent.com's TLS certificate expired 2025-10-08, so TLS
 * verification is disabled ONLY for this single host via a scoped https.Agent.
 *
 * Usage:
 *   node scripts/fetch-assets-luen-fung.mjs           # reuse cached downloads
 *   node scripts/fetch-assets-luen-fung.mjs --force   # re-download everything
 */
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import sharp from "sharp";

const HOST = "www.luenfungent.com";
const UPLOADS = `https://${HOST}/wp-content/uploads`;
const OUT_DIR = path.resolve(process.cwd(), "assets-private/luen-fung");
const RAW_DIR = path.join(OUT_DIR, ".raw");
const FORCE = process.argv.includes("--force");

/**
 * kind "photo": responsive AVIF + WebP at several widths, with a tiny blurred placeholder.
 * kind "logo": WebP (alpha kept) at one or two widths.
 * extract (optional): crop rectangle in source pixels, applied before resizing.
 * quality (optional): AVIF quality, default 52. The phone hero sits under a dark scrim and is the
 * phone LCP image, so it trades a little detail for about half the bytes.
 *
 * Every photo gets the same grade (see `grade`), so a 2021 camera shoot and a 2023 phone
 * shot read as one set on kraft paper.
 */
const SOURCES = [
  // The warehouse aisle: the home page's full-bleed counter photo, with a tall crop down the aisle for phones.
  { name: "aisle", kind: "photo", src: "2021/12/DSC05174.jpg", widths: [828, 1280, 1620] },
  {
    name: "aisle-tall",
    kind: "photo",
    src: "2021/12/DSC05174.jpg",
    extract: { left: 470, top: 0, width: 760, height: 1080 },
    widths: [480, 760],
    quality: 38,
  },
  // Box truck whose side reads "Call for FREE delivery 646-7072".
  { name: "fleet", kind: "photo", src: "2021/12/DSC05279.jpg", widths: [480, 828, 1280, 1620] },
  // The corporate office sign on the blue warehouse wall, cropped to the sign and windows.
  {
    name: "office-sign",
    kind: "photo",
    src: "2021/12/DSC05271.jpg",
    extract: { left: 470, top: 175, width: 1010, height: 505 },
    widths: [480, 828, 1010],
  },
  // 2023, the only high-resolution file: pallets with their own handwritten labels. A wide crop on
  // the labelled stacks for the catalog header (desktop only).
  {
    name: "warehouse-2023",
    kind: "photo",
    src: "2023/12/lfe-warehouse-scaled.jpeg",
    extract: { left: 0, top: 120, width: 1500, height: 800 },
    widths: [480, 960],
  },
  // Stacks of Libby's Vienna sausage cases.
  { name: "cases-vienna", kind: "photo", src: "2021/12/DSC05294.jpg", widths: [480, 828, 1280] },
  // Staff in front of the LF logo wall.
  { name: "team-office", kind: "photo", src: "2021/12/DSC05187.jpg", widths: [480, 828, 1280] },
  // The whole staff outside the Tamuning building, cropped to the people row.
  {
    name: "team-all",
    kind: "photo",
    src: "2021/12/DSC05097.jpg",
    extract: { left: 0, top: 380, width: 1620, height: 560 },
    widths: [480, 828, 1280, 1620],
  },
  // Zone details for the counter index: a refrigerated aisle, rice sacks, foodservice foil.
  { name: "zone-frz", kind: "photo", src: "2021/12/DSC05208.jpg", extract: { left: 0, top: 160, width: 720, height: 720 }, widths: [160, 320] },
  { name: "zone-dry", kind: "photo", src: "2021/12/DSC05286.jpg", extract: { left: 640, top: 120, width: 820, height: 820 }, widths: [160, 320] },
  { name: "zone-nf", kind: "photo", src: "2021/12/DSC05249.jpg", extract: { left: 520, top: 180, width: 820, height: 820 }, widths: [160, 320] },
  { name: "wordmark", kind: "logo", src: "2021/10/fullLogo.png", widths: [480, 960] },
  { name: "mark", kind: "logo", src: "2021/10/LF.png", widths: [96, 192] },
  {
    name: "badge-50th",
    kind: "logo",
    src: "elementor/thumbs/50th-image-2-e1641606524646-pioudjcb0nfd10n6zcyy741g0w4t6jotetc7y5yatc.png",
    widths: [200],
  },
  { name: "brand-blue-bunny", kind: "logo", src: "2021/11/Blue-Bunny.png", widths: [320] },
  { name: "brand-conagra", kind: "logo", src: "2021/11/Conagra-Brands.png", widths: [297] },
  { name: "brand-mccormick", kind: "logo", src: "2021/11/mccormick.png", widths: [262] },
  { name: "brand-hunts", kind: "logo", src: "2021/12/Client-logo-hunts.png", widths: [290] },
  { name: "brand-ajinomoto", kind: "logo", src: "2021/11/img_logo_ajinomoto.png", widths: [320] },
  { name: "brand-chef-boyardee", kind: "logo", src: "2021/12/Chef-Boyardee-Logo.png", widths: [320] },
  { name: "brand-libbys", kind: "logo", src: "2021/12/1200px-Libbys_logo.svg.png", widths: [320] },
  { name: "brand-peter-pan", kind: "logo", src: "2021/12/Peter_Pan_peanut_butter_logo.png", widths: [320] },
  { name: "brand-red-gold", kind: "logo", src: "2021/11/redgold-site-logo.png", widths: [320] },
  { name: "brand-s-and-w", kind: "logo", src: "2021/11/sw.png", widths: [320] },
  { name: "brand-golden-phoenix", kind: "logo", src: "2021/11/Golden-Phoenix.png", widths: [320] },
  { name: "brand-costa-pasta", kind: "logo", src: "2021/12/Costa-Past-Logo.png", widths: [320] },
  { name: "brand-malee", kind: "logo", src: "2021/11/download.png", widths: [320] },
  { name: "brand-nathans", kind: "logo", src: "2021/12/logo.png", widths: [320] },
  { name: "brand-ufc", kind: "logo", src: "2021/11/Logo-UFC.jpg", widths: [250] },
  { name: "brand-taste-nirvana", kind: "logo", src: "2021/11/Taste-Nirvana-Logo-for-mobile.png", widths: [320] },
  { name: "brand-ardent-mills", kind: "logo", src: "2021/11/1519911257768-1.png", widths: [200] },
  { name: "brand-adm", kind: "logo", src: "2021/12/Archer_Daniels_Midland-Logo.png", widths: [320] },
];

const agent = new https.Agent({ rejectUnauthorized: false });

function download(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const { hostname } = new URL(url);
    if (hostname !== HOST) {
      reject(new Error(`Refusing to fetch outside ${HOST}: ${url}`));
      return;
    }
    const req = https.get(
      url,
      { agent, headers: { "User-Agent": "Shimizu-Guam-Prospects-Assets/1.0" } },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          resolve(download(new URL(res.headers.location, url).toString(), redirectsLeft - 1));
          return;
        }
        if (status !== 200) {
          res.resume();
          reject(new Error(`HTTP ${status} for ${url}`));
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      },
    );
    req.setTimeout(30000, () => req.destroy(new Error(`Timed out fetching ${url}`)));
    req.on("error", reject);
  });
}

async function getRaw(entry) {
  const rawPath = path.join(RAW_DIR, `${entry.name}${path.extname(entry.src)}`);
  if (!FORCE && fs.existsSync(rawPath)) return fs.readFileSync(rawPath);
  const buf = await download(`${UPLOADS}/${entry.src}`);
  fs.writeFileSync(rawPath, buf);
  return buf;
}

/** One grade for every photo: a touch less saturation (the pink building), warmed toward kraft. */
function grade(pipeline) {
  return pipeline.modulate({ saturation: 0.86 }).linear([1.03, 1.0, 0.94], [3, 1, -2]).gamma(1.06);
}

async function processEntry(entry) {
  const raw = await getRaw(entry);
  // Logos: drop flat padding so marks sit on the same baseline in a row.
  let base = entry.kind === "logo" ? sharp(raw).trim({ threshold: 6 }) : sharp(raw).rotate();
  if (entry.extract) base = sharp(await base.toBuffer()).extract(entry.extract);
  if (entry.kind === "photo") base = grade(sharp(await base.toBuffer()));
  const trimmed = await base.toBuffer({ resolveWithObject: true });
  const { width: srcW, height: srcH } = trimmed.info;

  const widths = [...new Set(entry.widths.map((w) => Math.min(w, srcW)))].sort((a, b) => a - b);
  const formats = entry.kind === "photo" ? ["avif", "webp"] : ["webp"];

  for (const w of widths) {
    for (const fmt of formats) {
      let pipeline = sharp(trimmed.data).resize({ width: w, withoutEnlargement: true });
      pipeline =
        fmt === "avif"
          ? pipeline.avif({ quality: entry.quality ?? 52, effort: 6 })
          : pipeline.webp({ quality: entry.kind === "photo" ? 74 : 88, alphaQuality: 100 });
      await pipeline.toFile(path.join(OUT_DIR, `${entry.name}-${w}.${fmt}`));
    }
  }

  const record = { kind: entry.kind, width: srcW, height: srcH, widths, formats };
  if (entry.kind === "photo") {
    const tiny = await sharp(trimmed.data).resize({ width: 24 }).blur(1.2).webp({ quality: 40 }).toBuffer();
    record.placeholder = `data:image/webp;base64,${tiny.toString("base64")}`;
  }
  return record;
}

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  // Clear old renditions (keep the raw cache) so removed sizes don't linger.
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (/\.(avif|webp|json)$/.test(f)) fs.rmSync(path.join(OUT_DIR, f));
  }

  const manifest = {};
  for (const entry of SOURCES) {
    try {
      manifest[entry.name] = await processEntry(entry);
      console.log(`ok  ${entry.name} (${manifest[entry.name].widths.join(", ")})`);
    } catch (err) {
      console.warn(`skip ${entry.name}: ${err.message}`);
    }
  }

  fs.writeFileSync(path.join(OUT_DIR, "images.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`\nWrote ${Object.keys(manifest).length} images to ${path.relative(process.cwd(), OUT_DIR)}/`);
}

main().catch((err) => {
  console.error("Asset fetch failed:", err);
  process.exit(1);
});
