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
  "bakery in guam": [AB, CROWN, IDI], bakery: [AB, CROWN, IDI], bakry: [AB, CROWN, IDI], miso: [LF, SPE], ramen: [LF, SPE], sushi: [LF, SPE],
  boba: [ARCH, LF], napkins: [ARCH, EVER, LF], cola: [FORE, PEPSI], pepsi: [PEPSI], idi: [IDI], mbi: [MBI], zzzz: [], plumber: [], goat: [],
};
/** At least these, and none of those. */
const SOME = {
  chips: [[MBI, PDC, QD, LF], [CROWN]],
  chicken: [[QD, TJ, PP, LF, PDC, MBI, IDI], [CROWN]],
  eggs: [[QD, PDC, IDI], []],
  veggies: [[PDC, PP, IDI, SPE, QD, LF], []],
  pastries: [[AB, CROWN, IDI, QD], []],
  "hot dogs": [[TJ, PDC, PP, LF], []],
  tuna: [[QD, PP, LF, PDC], []],
  pizza: [[MBI, QD, LF], []],
  paper: [[EVER, LF], [PP, SPE, QD]],
  detergent: [[COS, MBI, ECO], []],
  water: [[FORE, PEPSI, MBI, TJ, QD, LF, PDC], ["gbc"]],
  fruit: [[PDC, PP, IDI, SPE], []],
  meat: [[TJ, PP, QD, LF, PDC, MBI, IDI], ["gbc"]],
  seafood: [[QD, LF, PDC, TJ, IDI, SPE, MBI], []],
  tea: [[ARCH, SPE, COS, MBI, FORE, PEPSI], ["gbc", "ambros"]],
  beer: [["ambros", "current"], [SPE, PP]],
  wine: [["ambros"], [SPE, PP]],
  coffee: [[ARCH, MBI], []],
  distributor: [[QD, FORE, LF, SPE, COS, MBI, PP, PDC, PG, IDI, "ambros"], [CROWN, "gbc"]],
};
/** Comes first. */
const FIRST = {
  ambros: "ambros", current: "current", pepsi: PEPSI, foremost: FORE, coke: FORE, crown: CROWN, "beverage source": ARCH, archway: ARCH, "guam basketball": "gbc",
  basketball: "gbc", "tano y tasi": "puzzle", puzzle: "puzzle", quality: QD, "pacific grocers": PG, "pacific produce": PP, bakery: AB, coffee: ARCH, amb: "ambros",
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

test("the card says what matched when its caption doesn't", () => {
  assert.equal(note("bakery", IDI), "Has: bakery items");
  assert.equal(note("bakery", AB), undefined);
  assert.equal(note("payless", PDC), "Pay-Less Distribution Center");
  assert.equal(note("frito lay", MBI), "Has: Frito-Lay chips");
  assert.equal(note("qd", QD), undefined);
});
test("nothing typed, or only \"guam\", is every site", () => {
  for (const query of ["", "  ", "guam", "in guam"]) assert.equal(ids(query).length, cards.length);
});
test("every letter on the way to a word leaves something to see", () => {
  for (const word of ["bakery", "ambros", "pepsi", "chicken", "doughnuts", "seafood"]) for (let n = 1; n <= word.length; n += 1) assert.ok(ids(word.slice(0, n)).length > 0, word.slice(0, n));
});
test("no alcohol words for S.P.E. or Pacific Produce", () => {
  for (const id of [SPE, PP]) assert.doesNotMatch(`${extra[id].names} ${extra[id].is} ${extra[id].words}`, /beer|wine|sake|liquor|spirits|whisk|vodka|rum\b|alcohol/i);
});
