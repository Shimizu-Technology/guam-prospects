// Run: node --test src/sites/mbi/find.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { find } from "./find.ts";

const products = JSON.parse(fs.readFileSync(new URL("./products.json", import.meta.url), "utf8"));
const ids = (query) => find(products, query).items.map((p) => p.id);

test("words for a whole kind of product find it", () => {
  for (const [query, id, least] of [
    ["dairy", "anchor-uht-milk", 12],
    ["cleaning", "fabuloso-multi-purpose-cleaner", 5],
    ["drinks", "sunkist-premium-juice", 15],
    ["Fonterra", "anchor-pure-new-zealand-butter-unsalted", 8],
    ["snacks", "lays-potato-chips", 15],
    ["frozen", "fish", 15],
    ["baking", "white-king-bibingka-mix", 5],
  ]) {
    assert.ok(ids(query).includes(id), query);
    assert.ok(ids(query).length >= least, `${query}: ${ids(query).length}`);
  }
});

test("things MBI doesn't list find nothing", () => {
  for (const query of ["pork", "flour", "spam", "coke", "mahi", "mop", "rice", "salmon", "shrimp", "eggs", "sugar", "bacon", "tuna", "bread", "cheetos", "funyuns"]) assert.deepEqual(ids(query), [], query);
});

test("cheese is cheese, not milk", () => {
  assert.ok(ids("cheese").length > 0);
  assert.ok(ids("cheese").every((id) => !id.includes("milk")));
});

test("names are found however they're typed", () => {
  for (const [query, id] of [["catsup", "heinz-tomato-ketchup"], ["kitkat", "hersheys-more-bars"], ["ox and palm", "ox-palm-corned-beef"], ["kapiti", "kapiti-pakari-cheddar"], ["t grand", "t-grand-assam-black-tea"], ["coffeemate", "coffee-mate-powder-creamer"], ["chicken", "poultry"], ["seafood", "fish"]]) {
    const found = find(products, query);
    assert.ok(found.items.some((p) => p.id === id), query);
    assert.equal(found.close, false, query);
  }
  assert.equal(ids("orange juice").length, 2);
  assert.ok(find(products, "ice cream").items.every((p) => p.group === "Ice cream and frozen treats"));
});

test("a misspelling is offered as a close match", () => {
  for (const [query, id] of [["heniz", "heinz-tomato-ketchup"], ["spagetti", "fiesta-spaghetti"], ["detergant", "palmolive-dish-liquid"], ["lasanga", "stouffers-lasagna-with-meat-sauce-party-size"]]) {
    const found = find(products, query);
    assert.ok(found.items.some((p) => p.id === id), query);
    assert.equal(found.close, true, query);
  }
});
