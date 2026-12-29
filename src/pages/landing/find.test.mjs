/** Every search the graders tried, and what each must and mustn't bring up. Reads all the cards, held or not. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { findPieces } from "./find.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const files = [...fs.globSync("src/sites/*/card.json", { cwd: root }), ...fs.globSync("src/pages/landing/cards/*.json", { cwd: root })];
const cards = files.map((file) => {
  const card = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  const id = file.endsWith("card.json") ? path.basename(path.dirname(file)) : path.basename(file, ".json");
  return { ...card, id, name: card.label };
});
cards.sort((a, b) => a.order - b.order);
const extra = Object.fromEntries(cards.map((card) => [card.id, card]));
const hits = (query) => findPieces(cards, query, extra);
const ids = (query) => hits(query).map((hit) => hit.item.id);
const note = (query, id) => hits(query).find((hit) => hit.item.id === id)?.note;

const [AB, ARCH, COS, CROWN, ECO, EVER, FORE, IDI, LF, MBI, PG, PP, PDC, PEPSI, QD, SPE, TJ] = [
  "american-bakery", "archway", "cosmos", "crown-bakery", "ecolab-guam", "evertrade", "foremost", "idi", "luen-fung", "mbi",
  "pacific-grocers", "pacific-produce", "pdc-wholesale", "pepsi-guam", "quality-distributors", "spe", "triple-j-five-star",
];

/** Exactly these, in any order. */
const ONLY = {
  "pepsi cola": [PEPSI], "s p e": [SPE], "s.p.e.": [SPE], "lung fung": [LF], "5 star": [TJ], "triple j 5 star": [TJ], tj: [TJ], jjj: [TJ],
  ppc: [PP], qd: [QD], qdi: [QD], payless: [PDC], "pay less": [PDC], cheerios: [COS], omo: [COS], sunsilk: [COS], skittles: [COS, PDC],
  gatorade: [PEPSI], "7up": [PEPSI], "7 up": [PEPSI], heinz: [LF, MBI], "frito lay": [MBI], sprite: [FORE], toothpaste: [MBI],
  "twelve pack": ["current"], "12 pack": ["current"], "birthday cake": [CROWN], doughnuts: [CROWN, IDI], donut: [CROWN, IDI],
  "bakery in guam": [AB, CROWN, IDI], bakery: [AB, CROWN, IDI], bakry: [AB, CROWN, IDI], miso: [LF, SPE], ramen: [LF, SPE], sushi: [LF],
  napkins: [ARCH, EVER, LF], cola: [FORE, PEPSI], pepsi: [PEPSI], idi: [IDI], mbi: [MBI], zzzz: [], plumber: [], goat: [],
  // Names
  "tokyo mart": [SPE], ambrose: ["ambros"], ambross: ["ambros"], paylless: [PDC],
  // Said or spaced another way
  spam: [PP, PG], pandesal: [AB, CROWN], kimchee: [LF], "kim chee": [LF], "mtn dew": [PEPSI], shoyu: [LF, SPE], rootbeer: [FORE, PEPSI], quat: [ECO],
  guahan: ["puzzle"], cab: [TJ], bball: ["gbc"], boba: [LF], "bubble tea": [LF], calrose: [LF, PDC], styrofoam: [EVER, LF], "spare ribs": [LF, PDC, QD],
  "where can i buy donuts": [CROWN, IDI], "ube ice cream": [MBI], "frozen chicken": [PP, IDI], beer: ["ambros", "current"],
  budweiser: ["ambros", "current"], "bud light": ["ambros", "current"], whisky: ["ambros"], whiskey: ["ambros"], vodka: ["ambros"],
  // Short words aren't slips of other short words, and nobody here has these
  poke: [], "party supplies": [], pampers: [], "wine glasses": [EVER], "dog treats": [PDC], sashimi: [], janitorial: [],
  // Not on their way to short ribs, Gatorade or salmon
  shoes: [], gas: [], salon: [], constructor: [], tortillas: [QD, LF],
};
/** At least these, and none of those. */
const SOME = {
  chips: [[MBI, PDC, QD, LF], [CROWN]],
  chicken: [[QD, PP, LF, PDC, MBI, IDI], [CROWN, TJ, PG]],
  eggs: [[QD, PDC, IDI], []],
  veggies: [[PDC, PP, IDI, SPE, QD, LF], []],
  pastries: [[AB, CROWN, IDI, QD], []],
  "hot dogs": [[TJ, PP, LF], [PDC]],
  tuna: [[QD, PP, LF, PDC], []],
  pizza: [[MBI, QD, LF], []],
  paper: [[EVER, LF, "ambros"], [PP, SPE, QD]],
  "paper goods": [["ambros"], [QD]],
  icecream: [[MBI, FORE, PDC, LF], [EVER, TJ]],
  "frozen food": [[QD, SPE, IDI], [PG]],
  produce: [[PP, PDC, IDI, LF], [PG]],
  detergent: [[COS, MBI, ECO], []],
  water: [[FORE, PEPSI, MBI, TJ, QD, PDC], ["gbc"]],
  fruit: [[PDC, PP, IDI, SPE], []],
  meat: [[TJ, PP, QD, LF, PDC, MBI, IDI], ["gbc"]],
  seafood: [[QD, LF, PDC, IDI, SPE, MBI], [TJ]],
  tea: [[ARCH, SPE, COS, MBI, FORE, PEPSI, "ambros"], ["gbc"]],
  wine: [["ambros"], [SPE, PP]],
  coffee: [[ARCH, MBI], []],
  "local bread": [[AB, CROWN, IDI], []],
  "coffee machine repair": [[ARCH], []],
  distributor: [[QD, FORE, LF, SPE, COS, MBI, PP, PDC, PG, IDI, "ambros"], [CROWN, "gbc"]],
  wholesale: [[QD, FORE, LF, SPE, COS, MBI, PP, PDC, PG, IDI, TJ, AB, CROWN, EVER], ["gbc", "puzzle", "current"]],
  military: [[QD, FORE, TJ], []],
  schools: [[AB], [PP]],
  "donuts and coffee": [[CROWN, ARCH], []],
  "fresh chicken": [[PP], []],
};
/** Comes first. */
const FIRST = {
  ambros: "ambros", current: "current", pepsi: PEPSI, foremost: FORE, coke: FORE, crown: CROWN, "beverage source": ARCH, archway: ARCH, "guam basketball": "gbc",
  basketball: "gbc", supplies: ARCH, ice: PEPSI, "tano y tasi": "puzzle", puzzle: "puzzle", quality: QD, "pacific grocers": PG, "pacific produce": PP, bakery: AB, coffee: ARCH, amb: "ambros", "fresh fish": SPE,
};

for (const [query, want] of Object.entries(ONLY)) test(`"${query}" finds only what it should`, () => assert.deepEqual(ids(query).sort(), [...want].sort()));
for (const [query, [want, not]] of Object.entries(SOME)) {
  test(`"${query}" finds enough, and nothing it shouldn't`, () => {
    const got = ids(query);
    assert.deepEqual(want.filter((id) => !got.includes(id)), [], "missing");
    assert.deepEqual(not.filter((id) => got.includes(id)), [], "wrong");
  });
}
for (const [query, want] of Object.entries(FIRST)) test(`"${query}" puts ${want} first`, () => assert.equal(ids(query)[0], want));

test("the card says what matched, in the site's words, when its caption doesn't", () => {
  const says = {
    "bakery american-bakery": undefined, "bakery idi": "breads and pastries", "payless pdc-wholesale": "Payless Distribution Center", "tokyo mart spe": "Tokyo Mart",
    "frito lay mbi": "Frito-Lay", "chicken quality-distributors": "chicken", "spam pacific-grocers": "luncheon meat", "dish soap mbi": "dish liquid",
    "military quality-distributors": "supplied the military until 2014", "stores mbi": "hotels, restaurants and stores on Guam and in the Northern Marianas",
    // Never one item that a price sheet covers, as if it were in stock
    "cheddar idi": "cheese and sour cream", "oranges idi": "fresh fruit, vegetables and eggs",
    // Things, never joined to what a business is
    "bread for hotels pdc-wholesale": "bread", "donuts and cookies crown-bakery": "donuts, cookies",
  };
  for (const [key, text] of Object.entries(says)) {
    const at = key.lastIndexOf(" ");
    assert.equal(note(key.slice(0, at), key.slice(at + 1)), text && `On the site: ${text}`, key);
  }
});
test("a search for fresh food never answers with frozen", () => {
  for (const query of ["fresh chicken", "fresh fish", "Fresh vegetables"]) for (const hit of hits(query)) assert.doesNotMatch(hit.note ?? "", /frozen/i, query);
});
test("a long search takes no longer than a short one", () => {
  const started = performance.now();
  hits("zz,".repeat(500));
  hits(Array.from({ length: 26 }, (_, i) => String.fromCharCode(97 + i).repeat(2)).join(","));
  assert.ok(performance.now() - started < 400);
});
test("nicknames find a site and are never repeated", () => {
  for (const [query, id] of [["qd", QD], ["tj", TJ], ["ppc", PP], ["gbc", "gbc"], ["tano tasi", "puzzle"]]) assert.equal(note(query, id), undefined, query);
  assert.equal(note("coke", FORE), "On the site: Coca-Cola");
});
test("nothing typed, or only \"guam\", is every site", () => {
  for (const query of ["", "  ", "guam", "in guam"]) assert.equal(ids(query).length, cards.length);
});
test("every letter on the way to a word leaves something to see", () => {
  for (const word of ["bakery", "ambros", "pepsi", "chicken", "doughnuts", "seafood", "budweiser"]) for (let n = 1; n <= word.length; n += 1) assert.ok(ids(word.slice(0, n)).length > 0, word.slice(0, n));
});
test("no alcohol words for S.P.E. or Pacific Produce", () => {
  for (const id of [SPE, PP]) assert.doesNotMatch(`${JSON.stringify(extra[id])}`, /beer|wine|sake\b|liquor|spirits|whisk|vodka|rum\b|alcohol/i);
});
