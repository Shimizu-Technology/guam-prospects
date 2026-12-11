#!/usr/bin/env node
/**
 * Captures Playwright screenshots of every route at 390x844 (phone) and
 * 1280x800 (desktop) into git-ignored `shots/`.
 *
 * Usage:
 *   npm run shots                  # starts local vite preview automatically
 *   BASE_URL=http://127.0.0.1:4173 node scripts/shots.mjs
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const OUT_DIR = path.resolve(process.cwd(), "shots");
const PORT = Number(process.env.SHOTS_PORT ?? 4179);
const EXTERNAL_BASE_URL = process.env.BASE_URL;

const ROUTES = [
  { slug: "root", path: "/" },
  { slug: "luen-fung-home", path: "/luen-fung" },
  { slug: "luen-fung-catalog", path: "/luen-fung/catalog" },
  { slug: "luen-fung-contact", path: "/luen-fung/contact" },
  { slug: "luen-fung-specials", path: "/luen-fung/specials" },
  { slug: "luen-fung-locations", path: "/luen-fung/locations" },
  { slug: "luen-fung-account", path: "/luen-fung/account" },
  { slug: "luen-fung-admin", path: "/luen-fung/admin" },
];

const VIEWPORTS = [
  { name: "mobile-390x844", width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: "desktop-1280x800", width: 1280, height: 800, isMobile: false, hasTouch: false },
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
    browser = await chromium.launch({ headless: true });

    const issues = [];

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile,
        hasTouch: vp.hasTouch,
        deviceScaleFactor: vp.isMobile ? 2 : 1,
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
        // Give lazy chunks & catalog JSON a beat to settle
        await page.waitForTimeout(350);

        // Check horizontal overflow at every viewport
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        if (overflow.scrollWidth > overflow.innerWidth) {
          issues.push(
            `Horizontal overflow on ${route.path} (${vp.name}): scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`,
          );
        }

        const outPath = path.join(OUT_DIR, `${route.slug}-${vp.name}.png`);
        await page.screenshot({ path: outPath, fullPage: true });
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
