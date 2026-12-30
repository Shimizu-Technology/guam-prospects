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
const { pictured, printedOn } = await vite.ssrLoadModule("/src/sites/archway/printed.ts");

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

// A photo of one size or grind is hidden from someone asking for another, and from someone who said no to it.
const ML = { "750 mL": 750, "64 fl oz": 1893, "1 lb": 453.6 };
test("an item sold more ways than one, or with no size on its listing, knows which one its photo is", () => {
  for (const [id, { size: printed, form }] of Object.entries(labels)) {
    const p = byId.get(id);
    const open = / or /.test(p.pack) || p.brand === "Torani";
    assert.equal(printedOn(p) !== undefined, open, id);
    if (!open) continue;
    assert.equal(printedOn(p).size, ML[printed], id);
    assert.equal(printedOn(p).ground, form && form === "ground", id);
  }
});
for (const [q, id, shown] of [
  ["black label", "black-label", true],
  ["1 lb Black Label", "black-label", true],
  ["black label ground 16 oz", "black-label", true],
  ["5 lb Black Label", "black-label", false],
  ["black label five pound bag", "black-label", false],
  ["5lb black label", "black-label", false],
  ["Black Label whole bean", "black-label", false],
  ["kona fancy whole bean", "kona-fancy", true],
  ["ground kona fancy", "kona-fancy", false],
  ["jamaican blue mountain ground", "jamaican-blue-mountain", false],
  ["mango syrup 750 ml", "mango-syrup", true],
  ["mango syrup 25.4 oz", "mango-syrup", true],
  ["mango syrup 1 liter", "mango-syrup", false],
  ["puremade caramel sauce half gallon", "puremade-caramel-sauce", true],
  ["puremade caramel sauce 16.5 oz", "puremade-caramel-sauce", false],
  ["2.2 lb super crema", "lavazza-super-crema", true],
  // A no to something else leaves the photo.
  ["Black Label not whole bean", "black-label", true],
  ["Black Label ground, not whole bean", "black-label", true],
  ["Black Label 1 lb not 5 lb", "black-label", true],
  ["Black Label not decaf", "black-label", true],
  ["nothing but ground Black Label", "black-label", true],
  ["Kona Fancy not ground", "kona-fancy", true],
  ["Kona Fancy whole bean, not ground", "kona-fancy", true],
  ["sugar free vanilla syrup not puremade", "sugar-free-vanilla-syrup", true],
  ["vanilla syrup no sugar", "sugar-free-vanilla-syrup", true],
  // And to what's in it takes it away, however it's said.
  ["Black Label not ground", "black-label", false],
  ["Black Label not pre-ground", "black-label", false],
  ["Black Label not 1 lb", "black-label", false],
  ["Black Label not 16 oz", "black-label", false],
  ["Black Label not whole bean, 5 lb", "black-label", false],
  ["Kona Fancy no beans", "kona-fancy", false],
  ["Kona Fancy not wholebean", "kona-fancy", false],
])
  test(`“${q}” ${shown ? "shows" : "hides"} the photo`, () => {
    assert.ok([...find(q).items, ...find(q).related].some((p) => p.id === id), "it's still listed");
    assert.equal(pictured(byId.get(id), q), shown);
  });

// Where the search doesn't list the item for these words, a row they were shown before still follows them.
test("the same words, whether or not the search lists the item", () => {
  for (const [q, id, shown] of [
    ["not 5 lb Black Label", "black-label", true],
    ["Black Label isn't ground", "black-label", false],
    ["Black Label not a pound", "black-label", false],
    ["Black Label not one pound", "black-label", false],
    ["Black Label not ground or whole bean", "black-label", false],
  ])
    assert.equal(pictured(byId.get(id), q), shown, q);
});

// Every photo against what it is: its flavor, its size, its grind and the kind of thing in it.
const NO = ["no", "not", "without", "except", "anything but"];
const LAYER_KIND = { frappe: "powder", coffee: "coffee", tea: "tea", smoothie: "smoothie" };
test("no photo stands beside its item once they've ruled out what it shows, in either order", () => {
  let asked = 0;
  const shown = [];
  for (const [id, { says, size: printed, form }] of Object.entries(labels)) {
    const p = byId.get(id);
    const kind = p.brand === "Torani" ? (id.endsWith("sauce") ? "sauce" : "syrup") : LAYER_KIND[p.layer];
    // The flavor against the brand and the kind, the rest against the item's own name.
    const flavor = p.name.split(",")[0].replace(/\b(?:syrup|sauce|tea bags|tea)$/i, "").trim();
    const traits = [[flavor, p.brand], [printed, p.name], [form, p.name], [kind, flavor.replace(new RegExp(`\\b${kind}\\b`, "i"), "").trim()]].filter(([trait, of]) => trait && !(trait === kind && of.toLowerCase().includes(kind)));
    if (/zero sugar|sugar free/i.test(p.name)) traits.push([/zero sugar/i.exec(p.name)?.[0] ?? "sugar free", p.name.replace(/zero sugar|sugar free/i, "").trim()]);
    if (/puremade/i.test(p.name)) traits.push(["puremade", p.name.replace(/puremade/i, "").trim()]);
    for (const [trait, of] of traits)
      for (const no of NO)
        for (const q of [`${of} ${no} ${trait}`, `${of}, ${no} ${trait}`, `${no} ${trait}, ${of}`, `${no} ${trait} ${of}`]) {
          asked++;
          if (pictured(p, q)) shown.push(q);
        }
    assert.ok(pictured(p, p.name), id);
    assert.ok(says);
  }
  assert.deepEqual(shown, []);
  assert.ok(asked > 3000, String(asked));
});
test("a no to another size, grind or flavor leaves every photo where it is", () => {
  for (const [id, { form }] of Object.entries(labels)) {
    const p = byId.get(id);
    for (const other of ["9 lb", "kiwi", ...(form ? [form === "ground" ? "whole bean" : "ground"] : [])])
      for (const no of NO) for (const q of [`${p.name} ${no} ${other}`, `${no} ${other}, ${p.name}`]) assert.equal(pictured(p, q), true, `${id}: “${q}”`);
  }
});
