#!/usr/bin/env node
/**
 * Builds labeled side-by-side design review boards for one concept:
 *   - shots/board-<slug>-phone.jpg   (concept Home + main list page at 390x844
 *                                     beside Shimizu's 4 reference homes, top 2 screens)
 *   - shots/board-<slug>-desktop.jpg (concept Home + main list page at 1280x800)
 *
 * Usage:
 *   npm run design:board -- luen-fung
 *   BASE_URL=http://127.0.0.1:4173 npm run design:board -- luen-fung
 *   SHOTS_DIR=/tmp/boards npm run design:board -- luen-fung
 *
 * Reuses the sliced full-page capture approach from scripts/shots.mjs so tall
 * pages never hit Chromium's 16,384px capture wrap limit.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, process.env.SHOTS_DIR ?? "shots");
const PORT = Number(process.env.BOARD_PORT ?? 4181);
const EXTERNAL_BASE_URL = process.env.BASE_URL;

// Stay under Chromium's 16,384 device-pixel screenshot limit with room to spare.
const MAX_CAPTURE_PX = 16000;

const PHONE_VP = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const DESKTOP_VP = { width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 };

const REFERENCES = [
  { label: "ambros.", url: "https://ambros.shimizu-technology.com/" },
  { label: "gbc.", url: "https://gbc.shimizu-technology.com/" },
  { label: "current.", url: "https://current.shimizu-technology.com/" },
  { label: "puzzle.", url: "https://puzzle.shimizu-technology.com/" },
];

const BOARD_BG = "#14151A";
const HEADER_HEIGHT = 82;
const LABEL_HEIGHT = 44;
const PADDING = 32;
const GAP = 24;

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function parseSlug() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const slug = args[0]?.trim();
  const sitesDir = path.join(ROOT, "src/sites");
  const available = fs.existsSync(sitesDir)
    ? fs
        .readdirSync(sitesDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];

  if (!slug) {
    console.error("Usage: npm run design:board -- <slug>");
    if (available.length > 0) console.error(`Available sites: ${available.join(", ")}`);
    process.exit(1);
  }

  const siteDir = path.join(sitesDir, slug);
  if (!fs.existsSync(siteDir) || !fs.statSync(siteDir).isDirectory()) {
    console.error(`Unknown site "${slug}". Expected directory: src/sites/${slug}`);
    if (available.length > 0) console.error(`Available sites: ${available.join(", ")}`);
    process.exit(1);
  }

  return { slug, siteDir };
}

function loadSiteRoutes(slug, siteDir) {
  const siteJsonPath = path.join(siteDir, "site.json");
  const site = fs.existsSync(siteJsonPath) ? JSON.parse(fs.readFileSync(siteJsonPath, "utf8")) : {};
  const displayName = site.shortName || site.businessName || slug;

  const routes = [{ path: `/${slug}`, title: `${displayName} · Home`, badge: "CONCEPT" }];

  if (typeof site.listPath === "string" && site.listPath.trim()) {
    const clean = site.listPath.replace(/^\/+/, "");
    routes.push({
      path: `/${slug}/${clean}`,
      title: `${displayName} · ${site.listLabel || clean}`,
      badge: "CONCEPT",
    });
  } else if (fs.existsSync(path.join(siteDir, "catalog.json"))) {
    routes.push({ path: `/${slug}/catalog`, title: `${displayName} · Catalog`, badge: "CONCEPT" });
  }

  return { displayName, routes };
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until preview server listens
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function settlePage(page, maxScrollY = Infinity) {
  await page.evaluate(async (limit) => {
    const targetHeight = Math.min(document.documentElement.scrollHeight, limit);
    const step = Math.round(window.innerHeight * 0.8);
    for (let y = 0; y < targetHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, targetHeight);
    await new Promise((r) => setTimeout(r, 200));
  }, maxScrollY);
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
}

/**
 * Captures a full page (or top `maxCssHeight` CSS pixels) as a PNG Buffer,
 * slicing when device-pixel height exceeds Chromium's 16,384px limit.
 */
async function capturePageBuffer(page, vp, maxCssHeight = Infinity) {
  const dpr = vp.deviceScaleFactor;
  const fullHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  const height = Math.max(vp.height, Math.min(fullHeight, maxCssHeight));

  if (height * dpr <= MAX_CAPTURE_PX) {
    if (height < fullHeight) {
      return page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: vp.width, height } });
    }
    return page.screenshot({ fullPage: true });
  }

  const sliceHeight = Math.floor(MAX_CAPTURE_PX / dpr / 2);
  const parts = [];
  for (let y = 0; y < height; y += sliceHeight) {
    const clip = { x: 0, y, width: vp.width, height: Math.min(sliceHeight, height - y) };
    parts.push({
      input: await page.screenshot({ fullPage: true, clip }),
      left: 0,
      top: Math.round(y * dpr),
    });
  }

  return sharp({
    create: {
      width: vp.width * dpr,
      height: Math.round(height * dpr),
      channels: 4,
      background: "#ffffff",
    },
    limitInputPixels: false,
  })
    .composite(parts)
    .png()
    .toBuffer();
}

function headerSvg(width, title, subtitle) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEADER_HEIGHT}">
      <rect width="100%" height="100%" fill="${BOARD_BG}"/>
      <text x="${PADDING}" y="36" fill="#F8FAFC" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="24" font-weight="700">${escapeXml(title)}</text>
      <text x="${PADDING}" y="60" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">${escapeXml(subtitle)}</text>
      <line x1="${PADDING}" y1="${HEADER_HEIGHT - 1}" x2="${width - PADDING}" y2="${HEADER_HEIGHT - 1}" stroke="#2A2D38" stroke-width="1"/>
    </svg>`,
  );
}

function columnLabelSvg(width, title, sublabel, isConcept) {
  const pillFill = isConcept ? "#DC2626" : "#334155";
  const pillText = isConcept ? "CONCEPT" : "REF";
  const pillW = isConcept ? 66 : 36;
  const titleX = pillW + 10;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${LABEL_HEIGHT}">
      <rect width="100%" height="100%" fill="${BOARD_BG}"/>
      <rect x="0" y="9" width="${pillW}" height="20" rx="3" fill="${pillFill}"/>
      <text x="${pillW / 2}" y="23" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" font-weight="700" letter-spacing="0.6">${pillText}</text>
      <text x="${titleX}" y="24" fill="#F8FAFC" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="15" font-weight="600">${escapeXml(title)}</text>
      <text x="${width - 2}" y="23" text-anchor="end" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5">${escapeXml(sublabel)}</text>
    </svg>`,
  );
}

function frameSvg(width, height) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="#2E313D" stroke-width="1"/>
    </svg>`,
  );
}

async function stitchBoard({ title, subtitle, columns, colWidth, outPath }) {
  const prepared = [];
  for (const col of columns) {
    const resized = await sharp(col.buffer, { limitInputPixels: false })
      .resize({ width: colWidth })
      .png()
      .toBuffer({ resolveWithObject: true });
    prepared.push({
      ...col,
      png: resized.data,
      width: resized.info.width,
      height: resized.info.height,
    });
  }

  const maxColHeight = Math.max(...prepared.map((c) => c.height));
  const totalWidth = PADDING * 2 + prepared.length * colWidth + (prepared.length - 1) * GAP;
  const totalHeight = HEADER_HEIGHT + PADDING + LABEL_HEIGHT + maxColHeight + PADDING;

  const composites = [{ input: headerSvg(totalWidth, title, subtitle), left: 0, top: 0 }];

  prepared.forEach((col, i) => {
    const left = PADDING + i * (colWidth + GAP);
    const labelTop = HEADER_HEIGHT + PADDING;
    const imgTop = labelTop + LABEL_HEIGHT;
    composites.push(
      {
        input: columnLabelSvg(colWidth, col.title, col.sublabel, col.badge === "CONCEPT"),
        left,
        top: labelTop,
      },
      {
        input: col.png,
        left,
        top: imgTop,
      },
      {
        input: frameSvg(col.width, col.height),
        left,
        top: imgTop,
      },
    );
  });

  await sharp({
    create: {
      width: totalWidth,
      height: totalHeight,
      channels: 3,
      background: BOARD_BG,
    },
    limitInputPixels: false,
  })
    .composite(composites)
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(outPath);

  return { width: totalWidth, height: totalHeight };
}

async function main() {
  const { slug, siteDir } = parseSlug();
  const { displayName, routes } = loadSiteRoutes(slug, siteDir);

  const privatePreview = process.env.FIVE_STAR_PREVIEW === "1" && !process.env.NETLIFY;
  if (slug === "triple-j-five-star" && !privatePreview && !EXTERNAL_BASE_URL) {
    throw new Error("Use FIVE_STAR_PREVIEW=1 for both the local build and the design board.");
  }
  const index = privatePreview ? "shots/private-preview/index.html" : "dist/index.html";
  if (!EXTERNAL_BASE_URL && !fs.existsSync(path.join(ROOT, index))) {
    throw new Error(`${index} not found. Build the matching preview first.`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  let serverProc = null;
  let baseUrl = EXTERNAL_BASE_URL;

  const stopServer = () => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
  };
  process.on("SIGINT", () => {
    stopServer();
    process.exit(130);
  });
  process.on("SIGTERM", () => {
    stopServer();
    process.exit(143);
  });

  if (!baseUrl) {
    baseUrl = `http://127.0.0.1:${PORT}`;
    const viteBin = path.join(ROOT, "node_modules/vite/bin/vite.js");
    serverProc = spawn(
      process.execPath,
      [viteBin, "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"],
      { stdio: "ignore" },
    );
    await waitForServer(baseUrl);
  }

  let browser;
  try {
    browser = await chromium
      .launch({ headless: true, channel: "chrome" })
      .catch(() => chromium.launch({ headless: true }));

    // --- Phone captures (390x844) ---
    const phoneCtx = await browser.newContext({
      viewport: { width: PHONE_VP.width, height: PHONE_VP.height },
      isMobile: PHONE_VP.isMobile,
      hasTouch: PHONE_VP.hasTouch,
      deviceScaleFactor: PHONE_VP.deviceScaleFactor,
      reducedMotion: "reduce",
    });
    const phonePage = await phoneCtx.newPage();

    const phoneColumns = [];
    for (const route of routes) {
      const url = `${baseUrl}${route.path}`;
      console.log(`Capturing phone ${route.path}…`);
      await phonePage.goto(url, { waitUntil: "networkidle", timeout: 30000 });
      await settlePage(phonePage);
      const buffer = await capturePageBuffer(phonePage, PHONE_VP);
      phoneColumns.push({
        title: route.title,
        sublabel: "full page",
        badge: route.badge,
        buffer,
      });
    }

    // Four reference homes at 390x844 (top 2 screens = 1688 CSS px)
    const refMaxHeight = PHONE_VP.height * 2;
    for (const ref of REFERENCES) {
      console.log(`Capturing reference ${ref.url} (top 2 screens)…`);
      await phonePage.goto(ref.url, { waitUntil: "domcontentloaded", timeout: 30000 });
      await phonePage.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await settlePage(phonePage, refMaxHeight);
      const buffer = await capturePageBuffer(phonePage, PHONE_VP, refMaxHeight);
      phoneColumns.push({
        title: ref.label,
        sublabel: "top 2 screens",
        badge: "REF",
        buffer,
      });
    }
    await phoneCtx.close();

    // --- Desktop captures (1280x800) ---
    const desktopCtx = await browser.newContext({
      viewport: { width: DESKTOP_VP.width, height: DESKTOP_VP.height },
      isMobile: DESKTOP_VP.isMobile,
      hasTouch: DESKTOP_VP.hasTouch,
      deviceScaleFactor: DESKTOP_VP.deviceScaleFactor,
      reducedMotion: "reduce",
    });
    const desktopPage = await desktopCtx.newPage();

    const desktopColumns = [];
    for (const route of routes) {
      const url = `${baseUrl}${route.path}`;
      console.log(`Capturing desktop ${route.path}…`);
      await desktopPage.goto(url, { waitUntil: "networkidle", timeout: 30000 });
      await settlePage(desktopPage);
      const buffer = await capturePageBuffer(desktopPage, DESKTOP_VP);
      desktopColumns.push({
        title: route.title,
        sublabel: "1280×800",
        badge: route.badge,
        buffer,
      });
    }
    await desktopCtx.close();

    // --- Stitch boards ---
    const dateStamp = new Date().toISOString().slice(0, 10);
    const phoneOut = path.join(OUT_DIR, `board-${slug}-phone.jpg`);
    const desktopOut = path.join(OUT_DIR, `board-${slug}-desktop.jpg`);

    const phoneDims = await stitchBoard({
      title: `${displayName} — Phone design board (390×844)`,
      subtitle: `Concept full-page views beside Shimizu references (ambros., gbc., current., puzzle. · top 2 screens) · ${dateStamp}`,
      columns: phoneColumns,
      colWidth: PHONE_VP.width,
      outPath: phoneOut,
    });
    console.log(
      `Wrote ${path.relative(ROOT, phoneOut)} (${phoneDims.width}×${phoneDims.height})`,
    );

    const desktopDims = await stitchBoard({
      title: `${displayName} — Desktop design board (1280×800)`,
      subtitle: `Concept full-page views at desktop viewport · ${dateStamp}`,
      columns: desktopColumns,
      colWidth: DESKTOP_VP.width,
      outPath: desktopOut,
    });
    console.log(
      `Wrote ${path.relative(ROOT, desktopOut)} (${desktopDims.width}×${desktopDims.height})`,
    );
  } finally {
    if (browser) await browser.close();
    stopServer();
  }
}

main().catch((err) => {
  console.error("Design board script failed:", err);
  process.exit(1);
});
