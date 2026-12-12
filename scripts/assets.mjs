#!/usr/bin/env node
/**
 * Runs every scripts/fetch-assets-*.mjs script in sorted order so deploys can
 * run a single command: `npm run assets && npm run build`.
 *
 * Extra arguments (such as `--force`) are forwarded to each asset script.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SCRIPTS_DIR = path.resolve(process.cwd(), "scripts");
const extraArgs = process.argv.slice(2);

const scripts = fs
  .readdirSync(SCRIPTS_DIR)
  .filter((name) => /^fetch-assets-.+\.mjs$/.test(name))
  .sort();

if (scripts.length === 0) {
  console.log("No scripts/fetch-assets-*.mjs scripts found.");
  process.exit(0);
}

for (const name of scripts) {
  const fullPath = path.join(SCRIPTS_DIR, name);
  console.log(`\n==> Running ${path.relative(process.cwd(), fullPath)}`);
  execFileSync(process.execPath, [fullPath, ...extraArgs], { stdio: "inherit" });
}

console.log(`\nFetched assets via ${scripts.length} script${scripts.length === 1 ? "" : "s"}.`);
