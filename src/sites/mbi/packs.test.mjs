// Run: node --test src/sites/mbi/packs.test.mjs
// packs.json is what each photographed pack has printed on it. A photo may stand only by that flavor, type and size.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { HOURS, PRODUCTS, productById } from "./hours.ts";
import { find } from "./last.ts";
import { askAbout } from "./message.ts";

const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const packs = JSON.parse(read("./packs.json"));
const photos = Object.keys(JSON.parse(read("./images.config.json")).images ?? JSON.parse(read("./images.config.json"))).filter((name) => name.startsWith("pack-"));
const shown = HOURS.flatMap((hour) => hour.on);
const words = (text) => text.toLowerCase().replace(/&/g, "and").match(/[a-z]+/g) ?? [];

test("every photo has what is printed on its pack written down", () => {
  assert.ok(photos.length >= 17, `${photos.length} photos`);
  assert.deepEqual(photos.map((name) => name.slice(5)).sort(), Object.keys(packs).sort());
});

test("a photo stands only by the flavor, type and size on its pack", () => {
  for (const { id, label, pack, kind, also } of shown) {
    const print = packs[pack];
    if (!print) continue;
    const p = productById(id);
    assert.equal(p.brand, print.listed ?? print.brand, id);
    for (const word of words(also ? `${p.name} ${productById(also).name}` : p.name)) assert.ok(words(print.words).includes(word) || word === "sheets", `${id}: "${word}" isn't on the pack`);
    if (p.pack) assert.ok(print.sizes.includes(p.pack), `${id}: ${p.pack} isn't the size on the pack`);
    if (!p.kinds) continue;
    // One of several: the label and the message both say which. All of them on show: neither needs to.
    if (p.kinds.every((one) => print.kinds?.includes(one))) continue;
    assert.deepEqual(print.kinds, [kind], id);
    assert.ok(p.kinds.includes(kind), `${id}: ${kind} isn't listed`);
    assert.ok(words(kind).every((word) => words(label).some((said) => said.startsWith(word))), `${id}: "${label}" doesn't say ${kind}`);
    assert.deepEqual(askAbout(p, undefined, kind).about.at(-1), ["Kind", kind]);
  }
});

test("a search for another flavor, type or size shows names and no photo", () => {
  for (const [typed, id] of [
    ["Palmolive Ultra Oxy", "palmolive-dish-liquid"],
    ["Fabuloso Spring Fresh", "fabuloso-multi-purpose-cleaner"],
    ["Sunkist apple juice", "sunkist-premium-juice"],
    ["Ube Langka ice cream", "magnolia-gold-label-ube-ice-cream"],
    ["Assam black tea can", "t-grand-assam-black-tea"],
    ["Dial 8 pack", "dial-bar-soap"],
  ]) {
    const { items, like } = find(PRODUCTS, typed);
    assert.ok([...items, ...like].some((p) => p.id === id), typed);
  }
  // Rows of names, whatever was typed: the list has no way to draw a pack.
  assert.doesNotMatch(read("./pages/Range.tsx"), /SitePhoto|getPrivateImage|pack-/);
});
