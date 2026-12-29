/**
 * The front page's search says "On the site: chicken", so the site has to say chicken. Every name,
 * line and product in a card.json is looked up, word for word, in what that site shows. Words in
 * brackets are only for searching and are never repeated, so they aren't checked here.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { checkedCard } from "../../../scripts/cards.ts";
import { bracketed, listed, wordsOf } from "./find.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

/** Where each site keeps what it shows. Not its search files: those are full of words for things it doesn't have. */
const SHOWS = {
  "american-bakery": ["data.ts", "pages/*.tsx", "index.tsx", "Buns.tsx", "Shelf.tsx"],
  archway: ["data.ts", "products.json", "pages/*.tsx", "index.tsx", "Drink.tsx"],
  cosmos: ["names.ts", "makers.ts", "Packs.tsx", "Displays.tsx", "Stage.tsx", "index.tsx"],
  "crown-bakery": ["menu.json", "cakes.json", "menu.ts", "opening.ts", "Home.tsx", "Pages.tsx", "Frame.tsx", "DonutWeek.tsx"],
  "ecolab-guam": ["data.ts", "pages/*.tsx", "components/Layout.tsx", "components/StripChart.tsx"],
  evertrade: ["data/items.json", "lib.ts", "lids.ts", "fit.ts", "parts.tsx", "pages/*.tsx", "index.tsx"],
  foremost: ["range.json", "data.ts", "places.ts", "pages/*.tsx", "index.tsx"],
  idi: ["catalog.json", "data.ts", "Stage.tsx", "pages/*.tsx", "index.tsx"],
  "luen-fung": ["catalog.json", "facts.ts", "pages.tsx", "index.tsx", "lettering.json", "Truck.tsx", "Cargo.tsx"],
  mbi: ["products.json", "hours.ts", "kinds.ts", "pages/*.tsx", "index.tsx"],
  "pacific-grocers": ["data.ts", "HomePage.tsx", "LinesPage.tsx", "SiteChrome.tsx"],
  "pacific-produce": ["items.json", "data.ts", "tray.json", "parts.tsx", "pages/*.tsx"],
  "pdc-wholesale": ["catalog.json", "cuts.json", "data.ts", "groups.ts", "floor.ts", "Home.tsx", "Items.tsx", "Contact.tsx", "parts.tsx"],
  "pepsi-guam": ["data.ts", "Counter.tsx", "HomePage.tsx", "RangePage.tsx", "FountainPage.tsx", "HarmonPage.tsx", "Layout.tsx"],
  "quality-distributors": ["data.ts", "pages/*.tsx", "Shell.tsx"],
  spe: ["copy.ts", "goods.ts", "pages/*.tsx"],
  "triple-j-five-star": ["data.ts", "episodes.ts", "pages/*.tsx", "index.tsx", "site.json"],
};
/** Said shorter than the site says it, or joined from two of its lines. The site's own line has to stay. */
const SHORTER = {
  "supplied the military until 2014": "military’s prime vendor for food on Guam until early 2014",
  // On the truck, under "Call for free delivery".
  "free delivery for Guam restaurants and hotels": "For Guam restaurants and hotels",
  // The first of the islands in the list that follows.
  "we export by air cargo and by sea to Saipan": "We export by air cargo and by sea to",
};

const spelled = (text) => ` ${wordsOf(text).join(" ")} `;
/** The strings and page text of a file, without its comments and tags. */
const linesOf = (code) =>
  code
    .replace(/\/\*[\s\S]*?\*\/|(?<![:"'\w])\/\/.*$/gm, "")
    .replace(/<\/?[A-Za-z][^<>]*>|\{" "\}/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&rsquo;/g, "’")
    .split(/["`{}[\]=;|]+/)
    .map(spelled);

const shown = JSON.parse(read("src/pages/landing/shown.json"));
const sites = [
  ...Object.keys(SHOWS).map((id) => ({ id, card: `src/sites/${id}/card.json`, lines: SHOWS[id].flatMap((glob) => fs.globSync(`src/sites/${id}/${glob}`, { cwd: root })).flatMap((file) => linesOf(read(file))) })),
  ...["ambros", "current", "gbc", "puzzle"].map((id) => ({ id, card: `src/pages/landing/cards/${id}.json`, lines: shown[id].map(spelled) })),
];

test("every card is checked", () => {
  const cards = [...fs.globSync("src/sites/*/card.json", { cwd: root }), ...fs.globSync("src/pages/landing/cards/*.json", { cwd: root })];
  assert.deepEqual(cards.sort(), sites.map((site) => site.card).sort(), "add the new site, and the files it shows things from, to SHOWS");
});

for (const { id, card, lines } of sites) {
  test(`${id}: its card only promises what its site shows`, () => {
    const { names, is, words } = JSON.parse(read(card));
    const claims = [...listed(names), ...[...listed(is), ...listed(words)].map((text) => bracketed(text).shown)];
    const absent = claims.filter((claim) => !lines.some((line) => line.includes(spelled(SHORTER[claim] ?? claim))));
    assert.deepEqual(absent, [], `not on the ${id} site in these words`);
  });
}

test("a field the page doesn't use can't ride along into the public build", () => {
  for (const { card } of sites) checkedCard(card, JSON.parse(read(card)));
  assert.throws(() => checkedCard("card.json", { label: "A", internalNote: "private" }), /internalNote/);
});

test("a made-up word is caught", () => {
  for (const { lines } of sites) assert.ok(!lines.some((line) => line.includes(spelled("dragon sausage"))));
  const triple = sites.find((site) => site.id === "triple-j-five-star");
  for (const word of ["chicken", "seafood"]) assert.ok(!triple.lines.some((line) => line.includes(spelled(word))), word);
});
