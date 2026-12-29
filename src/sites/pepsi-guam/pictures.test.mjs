/**
 * A picture stands only beside the flavor and size it shows.
 *
 *   node --test src/sites/pepsi-guam/pictures.test.mjs
 *
 * SHOWS is what each picture is, read off the package itself. A row that names another flavor or size, or no size at
 * all, gets the brand's logo or type.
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
  "lens-gatorade": ["Gatorade"],
  "lens-brisk": ["Lipton Brisk Raspberry Tea"],
  "lens-baja-blast": ["Mountain Dew Baja Blast"],
  "lens-tropicana": ["Tropicana Fruit Punch"],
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
      const named = [name, ...also].includes(item.name) || (shot.form === "logo" && item.name.startsWith(`${name} `));
      assert.ok(named, `${item.name} shows ${name}`);
      const packed = shot.form === "bottle" || shot.form === "can";
      assert.equal(packed, size !== undefined, `${shot.name} is called a ${shot.form}`);
      if (item.pack?.form === "syrup") assert.equal(shot.form, "logo", `${item.name} comes in a box, so it takes the logo`);
      else if (item.pack) assert.equal(size, `${item.pack.size} oz ${item.pack.form}`, `${id} shows ${size}`);
      else assert.ok(!packed, `no order says how ${item.name} is packed, and it shows a ${size}`);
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
  "baja blast": "lens-baja-blast",
  "diet dr pepper": "diet-dr-pepper-can",
  "7up 20 oz": "",
  "gatorade strawberry watermelon": "lens-gatorade",
  "gatorade fierce blue cherry": "lens-gatorade",
  "gatorade glacier freeze": "lens-gatorade",
  "gatorade zero": "lens-gatorade",
  "gatorade g2": "",
  "gatorade rain berry": "",
  "brisk raspberry": "lens-brisk",
  "brisk lemon": "brisk-lemon-can",
  "tropicana fruit punch": "lens-tropicana",
  "raspberry lipton tea 5 gallon": "",
  "co2 20 lb": "",
};
for (const [typed, shown] of Object.entries(SEARCHES)) test(`"${typed}" shows ${shown || "type only"}`, () => assert.equal(pictured(typed), shown));
