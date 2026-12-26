import { fold, searchItems } from "../../kit/search";
import { cutBase, cutLink, kindOf, readVerb } from "./cutting";
import type { Item } from "./data";
import { hasSize, readSizes } from "./sizes";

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
  [/pork/, /feet|ears|snout|stomach|hocks/, "pig"],
  [/frozen-veg/, /corn/, "sweet"],
  [/gum/, /\bsf\b/, "sugar free sugarless"],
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
  [/sauces/, /mayonnaise/, "mayo"],
  [/seafood/, /cooked/, "precooked"],
  [/frozen-veg/, /^signature select frozen|^mity fresh frozen|iqf/, "frozen"],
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
const NOT_LISTED = /^((french |steak |shoestring |frozen )*(fry|fries)|coke|coca ?cola|pepsi|clams?|calamari|scallops?|((beef|pork|soup|marrow) )?bones?|energy drinks?|chocolate milk|up|ground (black |white )?pepper|cat litter)$/;

/** One word that fits many shelves: what a buyer most likely means goes first, and the rest keep their order. */
const LEADS: [query: RegExp, shelf: RegExp, name: RegExp][] = [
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
  [/^lemonade$/, /drinks/, /./],
  [/\bham$/, /pork/, /chopped ham/],
  [/^peanut m/, /chocolate/, /peanut candy/],
];
/** Not the same thing, but the catalog's nearest. */
const NEAREST: [query: RegExp, instead: string][] = [
  [/^((sushi|short grain|medium grain|long grain|japanese|jasmine|basmati|brown|white|sticky|sweet) )rice$/, "calrose rice"],
  [/^(almond|soy|non dairy|plant|rice) milk$/, "oat milk"],
  [/^(ahi( tuna)?|tuna steaks?)$/, "tuna loin"],
  [/^(iced?|instant|ground|black) coffee$/, "coffee"],
  [/^potato chips?$/, "chips"],
  [/^(hot ?dog buns?|(dinner|bread) rolls?)$/, "hamburger sweet rolls bread"],
  [/^turkey (breasts?|legs?|wings?|thighs?)$/, "turkey"],
  [/^lamb (chops?|racks?|shanks?|shoulders?)$/, "lamb"],
  [/^(crab ?(legs?|meat|clusters?|sticks?|cakes?)|(king|snow|blue|mud) crabs?( legs?)?)$/, "dungeness crab"],
  [/^prime ribs?( roast)?$/, "ribeye"],
  [/^chicken (tenders?|patty|patties|fingers?)$/, "chicken nuggets"],
  [/^(white|sourdough|rye|whole wheat|whole grain|multigrain) bread$/, "wheat bread"],
  [/^(pumpkins?)$/, "kabocha"],
  [/^(bottled|drinking|mineral|spring|sparkling) water$/, "coconut water"],
];
/** "Brown eggs" and "blue cheese": no such line, but the shelf is worth a look. Only for these, so "coffee beans" doesn't bring up French beans. */
const LAST_RESORT = /^(eggs?|cheese|lettuce|apples?|potato(es)?|onions?|shrimps?|prawns?|yogurt|bagels?|ice cream|mushrooms?|tomato(es)?|cabbages?|grapes?|mango(es)?|oranges?|lemons?|juice|cookies?|gum|tuna|lobsters?|oysters?|ribs|sherbet|carrots?|squash)$/;

/** Foods that also turn up as a flavor, or in a name. When only these are typed, the flavored things come second, under their own heading. */
const FLAVORS = new Set(
  ("strawberry blueberry raspberry blackberry berry watermelon melon mango peach pineapple kiwi orange lemon lime grape apple cherry pear guava pomegranate yuzu passion fruit vegetable coconut ginger turmeric honey corn steak beef chicken " +
    "wasabi chili truffle seaweed popcorn salt vinegar cream chive maple bacon garlic bread butter almond peanut hazelnut caramel cinnamon mint milk soda vanilla fudge sugar tortilla cake ice pepper calamansi kalamansi habanero tomato flower " +
    "fried sweet salad tea pumpkin punch lychee sour icing churros")
    .split(" "),
);
/** Shelves where a food's name is usually a flavor, not the food. */
const FLAVORED = new Set(["cookies", "chips", "chocolate", "candy", "gum", "ice-cream", "drinks", "juice", "sauces", "frozen-meals"]);
/** The word is in the name, but it's another thing. */
const IN_NAME_ONLY: [query: RegExp, shelf: RegExp, name: RegExp][] = [
  [/^(water)?melons?$/, /vegetables/, /radish/],
  [/^oranges?$/, /vegetables|frozen-veg/, /pepper|juice/],
  [/^(cherry|cherries|grapes?)$/, /vegetables|air-flown|frozen-veg/, /tomato|juice/],
  [/^apples?$/, /frozen-veg/, /juice/],
  [/^butter$/, /vegetables/, /lettuce/],
  [/^sugar$/, /vegetables/, /peas/],
  [/^oysters?$/, /vegetables/, /mushroom/],
  [/^broccoli$/, /vegetables/, /gai lan/],
  [/^((heavy|whipping|whipped|sour) )?cream$/, /dairy/, /cream cheese/],
  [/^(rabbits?|parrots?)$/, /philippine|seafood/, /./],
  [/^(dragons?|tigers?)$/, /./, /./],
  [/^milk$/, /dairy/, /oat milk/],
  [/^water$/, /./, /./],
  [/^beef ?steaks?$/, /vegetables/, /tomato/],
  [/^((ham)?burgers?)$/, /bread/, /./],
  [/^(blueberr(y|ies)|strawberr(y|ies)|vanilla)$/, /bread|dairy/, /bagel|yogurt/],
  [/^(chicken )?wings?$/, /pork/, /./],
  [/^mints?$/, /vegetables/, /^$/],
  [/^mustard$/, /chips/, /./],
  [/^(sliced )?breads?$/, /chips/, /./],
  [/^chips?$/, /^(?!chips)/, /./],
  [/^cook(y|ies?)$/, /ice-cream/, /./],
  [/^lemonades?$/, /candy/, /./],
  [/^prime$/, /pork/, /./],
  [/^kings?$/, /^(?!bread)/, /./],
  [/^(coffee)$/, /^(?!drinks)/, /./],
  [/^(gummy|gummies|cand(y|ies))$/, /ice-cream/, /./],
];

const SIZE_WORDS = /^(for|and|the|with|of|size|sizes|case|cases)$/;
const stem = (word: string) => word.replace(/(?<=[oxz]|ch|sh)es$|(?<!s)s$/, "").replace(/ies?$|y$/, "i");
const FLAVOR_STEMS = new Set([...FLAVORS].map(stem));
const tokensOf = (item: Item) => fold(textOf(item)).split(" ").map(stem);
/** What's printed for an item: brand, name, pack. */
export const printed = (item: Item) => `${item.brand} ${item.name} ${item.pack}`.trim();

export interface Found {
  /** The thing that was asked for. Only these are counted. */
  list: Item[];
  /** Related, and shown under their own heading. */
  near: Item[];
  /** Why they're only near: the word is in the name, nothing nearer is listed, or it isn't listed in that size. */
  why?: "name" | "close" | "size";
  /** The matches come from a guess at the spelling, or from the first letters of a word still being typed. */
  guess?: "spelling" | "start";
  /** Where the matches can be cut to order, and what each is called on that form. No name: too many to choose for the buyer. */
  cut?: { base: string; to: string }[];
  /** The search named the work ("chopped romaine"), which is a service and not an item. */
  asked?: { what: string; kind: "meat" | "vegetables" };
}

type Verb = ReturnType<typeof readVerb>;
/** Up to four to choose from. Past that ("beef"), the form's own list does the job. */
function cuts(list: Item[], verb: Verb, words: string, size?: string): Found["cut"] {
  if (!list.slice(0, 3).some(cutBase) || list.filter((item) => cutBase(item)).length * 3 < list.length) return undefined;
  const all = [...new Set(list.flatMap((item) => cutBase(item) ?? []))];
  const whole = all.filter((base) => !base.startsWith("Ground"));
  // Ground meat is only the place to start when that's what they're after.
  const bases = verb?.meat === "grind" || (whole.length === 0 && !verb) ? all : whole;
  const [first] = bases;
  if (!first) return undefined;
  const kind = kindOf(first);
  // Nobody grinds a vegetable to order.
  if (verb?.meat === "grind" && kind === "vegetables") return undefined;
  const more = { words: verb || size ? words : "", size };
  return bases.length <= 4 ? bases.map((base) => ({ base, to: cutLink(base, verb, kind, more) })) : [{ base: "", to: cutLink("", verb, kind, more) }];
}

/** Closest first, from the shared search. */
export function findItems(items: Item[], query: string): Found {
  if (!query) return { list: items, near: [] };
  const { sizes, rest } = readSizes(
    query
      .replace(/\b(2|two) ?(%|percent)( reduced fat)?/i, "reduced fat")
      .replace(/\b(case|box|bag|pack|tub|sack)(e?s)? of\b/i, "")
      .replace(/^\s*cole ?slaw( mix)?\s*$/i, "shredded cabbage"),
  );
  const fits = (item: Item) => sizes.every((size) => hasSize(printed(item), size));
  const words = fold(rest).replace(/^(sizes?|count|pack|case|of|per) | (sizes?|count|pack|case|per)$/g, "").trim();
  if (NOT_LISTED.test(words)) return { list: [], near: [] };
  if (!words) return { list: sizes.length > 0 ? items.filter(fits) : [], near: [] };
  const verb = readVerb(words);
  // "Burger blend" is ground beef, made to order.
  if (verb && /^((custom|burger|hamburger|beef|meat|house) )*(blend|grind)$/.test(words)) {
    return { ...findByName(items, "ground beef"), cut: [{ base: "Ground beef", to: cutLink("Ground beef", verb, "meat", { words: query }) }], asked: { what: "ground beef", kind: "meat" } };
  }
  let found = findByName(items, rest);
  let asked: Found["asked"];
  // "Ground beef" and "sliced cheese" are items. "Chopped romaine" is romaine, and some work.
  if (verb?.rest && (found.guess || found.list.length === 0)) {
    const plain = findByName(items, verb.rest);
    const cut = cuts(plain.list, verb, query);
    if (cut) {
      found = { ...plain, cut };
      asked = { what: verb.rest, kind: cut[0]?.to.includes("kind=vegetables") ? "vegetables" : "meat" };
    } else if (plain.list.length > 0 && !plain.guess) found = { list: [], near: plain.list, why: "close" };
    else if (found.guess) found = { list: [], near: [] };
  }
  if (sizes.length > 0 && !asked) {
    const right = found.list.filter(fits);
    if (right.length > 0) found = { ...found, list: right, near: found.near.filter(fits) };
    // A size the catalog doesn't print shouldn't hide the item, and shouldn't pass for a match either.
    else if (found.list.length > 0) {
      const portion = sizes.find(({ unit }) => unit && /^(oz|ounce|in|inch)$/.test(unit));
      const cut = cuts(found.list, verb, query, portion && sizes.map(({ typed }) => typed).join(", "));
      return { list: [], near: found.list, why: "size", cut, asked: cut && portion ? { what: words, kind: cut[0]?.to.includes("kind=vegetables") ? "vegetables" : "meat" } : undefined };
    } else found = { list: [], near: found.near.filter(fits), why: found.why };
  }
  if (asked) return { ...found, asked };
  return found.guess ? found : { ...found, cut: cuts(found.list, verb, query) };
}

function findByName(items: Item[], query: string): Found {
  const words = fold(query);
  if (!words || namedBrand(query) || NOT_LISTED.test(words)) return { list: [], near: [] };
  const nearest = NEAREST.find(([match]) => match.test(words));
  if (nearest) {
    const [, instead] = nearest;
    // "Hamburger sweet rolls bread" is any of the words; the rest are all of them.
    const near = instead.startsWith("hamburger") ? items.filter((item) => item.category === "bread" && /hamburger|rolls/i.test(item.name)) : findByName(items, instead).list;
    return { list: [], near, why: "close" };
  }
  const typed = words.split(" ").filter((word) => /^[a-z]{3,}$/.test(word) && !SIZE_WORDS.test(word));
  const all = searchItems(items, query, textOf);
  // "Ham" is ham, not hamachi. Until a whole word is typed, the start of one still counts.
  const whole = all.filter((item) => typed.every((word) => tokensOf(item).includes(stem(word))));
  if (whole.length > 0) return sort(whole, words);

  const has = (item: Item, word: string) => {
    const text = fold(textOf(item));
    const start = stem(word).replace(/i$/, "");
    return ` ${text}`.includes(` ${start}`) || text.replace(/ /g, "").includes(start);
  };
  const first = all[0];
  if (first && typed.every((word) => has(first, word))) {
    const tokens = fold(textOf(first)).split(" ");
    const starts = typed.every((word) => tokens.some((token) => token.startsWith(word)));
    // "Bok choy" is "bokchoy", and "oxtail" is "ox tail": the same letters, so not a guess.
    const same = tokens.some((_, i) => tokens.slice(i, i + 2).join("").startsWith(words.replace(/ /g, "")) && words.replace(/ /g, "").length > 5);
    if (starts || same) return { list: all, near: [], guess: same && !starts ? undefined : "start" };
  }
  // Four letters or fewer is too little to guess from: "beer" isn't beef.
  if (first && !typed.some((word) => word.length < 5 && !has(first, word))) {
    const [guess = ""] = typed;
    // A guess at one misspelled word: the word nearest in length first, so "brocolli" leads with broccoli, not broccolini.
    const gap = (item: Item) => Math.min(...fold(textOf(item)).split(" ").filter((word) => word.startsWith(guess.slice(0, 2))).map((word) => Math.abs(word.length - guess.length)));
    const list = typed.length > 1 ? all : all.map((item) => ({ item, gap: gap(item) })).sort((a, b) => a.gap - b.gap).map((row) => row.item);
    // Then the search runs again on the word they meant, so "rasberry" brings up berries and not candy.
    const guesses = words.split(" ").map((word) => (typed.includes(word) && !list.some((item) => tokensOf(item).includes(stem(word))) ? nearestWord(list[0], word) : word));
    if (guesses.includes("")) return { list: [], near: [] };
    const meant = guesses.join(" ");
    const again = meant === words ? undefined : findByName(items, meant);
    return again && !again.guess && again.list.length > 0 ? { ...again, guess: "spelling" } : { list, near: [], guess: "spelling" };
  }
  const noun = /ice cream$/.test(words) ? "ice cream" : (typed[typed.length - 1] ?? "");
  if (typed.length > 1 && LAST_RESORT.test(noun)) return { list: [], near: findByName(items, noun).list, why: "close" };
  return { list: [], near: [] };
}

/** The printed word that shares the most letters, in order, with a misspelled one. Nothing if it isn't close enough to be a slip. */
function nearestWord(item: Item | undefined, typed: string): string {
  const shared = (a: string, b: string) => {
    let row = Array<number>(b.length + 1).fill(0);
    for (const letter of a) {
      const next = [0];
      for (let j = 1; j <= b.length; j += 1) next.push(letter === b[j - 1] ? (row[j - 1] ?? 0) + 1 : Math.max(row[j] ?? 0, next[j - 1] ?? 0));
      row = next;
    }
    return (row[b.length] ?? 0) / Math.max(a.length, b.length);
  };
  const words = item ? fold(textOf(item)).split(" ").filter((word) => word[0] === typed[0]) : [];
  const [best = ""] = words.sort((a, b) => shared(typed, b) - shared(typed, a));
  // "Snapper" isn't a slip for "snaps".
  return shared(typed, best) >= 0.75 ? best : "";
}

/** What they asked for, best first, and apart from it whatever only has the word in its name. */
function sort(found: Item[], words: string): Found {
  const lead = LEADS.find(([match]) => match.test(words));
  const name = (item: Item) => fold(`${item.brand} ${item.name}`);
  const onlyFlavors = !/^mints$|ice cream/.test(words) && words.split(" ").every((word) => FLAVOR_STEMS.has(stem(word)));
  const nameOnly = (item: Item) =>
    (onlyFlavors && FLAVORED.has(item.category) && !/nuggets/i.test(item.name)) ||
    IN_NAME_ONLY.some(([query, shelf, match]) => query.test(words) && shelf.test(item.category) && match.test(name(item)));
  const rank = (item: Item) => (lead && lead[1].test(item.category) && lead[2].test(name(item)) ? 0 : FLAVORED.has(item.category) && !/chocolate/.test(words) ? 2 : 1);
  const list = found.filter((item) => !nameOnly(item)).map((item) => ({ item, at: rank(item) })).sort((a, b) => a.at - b.at).map((row) => row.item);
  const near = found.filter(nameOnly);
  return { list, near, why: near.length > 0 ? "name" : undefined };
}
