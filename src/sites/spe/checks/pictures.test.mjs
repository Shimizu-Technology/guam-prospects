// Run: node --test src/sites/spe/checks/pictures.test.mjs
// A drawing stands by its own product line, or by one kind only when it shows that kind. Anything narrower gets the plain crate.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const VARIETIES = ["udon", "soba", "ramen", "pasta", "salmon", "tuna", "shrimp", "miso", "nori", "wakame", "green tea", "strawberries", "brown rice", "long-life tofu", "frozen gyoza", "mirin", "soba but no udon", "pasta, not ramen", "salmon but no snapper", "coffee, no tea", "うどん", "鮭", "緑茶", "そば、うどんは不要"];

test("exact varieties never stand by a drawing of another", async () => {
  const server = await createServer({ configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const load = (name) => server.ssrLoadModule(fileURLToPath(new URL(name, import.meta.url)));
    const { search } = await load("../find.ts");
    const { listed } = await load("../listed.ts");
    let cards = 0;
    for (const typed of VARIETIES)
      for (const { line, subject } of search(typed).found) {
        cards++;
        if (!subject.as || subject.crate) continue;
        const drawn = String(listed(line.id).drawn).toLowerCase();
        for (const thing of subject.as.toLowerCase().split(", ")) assert.ok([line.name.en, line.name.ja].includes(subject.as) || drawn.includes(thing), `${typed}: ${subject.as} by a drawing of ${line.id}`);
      }
    assert.ok(cards >= VARIETIES.length - 4, `${cards} cards`);
  } finally {
    await server.close();
  }
});

test("the photos are places, and no product card can show one", () => {
  const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8");
  for (const file of ["../Shelf.tsx", "../Ask.tsx", "../Scene.tsx", "../pages/Range.tsx"]) assert.doesNotMatch(read(file), /ConceptPhoto|SitePhoto|getPrivateImage/, file);
});
