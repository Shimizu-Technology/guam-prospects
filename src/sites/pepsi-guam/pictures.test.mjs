/**
 * A picture stands only beside the flavor and size it shows.
 *
 *   node --test src/sites/pepsi-guam/pictures.test.mjs
 *
 * SHOWS is what each picture is, read off the package itself. A row that names another flavor or size gets type.
 */
import assert from "node:assert/strict";
import { dirname } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
// Every picture counts as present, so this checks the same thing with or without the private files.
const present = {
  name: "present",
  setup(b) {
    b.onResolve({ filter: /^virtual:private-assets$/ }, () => ({ path: "all", namespace: "present" }));
    b.onLoad({ filter: /.*/, namespace: "present" }, () => ({
      contents: 'const one = { kind: "photo", width: 1, height: 1, widths: [1], formats: ["webp"] }; export const privateImages = new Proxy({}, { get: () => new Proxy({}, { get: () => one }) });',
    }));
  },
};
const { outputFiles } = await build({
  stdin: { contents: 'export { SHOTS, shotsOf, pourOf } from "./pictures"; export { PRODUCTS, DRINKS } from "./data"; export { lookUp } from "./typing";', resolveDir: here, loader: "ts" },
  bundle: true, write: false, format: "esm", logLevel: "error", plugins: [present],
});
const { SHOTS, shotsOf, pourOf, PRODUCTS, DRINKS, lookUp } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const BOTTLE = "20 oz bottle";
const CAN = "12 oz can";
const SHOWS = {
  "pepsi-20oz": ["Pepsi", BOTTLE],
  "pepsi-can": ["Pepsi", CAN],
  "dr-pepper-20oz": ["Dr Pepper", BOTTLE],
  "dr-pepper-can": ["Dr Pepper", CAN],
  "aw-20oz": ["A&W Root Beer", BOTTLE],
  "aw-can": ["A&W Root Beer", CAN],
  "dew-can": ["Mountain Dew", CAN],
  "diet-dr-pepper-can": ["Diet Dr Pepper", CAN],
  "seven-up-can": ["7UP", CAN],
  "orange-crush-can": ["Orange Crush", CAN],
  "strawberry-crush-can": ["Strawberry Crush", CAN],
  // The can calls Original Red by its full name, Fruit Juicy Red.
  "hawaiian-punch-can": ["Hawaiian Punch Original Red", CAN],
  "brisk-lemon-can": ["Lipton Brisk Lemon", CAN],
  "brisk-raspberry-can": ["Lipton Brisk Raspberry Tea", CAN],
  "baja-blast-20oz": ["Mountain Dew Baja Blast", BOTTLE],
  "gatorade-cool-blue": ["Gatorade Cool Blue", BOTTLE],
  "gatorade-fruit-punch": ["Gatorade Fruit Punch", BOTTLE],
  "gatorade-lemon-lime": ["Gatorade Lemon-Lime", BOTTLE],
  "gatorade-orange": ["Gatorade Orange", BOTTLE],
  "gatorade-glacier-freeze": ["Gatorade Frost Glacier Freeze", BOTTLE],
  "gatorade-glacier-cherry": ["Gatorade Frost Glacier Cherry", BOTTLE],
  "gatorade-blue-cherry": ["Gatorade Fierce Blue Cherry", BOTTLE],
  "glass-tropicana": ["Tropicana Fruit Punch"],
  "lens-pepsi": ["Pepsi-Cola syrup"],
  "lens-dr-pepper": ["Dr Pepper syrup"],
  "lens-mug": ["Mug Root Beer syrup"],
  "lens-dew": ["Mountain Dew syrup"],
  // Our own glasses, with no brand on them: the drink, never a package.
  "glass-diet": ["Sugar-free cola base"],
  "glass-lemonlime": ["Lemon-lime base"],
  "glass-lemonade": ["Yellow lemonade base"],
  "glass-orange": ["Sugar-free orange lemon-lime base"],
  punch: ["Chamorro Punch"],
  tea: ["Chamorro Cha Lemon Tea", undefined, "Locally bottled or packaged tea"],
  water: ["Drinking water", undefined, "Locally bottled water", "Hanom water"],
  ice: ["Packaged ice"],
  tank: ["CO2 for fountain systems"],
};

test("every picture is the flavor and size its row names", () => {
  for (const [id, shots] of Object.entries(SHOTS)) {
    const item = PRODUCTS.find((p) => p.id === id);
    assert.ok(item, `${id} is not a product`);
    for (const shot of shots) {
      const shows = SHOWS[shot.name];
      assert.ok(shows, `${shot.name} is not in SHOWS`);
      const [name, size, ...also] = shows;
      if (id === "gatorade") assert.ok(item.detail.includes(name.replace("Gatorade ", "")), `${shot.name} is not a flavor that row names`);
      else assert.ok([name, ...also].includes(item.name), `${item.name} shows ${name}`);
      if (item.pack?.form === "syrup") assert.equal(shot.form, "logo", `${item.name} comes in a box, so it takes the logo`);
      else if (item.pack) assert.equal(size, `${item.pack.size} oz ${item.pack.form}`, `${id} shows ${size}`);
    }
  }
});

test("each nozzle pours the drink named on it", () => {
  const POURS = { "Pepsi-Cola": "pepsi", "Dr Pepper": "dr-pepper", "Mug Root Beer": "mug", "Sugar-free cola": "diet", "Lemon-lime": "lemonlime", "Yellow lemonade": "lemonade", "Mountain Dew": "dew" };
  for (const drink of DRINKS) {
    const { full, lens } = pourOf(drink);
    assert.equal(full, `glass-${POURS[drink.name]}`);
    assert.equal(lens, drink.bagInBox ? `lens-${POURS[drink.name]}` : undefined, `${drink.name} has a brand's logo only when it is that brand`);
  }
});

const pictured = (typed) => [...new Set(lookUp(typed).hits.flatMap(({ item }) => shotsOf(item).map((shot) => shot.name)))].join(" ");
const SEARCHES = {
  "pepsi 20 oz": "pepsi-20oz",
  "pepsi 12 oz cans": "pepsi-can",
  "pepsi syrup": "lens-pepsi",
  "diet pepsi": "",
  "wild cherry pepsi": "",
  "pepsi free": "",
  "mountain dew code red": "",
  "baja blast": "baja-blast-20oz",
  "diet dr pepper": "diet-dr-pepper-can",
  "7up 20 oz": "",
  "gatorade strawberry watermelon": "",
  "gatorade fierce blue cherry": "gatorade-blue-cherry",
  "gatorade glacier freeze": "gatorade-glacier-freeze",
  "gatorade zero": "",
  "gatorade g2": "",
  "gatorade rain berry": "",
  "brisk raspberry": "brisk-raspberry-can",
  "raspberry lipton tea 5 gallon": "",
  "co2 20 lb": "",
};
for (const [typed, shown] of Object.entries(SEARCHES)) test(`"${typed}" shows ${shown || "type only"}`, () => assert.equal(pictured(typed), shown));
