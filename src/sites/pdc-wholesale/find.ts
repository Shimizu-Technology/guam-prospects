import { fold, searchItems } from "../../kit/search";
import { cutBase, cutLink, kindOf, readVerb } from "./cutting";
import type { Item } from "./data";

/** What a buyer calls a whole shelf. "Eggs" stays off dairy so it leads with eggs, not cheese. */
const SHELF_WORDS: Record<string, string> = {
  fruit: "fresh fruit produce",
  bananas: "banana fruit produce",
  "air-flown": "air flown produce",
  vegetables: "fresh vegetable veggies produce",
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
  [/vegetables/, /pepper (anaheim|jalapeno|poblanos|serrano|habanero)/, "chili chile hot peppers"],
  [/vegetables/, /basil|bay leaves|cilantro|mint|parsley|rosemary|thyme/, "herbs"],
  [/fruit/, /cantaloupe|honeydew|watermelon/, "melon"],
  [/frozen-veg/, /mango|strawberr|pineapple|peaches|blueberr/, "fruit"],
  [/frozen-veg/, /broccoli|corn|beans|peas|okra|carrots|italian blend|oriental/, "vegetables veggies"],
  [/fruit|air-flown|frozen-veg/, /strawberr|blackberr|blueberr|raspberr/, "berry"],
  [/beef/, /patties/, "burger hamburger beef patty"],
  [/bread/, /hamburger/, "burger buns"],
  [/beef/, /striploin/, "new york strip loin steak"],
  [/beef/, /ribeye|top sirloin/, "steak"],
  [/beef/, /short ribs/, "kalbi galbi"],
  [/beef/, /franks/, "hot dog hotdog"],
  [/pork/, /hot links/, "sausage"],
  [/pork/, /belly/, "liempo"],
  [/pork/, /butt/, "shoulder"],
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
  [/sauces/, /drizzle/, "hot sauce dinanche denanche donne pepper"],
  [/sauces/, /calamansi/, "kalamansi"],
  [/sauces/, /ketchup/, "catsup"],
  [/sauces/, /^mars masterfoods pc /, "portion packets"],
  [/ice-cream/, /sherbet/, "sherbert"],
  [/dairy/, /cal sunshine/, "california"],
  [/dairy/, /homogenized/, "whole milk"],
  [/dairy/, /reduced fat milk/, "2% milk"],
  [/dairy/, /cheddar|colby|monterey/, "cheese"],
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
const NOT_LISTED = /^((french |steak |shoestring |frozen )*(fry|fries)|coke|coca ?cola|pepsi|clams?|calamari|scallops?|((beef|pork|soup|marrow) )?bones?|energy drinks?|chocolate milk)$/;

/** One word that fits many shelves: what a buyer most likely means goes first, and the rest keep their order. */
const LEADS: [query: RegExp, shelf: RegExp, name: RegExp][] = [
  [/^prime$/, /drinks/, /^prime /],
  [/\bmilk$/, /dairy/, /^cal sunshine .*milk/],
  [/\bwings?$/, /poultry/, /wing|drumette/],
  [/\bthighs?\b/, /poultry/, /^(?!ground)/],
  [/^(oj|orange juice)$/, /juice/, /pure orange/],
  [/\bcheese slices?$/, /dairy/, /american/],
  [/^(straw|blue|rasp|black)berr(y|ies)$/, /fruit|air-flown/, /./],
  [/^(fresh )?(vegetables?|veggies)$/, /^vegetables$/, /./],
  [/^fresh (fruits?|produce)$/, /^(fruit|air-flown)$/, /./],
  [/^chocolates?$/, /^chocolate$/, /./],
  [/^steaks?$/, /beef/, /ribeye|striploin|top sirloin/],
  [/^pork loin$/, /pork/, /pork loin$/],
  [/^lemonade$|^coconuts?$/, /drinks/, /./],
];
/** Not the same thing, but the catalog's nearest. Shown as "close to". */
const NEAREST: [query: RegExp, instead: string][] = [
  [/^(sushi|short grain|medium grain|japanese) rice$/, "calrose rice"],
  [/^(almond|soy|coconut|non dairy|plant) milk$/, "oat milk"],
  [/^ahi( tuna)?$/, "tuna loin"],
  [/^ice(d)? coffee$/, "coffee"],
  [/^potato chips?$/, "chips"],
  [/^hot ?dog buns?$/, "burger buns"],
  [/^turkey (breasts?|legs?|wings?|thighs?)$/, "turkey"],
  [/^lamb (chops?|racks?|shanks?|shoulders?)$/, "lamb"],
];

/** Foods the catalog only has as a flavor of something else. The list says so before it shows those. */
const ONLY_A_FLAVOR =
  /^(butter|bacon|sour cream|honey|sugar|salt|vinegar|peanut butter|peanuts?|almonds?|coconuts?|cinnamon|caramel|truffles?|wasabi|seaweed|popcorn|cherr(y|ies)|pears?|guavas?|pomegranates?|pumpkins?|hazelnuts?|turmeric|tea|soda|garlic bread|yuzu|tortillas?)$/;
/** Shelves where a food's name is usually a flavor, so the food itself goes first. */
const FLAVORED = new Set(["cookies", "chips", "chocolate", "candy", "gum", "ice-cream", "drinks", "juice", "frozen-meals"]);
const MEANT_AS_SWEET = /choc|vanilla|cook|crea|caramel|gum|candy|mint|ice|juice|drink|water|coffee|smoothie/;

const SIZE_WORDS = /^(ounces?|gallons?|lbs|pounds?|count|inch(es)?|packs?|for|and|the|with|of)$/;
const stem = (word: string) => word.replace(/(?<=[oxz]|ch|sh)es$|(?<!s)s$/, "").replace(/ies?$|y$/, "i");
const tokensOf = (item: Item) => fold(textOf(item)).split(" ").map(stem);

export interface Found {
  list: Item[];
  /** Nothing carries the words exactly as typed. */
  close: boolean;
  /** Only flavored with it: "butter" finds butter lettuce and peanut butter bars. */
  flavorOnly?: boolean;
  /** Where the matches can be cut to order, and what each is called on that form. No name: too many to choose for the buyer. */
  cut?: { base: string; to: string }[];
  /** The search named the work ("chopped romaine"), which is a service and not an item. */
  asked?: { what: string; kind: "meat" | "vegetables" };
}

type Verb = ReturnType<typeof readVerb>;
/** Up to four to choose from. Past that ("beef"), the form's own list does the job. */
function cuts(list: Item[], verb: Verb): Found["cut"] {
  if (!list.slice(0, 3).some(cutBase) || list.filter((item) => cutBase(item)).length * 3 < list.length) return undefined;
  const all = [...new Set(list.flatMap((item) => cutBase(item) ?? []))];
  const whole = all.filter((base) => !base.startsWith("Ground"));
  // Ground meat is only the place to start when that's what they're after.
  const bases = verb?.meat === "grind" || (whole.length === 0 && !verb) ? all : whole;
  const [first] = bases;
  if (!first) return undefined;
  return bases.length <= 4 ? bases.map((base) => ({ base, to: cutLink(base, verb) })) : [{ base: "", to: cutLink("", verb, kindOf(first)) }];
}

/** Closest first, from the shared search. */
export function findItems(items: Item[], query: string): Found {
  const typed = query
    .replace(/\b(2|two) ?(%|percent)/i, "reduced fat")
    .replace(/\b(case|box|bag|pack|tub|sack)(e?s)? of\b/i, "")
    .replace(/^\s*cole ?slaw( mix)?\s*$/i, "shredded cabbage");
  const verb = typed ? readVerb(typed) : undefined;
  // "Burger blend" is ground beef, made to order.
  if (verb && /^((custom|burger|hamburger|beef|meat|house) )*(blend|grind)$/.test(fold(typed))) {
    const { list } = findByName(items, "ground beef");
    return { list, close: false, cut: [{ base: "Ground beef", to: cutLink("Ground beef", verb) }], asked: { what: "ground beef", kind: "meat" } };
  }
  let found = findByName(items, typed);
  // "Ground beef" and "sliced cheese" are items. "Chopped romaine" is romaine, and some work.
  if (verb?.rest && (found.close || found.list.length === 0)) {
    const plain = findByName(items, verb.rest);
    const cut = cuts(plain.list, verb);
    if (cut) return { ...plain, flavorOnly: false, cut, asked: { what: verb.rest, kind: cut[0]?.to.includes("kind=vegetables") ? "vegetables" : "meat" } };
    if (plain.list.length > 0) return { ...plain, close: true };
  }
  // A size the catalog doesn't print shouldn't hide the item.
  if (found.list.length === 0 && /\d/.test(typed)) {
    const plain = fold(typed.replace(/[\d./%]+ ?(lbs?|oz|ct|kg|g|ml|l|gal|pk|in|inch|pounds?|ounces?)?\b/gi, " "));
    if (plain) found = { ...findByName(items, plain), close: true };
  }
  if (!query || found.close || found.flavorOnly) return found;
  return { ...found, cut: cuts(found.list, verb) };
}

function findByName(items: Item[], query: string): Found {
  if (!query) return { list: items, close: false };
  const words = fold(query);
  if (namedBrand(query) || NOT_LISTED.test(words)) return { list: [], close: false };
  const nearest = NEAREST.find(([match]) => match.test(words));
  if (nearest) return { list: searchItems(items, nearest[1], textOf), close: true };
  const lead = LEADS.find(([match]) => match.test(words));
  const rank = (item: Item) =>
    lead && lead[1].test(item.category) && lead[2].test(fold(`${item.brand} ${item.name}`)) ? 0 : FLAVORED.has(item.category) && !MEANT_AS_SWEET.test(words) ? 2 : 1;
  const typed = words.split(" ").filter((word) => /^[a-z]{3,}$/.test(word) && !SIZE_WORDS.test(word));
  let list = searchItems(items, query, textOf);
  // "Ham" is ham, not hamachi. Until a whole word is typed, the start of one still counts.
  const whole = typed.length > 0 && words !== "choco" ? list.filter((item) => typed.every((word) => tokensOf(item).includes(stem(word)))) : [];
  if (whole.length > 0) list = whole;
  list = list.map((item) => ({ item, at: rank(item) })).sort((a, b) => a.at - b.at).map((row) => row.item);
  const has = (item: Item, word: string) => {
    const text = fold(textOf(item));
    const start = stem(word).replace(/i$/, "");
    return ` ${text}`.includes(` ${start}`) || text.replace(/ /g, "").includes(start);
  };
  const first = list[0];
  const close = first !== undefined && !typed.every((word) => has(first, word));
  // Four letters or fewer is too little to guess from: "beer" isn't beef.
  if (close && typed.some((word) => word.length < 5 && !has(first, word))) return { list: [], close: false };
  const [guess] = typed;
  if (!close || !guess || typed.length > 1) return { list, close, flavorOnly: list.length > 0 && ONLY_A_FLAVOR.test(words) };
  // A guess at one misspelled word: the word nearest in length first, so "brocolli" leads with broccoli, not broccolini.
  const gap = (item: Item) => Math.min(...fold(textOf(item)).split(" ").filter((word) => word.startsWith(guess.slice(0, 2))).map((word) => Math.abs(word.length - guess.length)));
  return { list: list.map((item) => ({ item, gap: gap(item) })).sort((a, b) => a.gap - b.gap).map((row) => row.item), close };
}
