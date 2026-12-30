// Run: node --test src/sites/pacific-grocers/photo.test.mjs
// A photo stands over what they wrote only when it's that flavor, type and size. Otherwise the gap stays and the tag answers in words.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo } from "./answer.ts";
import { PUBLISHED_ITEMS } from "./data.ts";
import { rulesOut } from "./answer.ts";
import { isOnlyClose, photoFits, shelfIsBare } from "./photo.ts";
import { PRINTED, SPELLED, sizesIn } from "./printed.ts";
import { loadReading } from "./reading.ts";

await loadReading();
/** The photos on Home for a line, or none. */
const shown = (typed) => {
  const answer = answerTo(typed, true);
  return "items" in answer && photoFits(answer, typed) ? answer.items.map((item) => item.id) : [];
};

test("another flavor, type, size or package than ours has no photo", () => {
  for (const typed of [
    "treet turkey", "hot and spicy treet", "treet low sodium", "treet 24 pack", "treet 12 oz",
    "vienna bbq", "barbecue vienna sausage", "jalapeño vienna sausage", "smoked vienna sausage", "vienna sausage 4.6 oz", "vienna sausage in beef broth",
    "beef stew 15 oz", "beef stew 24 oz", "chicken stew", "potted meat 5.5 oz", "premium luncheon meat turkey", "luncheon meat 12oz", "corned beef hash",
    "arizona green tea", "arizona kiwi strawberry", "diet arizona mucho mango", "mucho mango 23 oz can", "arizona watermelon can", "arizona fruit punch gallon", "arizona lemonade 23 oz",
    "clorox bleach", "clorox wipes", "clorox toilet bowl cleaner lavender", "clorox toilet bowl cleaner 2 pack",
  ])
    assert.deepEqual(shown(typed), [], typed);
});

const SHORT = { "arizona-fruit-punch": "fruit punch", "arizona-watermelon": "arizona watermelon", "arizona-mucho-mango": "mucho mango", "arizona-golden-bear": "golden bear", "clorox-toilet-bowl-bleach": "clorox toilet bowl cleaner" };
/** The four ways a number and its unit are written. */
const written = (n, unit) => [`${n} ${unit}`, `${n}${unit}`, `${n}-${unit}`, `${n} ${unit.toUpperCase()}`];

test("a photo needs the number and the unit on its label, however the unit is spelled", () => {
  assert.deepEqual(Object.keys(PRINTED).sort(), PUBLISHED_ITEMS.filter((item) => /oz/.test(item.unitShown)).map((item) => item.id).sort());
  let checked = 0;
  for (const [id, own] of Object.entries(PRINTED)) {
    const item = PUBLISHED_ITEMS.find((each) => each.id === id);
    assert.ok(own.some(({ n, unit }) => unit === "floz" && item.unitShown.startsWith(`${n} fl oz`)), id);
    // Every printed number, and a few more, with every spelling of every unit, before the name and after it.
    for (const n of new Set([...own.map((size) => size.n), 1, 2, 20])) {
      for (const [unit, ways] of Object.entries(SPELLED)) {
        const ours = own.some((size) => size.n === n && (size.unit === unit || (unit === "oz" && size.unit === "floz")));
        for (const line of ways.flatMap((way) => written(n, way)).flatMap((size) => [`${SHORT[id]} ${size}`, `${size} ${SHORT[id]}`])) {
          assert.deepEqual(sizesIn(line), [{ n, unit }], line);
          assert.equal(photoFits({ kind: "found", items: [item] }, line), ours, line);
          checked += 1;
        }
      }
    }
    for (const line of [`${SHORT[id]} ${own[0].n} oz`, `${SHORT[id]} ${own[0].n} fl oz`, `${own[0].n}oz ${SHORT[id]}`]) assert.deepEqual(shown(line), [id], line);
  }
  assert.ok(checked > 10_000, `${checked}`);
});

test("what Search finds for a wrong unit has no photo either", () => {
  for (const [unit, ways] of Object.entries(SPELLED)) {
    if (unit === "oz" || unit === "floz") continue;
    for (const way of ways) for (const line of [`fruit punch 20 ${way}`, `mucho mango 1 ${way}`]) assert.deepEqual(shown(line), [], line);
  }
});

test("a size in words, a fraction or a case count is read for what it is", () => {
  const read = { "half a litre": [0.5, "l"], "1/2 liter": [0.5, "l"], "1\u00bd \u2113": [1.5, "l"], "twenty-five ml": [25, "ml"], "one litre": [1, "l"], "a litre of punch": [null, "l"], "1,5 L": [1.5, "l"], ".5l": [0.5, "l"], "500\u3396": [500, "ml"], "2x1l": [1, "l"], "24/20 oz": [20, "oz"], "12/20 oz": [20, "oz"], "1\u2011litre": [1, "l"], "20 FL. OZ.": [20, "floz"] };
  for (const [line, [n, unit]] of Object.entries(read)) assert.deepEqual(sizesIn(line), [{ n, unit }], line);
  for (const line of ["20 cases", "6-pack", "5 pm", "20 large", "size L", "20 people", "2 lots", "3 glasses", "treet"]) assert.deepEqual(sizesIn(line), [], line);
  for (const line of ["mucho mango 1 litre", "fruit punch 20 L", "arizona 1 litre", "fruit punch one litre", "a litre of fruit punch", "fruit punch 20 oz or 1 litre"]) assert.deepEqual(shown(line), [], line);
});

test("what they name exactly has its own photo and no other", () => {
  const one = {
    treet: "armour-treet", "treet original": "armour-treet", "5 cases of treet": "armour-treet", "potted meat": "armour-potted-meat", "beef stew": "armour-beef-stew",
    "original vienna sausage": "armour-vienna-original", "chicken vienna sausage 6 pack": "armour-vienna-chicken", "premium luncheon meat pork": "armour-premium-luncheon",
    "fruit punch 20 oz": "arizona-fruit-punch", "arizona watermelon": "arizona-watermelon", "mucho mango": "arizona-mucho-mango", "golden bear 22 oz": "arizona-golden-bear", "arizona light lemonade": "arizona-golden-bear",
    "Tall cans, not bottles": "arizona-golden-bear", "clorox rain clean 24 oz": "clorox-toilet-bowl-bleach", "treet and rice": "armour-treet", "do you have treet tomorrow": "armour-treet",
  };
  for (const [typed, id] of Object.entries(one)) assert.deepEqual(shown(typed), [id], typed);
});

test("with no answer to show, or a no in the line, nothing is left on the shelf beside their words", () => {
  const bare = (typed) => shelfIsBare(answerTo(typed, true), typed, rulesOut(typed));
  for (const typed of ["clorox toilet bowl cleaner lavender", "rice, no Treet", "no treet", "no mango arizona", "vienna bbq", "beef stew 15 oz", "arizona green tea", "spam", "rice"]) assert.equal(bare(typed), true, typed);
  for (const typed of ["treet", "vienna sausage", "arizona", "Tall cans, not bottles"]) assert.equal(bare(typed), false, typed);
});

test("plain lemonade gets the closest, not an exact match", () => {
  const close = (typed) => isOnlyClose(answerTo(typed, true), typed);
  for (const typed of ["lemonade", "arizona lemonade", "lite lemonade"]) assert.equal(close(typed), true, typed);
  for (const typed of ["golden bear", "strawberry lemonade", "jack nicklaus lemonade", "treet"]) assert.equal(close(typed), false, typed);
});

test("a brand or a kind alone shows all of it", () => {
  assert.equal(shown("armour").length, 6);
  assert.equal(shown("arizona").length, 4);
  assert.deepEqual(shown("vienna sausage"), ["armour-vienna-original", "armour-vienna-chicken"]);
});

test("every item has a photo of its own, named for it", () => {
  const images = JSON.parse(fs.readFileSync(new URL("./images.config.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(images).filter((name) => name.startsWith("pack-")).sort(), PUBLISHED_ITEMS.map((item) => `pack-${item.id}`).sort());
  for (const item of PUBLISHED_ITEMS) assert.ok(JSON.stringify(images[`pack-${item.id}`]).includes(item.id), item.id);
});
