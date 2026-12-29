/**
 * Renders Leon's private concept index: one self-contained static page.
 *
 * The data, the page's path and the thumbnails come only from git-ignored
 * `assets-private/_studio/` (written by `npm run studio` from the vault). This file
 * holds no data. vite.config.ts calls it at build time and from the dev server.
 */
import fs from "node:fs";
import path from "node:path";
import { renderSVG } from "uqr";
import { includeHeld, readSites } from "./sites.ts";

export const STUDIO_DIR = path.resolve(__dirname, "../assets-private/_studio");
const DEFAULT_ORIGIN = "https://poc.shimizu-technology.com";

export const STUDIO_FONTS: Record<string, string> = {
  "manrope.woff2": "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  "dm-mono-500.woff2": "node_modules/@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2",
};

interface Concept {
  slug: string;
  name: string;
  lane?: string;
  status?: string;
  statusNote?: string;
  href?: string;
}

interface PipelineItem {
  name: string;
  status?: string;
}

export interface StudioData {
  path: string;
  origin?: string;
  concepts: Concept[];
  pipeline: PipelineItem[];
}

/** A path long and random enough to be unguessable, and safe as one URL segment. */
const PATH_RE = /^[a-z0-9-]{20,80}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;

/** Returns the studio data when `assets-private/_studio/studio.json` exists and is valid, else null. */
export function readStudioData(): StudioData | null {
  const file = path.join(STUDIO_DIR, "studio.json");
  if (!fs.existsSync(file)) return null;
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  if (typeof raw?.path !== "string" || !PATH_RE.test(raw.path)) {
    throw new Error("assets-private/_studio/studio.json: `path` must be 20-80 characters of a-z, 0-9 and dashes");
  }
  // The index is deployed with the site, so a held concept can't be in it either.
  const held = new Set(includeHeld ? [] : readSites().filter((site) => site.held).map((site) => site.slug));
  const concepts: Concept[] = (Array.isArray(raw.concepts) ? raw.concepts : []).filter(
    (c: Concept) => typeof c?.slug === "string" && SLUG_RE.test(c.slug) && typeof c.name === "string" && !held.has(c.slug),
  );
  const pipeline: PipelineItem[] = (Array.isArray(raw.pipeline) ? raw.pipeline : []).filter(
    (p: PipelineItem) => typeof p?.name === "string",
  );
  return { path: raw.path, origin: typeof raw.origin === "string" ? raw.origin : undefined, concepts, pipeline };
}

const STATUS_RANK: Record<string, number> = { ready: 0, poc: 1 };
const STATUS_LABEL: Record<string, string> = { ready: "Ready", poc: "POC" };

function statusKey(status: string | undefined): string {
  return (status ?? "").trim().toLowerCase();
}

function statusLabel(status: string | undefined): string {
  const key = statusKey(status);
  if (!key) return "No status";
  const words = key.replace(/[-_]+/g, " ");
  return STATUS_LABEL[key] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

function statusClass(status: string | undefined): string {
  const key = statusKey(status);
  return key === "ready" || key === "poc" ? `s s-${key}` : "s";
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only same-site paths and https links become anchors. */
function safeHref(href: string | undefined, origin: string): { href: string; url: string } | null {
  if (!href) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return { href, url: origin + href };
  if (/^https:\/\//.test(href)) return { href, url: href };
  return null;
}

function initials(name: string): string {
  const words = name.replace(/\(.*?\)/g, " ").split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w));
  return (words.length > 1 ? words[0]!.charAt(0) + words[1]!.charAt(0) : (words[0] ?? "?").slice(0, 2)).toUpperCase();
}

export function thumbFiles(slug: string): { phone?: string; desktop?: string } {
  const has = (kind: string) => fs.existsSync(path.join(STUDIO_DIR, "t", `${slug}-${kind}.webp`));
  return { phone: has("phone") ? `${slug}-phone.webp` : undefined, desktop: has("desktop") ? `${slug}-desktop.webp` : undefined };
}

function thumb(base: string, file: string | undefined, kind: "phone" | "desktop", name: string, eager: boolean): string {
  if (file) {
    const [w, h] = kind === "phone" ? [180, 320] : [480, 300];
    return `<img class="${kind}" src="${base}t/${file}" width="${w}" height="${h}" alt="${esc(name)}, ${kind} screenshot"${eager ? "" : ' loading="lazy"'} decoding="async">`;
  }
  return kind === "phone"
    ? `<div class="${kind} card" aria-hidden="true"><b>${esc(initials(name))}</b><i>No shot</i></div>`
    : `<div class="${kind} card" aria-hidden="true"><b>${esc(name)}</b><i>No shot yet</i></div>`;
}

function qr(url: string): string {
  return renderSVG(url, { border: 2, pixelSize: 4, blackColor: "#101b29", whiteColor: "#ffffff" })
    .replace(/<svg /, '<svg role="img" aria-label="QR code" shape-rendering="crispEdges" ');
}

const CSS = `
@font-face{font-family:Manrope;font-weight:200 800;font-display:swap;src:url(__BASE__f/manrope.woff2) format("woff2")}
@font-face{font-family:"DM Mono";font-weight:500;font-display:swap;src:url(__BASE__f/dm-mono-500.woff2) format("woff2")}
:root{--navy:#101b29;--ink:#142331;--mint:#a4e7df;--teal:#285b65;--paper:#f5f8f7;--line:#d7e2e1;--muted:#465665;--g:16px;color-scheme:light}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 Manrope,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.w{max-width:960px;margin:0 auto;padding:0 max(var(--g),env(safe-area-inset-right)) 0 max(var(--g),env(safe-area-inset-left))}
.m{font-family:"DM Mono",ui-monospace,monospace;font-weight:500;font-size:11px;letter-spacing:.09em;text-transform:uppercase}
header{background:var(--navy);color:#fff;padding:calc(env(safe-area-inset-top) + 20px) 0 22px}
header .m{color:var(--mint)}
h1{margin:6px 0 4px;font-size:30px;font-weight:800;letter-spacing:-.05em;line-height:1}
header p{margin:0;color:#c3d3db}
a{color:inherit}
ol,ul{list-style:none;margin:0;padding:0}
.c{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;padding:20px 0 22px;border-bottom:1px solid var(--line)}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.s{display:inline-block;padding:3px 7px 2px;border:1px solid var(--muted);border-radius:3px;color:var(--muted)}
.s-ready{background:var(--mint);border-color:var(--mint);color:var(--navy)}
.s-poc{background:#f6dfa9;border-color:#f6dfa9;color:#4f3300}
.lane{color:var(--muted)}
h2{margin:0;font-size:21px;font-weight:800;letter-spacing:-.035em;line-height:1.15;overflow-wrap:anywhere}
.note{margin:0;color:var(--muted);font-size:14px;overflow-wrap:anywhere}
.media{display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px}
.phone,.desktop{display:block;border:1px solid var(--line);border-radius:6px;background:#fff;object-fit:cover;object-position:top}
.phone{width:72px;aspect-ratio:9/16;height:auto}
.desktop{flex:1 1 0;min-width:96px;max-width:240px;aspect-ratio:16/10;height:auto}
.card{display:flex;flex-direction:column;justify-content:space-between;padding:8px;background:var(--navy);border-color:var(--navy);color:#fff;overflow:hidden}
.card b{font-size:15px;font-weight:800;letter-spacing:-.03em;line-height:1.1;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.phone.card b{font-size:22px}
.card i{font:500 9px/1.2 "DM Mono",monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--mint);font-style:normal}
details{flex:none}
summary{display:grid;justify-items:center;gap:2px;width:72px;padding:4px;border:1px solid var(--line);border-radius:6px;background:#fff;cursor:pointer;list-style:none;color:var(--muted)}
summary::-webkit-details-marker{display:none}
summary svg{display:block;width:62px;height:62px}
details[open]{flex-basis:100%;order:3}
details[open] summary{width:100%;padding:16px 16px 12px;border-color:var(--ink)}
details[open] summary svg{width:min(280px,100%);height:auto}
.url{display:none;max-width:100%;text-transform:none;letter-spacing:0;font-size:12px;overflow-wrap:anywhere;text-align:center}
details[open] .url{display:block}
details[open] .tap{display:none}
.sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.open{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:6px;background:var(--navy);color:#fff;font-weight:700;text-decoration:none;font-size:15px}
.open:active{transform:scale(.98)}
.open[aria-disabled]{background:none;border:1px dashed var(--muted);color:var(--muted)}
section{padding:26px 0 calc(env(safe-area-inset-bottom) + 40px)}
section h3{margin:0 0 6px;color:var(--teal)}
.p{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 12px;padding:11px 0;border-bottom:1px solid var(--line)}
.p b{font-weight:600;overflow-wrap:anywhere;min-width:0}
.p .m{color:var(--muted)}
.empty{padding:28px 0;color:var(--muted)}
footer{padding-top:18px;color:var(--muted);font-size:13px}
:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
@media (min-width:760px){
:root{--g:32px}
h1{font-size:40px}
.c{grid-template-columns:minmax(0,1fr) 400px;grid-template-areas:"top media" "name media" "note media" "act media";align-content:start;column-gap:40px;row-gap:8px}
.top{grid-area:top}.c h2{grid-area:name}.note{grid-area:note}.media{grid-area:media}.open{grid-area:act;justify-self:start;padding:0 22px;margin-top:6px}
.phone{width:84px}.desktop{flex:none;width:208px;max-width:none}
}
@media (prefers-reduced-motion:reduce){.open:active{transform:none}}
`;

/** The whole page as one HTML string. `base` is the page's absolute path, ending in `/`. */
export function renderStudioIndex(data: StudioData, base: string, builtAt = new Date()): string {
  const origin = (data.origin ?? DEFAULT_ORIGIN).replace(/\/+$/, "");
  const concepts = [...data.concepts].sort(
    (a, b) =>
      (STATUS_RANK[statusKey(a.status)] ?? 2) - (STATUS_RANK[statusKey(b.status)] ?? 2) || a.name.localeCompare(b.name),
  );

  const items = concepts
    .map((c, i) => {
      const link = safeHref(c.href, origin);
      const shots = thumbFiles(c.slug);
      const eager = i < 2;
      return `<li class="c">
<div class="top"><span class="m ${statusClass(c.status)}">${esc(statusLabel(c.status))}</span>${c.lane ? `<span class="m lane">${esc(c.lane)}</span>` : ""}</div>
<h2>${esc(c.name)}</h2>
${c.statusNote ? `<p class="note">${esc(c.statusNote)}</p>` : ""}
<div class="media">${
        // With no shots at all, one small card is enough; a second would only repeat the name.
        shots.phone || shots.desktop
          ? thumb(base, shots.phone, "phone", c.name, eager) + thumb(base, shots.desktop, "desktop", c.name, eager)
          : thumb(base, undefined, "phone", c.name, eager)
      }${
        link
          ? `<details><summary aria-label="QR code for ${esc(c.name)}">${qr(link.url)}<span class="m tap">QR</span><span class="m url">${esc(link.url)}</span></summary></details>`
          : ""
      }</div>
${link ? `<a class="open" href="${esc(link.href)}" target="_blank" rel="noopener">Open concept <span aria-hidden="true">↗</span><span class="sr">, opens in a new tab</span></a>` : `<span class="open" aria-disabled="true">No link yet</span>`}
</li>`;
    })
    .join("\n");

  const pipeline = data.pipeline
    .map((p) => `<li class="p"><b>${esc(p.name)}</b><span class="m">${esc(statusLabel(p.status))}</span></li>`)
    .join("\n");

  const date = builtAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Pacific/Guam" });
  const readyCount = concepts.filter((c) => statusKey(c.status) === "ready").length;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#101b29">
<title>Concepts · Shimizu Technology</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23101b29'/%3E%3Cpath d='M6 13c3-4 7-4 10 0s7 4 10 0M6 20c3-4 7-4 10 0s7 4 10 0' stroke='%23a4e7df' stroke-width='2.2' fill='none' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="preload" href="${base}f/manrope.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS.replace(/__BASE__/g, base).replace(/\n/g, "")}</style>
</head>
<body>
<header><div class="w"><span class="m">Shimizu Technology · Private</span><h1>Concepts</h1><p>${concepts.length} concept${concepts.length === 1 ? "" : "s"}, ${readyCount} ready · ${data.pipeline.length} in the pipeline · built ${esc(date)}</p></div></header>
<main class="w">
${concepts.length > 0 ? `<ol>\n${items}\n</ol>` : `<p class="empty">No concepts yet.</p>`}
<section aria-labelledby="pl"><h3 class="m" id="pl">Pipeline</h3>
${data.pipeline.length > 0 ? `<ul>\n${pipeline}\n</ul>` : `<p class="empty">Nothing in the pipeline.</p>`}
<footer>Private. Nothing on the site links here, and search engines are told not to index it.</footer>
</section>
</main>
</body>
</html>
`;
}
