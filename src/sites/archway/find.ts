import { fold, searchItems } from "../../kit/search";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type LayerId, type Product } from "./data";
import type { Ask } from "./ask";

/** Somewhere to go when what a buyer types isn't one of the listed items. */
export interface Lead {
  title: string;
  action: string;
  to?: string;
  ask?: Ask;
  /** One of these has to be typed. */
  keys: string;
  /** These can come along with it. */
  also?: string;
  /** "12 oz cups" is still a search for cups. */
  sized?: boolean;
}

export function askPartner(name: string): Ask {
  return {
    title: `Ask about ${name}`,
    about: [["Brand", name]],
    question: `Which ${name} items do you carry, and what sizes do they come in?`,
  };
}

export const makerId = (name: string) => fold(name).replace(/ /g, "-");

/** Things cafés buy that aren't on the public list: ask, rather than guess. */
const carry = (title: string, keys: string, also: string, question: string, them = "them"): Lead => ({
  title,
  action: `Ask if we carry ${them}`,
  ask: { title: `Ask about ${title === "K-Cups & pods" ? title : title.toLowerCase()}`, about: [["Looking for", title]], question },
  keys,
  also,
  sized: true,
});

const PRICE: Lead = {
  title: "Prices",
  action: "Ask for a price",
  ask: {
    title: "Ask for a price",
    about: [["Looking for", "A price"]],
    question: "What’s the price of … ?",
  },
  keys: "prices pricing cost",
  also: "list how much wholesale",
};

const CUP_WORDS = "paper plastic coffee espresso tea disposable cold hot iced branded clear small medium large togo takeout compostable eco";

const LEADS: Lead[] = [
  ...PARTNERS.map((name) => ({
    title: name,
    action: "Ask what we carry",
    ask: askPartner(name),
    keys: name.replace(/^Tea /, ""),
    also: name,
  })),
  ...MACHINE_BRANDS.map((name) => ({
    title: name,
    action: "Quote, service or parts",
    to: `/archway/machines#${makerId(name)}`,
    keys: name,
    also: "coffee espresso machine blender oven food processor refrigerator fridge freezer brewer service parts repair quote",
  })),
  carry("Boba", "boba bubble tapioca pearls", "tea milk supplies straws popping", "Do you carry boba or other bubble tea supplies?", "it"),
  carry("Straws", "straws", "paper plastic boba bubble tea smoothie drinking compostable", "Do you carry straws, and which kinds?"),
  carry("Lids", "lids", `${CUP_WORDS} cups dome flat`, "Do you carry lids, and which cup sizes do they fit?"),
  carry("Filters", "filters", "coffee paper tea water brewer basket cone machine espresso", "Do you carry filters, and which brewers and sizes do they fit?"),
  carry("K-Cups & pods", "kcups keurig pods capsules nespresso", "coffee espresso tea lavazza single serve", "Do you carry K-Cups or other single-serve pods?"),
  carry("Sugar & sweeteners", "sugar sweeteners splenda stevia agave honey", "packets cane raw white brown liquid cubes", "Do you carry sugar or sweeteners, and in what sizes?"),
  carry("Stirrers", "stirrers stir", "coffee wooden wood sticks plastic", "Do you carry stirrers, and in what sizes?"),
  {
    title: "Cups & printing",
    action: "Print your logo on cups, napkins and more",
    to: "/archway/printing",
    keys: "cups napkins tumblers jackets sleeves printing printed logo custom branding",
    also: `java cocktail cafe takeaway ${CUP_WORDS}`,
    sized: true,
  },
  {
    title: "Cups & printing",
    action: "Print your logo on packaging too",
    to: "/archway/printing",
    keys: "packaging bags boxes containers",
    also: "paper kraft togo takeout branded custom printed logo bakery pastry gift",
  },
  {
    title: "Machines & service",
    action: "Quotes, service and parts",
    to: "/archway/machines",
    keys: "machines blenders ovens equipment parts repair fix broken service servicing maintenance technician installation installer brewers makers wand",
    also: "coffee espresso tea steam rapid turbo commercial blade gasket group head leaking",
  },
  {
    title: "Machines & service",
    action: "Ask if we can get it",
    to: "/archway/machines#another",
    keys: "grinders ice refrigerators fridges freezers juicers dispensers kettles scales toasters dishwashers warmers boilers frothers steamers vitamix blendtec marzocco simonelli mahlkonig bunn hoshizaki breville",
    also: "la nuova coffee espresso bean machines makers commercial hot water milk undercounter blenders brewers",
  },
  {
    title: "Spend over $50 and delivery on Guam is free",
    action: "Ask about delivery",
    ask: {
      title: "Ask about delivery",
      about: [["Delivery", "Free on Guam over $50"]],
      question: "We’re in … What day could you deliver?",
    },
    keys: "delivery deliver delivered shipping ship",
    also: "free guam minimum order cost saipan palau",
  },
  {
    title: "Ordering",
    action: "Ask how to order",
    ask: { title: "Ask about ordering", about: [["About", "Ordering"]], question: "We’d like to order for our café. How do we start?" },
    keys: "order orders ordering account samples minimum catalog invoice payment",
    also: "open new free list online product terms wholesale",
  },
  PRICE,
  {
    title: "Contact",
    action: "Phone, address and hours",
    to: "/archway/contact",
    keys: "hours address phone email location contact directions open saturday sunday closed",
    also: "number",
  },
];

/** Sizes become one word ("5 lb", "5lb" and "five-pound" bags are all "5lb"), so a size never matches part of another number. */
const UNITS: [RegExp, string][] = [
  [/^gall?ons?$|^gal$/, "gal"],
  [/^lbs?$|^pounds?$/, "lb"],
  [/^oz$|^ounces?$/, "oz"],
  [/^kgs?$|^kilos?$|^kilograms?$/, "kg"],
];
const unit = (word: string) => UNITS.find(([is]) => is.test(word))?.[1];

/** The way a café says it, and the way the list does. */
const PHRASES: [RegExp, string][] = [
  [/^beans?$/, "coffee beans"],
  [/\bk cups?\b|\bkcups?\b/, "kcups"],
  [/\b(to|2) go\b/, "togo"],
  [/\btake (out|away)\b/, "takeout"],
  [/\b(no sugar|sugarfree|sugarless|diet|skinny)\b/, "sugar free"],
  [/\bdoctor smoothie\b/, "dr smoothie"],
  [/\bmo cafe\b/, "mocafe"],
  [/\bturbo(chef|air)\b/, "turbo $1"],
  [/\bthai iced tea\b/, "thai tea"],
  [/\bwhite mocha\b/, "white chocolate"],
  [/\bfilter coffee\b/, "filtro"],
  [/\benergy drinks?\b/, "energy"],
  [/\bhow much\b/, "price"],
  [/\bloose leaf\b/, "looseleaf"],
  [/\bcold brew\b/, "coldbrew"],
  [/\bitalian sodas?\b/, "italiansoda"],
  [/\bflat white\b/, "flatwhite"],
  [/\bfrench press\b/, "frenchpress"],
  [/\bfrench vanilla\b/, "vanilla"],
  [/\bice cream\b/, "icecream"],
  [/\bwhip(ped)? cream\b/, "whippedcream"],
  [/\bhalf (and|n) half\b/, "halfandhalf"],
  [/\birish cream\b/, "irishcream"],
  [/\bcookies (and|n) cream\b/, "cookiescream"],
  [/\bpumpkin spice\b/, "pumpkinspice"],
  [/\bdragon fruit\b/, "dragonfruit"],
  [/\bmonk fruit\b/, "stevia"],
];

function tidy(text: string): string[] {
  let folded = fold(text.replace(/\u2060/g, "").replace(/(\d)\.(\d)/g, "$1p$2"));
  for (const [from, to] of PHRASES) folded = folded.replace(from, to);
  return folded
    .replace(/\b(one|two|three|five|ten) (?=pound|lb|gal|kilo)/g, (_, n: string) => ({ one: "1", two: "2", three: "3", five: "5", ten: "10" })[n] ?? n)
    .replace(/(\d) ?([a-z]+)\b/g, (all, n: string, word: string) => (unit(word) ? `${n}${unit(word)}` : all))
    .split(" ")
    .filter(Boolean)
    .map((word) => unit(word) ?? word);
}

/** Said along with the thing, not the thing. */
const FILLER = new Set(
  "a an and or of the for with some any do does you have carry sell got need needs want i im we us our looking get buy find please in on by per my to is are there can could stock best cheap good guam bulk wholesale size sizes sized ct count pack pk each supplier suppliers supplies cafe shop store restaurant blend".split(" "),
);

const KIND: Record<LayerId, string> = {
  frappe: "frappe powder mix",
  coffee: "coffee beans",
  tea: "tea",
  smoothie: "smoothie base mix",
  syrup: "torani flavoring",
};

/** Other words a buyer might use for an item. Only for finding it; none of this is shown. */
const ALSO: Record<string, string> = {
  // Their product page lists it as "Espresso Bean", which the name leaves out.
  "lavazza-super-crema": "espresso bean",
  "100-crushed-strawberry-banana": "puree fruit",
  "100-crushed-strawberry": "puree fruit",
  "100-crushed-mango": "puree fruit",
  "hot-cocoa": "chocolate",
  "belgian-hot-chocolate": "cocoa",
  "puremade-dark-chocolate-sauce": "mocha syrup",
  "puremade-white-chocolate-sauce": "syrup",
  "puremade-caramel-sauce": "syrup",
  "pb2-original-powdered-peanut-butter": "pb",
  "japanese-sencha-tea-box-of-50": "green",
  "english-breakfast": "black",
  "organic-breakfast": "black",
  "organic-earl-grey": "black",
  "chamomile-citrus": "herbal",
  "wild-berry-hibiscus": "herbal",
  "honeydew-creme": "melon",
  watermelon: "melon",
};

const TOKENS = new Map(
  PRODUCTS.map((p) => {
    const sugarFree = p.group === "Puremade Zero Sugar" ? "sugar free" : "";
    const from = p.brand === "Lavazza" ? "italian italy" : p.id === "kona-fancy" ? "hawaii hawaiian" : "";
    const family = `${/(straw|rasp|blue)berry/i.test(p.name) ? "berry" : ""} ${/hazelnut/i.test(p.name) ? "nut" : ""}`;
    return [p, tidy(`${p.name} ${p.brand} ${p.group} ${KIND[p.layer]} ${p.pack.replace(/,[^,]*cup each/, "")} ${ALSO[p.id] ?? ""} ${sugarFree} ${family} ${from}`)];
  }),
);
const tokensOf = (p: Product) => TOKENS.get(p) ?? [];

/** Real spellings of the same word. */
const SAME: Record<string, string> = {
  cream: "creme",
  flavour: "flavor",
  flavours: "flavor",
  flavored: "flavor",
  flavoured: "flavor",
  flavors: "flavor",
  gray: "grey",
  columbian: "colombian",
  columbia: "colombian",
  decaffeinated: "decaf",
  taroni: "torani",
  toroni: "torani",
  tarani: "torani",
  drizzle: "sauce",
  frap: "frappe",
  fraps: "frappe",
};

/** These begin another word without being the start of it. */
const FALSE_START: Record<string, RegExp> = { ice: /^iced/, honey: /^honeydew/, jam: /^jamaican/, can: /^candy/, cans: /^candy/, juice: /^juicer/, pop: /^popping/, straws: /^strawberr/, water: /^watermelon/, pea: /^pea(ch|nut)/, tart: /^tarts/ };

const single = (word: string) => {
  if (/(?:smooth|cook)ies$/.test(word)) return word.slice(0, -1);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};

/** Does any of these words begin with this one? With `whole`, it has to be the word itself, in singular or plural. */
function hit(tokens: string[], word: string, whole = false): boolean {
  if (unit(word)) return tokens.some((t) => t === word || (/^\d/.test(t) && t.endsWith(word)));
  const forms = [word, single(word), SAME[word] ?? word];
  return tokens.some((t) => forms.some((form) => (whole ? t === form || single(t) === form : t.startsWith(form) && !FALSE_START[word]?.test(t))));
}

const LEAD_TOKENS = new Map(LEADS.map((lead) => [lead, { keys: tidy(lead.keys), all: tidy(`${lead.keys} ${lead.also ?? ""}`) }]));

/** Words that say what kind of thing it is, but not which one. */
const KINDS = new Set("syrup sauce coffee tea frappe smoothie latte flavor flavoring espresso powder puree concentrate".split(" "));
/** Words that never carry a search by themselves once the rest of it has failed. */
const WEAK = new Set(
  "mix base bean whole ground iced hot cold bag box case jar jug bottle pouch free sugar zero blend blended original classic fruit natural plain super half gal lb oz kg black white green blue red dark golden creme cream drink label french italian tropical wild".split(" "),
);

/** Drinks they'd make, and what's on the list for making them. */
const MADE_WITH: Record<string, string> = {
  cappuccino: "espresso",
  americano: "espresso",
  macchiato: "espresso",
  cortado: "espresso",
  flatwhite: "espresso",
  coldbrew: "coffee",
  roast: "coffee",
  drip: "coffee",
  arabica: "coffee",
  ethiopian: "coffee",
  sumatra: "coffee",
  guatemala: "coffee",
  guatemalan: "coffee",
  brazilian: "coffee",
  oolong: "tea",
  rooibos: "tea",
  darjeeling: "tea",
  italiansoda: "syrup",
  frappuccino: "frappe",
  frappucino: "frappe",
};

const words = (list: string) => new Set(list.split(" "));
/** Flavors that aren't on the list. The business does source those. */
const FLAVORS = words(
  "lavender rose pumpkin pumpkinspice gingerbread ginger peppermint almond amaretto irishcream cookiescream butterscotch maple cherry lychee guava lemon lime orange grape apple pomegranate cranberry blackberry elderflower dragonfruit papaya kiwi ube pandan durian tiramisu toffee marshmallow smores eggnog cardamom turmeric tumeric sesame acai yuzu calamansi cucumber basil mochi praline chestnut walnut pecan oreo cheesecake custard tres",
);
/** Real words that aren't a misspelling of anything here. */
const REAL = new Set([
  ...FLAVORS,
  ...Object.keys(MADE_WITH),
  ...words(
    "milk creamer dairy oat soy halfandhalf whippedcream icecream icecreams whip honey water soda juice lemonade kombucha beer wine cola coke sprite pepsi redbull food snacks cookies cake muffins donuts croissants bagels bread sandwich pastry pastries chips nuts butter cheese eggs spoons forks knives cutlery utensils plates bowls trays carriers containers holders racks glasses mugs glassware gloves towels soap cleaner cleaning descaler detergent tablets sanitizer brush pump pumps shaker shakers pitcher pitchers tamper scoop scoops thermometer timer timers whisk frother apron aprons menu menus sign register receipt frenchpress looseleaf chargers nitro instant medium light monin davinci ghirardelli starbucks hershey nescafe folgers illy peets lipton tazo twinings bigelow oatly nutella vegan gluten keto halal kosher simple jobs careers salted unsweetened",
  ),
]);

const spellable = (tokens: string[]) => [...new Set(tokens)].filter((t) => t.length > 3 && !/\d/.test(t));
const ITEM_WORDS = spellable([...PRODUCTS.flatMap(tokensOf), ...Object.keys(MADE_WITH)]);
const LEAD_WORDS = spellable([...LEAD_TOKENS].flatMap(([lead, { keys }]) => (/^(Prices|Ordering|Contact)$/.test(lead.title) ? [] : keys)));
const known = (word: string) => word.length < 4 || /\d/.test(word) || REAL.has(word) || REAL.has(single(word)) || word in SAME || hit(ITEM_WORDS, word) || hit(LEAD_WORDS, word);

export interface Found {
  items: Product[];
  leads: Lead[];
  /** What the items match, when nothing matches everything that was typed. */
  instead?: string;
  /** Not on the list, but a flavor, which the business sources. */
  flavor?: boolean;
  /** The layer to list first. */
  first?: LayerId;
}

const LAYER_WORD: Record<string, LayerId> = { coffee: "coffee", espresso: "coffee", tea: "tea", smoothie: "smoothie", syrup: "syrup", sauce: "syrup", frappe: "frappe", powder: "frappe" };

/** "coff" already means coffee while it's being typed. */
function layerOf(word: string): LayerId | undefined {
  const key = Object.keys(LAYER_WORD).find((w) => w === single(word) || (word.length > 3 && w.startsWith(word)));
  return key ? LAYER_WORD[key] : undefined;
}

export function find(query: string): Found {
  const typed = tidy(query);
  const meant = typed.filter((w) => !FILLER.has(w));
  const asked = meant.length > 0 ? meant : typed;
  if (asked.length === 0) return { items: PRODUCTS, leads: [] };

  // "matcha price" is a search for matcha by someone who wants the price.
  const rest = asked.filter((w) => !/^(price|prices|pricing|cost|costs)$/.test(w));
  if (rest.length > 0 && rest.length < asked.length) {
    const found = find(rest.join(" "));
    if (found.items.length > 0) return { ...found, leads: [PRICE, ...found.leads] };
  }

  const layerFirst = (list: string[]) => (list.includes("milk") ? undefined : [...list].reverse().map(layerOf).find(Boolean));

  // Every word fits. A misspelled word stands for the closest ones on the list.
  const match = (each: string[][]): Found => ({
    items: PRODUCTS.filter((p) => each.every((forms) => forms.some((w) => hit(tokensOf(p), w)))),
    leads: LEADS.filter((lead) => {
      const { keys, all } = LEAD_TOKENS.get(lead)!;
      return (
        each.some((forms) => forms.some((w) => w.length > 2 && hit(keys, w))) &&
        each.every((forms) => forms.some((w) => hit(all, w) || (lead.sized && /^\d|^oz$/.test(w))))
      );
    }),
    first: layerFirst(each.map((forms) => forms[0] ?? "")),
  });
  const some = (found: Found) => found.items.length > 0 || found.leads.length > 0;
  const plain = asked.map((w) => [w]);
  const exact = match(plain);
  if (some(exact)) return exact;

  const spelled = asked.map((w) => {
    if (known(w)) return [w];
    for (const list of [ITEM_WORDS, LEAD_WORDS]) {
      const close = searchItems(list, w, (t) => t);
      if (close.length > 0) return close;
    }
    return [w];
  });
  if (spelled.some((forms, i) => forms[0] !== asked[i])) {
    const close = match(spelled);
    if (some(close)) return close;
  }
  // "peanutbutter", "earlgrey": the same words without the space.
  else if (asked.some((w) => w.length > 5 && !PRODUCTS.some((p) => hit(tokensOf(p), w))) && asked.every((w) => !REAL.has(w) && !REAL.has(single(w)) && !LEADS.some((lead) => hit(LEAD_TOKENS.get(lead)!.keys, w)))) {
    const joined = searchItems(PRODUCTS, asked.join(" "), (p) => tokensOf(p).join(" "));
    if (joined.length > 0) return { items: joined, leads: [], first: layerFirst(asked) };
  }

  const meantWords = spelled.map((forms) => forms[0] ?? "");
  return nearest(meantWords, layerFirst(meantWords));
}

/** Nothing fits every word, so go by the one that names the product: "chai latte" is a search for chai. */
function nearest(asked: string[], first?: LayerId): Found {
  const last = single(asked.at(-1) ?? "");
  const leads = LEADS.filter((lead) => {
    const { keys } = LEAD_TOKENS.get(lead)!;
    return asked.some((w) => w.length > 2 && hit(keys, w, true) && !WEAK.has(single(w)));
  });

  const listed = (w: string) => PRODUCTS.some((p) => hit(tokensOf(p), w, true));
  const names = asked.filter((w) => w.length > 2 && !/^\d/.test(w) && !KINDS.has(single(w)) && !WEAK.has(single(w)) && !(single(w) in MADE_WITH) && listed(w));
  if (names.length > 0) {
    const score = (p: Product) => names.filter((w) => hit(tokensOf(p), w, true)).length;
    const best = Math.max(...PRODUCTS.map(score));
    const items = PRODUCTS.filter((p) => score(p) === best);
    const used = names.filter((w) => items.some((p) => hit(tokensOf(p), w, true)));
    return { items, leads, instead: used.join(best > 1 ? " " : " or "), first };
  }
  if (leads.length > 0) return { items: [], leads };

  const kinds = [...new Set(asked.map((w) => MADE_WITH[single(w)] ?? single(w)).filter((w) => KINDS.has(w)))];
  const kind = kinds.at(-1);
  const stranger = asked.find((w) => !listed(w) && !(single(w) in MADE_WITH) && !/^\d/.test(w));
  const head = MADE_WITH[last] ?? last;
  const isFlavor = asked.some((w) => FLAVORS.has(w) || FLAVORS.has(single(w))) || (stranger !== undefined && !REAL.has(stranger) && /^(syrup|sauce|powder|flavor|frappe)$/.test(head));
  if (isFlavor && (FLAVORS.has(last) || /^(syrup|sauce|powder|flavor|frappe|tea|latte)$/.test(head))) return { items: [], leads: [], flavor: true };
  // "coffee mugs" is about mugs, and there aren't any.
  if (!kind || !(KINDS.has(head) || listed(last))) return { items: [], leads: [] };
  const both = PRODUCTS.filter((p) => kinds.every((w) => hit(tokensOf(p), w, true)));
  if (kinds.length > 1 && both.length > 0) return { items: both, leads: [], instead: kinds.join(" "), first };
  const layer = LAYER_WORD[kind];
  // Milk tea is made from the blended powders, so it isn't narrowed to brewed tea.
  const wide = layer === undefined || asked.includes("milk");
  return { items: PRODUCTS.filter((p) => (wide || p.layer === layer) && hit(tokensOf(p), kind, true)), leads: [], instead: kind, first: wide ? undefined : layer };
}
