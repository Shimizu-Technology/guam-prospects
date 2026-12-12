#!/usr/bin/env node
/**
 * Enforces the mechanical floor of docs/DESIGN-STANDARD.md on every concept
 * under src/sites/<slug>/.
 *
 * Each site must declare:
 *   1. Its own display font in theme.css (not Inter, system-ui, Arial, or Helvetica),
 *      loaded via @font-face or @fontsource.
 *   2. A palette of at least 4 distinct named colors in site.json (`theme` or `palette`).
 *   3. A declared hero image asset key in site.json (`imagery.hero.image` or equivalent).
 *   4. A signature-moment config in site.json (`deliveryRoute` or `signatureMoment`).
 *   5. A site-specific system in site.json (`zones` or `system`).
 *   6. A declared page structure in site.json (`structure`, a name from the structure menu).
 *   Across sites: no two sites share a `structure` or a display font (Kami, Dec 12: same
 *   visuals bar, but no two concepts share a skeleton). A typographic masthead
 *   (`imagery.hero.kind: "typographic"` plus a `reason`) stands in for a hero image when the
 *   business publishes no usable photos.
 *
 * Usage:
 *   npm run design:check
 *   npm run design:check -- --self-test
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = process.cwd();
const SITES_DIR = path.join(ROOT, "src/sites");

const FORBIDDEN_DISPLAY_FONTS = new Set([
  "inter",
  "inter var",
  "inter variable",
  "system-ui",
  "-apple-system",
  "blinkmacsystemfont",
  "arial",
  "arial narrow",
  "arial black",
  "helvetica",
  "helvetica neue",
  "segoe ui",
  "roboto",
  "sans-serif",
  "serif",
  "monospace",
  "ui-sans-serif",
  "ui-serif",
  "ui-monospace",
  "inherit",
  "initial",
  "unset",
]);

// Concepts built before the structure rule (Dec 12) share the house skeleton. Remove a slug when it's reworked.
const LEGACY_SHARED_STRUCTURE = { structure: "top-bar-stack", slugs: new Set(["idi"]) };

const CSS_COLOR_RE =
  /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix)\([^)]+\))$/i;

function stripCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function normalizeFontName(raw) {
  return raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function extractDeclaredFontFaces(css) {
  const faces = new Set();
  const blockRe = /@font-face\s*\{([\s\S]*?)\}/gi;
  let match;
  while ((match = blockRe.exec(css)) !== null) {
    const famMatch = /font-family\s*:\s*([^;]+);/i.exec(match[1]);
    if (famMatch) {
      faces.add(normalizeFontName(famMatch[1]));
    }
  }
  return faces;
}

function hasFontsourceImport(text) {
  return /@fontsource(?:-variable)?\//.test(text);
}

function isPlainObject(val) {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

/**
 * Inspect one site directory and return a list of failure strings.
 * Exported logic is also exercised by --self-test.
 */
export function checkSiteDir(siteDir, slug = path.basename(siteDir)) {
  const failures = [];
  const label = `src/sites/${slug}`;

  // --- 1. Display font (theme.css) ---
  const themeCssPath = path.join(siteDir, "theme.css");
  if (!fs.existsSync(themeCssPath)) {
    failures.push(`${label}: missing theme.css (must declare a self-hosted display font)`);
  } else {
    const rawCss = fs.readFileSync(themeCssPath, "utf8");
    const css = stripCssComments(rawCss);
    const displayDeclMatch = /--(?:[a-z0-9-]+-)?font-display\s*:\s*([^;]+);/i.exec(css);

    if (!displayDeclMatch) {
      failures.push(
        `${label}/theme.css: missing display font variable (e.g. --d-font-display: "<Display Face>", ...)`,
      );
    } else {
      const stack = displayDeclMatch[1].trim();
      const firstToken = (stack.split(",")[0] ?? "").trim().replace(/^["']|["']$/g, "");
      const primary = normalizeFontName(firstToken);

      if (!primary) {
        failures.push(`${label}/theme.css: empty display font value`);
      } else if (FORBIDDEN_DISPLAY_FONTS.has(primary)) {
        failures.push(
          `${label}/theme.css: display font "${firstToken}" is a forbidden default (do not use Inter, system-ui, Arial, or Helvetica as the display family)`,
        );
      } else {
        const declaredFaces = extractDeclaredFontFaces(css);
        const indexPath = path.join(siteDir, "index.tsx");
        const indexSrc = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : "";
        const loadedSelfHosted =
          declaredFaces.has(primary) || hasFontsourceImport(css) || hasFontsourceImport(indexSrc);
        if (!loadedSelfHosted) {
          failures.push(
            `${label}/theme.css: display font "${firstToken}" is not self-hosted (declare a matching @font-face or import from @fontsource)`,
          );
        }
      }
    }
  }

  // --- Read site.json ---
  const siteJsonPath = path.join(siteDir, "site.json");
  if (!fs.existsSync(siteJsonPath)) {
    failures.push(`${label}: missing site.json`);
    return failures;
  }

  let site;
  try {
    site = JSON.parse(fs.readFileSync(siteJsonPath, "utf8"));
  } catch (err) {
    failures.push(`${label}/site.json: invalid JSON (${err.message})`);
    return failures;
  }

  if (!isPlainObject(site)) {
    failures.push(`${label}/site.json: root must be a JSON object`);
    return failures;
  }

  // --- 2. Palette of at least 4 named colors ---
  const paletteObj = isPlainObject(site.theme)
    ? site.theme
    : isPlainObject(site.palette)
      ? site.palette
      : null;

  if (!paletteObj) {
    failures.push(
      `${label}/site.json: missing palette (add a "theme" or "palette" object with at least 4 named colors)`,
    );
  } else {
    const validEntries = Object.entries(paletteObj).filter(
      ([key, val]) => isNonEmptyString(key) && isNonEmptyString(val) && CSS_COLOR_RE.test(val.trim()),
    );
    const distinctColors = new Set(validEntries.map(([, val]) => val.trim().toLowerCase()));
    if (validEntries.length < 4 || distinctColors.size < 4) {
      failures.push(
        `${label}/site.json: palette needs at least 4 distinct named colors (found ${validEntries.length} valid entries, ${distinctColors.size} distinct colors)`,
      );
    }
  }

  // --- 3. Declared hero image (asset key) ---
  const heroConfig = site.imagery?.hero ?? site.heroImage;
  const typographicHero = isPlainObject(heroConfig) && heroConfig.kind === "typographic";
  let heroKey = "";
  let heroAltOk = true;
  if (typographicHero) {
    if (!isNonEmptyString(heroConfig.reason)) {
      failures.push(
        `${label}/site.json: a typographic hero needs imagery.hero.reason (why there is no photo, e.g. "no own photos published")`,
      );
    }
  } else if (isNonEmptyString(heroConfig)) {
    heroKey = heroConfig.trim();
  } else if (isPlainObject(heroConfig)) {
    heroKey = isNonEmptyString(heroConfig.image)
      ? heroConfig.image.trim()
      : isNonEmptyString(heroConfig.assetKey)
        ? heroConfig.assetKey.trim()
        : "";
    if (!isNonEmptyString(heroConfig.alt)) heroAltOk = false;
  }

  if (typographicHero) {
    // A typographic masthead replaces the image; nothing more to check here.
  } else if (!heroKey) {
    failures.push(
      `${label}/site.json: missing declared hero image asset key (set imagery.hero.image to a local asset key from assets-private/${slug}/)`,
    );
  } else if (/^https?:\/\//i.test(heroKey)) {
    failures.push(
      `${label}/site.json: imagery.hero.image must be a local private asset key, not a remote URL ("${heroKey}")`,
    );
  } else if (!heroAltOk) {
    failures.push(`${label}/site.json: imagery.hero.alt must be a non-empty description`);
  }

  // --- 4. Signature-moment config ---
  const route = site.deliveryRoute;
  const sig = site.signatureMoment;
  const hasValidRoute =
    isPlainObject(route) &&
    isNonEmptyString(route.heading) &&
    Array.isArray(route.stops) &&
    route.stops.length > 0;
  const hasValidSignature =
    isPlainObject(sig) &&
    Object.values(sig).some((v) => isNonEmptyString(v) || (Array.isArray(v) && v.length > 0));

  if (!hasValidRoute && !hasValidSignature) {
    failures.push(
      `${label}/site.json: missing signature-moment config (declare "deliveryRoute" with heading & stops, or "signatureMoment")`,
    );
  }

  // --- 5. Site-specific system (zones or equivalent) ---
  const hasValidZones =
    Array.isArray(site.zones) &&
    site.zones.length >= 2 &&
    site.zones.every((z) => isPlainObject(z) && (isNonEmptyString(z.label) || isNonEmptyString(z.category) || isNonEmptyString(z.code)));
  const hasValidSystem =
    (Array.isArray(site.system) && site.system.length >= 2) ||
    (isPlainObject(site.system) &&
      Object.values(site.system).some((v) => isNonEmptyString(v) || (Array.isArray(v) && v.length > 0)));

  if (!hasValidZones && !hasValidSystem) {
    failures.push(
      `${label}/site.json: missing site-specific system (declare "zones" with at least 2 entries, or "system")`,
    );
  }

  // --- 6. Declared page structure ---
  if (!isNonEmptyString(site.structure)) {
    failures.push(
      `${label}/site.json: missing "structure" (name the navigation and page architecture, e.g. "cut-sheet-rail"; see docs/DESIGN-STANDARD.md line 11)`,
    );
  }

  return failures;
}

function readSiteSignature(siteDir, slug) {
  let structure = "";
  let displayFont = "";
  try {
    const site = JSON.parse(fs.readFileSync(path.join(siteDir, "site.json"), "utf8"));
    if (isNonEmptyString(site.structure)) structure = site.structure.trim().toLowerCase();
  } catch {
    // checkSiteDir already reports a missing or broken site.json.
  }
  const themePath = path.join(siteDir, "theme.css");
  if (fs.existsSync(themePath)) {
    const css = stripCssComments(fs.readFileSync(themePath, "utf8"));
    const match = /--(?:[a-z0-9-]+-)?font-display\s*:\s*([^;]+);/i.exec(css);
    if (match) displayFont = normalizeFontName(match[1].split(",")[0] ?? "");
  }
  return { slug, structure, displayFont };
}

/** No two sites may share a page structure or a display font (legacy pair excepted for structure). */
export function checkAcrossSites(signatures) {
  const failures = [];
  const byStructure = new Map();
  const byFont = new Map();
  for (const sig of signatures) {
    if (sig.structure) byStructure.set(sig.structure, [...(byStructure.get(sig.structure) ?? []), sig.slug]);
    if (sig.displayFont) byFont.set(sig.displayFont, [...(byFont.get(sig.displayFont) ?? []), sig.slug]);
  }
  for (const [structure, slugs] of byStructure) {
    if (slugs.length < 2) continue;
    const legacy =
      structure === LEGACY_SHARED_STRUCTURE.structure && slugs.every((s) => LEGACY_SHARED_STRUCTURE.slugs.has(s));
    if (!legacy) {
      failures.push(`structure "${structure}" is used by ${slugs.join(", ")}: each concept needs its own skeleton`);
    }
  }
  for (const [font, slugs] of byFont) {
    if (slugs.length > 1) failures.push(`display font "${font}" is used by ${slugs.join(", ")}: each concept needs its own`);
  }
  return failures;
}

function runSelfTest() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "design-check-selftest-"));
  const testErrors = [];

  try {
    // 1. Bare site must fail all 5 rules
    const bareDir = path.join(tmpRoot, "bare-saas");
    fs.mkdirSync(bareDir);
    fs.writeFileSync(
      path.join(bareDir, "theme.css"),
      `[data-site="bare-saas"] {\n  --d-font-display: "Inter", system-ui, sans-serif;\n}\n`,
    );
    fs.writeFileSync(
      path.join(bareDir, "site.json"),
      JSON.stringify({ slug: "bare-saas", businessName: "Generic Co" }, null, 2),
    );
    const bareFailures = checkSiteDir(bareDir, "bare-saas");
    const expectedChecks = [
      { name: "display font", re: /forbidden default/i },
      { name: "palette", re: /palette/i },
      { name: "hero image", re: /hero image/i },
      { name: "signature moment", re: /signature-moment/i },
      { name: "site-specific system", re: /site-specific system/i },
      { name: "structure", re: /missing "structure"/i },
    ];
    for (const check of expectedChecks) {
      if (!bareFailures.some((f) => check.re.test(f))) {
        testErrors.push(`bare-saas should have failed ${check.name} check, got: ${bareFailures.join(" | ")}`);
      }
    }

    // 2. Each banned display font must fail
    for (const banned of ["Inter", "system-ui", "Arial", "Helvetica"]) {
      const fontDir = path.join(tmpRoot, `banned-${banned.toLowerCase()}`);
      fs.mkdirSync(fontDir);
      fs.writeFileSync(
        path.join(fontDir, "theme.css"),
        `[data-site="x"] { --d-font-display: "${banned}", sans-serif; }\n`,
      );
      fs.writeFileSync(
        path.join(fontDir, "site.json"),
        JSON.stringify({
          theme: { a: "#111111", b: "#222222", c: "#333333", d: "#444444" },
          imagery: { hero: { image: "front", alt: "Storefront" } },
          signatureMoment: { heading: "Our craft" },
          system: { name: "Menu grades", tiers: ["A", "B"] },
        }),
      );
      const failures = checkSiteDir(fontDir, `banned-${banned.toLowerCase()}`);
      if (!failures.some((f) => /forbidden default/i.test(f))) {
        testErrors.push(`display font "${banned}" should have failed, got: ${failures.join(" | ")}`);
      }
    }

    // 3. Under-4-color palette must fail
    const shortPaletteDir = path.join(tmpRoot, "short-palette");
    fs.mkdirSync(shortPaletteDir);
    fs.writeFileSync(
      path.join(shortPaletteDir, "theme.css"),
      `@font-face { font-family: "Fraunces"; src: url("x.woff2"); }\n[data-site="x"] { --d-font-display: "Fraunces", serif; }\n`,
    );
    fs.writeFileSync(
      path.join(shortPaletteDir, "site.json"),
      JSON.stringify({
        theme: { paper: "#ffffff", ink: "#111111", brand: "#123456" },
        imagery: { hero: { image: "front", alt: "Storefront" } },
        signatureMoment: { heading: "Our craft" },
        system: { name: "Menu grades", tiers: ["A", "B"] },
      }),
    );
    const shortPaletteFailures = checkSiteDir(shortPaletteDir, "short-palette");
    if (!shortPaletteFailures.some((f) => /at least 4 distinct named colors/i.test(f))) {
      testErrors.push(`short-palette should have failed palette count check, got: ${shortPaletteFailures.join(" | ")}`);
    }

    // 4. Valid synthetic site must pass
    const validDir = path.join(tmpRoot, "valid-concept");
    fs.mkdirSync(validDir);
    fs.writeFileSync(
      path.join(validDir, "theme.css"),
      `@font-face { font-family: "Fraunces"; src: url("x.woff2"); }\n[data-site="valid-concept"] { --d-font-display: "Fraunces", serif; }\n`,
    );
    fs.writeFileSync(
      path.join(validDir, "site.json"),
      JSON.stringify({
        theme: { paper: "#f5f0e6", ink: "#1a1815", brand: "#24473a", accent: "#c84b28" },
        imagery: { hero: { image: "kitchen", alt: "Open kitchen counter" } },
        signatureMoment: { heading: "Daily roast log", items: ["06:00", "10:00"] },
        system: { name: "Roast index", levels: ["Light", "Medium", "Dark"] },
        structure: "split-screen",
      }),
    );
    const validFailures = checkSiteDir(validDir, "valid-concept");
    if (validFailures.length > 0) {
      testErrors.push(`valid-concept should have passed, got: ${validFailures.join(" | ")}`);
    }

    // 5. Typographic hero passes with a reason and fails without one
    const typeDir = path.join(tmpRoot, "type-hero");
    fs.mkdirSync(typeDir);
    fs.copyFileSync(path.join(validDir, "theme.css"), path.join(typeDir, "theme.css"));
    const typeSite = JSON.parse(fs.readFileSync(path.join(validDir, "site.json"), "utf8"));
    typeSite.imagery = { hero: { kind: "typographic", reason: "No own photos published" } };
    fs.writeFileSync(path.join(typeDir, "site.json"), JSON.stringify(typeSite));
    const typeFailures = checkSiteDir(typeDir, "type-hero");
    if (typeFailures.length > 0) testErrors.push(`typographic hero with a reason should pass, got: ${typeFailures.join(" | ")}`);
    typeSite.imagery = { hero: { kind: "typographic" } };
    fs.writeFileSync(path.join(typeDir, "site.json"), JSON.stringify(typeSite));
    if (!checkSiteDir(typeDir, "type-hero").some((f) => /imagery\.hero\.reason/.test(f))) {
      testErrors.push("typographic hero without a reason should fail");
    }

    // 6. Shared structure or display font fails across sites; the legacy pair may share the house skeleton
    const shared = checkAcrossSites([
      { slug: "a", structure: "side-rail", displayFont: "fraunces" },
      { slug: "b", structure: "side-rail", displayFont: "fraunces" },
    ]);
    if (!shared.some((f) => /structure "side-rail"/.test(f)) || !shared.some((f) => /display font "fraunces"/.test(f))) {
      testErrors.push(`shared structure and font should both fail, got: ${shared.join(" | ")}`);
    }
    const legacy = checkAcrossSites([
      { slug: "luen-fung", structure: "search-dock", displayFont: "big shoulders display" },
      { slug: "idi", structure: "top-bar-stack", displayFont: "archivo" },
    ]);
    if (legacy.length > 0) testErrors.push(`IDI alone on the legacy skeleton should pass, got: ${legacy.join(" | ")}`);
    const relapse = checkAcrossSites([
      { slug: "luen-fung", structure: "top-bar-stack", displayFont: "big shoulders display" },
      { slug: "idi", structure: "top-bar-stack", displayFont: "archivo" },
    ]);
    if (!relapse.some((f) => /top-bar-stack/.test(f))) testErrors.push("a reworked site back on the house skeleton should fail");
    const newcomer = checkAcrossSites([
      { slug: "idi", structure: "top-bar-stack", displayFont: "archivo" },
      { slug: "new-site", structure: "top-bar-stack", displayFont: "young serif" },
    ]);
    if (!newcomer.some((f) => /top-bar-stack/.test(f))) testErrors.push("a new site on the house skeleton should fail");

    if (testErrors.length > 0) {
      console.error("Design check self-test FAILED:\n");
      for (const err of testErrors) console.error(`  - ${err}`);
      process.exit(1);
    }

    console.log("Design check self-test passed:");
    console.log(`  - bare-saas failed all ${bareFailures.length} expected checks:`);
    for (const f of bareFailures) console.log(`      • ${f}`);
    console.log("  - forbidden display fonts (Inter, system-ui, Arial, Helvetica) rejected");
    console.log("  - palette with <4 colors rejected");
    console.log("  - valid concept fixture passed");
    console.log("  - typographic hero needs a reason");
    console.log("  - shared structure or display font across sites rejected (IDI alone excepted on the legacy skeleton)");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

function main() {
  if (process.argv.includes("--self-test")) {
    runSelfTest();
    return;
  }

  if (!fs.existsSync(SITES_DIR)) {
    console.error(`Design check FAILED: ${SITES_DIR} does not exist.`);
    process.exit(1);
  }

  const slugs = fs
    .readdirSync(SITES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (slugs.length === 0) {
    console.log("Design check passed (no sites under src/sites/).");
    return;
  }

  const allFailures = [];
  for (const slug of slugs) {
    allFailures.push(...checkSiteDir(path.join(SITES_DIR, slug), slug));
  }
  allFailures.push(...checkAcrossSites(slugs.map((slug) => readSiteSignature(path.join(SITES_DIR, slug), slug))));

  if (allFailures.length > 0) {
    console.error("Design check FAILED (see docs/DESIGN-STANDARD.md):\n");
    for (const failure of allFailures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  console.log(`Design check passed (${slugs.length} site${slugs.length === 1 ? "" : "s"}: ${slugs.join(", ")}).`);
}

main();
