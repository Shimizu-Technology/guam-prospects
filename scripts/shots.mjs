#!/usr/bin/env node
/**
 * Captures Playwright screenshots of every route at 390x844 (phone) and
 * 1280x800 (desktop) into git-ignored `shots/`.
 *
 * Usage:
 *   npm run shots                  # starts local vite preview automatically
 *   BASE_URL=http://127.0.0.1:4173 node scripts/shots.mjs
 *   SHOTS_DIR=/some/folder npm run shots   # write somewhere other than shots/
 *   npm run shots -- idi           # only one concept's routes
 *
 * Uses the installed Google Chrome (`channel: "chrome"`) when present, else
 * Playwright's bundled Chromium.
 *
 * Chromium can't capture more than 16,384 device pixels in one go (taller full-page
 * shots wrap back to the top), so long pages are captured in slices and stitched.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const OUT_DIR = path.resolve(process.cwd(), process.env.SHOTS_DIR ?? "shots");
const PORT = Number(process.env.SHOTS_PORT ?? 4179);
const EXTERNAL_BASE_URL = process.env.BASE_URL;

const SITE_ROUTES = {
  "luen-fung": ["", "catalog", "contact", "specials", "locations", "account", "admin"],
  idi: ["", "catalog", "updates", "contact", "locations", "account", "admin"],
  ...(process.env.FIVE_STAR_PREVIEW === "1" ? { "triple-j-five-star": ["", "catalog", "contact", "about"] } : {}),
};

const onlySlug = process.argv.slice(2).find((arg) => arg !== "--");
if (onlySlug && !SITE_ROUTES[onlySlug]) {
  console.error(`Unknown site "${onlySlug}". Known: ${Object.keys(SITE_ROUTES).join(", ")}`);
  process.exit(1);
}

const ROUTES = [
  ...(onlySlug ? [] : [{ slug: "root", path: "/" }]),
  ...Object.entries(SITE_ROUTES)
    .filter(([slug]) => !onlySlug || slug === onlySlug)
    .flatMap(([slug, pages]) =>
      pages.map((page) => ({ slug: `${slug}-${page || "home"}`, path: page ? `/${slug}/${page}` : `/${slug}` })),
    ),
];

// Stay under Chromium's 16,384px capture limit with room to spare.
const MAX_CAPTURE_PX = 16000;

async function captureFullPage(page, vp, outPath) {
  const dpr = vp.deviceScaleFactor;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height * dpr <= MAX_CAPTURE_PX) {
    await page.screenshot({ path: outPath, fullPage: true });
    return;
  }
  const sliceHeight = Math.floor(MAX_CAPTURE_PX / dpr / 2);
  const parts = [];
  for (let y = 0; y < height; y += sliceHeight) {
    const clip = { x: 0, y, width: vp.width, height: Math.min(sliceHeight, height - y) };
    parts.push({ input: await page.screenshot({ fullPage: true, clip }), left: 0, top: Math.round(y * dpr) });
  }
  await sharp({
    create: { width: vp.width * dpr, height: Math.round(height * dpr), channels: 4, background: "#ffffff" },
    limitInputPixels: false,
  })
    .composite(parts)
    .png()
    .toFile(outPath);
}

const VIEWPORTS = [
  { name: "mobile-390x844", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop-1280x800", width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let serverProc = null;
  let baseUrl = EXTERNAL_BASE_URL;

  if (!baseUrl) {
    baseUrl = `http://127.0.0.1:${PORT}`;
    serverProc = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORT), "--strictPort"], {
      stdio: "ignore",
    });
    await waitForServer(baseUrl);
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: "chrome" }).catch(() => chromium.launch({ headless: true }));

    const issues = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
        deviceScaleFactor: vp.deviceScaleFactor,
        // Full-page stills show the finished state of scroll-driven motion (the still version is the real page).
        reducedMotion: "reduce",
      });
      const page = await context.newPage();

      const consoleErrors = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      for (const route of ROUTES) {
        const url = `${baseUrl}${route.path}`;
        await page.goto(url, { waitUntil: "networkidle" });
        // Walk down the page so lazy images and the catalog load, then settle at the top.
        await page.evaluate(async () => {
          const step = Math.round(window.innerHeight * 0.8);
          for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 120));
          }
          window.scrollTo(0, document.documentElement.scrollHeight);
          await new Promise((r) => setTimeout(r, 200));
        });
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(350);

        // Check horizontal overflow at every viewport. Compare with the requested width: on a mobile context
        // the browser widens window.innerWidth to fit overflowing content, which would hide the overflow.
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        if (scrollWidth > vp.width) {
          issues.push(`Horizontal overflow on ${route.path} (${vp.name}): scrollWidth=${scrollWidth} > viewport=${vp.width}`);
        }

        const outPath = path.join(OUT_DIR, `${route.slug}-${vp.name}.png`);
        await captureFullPage(page, vp, outPath);
        console.log(`Captured ${path.relative(process.cwd(), outPath)}`);
      }

      if (consoleErrors.length > 0) {
        issues.push(`Console errors (${vp.name}): ${consoleErrors.join(" | ")}`);
      }

      await context.close();
    }

    if (issues.length > 0) {
      console.warn("\nDetected issues during screenshot capture:");
      for (const issue of issues) console.warn(`  - ${issue}`);
      process.exitCode = 1;
    } else {
      console.log(`\nAll ${ROUTES.length * VIEWPORTS.length} screenshots captured cleanly with zero horizontal overflow and zero console errors.`);
    }
  } finally {
    if (browser) await browser.close();
    if (serverProc) {
      serverProc.kill("SIGTERM");
    }
  }
}

main().catch((err) => {
  console.error("Screenshot script failed:", err);
  process.exit(1);
});
