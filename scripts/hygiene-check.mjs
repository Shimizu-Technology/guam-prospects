#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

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

  // 3. No binary images or PDFs under src/sites/
  if (rel.startsWith("src/sites/")) {
    const ext = path.extname(rel).toLowerCase();
    if (BINARY_SITE_EXTS.has(ext)) {
      errors.push(`Forbidden binary/media asset under src/sites/: ${rel}`);
    }
  }

  // 4. Scan text files for secret-looking strings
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
}

// 5. Verify noindex protections are intact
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

if (errors.length > 0) {
  console.error("Hygiene check FAILED:\n");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`Hygiene check passed (${all.length} files inspected).`);
