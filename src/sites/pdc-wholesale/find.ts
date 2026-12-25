import { fold, searchItems } from "../../kit/search";
import type { Item } from "./data";

/** What a buyer calls a whole shelf. "Eggs" stays off dairy so it leads with eggs, not cheese. */
const SHELF_WORDS: Record<string, string> = {
  fruit: "fruit produce",
  bananas: "banana fruit produce",
  "air-flown": "air flown produce",
  vegetables: "vegetable veggies produce",
  flowers: "garnish",
  dairy: "dairy",
  juice: "juice drink beverage",
  "ice-cream": "ice cream frozen dessert",
  "frozen-veg": "frozen",
  "frozen-meals": "frozen",
  beef: "beef meat",
  pork: "pork meat",
  poultry: "meat",
  seafood: "seafood",
  philippine: "fresh philippine filipino seafood",
  sauces: "sauce condiment",
  bread: "bread bakery",
  cookies: "cookies biscuits snacks",
  chips: "chips crisps snacks",
  chocolate: "chocolate candy",
  candy: "candy sweets",
  gum: "gum mints",
  drinks: "drinks beverage",
};

/** Other names for the very same item: trade names, and what it's called in Tagalog or on Guam. */
const ALSO: [shelf: RegExp, name: RegExp, words: string][] = [
  [/vegetables/, /cabbage chinese/, "napa nappa wombok"],
  [/vegetables/, /onion green/, "scallion spring onion"],
  [/vegetables/, /bokchoy/, "pechay pak choi"],
  [/vegetables/, /cilantro/, "coriander"],
  [/vegetables/, /daikon|lobok/, "white radish labanos"],
  [/vegetables/, /chayote/, "sayote"],
  [/vegetables/, /jicama/, "singkamas"],
  [/vegetables/, /taro/, "gabi suni"],
  [/vegetables/, /potato sweet/, "camote kamote"],
  [/vegetables/, /beans french/, "green beans haricots verts"],
  [/vegetables/, /kabocha/, "japanese pumpkin"],
  [/vegetables/, /mushroom portobello/, "portabella portabello"],
  [/air-flown/, /eggplant/, "talong"],
  [/air-flown/, /arugula/, "rocket"],
  [/fruit|air-flown|frozen-veg/, /strawberr|blackberr|blueberr|raspberr/, "berry"],
  [/beef/, /patties/, "burger hamburger beef patty"],
  [/bread/, /hamburger/, "burger buns"],
  [/beef/, /striploin/, "new york strip loin steak"],
  [/beef/, /ribeye|top sirloin/, "steak"],
  [/beef/, /franks/, "hot dog hotdog"],
  [/pork/, /hot links/, "sausage"],
  [/pork/, /belly/, "liempo"],
  [/poultry/, /party wings|midjoint wings|drumette/, "chicken wings"],
  [/poultry/, /fryer/, "whole chicken"],
  [/poultry/, /bone in thigh/, "chicken"],
  [/seafood/, /shrimp/, "prawn"],
  [/seafood/, /ezp/, "easy peel"],
  [/seafood/, /pnd/, "peeled deveined"],
  [/seafood/, /mahi|tilapia|tuna|hamachi|parrot|pompano/, "fish"],
  [/seafood/, /mahi/, "mahi mahi"],
  [/seafood/, /hamachi/, "yellowtail"],
  [/philippine/, /prawns/, "shrimp"],
  [/philippine/, /^(?!prawns)/, "fish"],
  [/philippine/, /rabbit fish/, "siganid"],
  [/philippine/, /lapu lapu/, "grouper"],
  [/philippine/, /galunggong/, "galonggong round scad"],
  [/philippine/, /talakitok/, "talikitok jack"],
  [/philippine/, /tanigue/, "tangigue wahu"],
  [/sauces/, /drizzle/, "dinanche denanche donne pepper"],
  [/sauces/, /calamansi/, "kalamansi"],
  [/sauces/, /ketchup/, "catsup"],
  [/sauces/, /^mars masterfoods pc /, "portion packets"],
  [/ice-cream/, /sherbet/, "sherbert"],
  [/dairy/, /cal sunshine/, "california"],
  [/dairy/, /whipping cream/, "heavy cream"],
  [/dairy/, /cheese (iws|sliced)/, "sliced cheese slices"],
  [/ice-cream/, /baskin/, "br 31"],
  [/juice/, /./, "home grown"],
  [/juice|frozen-veg/, /^(?!.*mango).*orange juice/, "oj"],
];

const texts = new Map<number, string>();
function textOf(item: Item): string {
  const known = texts.get(item.id);
  if (known) return known;
  const name = fold(`${item.brand} ${item.name}`);
  const also = ALSO.filter(([shelf, match]) => shelf.test(item.category) && match.test(name)).map(([, , words]) => words);
  const text = [item.brand, item.name, item.pack, SHELF_WORDS[item.category] ?? "", ...also].join(" ");
  texts.set(item.id, text);
  return text;
}

/** Brands PDC names on its site that have no items in the printed catalog. Pet food is one of its six categories. */
const NAMED_BRANDS = [
  { name: "Milk-Bone", match: /^(milk ?bones?|dog (food|treats?|biscuits?))\b/ },
  { name: "Meow Mix", match: /^(meow( ?mix)?|cat food)\b/ },
  { name: "Milk-Bone and Meow Mix", match: /^(pets?|pet (foods?|treats?))$/ },
  { name: "Suntory BOSS Coffee", match: /^(suntory|boss( ?coffee)?$)/ },
];
export const namedBrand = (query: string) => NAMED_BRANDS.find(({ match }) => match.test(fold(query)))?.name;

/** Everyday things the catalog has no line for, which a spelling guess would turn into something else. */
const NOT_LISTED = /^((french |steak |shoestring |frozen )*(fry|fries)|coke|coca ?cola|pepsi|clams?|calamari)$/;

/** One word that fits many shelves: what a buyer most likely means goes first, and the rest keep their order. */
const LEADS: [query: RegExp, shelf: RegExp, name: RegExp][] = [
  [/^prime$/, /drinks/, /^prime /],
  [/\bmilk$/, /dairy/, /^cal sunshine .*milk/],
  [/\bwings?$/, /poultry/, /wing|drumette/],
  [/\bthighs?\b/, /poultry/, /^(?!ground)/],
  [/^(oj|orange juice)$/, /juice/, /pure orange/],
  [/\bcheese slices?$/, /dairy/, /american/],
];
/** Not the same thing, but the catalog's nearest. Shown as "close to". */
const NEAREST: [query: RegExp, instead: string][] = [[/^(sushi|short grain|medium grain|japanese) rice$/, "calrose rice"]];

const SIZE_WORDS = /^(ounces?|gallons?|lbs|pounds?|count|inch(es)?|packs?|for|and|the|with)$/;
const stem = (word: string) => word.replace(/(ies|(?<=[oxz]|ch|sh)es|(?<!s)s)$/, "");

/** Closest first, from the shared search. `close` means nothing carries the words exactly as typed. */
export function findItems(items: Item[], query: string): { list: Item[]; close: boolean } {
  if (!query) return { list: items, close: false };
  if (namedBrand(query) || NOT_LISTED.test(fold(query))) return { list: [], close: false };
  const nearest = NEAREST.find(([match]) => match.test(fold(query)));
  if (nearest) return { list: searchItems(items, nearest[1], textOf), close: true };
  const lead = LEADS.find(([match]) => match.test(fold(query)));
  const leads = (item: Item) => (lead && lead[1].test(item.category) && lead[2].test(fold(`${item.brand} ${item.name}`)) ? 0 : 1);
  const list = searchItems(items, query, textOf).sort((a, b) => leads(a) - leads(b));
  const typed = fold(query)
    .split(" ")
    .filter((word) => /^[a-z]{3,}$/.test(word) && !SIZE_WORDS.test(word));
  const has = (item: Item, word: string) => {
    const text = fold(textOf(item));
    return ` ${text}`.includes(` ${stem(word)}`) || text.replace(/ /g, "").includes(stem(word));
  };
  const first = list[0];
  const close = first !== undefined && !typed.every((word) => has(first, word));
  // Four letters or fewer is too little to guess from: "beer" isn't beef.
  if (close && typed.some((word) => word.length < 5 && !has(first, word))) return { list: [], close: false };
  const [guess] = typed;
  if (!close || !guess || typed.length > 1) return { list, close };
  // A guess at one misspelled word: the word nearest in length first, so "brocolli" leads with broccoli, not broccolini.
  const gap = (item: Item) => Math.min(...fold(textOf(item)).split(" ").filter((word) => word.startsWith(guess.slice(0, 2))).map((word) => Math.abs(word.length - guess.length)));
  return { list: list.map((item) => ({ item, gap: gap(item) })).sort((a, b) => a.gap - b.gap).map((row) => row.item), close };
}
