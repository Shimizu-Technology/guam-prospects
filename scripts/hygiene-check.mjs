#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { metaPathFor, summarizeCatalog } from "./catalog-meta.mjs";
import { fontNamesFrom, slugInPath, slugInText } from "./held-names.mjs";

const ROOT = process.cwd();

function getTrackedAndUnstagedFiles() {
  const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
  const untracked = execFileSync(
    "git",
    ["ls-files", "--others", "--exclude-standard", "-z"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  return {
    tracked: new Set(tracked),
    all: [...new Set([...tracked, ...untracked])],
  };
}

const BINARY_SITE_EXTS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico",
  ".bmp",
  ".avif",
  ".tif",
  ".tiff",
  ".pdf",
  ".mp4",
  ".mov",
  ".webm",
]);

// Build patterns without embedding literal secret prefixes verbatim in one token
const SECRET_RULES = [
  {
    name: "Private key block",
    re: new RegExp("-----BEGIN\\s+(?:[A-Z0-9 ]+\\s+)?PRIVATE KEY-----"),
  },
  {
    name: "Stripe live key",
    re: new RegExp("\\b" + "sk" + "_live_[0-9a-zA-Z]{16,}\\b"),
  },
  {
    name: "Stripe test key",
    re: new RegExp("\\b" + "sk" + "_test_[0-9a-zA-Z]{16,}\\b"),
  },
  {
    name: "Stripe restricted key",
    re: new RegExp("\\b" + "rk" + "_(?:live|test)_[0-9a-zA-Z]{16,}\\b"),
  },
  {
    name: "AWS access key ID",
    re: new RegExp("\\b" + "AKIA" + "[0-9A-Z]{16}\\b"),
  },
  {
    name: "GitHub token",
    re: new RegExp("\\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\\b"),
  },
  {
    name: "GitHub fine-grained PAT",
    re: new RegExp("\\b" + "github_pat" + "_[A-Za-z0-9_]{20,}\\b"),
  },
];

const TEXT_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".html",
  ".css",
  ".toml",
  ".yml",
  ".yaml",
  ".txt",
  "",
]);

// The private concept index lives at an unguessable path that must never reach this public repo.
// Built without the literal so this file doesn't match itself.
const INDEX_PATH_RE = new RegExp("studio" + "-[a-z0-9]{12,}", "i");
const localStudio = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, "assets-private/_studio/studio.json"), "utf8"));
  } catch {
    return null;
  }
})();
const localIndexPath = localStudio?.path || null;

const errors = [];
const { tracked, all } = getTrackedAndUnstagedFiles();

for (const rel of all) {
  const base = path.basename(rel);

  // 1. No .env* files tracked or ready to be committed
  if (base === ".env" || base.startsWith(".env.")) {
    errors.push(`Forbidden env file present in git scope: ${rel}`);
  }

  // 2. Nothing under assets-private/ or shots/ may be tracked
  if (tracked.has(rel) && (rel.startsWith("assets-private/") || rel.startsWith("shots/"))) {
    errors.push(`Git-ignored directory contains tracked file: ${rel}`);
  }

  // 3. No private concept index data (studio.json, anything under _studio/) anywhere in git scope
  if (base === "studio.json" || rel.split("/").includes("_studio")) {
    errors.push(`Private concept index data in git scope: ${rel}`);
  }

  // 4. No pictures, videos or PDFs anywhere: this repo is public, and screenshots show the businesses' logos and photos
  if (BINARY_SITE_EXTS.has(path.extname(rel).toLowerCase())) {
    errors.push(`Forbidden binary/media asset: ${rel}`);
  }

  // 5. Scan text files for secret-looking strings and the private index path
  const ext = path.extname(rel).toLowerCase();
  if (!TEXT_EXTS.has(ext) && !base.startsWith("_")) continue;
  const fullPath = path.join(ROOT, rel);
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue;

  let content;
  try {
    content = fs.readFileSync(fullPath, "utf8");
  } catch {
    continue;
  }

  for (const rule of SECRET_RULES) {
    if (rule.re.test(content)) {
      errors.push(`Potential secret (${rule.name}) detected in: ${rel}`);
    }
  }
  if (INDEX_PATH_RE.test(content) || (localIndexPath && content.includes(localIndexPath))) {
    errors.push(`Private concept index path detected in: ${rel}`);
  }
}

// 6. Verify noindex protections are intact
const robotsPath = path.join(ROOT, "public/robots.txt");
if (!fs.existsSync(robotsPath) || !fs.readFileSync(robotsPath, "utf8").includes("Disallow: /")) {
  errors.push("Missing Disallow: / in public/robots.txt");
}

const headersPath = path.join(ROOT, "public/_headers");
if (
  !fs.existsSync(headersPath) ||
  !fs.readFileSync(headersPath, "utf8").includes("X-Robots-Tag: noindex, nofollow")
) {
  errors.push("Missing X-Robots-Tag: noindex, nofollow in public/_headers");
}

const indexPath = path.join(ROOT, "index.html");
if (
  !fs.existsSync(indexPath) ||
  !fs.readFileSync(indexPath, "utf8").includes('name="robots" content="noindex, nofollow"')
) {
  errors.push('Missing <meta name="robots" content="noindex, nofollow" /> in index.html');
}

// 7. The public build (everything in dist/ except the private index's own folder) must not expose
//    the index: no path, no `studio-` string, no status notes, no pipeline names, and no entry
//    hidden with `showcase: false`. Runs whenever a build exists, so `npm run check` covers it.
//    A held concept must leave no trace at all. A released one has its own address, so its slug and
//    name are expected; vite.config.ts keeps it out of the public gallery unless it is listed there.
const distDir = path.join(ROOT, "dist");
if (fs.existsSync(distDir)) {
  const siteFiles = fs.globSync("src/sites/*/site.json", { cwd: ROOT }).map((file) => ({
    slug: path.basename(path.dirname(file)),
    held: JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8")).held === true,
  }));
  const heldSlugs = siteFiles.filter((site) => site.held).map((site) => site.slug);
  const released = new Set(siteFiles.filter((site) => !site.held).map((site) => site.slug));
  const knownNames = [
    ...fontNamesFrom(JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"))),
    ...all.filter((rel) => rel.startsWith("src/sites/") && released.has(rel.split("/")[2])).map((rel) => path.basename(rel, path.extname(rel))),
  ];
  const privateStrings = [];
  if (localStudio) {
    for (const c of localStudio.concepts ?? []) {
      if (typeof c?.statusNote === "string" && c.statusNote.length > 12) privateStrings.push(c.statusNote);
      if (c?.showcase !== true && typeof c?.name === "string" && !released.has(c.slug)) privateStrings.push(c.name);
    }
    for (const e of localStudio.showcaseExternal ?? []) {
      if (e?.showcase !== true && typeof e?.name === "string") privateStrings.push(e.name);
    }
    for (const p of localStudio.pipeline ?? []) if (typeof p?.name === "string") privateStrings.push(p.name);
  }
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const full = path.join(dir, d.name);
      if (d.isDirectory()) return localIndexPath && full === path.join(distDir, localIndexPath) ? [] : walk(full);
      return [full];
    });
  // The private index may name what's private, but it's deployed too, so nothing held.
  const heldNames = (localStudio?.concepts ?? []).filter((c) => heldSlugs.includes(c?.slug) && typeof c.name === "string").map((c) => c.name);
  const indexDir = localIndexPath && path.join(distDir, localIndexPath);
  if (indexDir && fs.existsSync(indexDir)) {
    for (const rel of fs.readdirSync(indexDir, { recursive: true }).map(String)) {
      const text = rel.endsWith(".html") ? fs.readFileSync(path.join(indexDir, rel), "utf8") : "";
      if (heldSlugs.some((slug) => slugInPath(slug, rel, knownNames) || slugInText(slug, text)) || heldNames.some((name) => text.includes(name))) {
        errors.push(`Held concept in the private index: ${rel}`);
      }
    }
  }
  for (const file of walk(distDir)) {
    const rel = path.relative(ROOT, file);
    // Names of files and folders count too: a photo folder, a gallery thumbnail, a generated chunk.
    for (const slug of heldSlugs) if (slugInPath(slug, rel, knownNames)) errors.push(`Held concept's file in the public build: ${rel}`);
    if (INDEX_PATH_RE.test(rel) || (localIndexPath && rel.includes(localIndexPath))) errors.push(`Private index path in a file name: ${rel}`);
    if (rel.startsWith("dist/showcase/") && !/^dist\/showcase\/[a-z0-9-]+-(phone|desktop)-\d+\.webp$/.test(rel)) {
      errors.push(`Unexpected file in the public gallery: ${rel}`);
    }
    // No extension: Netlify's _headers and _redirects.
    if (!["", ".html", ".js", ".css", ".json", ".txt", ".xml", ".svg"].includes(path.extname(file))) continue;
    const content = fs.readFileSync(file, "utf8");
    if (/studio-/i.test(content) || INDEX_PATH_RE.test(content) || (localIndexPath && content.includes(localIndexPath))) {
      errors.push(`Built file exposes the private index (studio- string or path): ${rel}`);
    }
    for (const slug of heldSlugs) {
      if (slugInText(slug, content)) errors.push(`Built file names a held concept (${JSON.stringify(slug)}): ${rel}`);
    }
    for (const str of privateStrings) {
      if (content.includes(str)) errors.push(`Built file contains private index data (${JSON.stringify(str.slice(0, 40))}): ${rel}`);
    }
  }
}

// 8. Catalog summaries shown on pages must match the catalog they summarize
const sitesDir = path.join(ROOT, "src/sites");
for (const slug of fs.existsSync(sitesDir) ? fs.readdirSync(sitesDir) : []) {
  const catalogPath = path.join(sitesDir, slug, "catalog.json");
  if (!fs.existsSync(catalogPath)) continue;
  const expected = JSON.stringify(summarizeCatalog(JSON.parse(fs.readFileSync(catalogPath, "utf8"))));
  const metaPath = metaPathFor(slug);
  const actual = fs.existsSync(metaPath) ? JSON.stringify(JSON.parse(fs.readFileSync(metaPath, "utf8"))) : "";
  if (actual !== expected) {
    errors.push(`src/sites/${slug}/catalog-meta.json is stale; run: node scripts/catalog-meta.mjs ${slug}`);
  }

  // Brand logos link to a catalog search; each search must find that brand's lines.
  const sitePath = path.join(sitesDir, slug, "site.json");
  if (!fs.existsSync(sitePath)) continue;
  const site = JSON.parse(fs.readFileSync(sitePath, "utf8"));
  const items = JSON.parse(fs.readFileSync(catalogPath, "utf8")).items;
  for (const brand of site.brandWall ?? []) {
    if (!brand.query) continue;
    const tokens = brand.query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = items.filter((item) => {
      const hay = `${item.itemNumber} ${item.description} ${item.brand} ${item.packSize} ${item.category}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    }).length;
    if (hits === 0) errors.push(`src/sites/${slug}/site.json brandWall "${brand.name}" query "${brand.query}" finds no catalog lines`);
  }
}

if (errors.length > 0) {
  console.error("Hygiene check FAILED:\n");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Hygiene check passed (${all.length} files inspected).`);
