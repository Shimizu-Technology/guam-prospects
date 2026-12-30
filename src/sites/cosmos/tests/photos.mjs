/*
 *   node src/sites/cosmos/tests/photos.mjs              under a minute
 *   node src/sites/cosmos/tests/photos.mjs --part 2/4   that quarter of it
 *
 * A photo stands only when every describing word typed is on that pack. Everything else gets the name tag.
 * catalog.mjs holds the rule itself. This is each pack by name, checked by eye, and the ways people say it.
 */
import { readFileSync } from "node:fs";
import { site } from "./load.mjs";

const { find, soFar, only, drawingOf, fullName, BRANDS, OLDER, LABELS, SIGN } = site;
const config = JSON.parse(readFileSync(new URL("../images.config.json", import.meta.url), "utf8"));
const [part, parts] = (process.argv[process.argv.indexOf("--part") + 1] ?? "").match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) ?? [1, 1];
const mine = (_, i) => i % parts === part - 1;
const brandOf = (id) => BRANDS.find((brand) => brand.id === id);
const wrong = [];
let count = 0;
function expect(right, what) {
  count += 1;
  if (!right) wrong.push(what);
}
/** What stands for a brand after a search, or nothing when it isn't shown. */
function drawn(typed, id, search = find) {
  const found = search(typed);
  const shown = found.guess ?? found;
  const brand = brandOf(id);
  return shown.kind !== "all" && shown.brands.includes(brand) ? drawingOf(brand, shown) : undefined;
}

/** Each product with a photo of exactly it, checked by eye against the pack. Every other line gets the tag. */
const PICTURED = {
  lysol: { "Disinfectant Spray": "lysol", "Hand soap": "lysol-pump" },
  skittles: { Skittles: "skittles" },
  "best-foods": { "Real Mayonnaise, squeeze bottle": "best-foods-squeeze", "Real Mayonnaise, jar": "best-foods" },
  tresemme: { "Keratin Smooth shampoo": "tresemme" },
  "cinnamon-toast-crunch": { "Cinnamon Toast Crunch": "cinnamon-toast-crunch" },
  omo: { "Ultrafast Cleaning Liquid": "omo" },
  mentos: { Mint: "mentos" },
  nutella: { "Hazelnut spread": "nutella" },
  sunsilk: { "Smooth & Manageable shampoo": "sunsilk" },
  cheerios: { Cheerios: "cheerios" },
  dove: { "Beauty Bar": "dove", "Deep Moisture body wash": "dove-pump" },
  mms: { Chocolate: "mms" },
  axe: { "Apollo body spray": "axe" },
  lipton: { "Yellow Label": "lipton" },
  snickers: { "Snickers bar": "snickers" },
  persil: { "Sensitive liquid detergent": "persil" },
  trolli: { "Classic Bears": "trolli" },
  "st-ives": { "Fresh Skin scrub": "st-ives" },
  kinder: { Bueno: "kinder" },
  trix: { Trix: "trix" },
  rexona: { "Deodorant stick": "rexona" },
  starburst: { Original: "starburst" },
  vaseline: { "Petroleum jelly, jar": "vaseline", "Petroleum jelly, tube": "vaseline-tube", "Hair Care shampoo": "vaseline-bottle" },
  suave: { "Wild Cherry Blossom shampoo": "suave" },
  sunlight: { "Dishwashing liquid": "sunlight" },
  skyflakes: { Crackers: "skyflakes" },
  "sour-patch-kids": { Watermelon: "sour-patch-kids" },
  "air-wick": { "Fresh New Day air freshener": "air-wick" },
  dentyne: { "Ice Arctic Chill": "dentyne" },
  comfort: { "Kiss of Flowers fabric conditioner": "comfort" },
  hersheys: { "Chocolate bar": "hersheys" },
  lifebuoy: { "Hand wash": "lifebuoy" },
  "lucky-charms": { "Lucky Charms": "lucky-charms" },
  "cream-silk": { "Standout Straight conditioner": "cream-silk" },
  "tropigo-hawaii": { "Plum “Ume” gummies": "tropigo-plum", "Pineapple gummies": "tropigo-pineapple" },
  "ferrero-rocher": { "Ferrero Rocher": "ferrero-rocher" },
  "lever-2000": { "Bar soap": "lever-2000" },
  "golden-grahams": { "Golden Grahams, Family Size": "golden-grahams" },
  "lime-a-way": { "Toilet Bowl Cleaner": "lime-a-way" },
  reeses: { "2 Peanut Butter Cups": "reeses" },
  "chex-mix": { Traditional: "chex-mix" },
  trident: { "Perfect Peppermint": "trident" },
  "cocoa-puffs": { "Cocoa Puffs": "cocoa-puffs" },
  efrutti: { "Hot Dog gummi candy": "efrutti-hot-dog", "Mini Burger gummi candy": "efrutti-burger" },
  "betty-crocker": { "Complete Pancake Mix, Original": "betty-crocker" },
  mars: { "Mars bar": "mars", "Milky Way": "milky-way" },
};
/** A size printed large on the pack that the row doesn't give. Cosmos's own picture shows Starburst Original in this very bag. */
const KNOWN = { starburst: "Sharing Size" };

/* Every brand, every line, every scent and every size. */
expect(BRANDS.length === 46 && BRANDS.every(({ id }) => PICTURED[id] && LABELS[id]), "every brand has a photo and its label");
for (const brand of BRANDS.filter(mine)) {
  const { id, name } = brand;
  for (const { photo } of LABELS[id]) expect(config[photo], `${photo} is in images.config.json`);
  for (const title of Object.keys(PICTURED[id])) expect(brand.posted.some((item) => item.name === title), `${name} lists ${title}`);
  // By name, or tapped on the wall, it's the brand's own pack.
  const first = Object.values(PICTURED[id]);
  for (const found of [find(name), { ...only(find(name), id), typed: "" }]) expect(first.includes(drawingOf(brand, found)), `${name}: ${drawingOf(brand, found)}`);
  for (const item of brand.posted) {
    const right = PICTURED[id][item.name] ?? SIGN;
    const itself = item.name === name;
    const queries = [fullName(brand, item), ...(item.size ? [`${fullName(brand, item)} ${item.size}`] : [])];
    for (const typed of queries) if (!itself || brand.posted.length === 1) expect(drawn(typed, id) === right, `${typed}: ${drawn(typed, id)}, not ${right}`);
    // A size on the row is the size on the pack.
    const label = LABELS[id].find(({ photo }) => photo === right)?.label ?? "";
    if (right !== SIGN && item.size) expect(` ${label.replace(/(\d)([a-z])/g, "$1 $2")} `.includes(` ${item.size} `), `${name} ${item.name}: the pack says ${label}, the row ${item.size}`);
    if (right !== SIGN && /family size|sharing size|king size|mega size|giant size/.test(label) && !/size/i.test(item.name)) expect(KNOWN[id] || id === "suave", `${name} ${item.name}: the pack says ${label}`);
    for (const kind of item.kinds?.split(", ") ?? []) {
      const its = kind === LABELS[id][0].kind ? right : SIGN;
      for (const typed of [`${name} ${kind}`, `${kind} ${name}`, `${name} ${item.name} ${kind}`, `2 cases of ${name} ${kind}`, `${name} ${kind.split(/ (?:& )?/)[kind.startsWith("Fresh") ? 1 : 0]}`, `${name.toLowerCase()} ${kind.toLowerCase()} please`])
        for (const search of [find, soFar]) if (drawn(typed, id, search)) expect(drawn(typed, id, search) === its, `${typed}: ${drawn(typed, id, search)}, not ${its}`);
    }
  }
}

/* What no pack here says, beside every brand. */
const NOT_OURS = ["lemon", "vanilla", "coconut", "blueberry", "unscented", "sour", "dark chocolate", "caramel", "honey", "garlic", "family size", "giant size", "mega size", "king size", "large box", "small", "large", "travel size", "minis", "99 oz", "3 oz", "1 gallon", "750 ml", "5 lb", "48 ct"];
for (const { id, name, posted } of BRANDS.filter(mine))
  for (const other of NOT_OURS) {
    const words = [name, ...posted.map((item) => item.name), ...LABELS[id].map(({ label }) => label)].join(" ").toLowerCase();
    if (words.includes(other.split(" ")[0].replace(/s$/, ""))) continue;
    for (const typed of [`${name} ${other}`, `${other} ${name}`, `5 cases ${name} ${other}`]) {
      const stands = drawn(typed, id);
      if (stands) expect(stands === SIGN, `${typed}: ${stands}`);
    }
  }
/* The older catalog has no photos. */
for (const { name, under } of OLDER.filter(mine)) if (brandOf(under) && find(name).kind === "older" && drawn(name, under)) expect(drawn(name, under) === SIGN, `${name}: ${drawn(name, under)}`);

/* By hand: what was typed, whose pack, what stands there. */
const HAND = `
Air Wick Fresh Waters | air-wick | sign
air wick fresh water | air-wick | sign
air wick mango | air-wick | sign
air wick fresh linen and mango | air-wick | sign
air wick lavendar | air-wick | air-wick
air wick lavender and fresh waters | air-wick | sign
air wick chamomile | air-wick | air-wick
airwik | air-wick | air-wick
air freshener | air-wick | air-wick
lavender air freshener | air-wick | air-wick
air wick vanilla | air-wick | sign
trix 10.7 oz | trix | trix
trix 16.1 oz | trix | sign
trix family size | trix | sign
2 trix, family size | trix | sign
trix and golden grahams family size | trix | sign
trix and golden grahams family size | golden-grahams | golden-grahams
golden grahams | golden-grahams | golden-grahams
golden grahams 12 oz | golden-grahams | sign
cocoa puffs family size | cocoa-puffs | sign
cocoa puffs 10.4 oz | cocoa-puffs | cocoa-puffs
cinnamon toast crunch family size | cinnamon-toast-crunch | sign
cheerios 18 oz | cheerios | sign
cheerios for Friday | cheerios | cheerios
20 cases cheerios by Jan 5 | cheerios | cheerios
cheerios for a hotel in Tumon | cheerios | cheerios
multi grain cheerios | cheerios | sign
lysol crisp linen spray | lysol | lysol
lysol lemon | lysol | sign
lysol spray no crisp linen | lysol | sign
lysol hand soap | lysol | lysol-pump
snickers and lysol lemon | snickers | sign
snickers and lysol lemon | lysol | sign
sunlight lime | sunlight | sunlight
sunlight lemon | sunlight | sign
sunlight not lime | sunlight | sign
st ives apricot | st-ives | st-ives
rexona shower clean | rexona | rexona
rexona men | rexona | sign
lifebuoy lemon hand wash | lifebuoy | sign
axe dark temptation | axe | sign
comfort blue | comfort | sign
persil color | persil | sign
skittles tropical | skittles | sign
starburst tropical | starburst | sign
sour patch kids blue raspberry | sour-patch-kids | sign
kinder bueno white | kinder | sign
kinder bueno mini | kinder | sign
milky way midnight | mars | sign
milky way | mars | milky-way
omo lavender | omo | sign
omo no lavender | omo | sign
omo 98.15 oz | omo | omo
lipton 100 bags | lipton | sign
lipton yellow label 50 bags | lipton | sign
lipton yellow label | lipton | lipton
m&ms peanut | mms | sign
m&ms king size | mms | sign
mentos strawberry | mentos | sign
mentos no strawberry | mentos | sign
trident watermelon | trident | sign
dentyne ice peppermint | dentyne | sign
dove shea butter bar | dove | sign
dove go fresh | dove | sign
dove body wash | dove | dove-pump
best foods jar 30 oz | best-foods | best-foods
best foods jar 8 oz | best-foods | sign
tresemme keratin smooth conditioner | tresemme | sign
soap | lysol | lysol-pump
soap | dove | dove
family size cereal | golden-grahams | golden-grahams
family size cereal | trix | sign
Air Wick Fresh Waters and OMO Lavender | air-wick | sign
Air Wick Fresh Waters and OMO Lavender | omo | sign
OMO Lavender, Air Wick Fresh Waters | air-wick | sign
Air Wick Fresh Waters OMO Lavender | air-wick | sign
Fresh Waters Air Wick Lavender OMO | air-wick | sign
Fresh Waters Air Wick Lavender OMO | omo | sign
Lavender Air Wick Fresh Waters OMO | air-wick | sign
Air Wick and OMO lavender | air-wick | air-wick
Air Wick Lavender and OMO | air-wick | air-wick
Air Wick Lavender and OMO | omo | sign
Air Wick and OMO, Fresh Waters | air-wick | sign
OMO Fresh Waters Air Wick | air-wick | sign
airwik fresh watters and omo lavendar | air-wick | sign
omo lavendar and airwik fresh watters | air-wick | sign
airwik lavendar and omo | air-wick | air-wick
airwik lavendar and omo | omo | sign
Air Wick Fresh Waters and Downy lavender | air-wick | sign
Downy lavender and Air Wick Fresh Waters | air-wick | sign
Air Wick Fresh Waters Downy lavender | air-wick | sign
Air Wick mango and lavender soap | air-wick | sign
mango air freshener and lavender detergent | air-wick | sign
lavender and mango air freshener | air-wick | sign
Air Wick Mango & Hibiscus Dentyne Ice Arctic Chill | dentyne | sign
Skittles Tropical and Starburst | starburst | sign
Skittles and Starburst Tropical | skittles | sign
Skittles and Starburst Tropical | starburst | sign
Lysol lavender Air Wick Fresh Waters | air-wick | sign
Lysol lavender Air Wick Fresh Waters | lysol | sign
Trix 12 oz Cinnamon Toast Crunch 12 oz | trix | sign
Trix 12 oz Cinnamon Toast Crunch 12 oz | cinnamon-toast-crunch | cinnamon-toast-crunch
Lysol toilet bowl cleaner | lysol | sign
Lysol toilet bowl cleaner and Lime-A-Way trigger spray | lysol | sign
Lysol toilet bowl cleaner and Lime-A-Way trigger spray | lime-a-way | sign
Honey Nut Cheerios and Trix | cheerios | sign
Honey Nut Cheerios and Trix | trix | sign
Lipton Yellow Label 100 tea bags and Trix | lipton | sign
100 Lipton tea bags | lipton | sign
Lipton 25 tea bags | lipton | lipton
Air Wick and OMO | air-wick | air-wick
Air Wick and OMO | omo | omo
20 cases of Air Wick and 5 cases OMO by Jan 5 | air-wick | air-wick
20 cases of Air Wick and 5 cases OMO by Jan 5 | omo | omo
Trix bars | trix | sign
Milky Way and Skittles | skittles | skittles
Milky Way and Skittles | mars | milky-way
everything but Lysol | skittles | skittles
Hershey’s Kisses and Comfort | comfort | sign
Fruity Cheerios and eFrutti | efrutti | sign
`;
for (const line of HAND.trim().split("\n").filter(mine)) {
  const [typed, id, right] = line.split(" | ");
  expect(drawn(typed, id) === right, `${typed}: ${drawn(typed, id)}, not ${right}`);
}

for (const line of wrong) console.error(line);
console.log(`photos${parts > 1 ? ` ${part}/${parts}` : ""}: ${count - wrong.length} of ${count}`);
if (wrong.length > 0) process.exitCode = 1;
