#!/usr/bin/env node
/**
 * Fetches Luen Fung Enterprises' public /products/ page and writes
 * src/sites/luen-fung/catalog.json.
 *
 * Note: www.luenfungent.com's TLS certificate expired 2025-10-08, so TLS
 * verification is disabled ONLY for this single host via a scoped https.Agent.
 */
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { writeCatalogMeta } from "./catalog-meta.mjs";

const TARGET_HOST = "www.luenfungent.com";
const TARGET_URL = `https://${TARGET_HOST}/products/`;
const OUT_PATH = path.resolve(process.cwd(), "src/sites/luen-fung/catalog.json");

const TABLE_META = {
  "tablepress-FRZ": {
    category: "Frozen",
    subcategory: "Beef, Pork, Poultry, Seafood & Prepared",
  },
  "tablepress-DRY": {
    category: "Dry Goods",
    subcategory: "Canned Goods, Rice & Noodles, Oil, Seasoning & Condiments",
  },
  "tablepress-NONFOOD": {
    category: "Non-Food",
    subcategory: "Foam, Paper, Plastic & Food Storage",
  },
};

function decodeHtmlEntities(input) {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#038;/g, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#039;|&#39;/gi, "'")
    .replace(/&#8217;/g, "'")
    .replace(/&#8216;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"')
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

function cleanText(raw) {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function fetchProductsHtml(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    if (parsed.hostname !== TARGET_HOST && parsed.hostname !== "luenfungent.com") {
      reject(new Error(`Refusing unexpected redirect host: ${parsed.hostname}`));
      return;
    }

    // Scoped agent: bypass expired cert ONLY for luenfungent.com
    const agent = new https.Agent({ rejectUnauthorized: false });
    const req = https.get(
      url,
      {
        agent,
        headers: {
          "User-Agent": "Shimizu-Guam-Prospects-Importer/1.0",
          Accept: "text/html,application/xhtml+xml",
        },
        timeout: 30000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(fetchProductsHtml(nextUrl, redirectsLeft - 1));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
          return;
        }
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      },
    );
    req.on("timeout", () => req.destroy(new Error("Request timed out")));
    req.on("error", reject);
  });
}

function parseCatalog(html) {
  const tables = [
    ...html.matchAll(/<table[^>]*id="(tablepress-[^"]+)"[^>]*>([\s\S]*?)<\/table>/gi),
  ];

  if (tables.length === 0) {
    throw new Error("No TablePress tables found in products page HTML");
  }

  const items = [];
  const seenKeys = new Set();

  for (const match of tables) {
    const tableId = match[1];
    const tableHtml = match[2];
    const meta = TABLE_META[tableId] ?? {
      category: tableId.replace(/^tablepress-/i, ""),
      subcategory: "",
    };

    const tbodyMatch = tableHtml.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    const bodyHtml = tbodyMatch ? tbodyMatch[1] : tableHtml;
    const rows = [...bodyHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];

    for (const row of rows) {
      const cells = [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) =>
        cleanText(c[1]),
      );
      if (cells.length < 5) continue;

      const [itemNumber, description, brand, packSize, uom] = cells;
      if (!itemNumber && !description) continue;

      const id = `${tableId.replace(/^tablepress-/i, "").toLowerCase()}-${itemNumber || items.length}`;
      if (seenKeys.has(id)) continue;
      seenKeys.add(id);

      items.push({
        id,
        itemNumber,
        description,
        brand,
        packSize,
        uom,
        category: meta.category,
        subcategory: meta.subcategory,
      });
    }
  }

  return items;
}

async function main() {
  const fromFileIdx = process.argv.indexOf("--from-file");
  let html;
  if (fromFileIdx !== -1 && process.argv[fromFileIdx + 1]) {
    const filePath = path.resolve(process.argv[fromFileIdx + 1]);
    html = fs.readFileSync(filePath, "utf8");
    console.log(`Reading products HTML from ${filePath}`);
  } else {
    console.log(`Fetching ${TARGET_URL}...`);
    html = await fetchProductsHtml(TARGET_URL);
  }

  const items = parseCatalog(html);
  const categoryCounts = {};
  for (const item of items) {
    categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
  }

  const payload = {
    sourceUrl: TARGET_URL,
    importedAt: new Date().toISOString().slice(0, 10),
    disclaimer:
      "Lists show items Luen Fung Enterprises may carry. For current pricing and available stock, request a quote or call the Tamuning main office at +1 671-646-7072.",
    items,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(`Wrote ${items.length} items to ${path.relative(process.cwd(), OUT_PATH)}`);
  writeCatalogMeta("luen-fung");
  console.log("Categories:", categoryCounts);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
