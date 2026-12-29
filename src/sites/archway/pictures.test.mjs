// A pack or a bottle stands beside a flavor, a tea or a size only when it is that one.
// pack-labels.json is what's printed on each pack we show, read off the photo by eye. An item that isn't in it has no picture.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { after } from "node:test";
import { createServer } from "vite";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const products = read("products.json");
const labels = read("pack-labels.json");
const pictures = read("images.config.json");
const byId = new Map(products.map((p) => [p.id, p]));

// Words for the kind of thing it is, which a pack or a listing can leave out.
const KIND = new Set("syrup sauce concentrate fruit fusion fusions lotus tea bags coffee beans espresso creme blended cafe essentials smoothie mix the".split(" "));
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace("decaffeinated", "decaf");
const words = (text, brand) => {
  const of = new Set(plain(text).match(/[a-z0-9]+/g));
  for (const w of [...KIND, ...plain(brand).split(" ")]) of.delete(w);
  return [...of].sort();
};
const size = (text) => plain(text).replace("fl oz", "oz");

test("every pack we show says the flavor beside it, and its size when both print one", () => {
  for (const [id, { says, size: printed }] of Object.entries(labels)) {
    const p = byId.get(id);
    assert.ok(p, `${id} isn't listed`);
    // "Black Label, “The World’s Strongest Coffee”": the rest is a line about it.
    assert.deepEqual(words(says, p.brand), words(p.name.split(",")[0], p.brand), `${id} says “${says}”`);
    for (const kind of ["Sugar Free", "Zero Sugar", "Puremade"]) assert.equal(says.includes(kind), p.name.includes(kind), `${id}: ${kind}`);
    if (printed && p.pack) assert.match(size(p.pack), new RegExp(`(^|[^\\d.])${size(printed).replace(".", "\\.")}\\b`), `${id} is ${printed}`);
  }
});

test("every picture is its own item's, and only items with a read label have one", () => {
  const packs = Object.keys(pictures).filter((name) => name.startsWith("pack-"));
  assert.deepEqual(packs.map((name) => name.slice(5)).sort(), Object.keys(labels).sort());
  const bottles = Object.keys(pictures).filter((name) => name.startsWith("bottle-"));
  assert.deepEqual(bottles.map((name) => name.slice(7)).sort(), products.filter((p) => p.brand === "Torani").map((p) => p.id).sort());
  for (const name of [...packs, ...bottles]) assert.equal(pictures[name].file, `${name}.png`);
  assert.match(readFileSync(new URL("pics.tsx", import.meta.url), "utf8"), /const packOf = \(id: string\) => `pack-\$\{id\}`;/);
});

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: "custom", logLevel: "error" });
after(() => vite.close());
const { find } = await vite.ssrLoadModule("/src/sites/archway/find.ts");

// What they type, the item that has to come first, and whether it has a picture.
for (const [q, id, shown] of [
  ["sugar free vanilla syrup", "sugar-free-vanilla-syrup", true],
  ["puremade vanilla syrup", "puremade-vanilla-syrup", true],
  ["puremade zero sugar caramel syrup", "puremade-zero-sugar-caramel-syrup", true],
  ["puremade caramel sauce", "puremade-caramel-sauce", true],
  ["brown sugar cinnamon syrup", "brown-sugar-cinnamon-syrup", true],
  ["100% crushed strawberry banana", "100-crushed-strawberry-banana", true],
  ["japanese sencha", "japanese-sencha-tea-box-of-50", true],
  ["tropical green iced tea 3 gallon", "tropical-green-iced-tea-3-gallon-box-of-24", false],
  ["plain black pekoe", "plain-black-pekoe-tea-1-gallon", false],
  ["shangri-la tropical passion 1 gallon", "shangri-la-tropical-passion-iced-tea-1-gallon-box-of-20", false],
  ["organic earl grey", "organic-earl-grey", false],
  ["mango passion lotus", "mango-passion-lotus-fruit-fusion-concentrate", false],
  ["toasted pistachio", "toasted-pistachio", false],
  ["lavazza filtro classico", "lavazza-filtro-classico", false],
])
  test(`“${q}” ${shown ? "shows its own pack" : "is a name without a picture"}`, () => {
    assert.equal(find(q).items[0]?.id, id);
    assert.equal(`pack-${id}` in pictures, shown);
  });
