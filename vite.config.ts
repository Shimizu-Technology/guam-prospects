import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import type { OutputBundle } from "rollup";
import { readStudioData, renderStudioIndex, STUDIO_DIR, STUDIO_FONTS } from "./scripts/concept-index.ts";
import { cardModule, cardWordsModule } from "./scripts/cards.ts";
import { assertPublicSafe, readShowcase, SHOWCASE_DIR, showcaseFiles } from "./scripts/showcase.ts";
import { frontPage, shareName, sharePicture } from "./scripts/share.ts";
import { BUILD_DIR, includedSites, isExcluded, includeHeld, readSites } from "./scripts/sites.ts";

const PRIVATE_ASSETS_DIR = path.resolve(__dirname, "assets-private");
const VIRTUAL_ID = "virtual:private-assets";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_ID;

interface PrivateRecord {
  widths: number[];
  formats: string[];
  v?: string;
}

/**
 * Each picture's record from `images.json`, with `v`: a short fingerprint of its files. It goes in
 * the address, so a phone keeps the picture for good and still gets a new one when it changes.
 */
function readPrivateImages(): Record<string, Record<string, PrivateRecord>> {
  const images: Record<string, Record<string, PrivateRecord>> = {};
  for (const slug of Object.keys(scanPrivateAssets())) {
    const manifestPath = path.join(PRIVATE_ASSETS_DIR, slug, "images.json");
    if (!fs.existsSync(manifestPath)) continue;
    try {
      const records = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Record<string, PrivateRecord>;
      for (const [name, record] of Object.entries(records)) {
        const hash = createHash("sha256");
        for (const fmt of record.formats ?? []) {
          for (const w of record.widths ?? []) {
            const file = path.join(PRIVATE_ASSETS_DIR, slug, `${name}-${w}.${fmt}`);
            if (fs.existsSync(file)) hash.update(fs.readFileSync(file));
          }
        }
        record.v = hash.digest("hex").slice(0, 8);
      }
      images[slug] = records;
    } catch {
      // A broken manifest means "no images": the concept falls back to texture blocks.
    }
  }
  return images;
}

function scanPrivateAssets(): Record<string, string[]> {
  const manifest: Record<string, string[]> = {};
  if (!fs.existsSync(PRIVATE_ASSETS_DIR)) return manifest;

  for (const entry of fs.readdirSync(PRIVATE_ASSETS_DIR, { withFileTypes: true })) {
    // `_studio/` holds the private index data; only studioIndexPlugin reads it, and it never ships as-is.
    if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name.startsWith("_")) continue;
    if (isExcluded(entry.name)) continue;
    const slugDir = path.join(PRIVATE_ASSETS_DIR, entry.name);
    const files = fs
      .readdirSync(slugDir, { withFileTypes: true })
      .filter((f) => f.isFile() && !f.name.startsWith("."))
      .map((f) => f.name);
    if (files.length > 0) {
      manifest[entry.name] = files;
    }
  }
  return manifest;
}

/**
 * Optional deploy-time private assets loader.
 * Copies git-ignored `assets-private/<slug>/*` into `dist/assets-private/<slug>/`
 * when present, and exposes a manifest via `virtual:private-assets` so concepts
 * build cleanly with or without private logos/photos. `images.json` (written by
 * `scripts/fetch-assets-<slug>.mjs`) is exposed as `privateImages` so pages can
 * build responsive <picture> sources.
 */
function privateAssetsPlugin(): Plugin {
  return {
    name: "private-assets-plugin",
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        return `export const privateImages = ${JSON.stringify(readPrivateImages())};`;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use("/assets-private", (req, res, next) => {
        if (!req.url) return next();
        const safeRel = path.normalize(decodeURIComponent(req.url.split("?")[0] ?? "")).replace(/^(\.\.(\/|\\|$))+/, "");
        const filePath = path.join(PRIVATE_ASSETS_DIR, safeRel);
        if (isExcluded(path.relative(PRIVATE_ASSETS_DIR, filePath).split(path.sep)[0] ?? "")) {
          res.statusCode = 404;
          return res.end();
        }
        if (!filePath.startsWith(PRIVATE_ASSETS_DIR) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          return next();
        }
        const ext = path.extname(filePath).toLowerCase();
        const mime: Record<string, string> = {
          ".png": "image/png",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".webp": "image/webp",
          ".avif": "image/avif",
          ".svg": "image/svg+xml",
        };
        res.setHeader("Content-Type", mime[ext] ?? "application/octet-stream");
        fs.createReadStream(filePath).pipe(res);
      });
    },
    writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.resolve(__dirname, "dist");
      if (!fs.existsSync(PRIVATE_ASSETS_DIR)) return;
      const manifest = scanPrivateAssets();
      for (const [slug, files] of Object.entries(manifest)) {
        const destDir = path.join(outDir, "assets-private", slug);
        fs.mkdirSync(destDir, { recursive: true });
        for (const file of files) {
          if (file === "images.json") continue;
          fs.copyFileSync(path.join(PRIVATE_ASSETS_DIR, slug, file), path.join(destDir, file));
        }
      }
    },
  };
}

/** `virtual:sites`: one lazy route per included concept, so adding a site never edits shared files. */
const SITES_ID = "virtual:sites";

function sitesPlugin(): Plugin {
  return {
    name: "sites-plugin",
    resolveId(id) {
      return id === SITES_ID ? "\0" + SITES_ID : null;
    },
    load(id) {
      if (id !== "\0" + SITES_ID) return null;
      const entries = includedSites().map(
        ({ slug }) => `{ slug: ${JSON.stringify(slug)}, load: () => import(${JSON.stringify(`/src/sites/${slug}/index.tsx`)}) }`,
      );
      return `export const sites = [${entries.join(", ")}];`;
    },
  };
}

interface HeroPreload {
  srcset: string;
  type: string;
  /** Set when the hero has a separate phone crop, or shows only at some widths: each preload only matches its own screens. */
  media?: string;
  /** Rendered size for `imagesizes` (default 100vw). */
  sizes?: string;
}

interface SitePreload {
  js: string[];
  css: string[];
  /** Web fonts the first screen sets text in (`preloadFonts` in site.json), so text paints without waiting on CSS. */
  fonts?: string[];
  hero?: HeroPreload;
  heroMobile?: HeroPreload;
  /** `loadBackground` in site.json: painted at once, so a slow line shows the site's color instead of white. */
  bg?: string;
}

/**
 * Each concept is a lazy route, so without help the browser only discovers its code,
 * styles and hero photo after the main bundle runs. This emits a tiny inline script
 * that, for the concept in the URL, preloads those in parallel with the main bundle.
 * The hero photo comes from the site's own `imagery.hero` and private image manifest.
 */
function sitePreloadPlugin(): Plugin {
  function collect(bundle: OutputBundle, base: string): Record<string, SitePreload> {
    const sites: Record<string, SitePreload> = {};
    const images = readPrivateImages();
    for (const chunk of Object.values(bundle)) {
      if (chunk.type !== "chunk" || !chunk.isDynamicEntry) continue;
      // The site entry can share its chunk with modules its lazy pages import, so match on
      // the chunk's modules rather than its facade.
      const siteEntry = chunk.moduleIds.find((id) => /src[\\/]sites[\\/][^\\/]+[\\/]index\.tsx$/.test(id));
      const match = siteEntry ? /src[\\/]sites[\\/]([^\\/]+)[\\/]index\.tsx$/.exec(siteEntry) : null;
      if (!match) continue;
      const slug = match[1];
      const css = [...(chunk.viteMetadata?.importedCss ?? [])].map((f) => base + f);
      const entry: SitePreload = { js: [base + chunk.fileName, ...chunk.imports.map((f) => base + f)], css };

      const sitePath = path.resolve(__dirname, "src/sites", slug, "site.json");
      const siteJson = fs.existsSync(sitePath) ? JSON.parse(fs.readFileSync(sitePath, "utf8")) : undefined;
      const hero:
        | { image?: string; mobileImage?: string; media?: string; sizes?: string; mobileSizes?: string; splitAt?: number }
        | undefined = siteJson?.imagery?.hero;
      const fontStems: string[] = Array.isArray(siteJson?.preloadFonts) ? siteJson.preloadFonts : [];
      const fonts = fontStems
        .map((stem) =>
          Object.values(bundle).find(
            (file) => file.type === "asset" && new RegExp(`(^|/)${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-[\\w-]{6,}\\.woff2$`).test(file.fileName),
          ),
        )
        .filter((file): file is NonNullable<typeof file> => Boolean(file))
        .map((file) => base + file.fileName);
      if (fonts.length > 0) entry.fonts = fonts;
      if (/^#[0-9a-f]{6}$/i.test(siteJson?.loadBackground ?? "")) entry.bg = siteJson.loadBackground;
      const preloadFor = (name: string | undefined): HeroPreload | undefined => {
        const record = name ? images[slug]?.[name] : undefined;
        if (!name || !record || record.widths.length === 0) return undefined;
        const fmt = record.formats.includes("avif") ? "avif" : record.formats[0];
        return {
          type: `image/${fmt}`,
          srcset: record.widths
            .map((w) => `/assets-private/${encodeURIComponent(slug)}/${encodeURIComponent(`${name}-${w}.${fmt}`)}?v=${record.v} ${w}w`)
            .join(", "),
        };
      };
      const heroPreload = preloadFor(hero?.image);
      const mobilePreload = preloadFor(hero?.mobileImage);
      if (heroPreload && mobilePreload) {
        // 700 is the Photo component's breakpoint for the phone crop. A site that swaps elsewhere says so
        // with `splitAt`, or screens in between would preload the picture they don't show.
        const splitAt = hero?.splitAt ?? 700;
        entry.hero = { ...heroPreload, media: `(min-width: ${splitAt}px)`, ...(hero?.sizes ? { sizes: hero.sizes } : {}) };
        entry.heroMobile = {
          ...mobilePreload,
          media: `(max-width: ${splitAt - 1}px)`,
          ...(hero?.mobileSizes ? { sizes: hero.mobileSizes } : {}),
        };
      } else if (heroPreload) {
        // A hero shown only at some widths preloads only there.
        entry.hero = { ...heroPreload, ...(hero?.media ? { media: hero.media } : {}), ...(hero?.sizes ? { sizes: hero.sizes } : {}) };
      }
      sites[slug] = entry;
    }
    return sites;
  }

  return {
    name: "site-preload-plugin",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const sites = collect(ctx.bundle, "/");
        if (Object.keys(sites).length === 0) return html;
        const preloads =
          `(function(){var s=${JSON.stringify(sites).replace(/</g, "\\u003c")},p=location.pathname,h=document.head;` +
          `while(p.length>1&&p.charAt(p.length-1)==="/")p=p.slice(0,-1);` +
          `function l(r,u,x){var e=document.createElement("link");e.rel=r;if(u)e.href=u;if(x)for(var k in x)e[k]=x[k];h.appendChild(e)}` +
          `for(var k in s){var b="/"+k;if(p!==b&&p.indexOf(b+"/")!==0)continue;var d=s[k];window.__siteCss=d.css;if(d.bg)document.documentElement.style.backgroundColor=d.bg;` +
          `if(p===b)[d.hero,d.heroMobile].forEach(function(x){if(!x)return;var o={as:"image",type:x.type,imageSrcset:x.srcset,imageSizes:x.sizes||"100vw",fetchPriority:"high"};if(x.media)o.media=x.media;l("preload","",o)});` +
          `(d.fonts||[]).forEach(function(u){l("preload",u,{as:"font",type:"font/woff2",crossOrigin:"anonymous"})});` +
          `d.css.forEach(function(u){l("preload",u,{as:"style"})});d.js.forEach(function(u){l("modulepreload",u)})}})();`;
        // An inline script waits for every stylesheet above it, so the preloads go before the shared
        // one. The site's own stylesheet is still attached after it, which keeps the cascade order.
        const styles =
          `(window.__siteCss||[]).forEach(function(u){var e=document.createElement("link");e.rel="stylesheet";e.href=u;document.head.appendChild(e)});`;
        const firstAsset = html.search(/<(script|link)\b[^>]*(type="module"|rel="stylesheet")/);
        if (firstAsset < 0) throw new Error("site-preload-plugin: no module script or stylesheet in index.html");
        return {
          html: `${html.slice(0, firstAsset)}<script>${preloads}</script>\n    ${html.slice(firstAsset)}`,
          tags: [{ tag: "script", children: styles, injectTo: "head" }],
        };
      },
    },
  };
}

/**
 * Leon's private concept index. When `npm run studio` has filled git-ignored
 * `assets-private/_studio/`, the build writes a self-contained page to
 * `dist/<path>/index.html` with its thumbnails and fonts beside it. Netlify serves that
 * file before the SPA rewrite, which isn't forced. With no data there is no page, and
 * nothing in the repo or the bundle names the path.
 */
function studioIndexPlugin(): Plugin {
  const fontPath = (file: string) => path.resolve(__dirname, STUDIO_FONTS[file]!);
  return {
    name: "concept-index-plugin",
    configureServer(server) {
      const data = readStudioData();
      if (!data) return;
      const base = `/${data.path}/`;
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (url === base.slice(0, -1) || url === base) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
          res.end(renderStudioIndex(readStudioData() ?? data, base));
          return;
        }
        if (!url.startsWith(base)) return next();
        const rel = url.slice(base.length);
        let file: string | null = null;
        if (rel.startsWith("f/") && STUDIO_FONTS[rel.slice(2)]) file = fontPath(rel.slice(2));
        else if (/^t\/[a-z0-9-]+\.webp$/.test(rel)) file = path.join(STUDIO_DIR, rel);
        if (!file || !fs.existsSync(file)) return next();
        res.setHeader("Content-Type", file.endsWith(".webp") ? "image/webp" : "font/woff2");
        fs.createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      const data = readStudioData();
      if (!data) return;
      const outDir = path.join(options.dir ? path.resolve(options.dir) : path.resolve(__dirname, "dist"), data.path);
      fs.mkdirSync(path.join(outDir, "f"), { recursive: true });
      fs.writeFileSync(path.join(outDir, "index.html"), renderStudioIndex(data, `/${data.path}/`));
      for (const file of Object.keys(STUDIO_FONTS)) fs.copyFileSync(fontPath(file), path.join(outDir, "f", file));
      const thumbs = path.join(STUDIO_DIR, "t");
      // Only the pictures the page uses, so a held concept leaves none behind.
      for (const { slug } of data.concepts) {
        for (const kind of ["phone", "desktop"]) {
          const file = `${slug}-${kind}.webp`;
          if (!fs.existsSync(path.join(thumbs, file))) continue;
          fs.mkdirSync(path.join(outDir, "t"), { recursive: true });
          fs.copyFileSync(path.join(thumbs, file), path.join(outDir, "t", file));
        }
      }
      this.info(`private concept index: ${data.concepts.length} concepts`);
    },
  };
}

/**
 * The concept gallery on `/`. `virtual:showcase` exports the entries from git-ignored
 * `assets-private/_studio/showcase.json` (public fields only, checked by assertPublicSafe), and
 * the build copies their thumbnails to `dist/showcase/`. The data is inlined in the bundle rather
 * than fetched so the gallery is in the first render and nothing below it shifts. With no data
 * the export is an empty list and nothing is copied.
 */
const SHOWCASE_ID = "virtual:showcase";
const RESOLVED_SHOWCASE_ID = "\0" + SHOWCASE_ID;

function showcasePlugin(): Plugin {
  return {
    name: "showcase-plugin",
    resolveId(id) {
      return id === SHOWCASE_ID ? RESOLVED_SHOWCASE_ID : null;
    },
    load(id) {
      if (id !== RESOLVED_SHOWCASE_ID) return null;
      const json = JSON.stringify(readShowcase());
      assertPublicSafe(json);
      return `export const showcase = ${json};`;
    },
    configureServer(server) {
      server.middlewares.use("/showcase", (req, res, next) => {
        const name = req.url?.split("?")[0].replace(/^\//, "") ?? "";
        if (!/^[a-z0-9-]+\.webp$/.test(name)) return next();
        const file = path.join(SHOWCASE_DIR, name);
        if (!fs.existsSync(file)) return next();
        res.setHeader("Content-Type", "image/webp");
        fs.createReadStream(file).pipe(res);
      });
    },
    writeBundle(options) {
      const items = readShowcase();
      if (items.length === 0) return;
      const outDir = path.join(options.dir ? path.resolve(options.dir) : path.resolve(__dirname, "dist"), "showcase");
      fs.mkdirSync(outDir, { recursive: true });
      for (const file of items.flatMap(showcaseFiles)) fs.copyFileSync(path.join(SHOWCASE_DIR, file), path.join(outDir, file));
      this.info(`concept gallery: ${items.length} entries`);
    },
  };
}

/**
 * `virtual:cards`: the drawing, colors and short name each gallery entry has on `/`. Only entries
 * that are in `virtual:showcase` are imported, so a held concept's drawing never reaches a build.
 * `virtual:card-words` has the words search looks in, in a file of its own.
 */
const CARDS: Record<string, typeof cardModule> = { "virtual:cards": cardModule, "virtual:card-words": cardWordsModule };

function cardsPlugin(): Plugin {
  return {
    name: "cards-plugin",
    resolveId(id) {
      return CARDS[id] ? `\0${id}` : null;
    },
    load(id) {
      const make = id.startsWith("\0") ? CARDS[id.slice(1)] : undefined;
      if (!make) return null;
      const code = make(readShowcase());
      assertPublicSafe(code);
      return code;
    },
  };
}

/**
 * `/` has its own title, description and share picture. Every other address starts from
 * `concept.html`, the page as it is in index.html, so a concept's link never shows ours.
 */
function frontPagePlugin(): Plugin {
  return {
    name: "front-page-plugin",
    apply: "build",
    async writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.resolve(__dirname, "dist");
      const index = path.join(outDir, "index.html");
      const html = fs.readFileSync(index, "utf8");
      const picture = await sharePicture(readShowcase());
      const name = picture && shareName(picture);
      if (picture && name) fs.writeFileSync(path.join(outDir, name), picture);
      fs.writeFileSync(path.join(outDir, "concept.html"), html);
      fs.writeFileSync(index, frontPage(html, name));
    },
  };
}

function fontLicenses(): Plugin {
  return {
    name: "font-licenses",
    generateBundle() {
      const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "package.json"), "utf8"));
      for (const pkg of Object.keys(manifest.dependencies)) {
        if (!pkg.startsWith("@fontsource/") && !pkg.startsWith("@fontsource-variable/")) continue;
        this.emitFile({
          type: "asset",
          fileName: `licenses/${pkg}/LICENSE.txt`,
          source: fs.readFileSync(path.resolve(__dirname, "node_modules", pkg, "LICENSE")),
        });
      }
      const sites = path.resolve(__dirname, "src/sites");
      // A held site's fonts don't ship, and its name shouldn't either.
      const held = new Set(includeHeld ? [] : readSites().filter((site) => site.held).map((site) => site.slug));
      for (const site of fs.readdirSync(sites)) {
        if (held.has(site)) continue;
        const dir = path.join(sites, site, "fonts");
        if (!fs.existsSync(dir)) continue;
        for (const name of fs.readdirSync(dir)) {
          if (/^OFL-.*\.txt$/.test(name)) {
            this.emitFile({ type: "asset", fileName: `licenses/${site}/${name}`, source: fs.readFileSync(path.join(dir, name)) });
          }
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [sitesPlugin(), fontLicenses(), react(), tailwindcss(), privateAssetsPlugin(), sitePreloadPlugin(), studioIndexPlugin(), showcasePlugin(), cardsPlugin(), frontPagePlugin()],
  build: {
    outDir: BUILD_DIR,
    target: "es2022",
    // Safari before 17.2 can't read all of our nested CSS, so it's written out flat.
    cssTarget: "safari16.4",
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-router")) return "router";
          // The handful of icons ride with React: every concept's first screen needs both.
          if (id.includes("node_modules/react") || id.includes("node_modules/lucide-react")) return "react-vendor";
        },
        // Fold tiny shared chunks (a 1 kB hook, a handful of icons) into their neighbours: on a
        // phone each extra request before the first render costs a round trip.
        experimentalMinChunkSize: 4000,
      },
    },
  },
});
