import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { cardFiles } from "./cards.ts";
import type { ShowcaseItem } from "./showcase.ts";

/**
 * What a phone shows when someone texts the front page's link: the headline over two rows of the
 * page's own drawings on the wave. Drawn at build time, so no picture is kept in the repo and a
 * held site can't be in it.
 */
const ROOT = path.resolve(import.meta.dirname, "..");
const ORIGIN = "https://poc.shimizu-technology.com";
const TITLE = "Every one of these is a website · Shimizu Technology";
const ABOUT = "Built in Guam by Shimizu Technology. Unless it’s labeled, a site here is our own concept, not the business’s official one.";
const SIZE = { width: 1200, height: 630 };
const TOP = 230;
const PER_ROW = 5;

/** Drawings that read at the size of a thumb, with no other company's packs in them. */
const SHOWN = [
  "american-bakery", "archway", "quality-distributors", "foremost", "evertrade",
  "crown-bakery", "triple-j-five-star", "spe", "ecolab-guam", "pacific-produce", "mbi", "pdc-wholesale", "pacific-grocers",
];

interface Drawing {
  svg: Buffer;
  ratio: number;
  sky: string;
  sea: string;
  sink: number;
}

function drawings(items: ShowcaseItem[]): Drawing[] {
  return SHOWN.flatMap((slug) => {
    const item = items.find((one) => !one.external && one.href.replaceAll("/", "") === slug);
    if (!item) return [];
    const { json, svg } = cardFiles(item);
    if (!fs.existsSync(path.join(ROOT, svg))) return [];
    const { sky, sea, sink } = JSON.parse(fs.readFileSync(path.join(ROOT, json), "utf8")) as Drawing;
    const art = fs.readFileSync(path.join(ROOT, svg));
    const box = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(art.toString())!;
    return [{ svg: art, ratio: Number(box[1]) / Number(box[2]), sky, sea, sink }];
  });
}

export async function sharePicture(items: ShowcaseItem[]): Promise<Buffer | null> {
  const all = drawings(items).slice(0, PER_ROW * 2);
  if (all.length < 3) return null;
  const rows = all.length > PER_ROW ? [all.slice(0, Math.ceil(all.length / 2)), all.slice(Math.ceil(all.length / 2))] : [all];
  const tall = (SIZE.height - TOP) / rows.length;
  const line = tall * 0.84;
  const wave = (x: number, row: number) => line + Math.sin(x / 105 + row * 2.2) * 9 + Math.sin(x / 62 - row) * 3;

  let back = "";
  let front = "";
  const art: OverlayOptions[] = [];
  for (const [r, row] of rows.entries()) {
    const top = TOP + r * tall;
    const height = tall * 0.74;
    // Every piece gets its drawing plus an even share of what's left.
    const widths = row.map((one) => height * Math.min(one.ratio, 1.75));
    const spare = (SIZE.width - widths.reduce((a, b) => a + b, 0)) / row.length;
    let x = 0;
    for (const [i, one] of row.entries()) {
      const width = widths[i]! + spare;
      back += `<path fill="${one.sky}" d="M${x} ${top}h${width + 1}v${tall}H${x}z"/>`;
      let shore = "";
      for (let at = x; ; at = Math.min(x + width, at + 10)) {
        shore += `${shore ? "L" : "M"}${at.toFixed(1)} ${(top + wave(at, r)).toFixed(1)}`;
        if (at >= x + width) break;
      }
      front += `<path fill="${one.sea}" d="${shore}V${top + tall}H${x}z"/><path fill="none" stroke="#fff" stroke-width="3.5" d="${shore}"/>`;
      const mid = x + width / 2;
      const tilt = (Math.atan2(wave(mid + 40, r) - wave(mid - 40, r), 80) * 180) / Math.PI;
      const fits = Math.min(height, (width - 14) / one.ratio);
      const picture = await sharp(one.svg, { density: 200 })
        .resize({ height: Math.round(fits) })
        .rotate(tilt * 0.8, { background: "#0000" })
        .png()
        .toBuffer({ resolveWithObject: true });
      art.push({
        input: picture.data,
        left: Math.round(mid - picture.info.width / 2),
        top: Math.round(top + wave(mid, r) + one.sink * fits - (picture.info.height + fits) / 2),
      });
      x += width;
    }
  }
  const layer = (inside: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.width}" height="${SIZE.height}">${inside}</svg>`);
  const words = fs.readFileSync(path.join(ROOT, "src/pages/landing/share-words.svg"));
  return sharp({ create: { ...SIZE, channels: 3, background: "#f6f8f8" } })
    .composite([{ input: layer(back) }, ...art, { input: layer(front) }, { input: words, top: 0, left: 0 }])
    .jpeg({ quality: 86, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

export const shareName = (picture: Buffer) => `share-${createHash("sha256").update(picture).digest("hex").slice(0, 10)}.jpg`;

/** The built index.html with the front page's own title and description in place of the ones every concept starts from. */
export function frontPage(html: string, picture: string | null): string {
  const metas: [string, string][] = [
    ["og:type", "website"], ["og:site_name", "Shimizu Technology"], ["og:title", "Every one of these is a website"],
    ["og:description", ABOUT], ["og:url", `${ORIGIN}/`],
  ];
  if (picture) {
    metas.push(
      ["og:image", `${ORIGIN}/${picture}`], ["og:image:type", "image/jpeg"], ["og:image:width", String(SIZE.width)], ["og:image:height", String(SIZE.height)],
      ["og:image:alt", "“Every one of these is a website.” Drawings of a loaf of bread, a ship, a cow and more, floating on one wave."],
    );
  }
  const put = (from: RegExp, to: string) => {
    if (!from.test(html)) throw new Error(`share: ${from} isn't in index.html`);
    html = html.replace(from, () => to);
  };
  put(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${ABOUT}" />`);
  put(
    /<title>[^<]*<\/title>/,
    [`<title>${TITLE}</title>`, ...metas.map(([name, content]) => `<meta property="${name}" content="${content}" />`), `<meta name="twitter:card" content="${picture ? "summary_large_image" : "summary"}" />`].join("\n    "),
  );
  return html;
}
