import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const PRIVATE_ASSETS_DIR = path.resolve(__dirname, "assets-private");
const VIRTUAL_ID = "virtual:private-assets";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_ID;

function scanPrivateAssets(): Record<string, string[]> {
  const manifest: Record<string, string[]> = {};
  if (!fs.existsSync(PRIVATE_ASSETS_DIR)) return manifest;

  for (const entry of fs.readdirSync(PRIVATE_ASSETS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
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
 * build cleanly with or without private logos/photos.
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
        const manifest = scanPrivateAssets();
        return `export const privateAssets = ${JSON.stringify(manifest)};`;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use("/assets-private", (req, res, next) => {
        if (!req.url) return next();
        const safeRel = path.normalize(decodeURIComponent(req.url)).replace(/^(\.\.(\/|\\|$))+/, "");
        const filePath = path.join(PRIVATE_ASSETS_DIR, safeRel);
        if (!filePath.startsWith(PRIVATE_ASSETS_DIR) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          return next();
        }
        const ext = path.extname(filePath).toLowerCase();
        const mime: Record<string, string> = {
          ".png": "image/png",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".webp": "image/webp",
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
          fs.copyFileSync(path.join(PRIVATE_ASSETS_DIR, slug, file), path.join(destDir, file));
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), privateAssetsPlugin()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-router")) return "router";
          if (id.includes("node_modules/react")) return "react-vendor";
          if (id.includes("node_modules/lucide-react")) return "icons";
        },
      },
    },
  },
});
