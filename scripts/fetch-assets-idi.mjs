#!/usr/bin/env node
/**
 * Downloads International Distributors Inc.'s own public images from their Wix
 * media host into git-ignored `assets-private/idi/` and writes optimized AVIF/WebP
 * renditions plus an `images.json` manifest the build reads.
 *
 * IDI publishes one real photograph (four box trucks at the 151 Boman Street
 * warehouse, a Matson reefer at the dock) and two logo files. Every photo on the
 * page is a deliberate crop of that one shot, at a different scale, so no crop
 * repeats. Their file arrives with a dark navy wash baked in; it is lifted here.
 *
 * Nothing this script writes is committed (AGENTS.md: no business photos or
 * logos in git). The concept still builds without these files.
 *
 * Usage:
 *   node scripts/fetch-assets-idi.mjs           # reuse cached downloads
 *   node scripts/fetch-assets-idi.mjs --force   # re-download everything
 */
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import sharp from "sharp";

const HOST = "static.wixstatic.com";
const MEDIA = `https://${HOST}/media`;
const OUT_DIR = path.resolve(process.cwd(), "assets-private/idi");
const RAW_DIR = path.join(OUT_DIR, ".raw");
const FORCE = process.argv.includes("--force");

/** Downloads, one at a time and about a second apart. */
const RAW = {
  fleet: { file: "fleet.jpg", src: "c0a6c4_0f8ec725fead4e23b457ddf7900f3e5e~mv2.jpg" },
  mark: { file: "mark.png", src: "c0a6c4_0b951415c4214baa873c67d99cf85270~mv2.png" },
  lockup: { file: "lockup.png", src: "c0a6c4_d16e1d15bb9542d38130ebc1979ae3e4~mv2.png" },
};

/** The navy wash lift: a cool blue-grey street scene where the white trucks read clearly. */
function lift(image) {
  return image.normalise().modulate({ brightness: 1.5, saturation: 1.1 }).linear([1, 1, 0.85], [0, 0, 0]);
}

/**
 * For detail crops where a white panel fills much of the frame (the truck box, the Matson
 * reefer): each channel's 85th percentile is that white. Map it (and the 1st percentile
 * black) to neutral, which takes the wash off, then tint: warm where the fruit carries
 * the page, a little cool on the dock.
 */
async function balance(buffer, warmth) {
  const { data, info } = await sharp(buffer).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const total = data.length / info.channels;
  const percentile = (hist, p) => {
    for (let acc = 0, v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= total * p) return v;
    }
    return 255;
  };
  // sharp keeps one linear() per pipeline, so the tint is folded into the balance.
  const scale = [];
  const offset = [];
  for (let c = 0; c < 3; c++) {
    const hist = new Uint32Array(256);
    for (let i = c; i < data.length; i += info.channels) hist[data[i]]++;
    const lo = percentile(hist, 0.01);
    const white = percentile(hist, 0.85);
    const a = ((228 - 8) / Math.max(1, white - lo)) * warmth[c];
    scale.push(a);
    offset.push((8 - lo * ((228 - 8) / Math.max(1, white - lo))) * warmth[c]);
  }
  return sharp(buffer).linear(scale, offset).modulate({ saturation: warmth[0] > 1 ? 1.15 : 1.02 }).toBuffer();
}

/**
 * kind "photo": responsive AVIF + WebP at several widths, with a tiny blurred placeholder.
 * kind "logo": WebP (alpha kept).
 * extract: crop rectangle in source pixels (3000×2250 fleet photo), applied after the lift.
 */
const SOURCES = [
  // The full scene: trucks, the "151" warehouse, the Matson box, a band of cloud. Trimmed
  // of most sky and empty asphalt so the trucks read large under the headline.
  {
    name: "hero-desktop",
    kind: "photo",
    raw: "fleet",
    extract: { left: 160, top: 420, width: 2840, height: 1600 },
    widths: [960, 1440, 1920, 2560],
  },
  // Tight on the lead truck's box: the produce collage, the ID mark, "Locally Owned".
  {
    name: "hero-phone",
    kind: "photo",
    raw: "fleet",
    balance: "warm",
    extract: { left: 1400, top: 1140, width: 780, height: 760 },
    widths: [480, 780],
    // The phone LCP: a little lower than the default AVIF quality, still crisp on the fruit.
    quality: 44,
  },
  // The Guam flag sticker, "Locally Owned", the peppers, and USDOT 2349307 down the box edge.
  {
    name: "locally-owned",
    kind: "photo",
    raw: "fleet",
    balance: "warm",
    extract: { left: 1885, top: 1215, width: 285, height: 510 },
    widths: [300],
  },
  // The warehouse corner with "151" painted under the roofline, clouds behind. The phone's
  // story crop, full width: the phone hero already carries the flag and the fruit.
  {
    name: "warehouse-151",
    kind: "photo",
    raw: "fleet",
    extract: { left: 520, top: 700, width: 800, height: 500 },
    widths: [480, 800],
  },
  // The Matson reefer at the dock, the whole word in frame. The plain lift keeps the dock
  // in shadow; the white balance would posterize it.
  {
    name: "sea-lane",
    kind: "photo",
    raw: "fleet",
    denoise: true,
    extract: { left: 2138, top: 1296, width: 800, height: 450 },
    widths: [480, 800],
  },
  // The cab: windshield, the door logo, "GU000027" and the NQR badge. Shown framed, never
  // wider than its own pixels.
  {
    name: "cab",
    kind: "photo",
    raw: "fleet",
    balance: "cool",
    extract: { left: 660, top: 1380, width: 680, height: 620 },
    widths: [480, 680],
  },
  // White "ID" mark plus "INTERNATIONAL DISTRIBUTORS", for dark grounds.
  { name: "lockup", kind: "logo", raw: "lockup", widths: [240, 480, 960] },
  // Black "ID" mark with the speed stripes, for light grounds.
  { name: "mark", kind: "logo", raw: "mark", widths: [96, 192] },
];

function download(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const { hostname } = new URL(url);
    if (hostname !== HOST) {
      reject(new Error(`Refusing to fetch outside ${HOST}: ${url}`));
      return;
    }
    const req = https.get(url, { headers: { "User-Agent": "Shimizu-Guam-Prospects-Assets/1.0" } }, (res) => {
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
    });
    req.setTimeout(30000, () => req.destroy(new Error(`Timed out fetching ${url}`)));
    req.on("error", reject);
  });
}

const rawCache = new Map();
let lastFetch = 0;

async function getRaw(key) {
  if (rawCache.has(key)) return rawCache.get(key);
  const entry = RAW[key];
  const rawPath = path.join(RAW_DIR, entry.file);
  let buf;
  if (!FORCE && fs.existsSync(rawPath)) {
    buf = fs.readFileSync(rawPath);
  } else {
    // Be polite to their host: at most one request a second.
    const wait = 1000 - (Date.now() - lastFetch);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastFetch = Date.now();
    buf = await download(`${MEDIA}/${entry.src}`);
    fs.writeFileSync(rawPath, buf);
  }
  rawCache.set(key, buf);
  return buf;
}

async function processEntry(entry) {
  const raw = await getRaw(entry.raw);
  let prepared;
  if (entry.kind === "logo") {
    prepared = await sharp(raw).trim({ threshold: 6 }).toBuffer({ resolveWithObject: true });
  } else {
    let img = sharp(raw).rotate();
    if (entry.extract) img = sharp(await img.extract(entry.extract).toBuffer());
    const tint = entry.balance === "warm" ? [1.03, 1, 0.95] : entry.balance === "cool" ? [0.96, 1, 1.05] : null;
    let buf = tint ? await balance(await img.toBuffer(), tint) : await lift(img).toBuffer();
    // A 3px median takes the phone-camera speckle off flat panels without softening type.
    if (entry.denoise) buf = await sharp(buf).median(3).toBuffer();
    prepared = await sharp(buf).toBuffer({ resolveWithObject: true });
  }
  const { width: srcW, height: srcH } = prepared.info;

  const widths = [...new Set(entry.widths.map((w) => Math.min(w, srcW)))].sort((a, b) => a - b);
  const formats = entry.kind === "photo" ? ["avif", "webp"] : ["webp"];

  for (const w of widths) {
    for (const fmt of formats) {
      let pipeline = sharp(prepared.data).resize({ width: w, withoutEnlargement: true });
      pipeline =
        fmt === "avif"
          ? pipeline.avif({ quality: entry.quality ?? 52, effort: 6 })
          : pipeline.webp({ quality: entry.kind === "photo" ? 74 : 90, alphaQuality: 100 });
      await pipeline.toFile(path.join(OUT_DIR, `${entry.name}-${w}.${fmt}`));
    }
  }

  const record = { kind: entry.kind, width: srcW, height: srcH, widths, formats };
  if (entry.kind === "photo") {
    const tiny = await sharp(prepared.data).resize({ width: 24 }).blur(1.2).webp({ quality: 40 }).toBuffer();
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
