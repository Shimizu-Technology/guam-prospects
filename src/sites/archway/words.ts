import { fold, searchItems } from "../../kit/search";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS } from "./data";

/** A list of words to look up, with nothing in it but them: "constructor" and "toString" are words people can type. */
export const table = <T,>(entries: Record<string, T>): Record<string, T> => Object.assign(Object.create(null) as Record<string, T>, entries);

/** "syrups" and "syrup", "berries" and "berry" are one word. */
export const single = (word: string) => {
  if (/(?:smooth|cook)ies$/.test(word)) return word.slice(0, -1);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};

const plain = (text: string) => fold(text).split(" ").filter(Boolean);

/** The list's own names, brands and groups, for "teazone" and "pure made". */
const LINES = [...PRODUCTS.flatMap((p) => [p.name, p.brand, p.group]), ...PARTNERS, ...MACHINE_BRANDS].map(plain);
const ONE = new Set(LINES.flat().filter((w) => w.length > 5));
const TWO = new Map(
  LINES.flatMap((line) => line.slice(1).map((w, i) => [`${line[i]}${w}`, `${line[i]} ${w}`] as const)).filter(([joined]) => joined.length > 5 && /^\D+$/.test(joined) && !ONE.has(joined)),
);

/** Space words the way the list does, however they were typed. */
function space(text: string): string {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out.at(-1);
    if (last && (ONE.has(`${last}${word}`) || ONE.has(`${last}${single(word)}`))) out[out.length - 1] = `${last}${word}`;
    else out.push(TWO.get(word) ?? TWO.get(single(word)) ?? word);
  }
  return out.join(" ");
}

/** The way a café says it, and the way the list does. Applied to both. */
const PHRASES: [RegExp, string | ((all: string, word: string) => string)][] = [
  // "without any caffeine" is "caffeine free".
  [/\b(?:with(?:out)?|with no|no|free of|free from|minus) (?:any |added )?(caffeine|gluten|dairy|milk|lactose|nuts|peanuts|soy|fat)\b/g, (all, w) =>
    /^with /.test(all) && !/^with no /.test(all) ? all : `${{ milk: "dairy", nuts: "nut", peanuts: "nut" }[w] ?? w} free`],
  [/\b(any|much|there|contains?|have|has) sugar (?=in\b|\?|$)/g, "$1 sugarcontent "],
  [/\bdiabet(?:ics?|es)\b/g, "diabetic"],
  // The percentage is about the coffee, not the crushed fruit with "100%" in its name.
  [/\b(?:100pct|100|pure|all) (?:pure )?arabicas?\b|\barabicas? 100pct\b/g, "allarabica"],
  [/\b100pct (?:pure |real )?(coffees?|beans?|espressos?)\b/g, "allcoffee $1"],
  [/\bblue ?raspberr(?:y|ies)\b/g, "blueraspberry"],
  [/\bblack labels\b/g, "black label"],
  [/\brobo(?:t)? ?co(?:u|o|up|op|oup)p?e?\b/g, "robot coupe"],
  [/\bchai (?:tea )?lattes?\b|\bchai teas?\b/g, "chai"],
  [/^drip$|\bdrip coffees?\b(?! (?:machine|maker|brewer|pot))|\bcoffees? drip$/g, "filtro"],
  [/\bk ?cups?\b/g, "kcups"],
  [/\bdr smoothie\b|\bdoctor smoothie\b|\bdrsmoothie\b/g, "drsmoothie"],
  [/\bfrozen bean\b/g, "frozenbean"],
  [/\btea ?zone\b/g, "teazone"],
  [/\bturbo ?ch(?:eff?|ie?f|eif|ef)s?\b/g, "turbo chef"],
  [/\bturbo ?air\b/g, "turbo air"],
  [/\bthai (?:tee|te|ti|teh)\b/g, "thai tea"],
  [/\bhot coco\b/g, "hot cocoa"],
  [/\bpina coladas?\b/g, "pinacolada"],
  [/\bmo cafe\b/g, "mocafe"],
  [/\badd ?(?:in|on)s?\b/g, "addin"],
  [/\b(to|2) go\b/g, "togo"],
  [/\btake ?(?:out|away)\b/g, "takeout"],
  [/\bice(?:d)? ?teas?\b/g, "iced tea"],
  [/\bthai iced tea\b/g, "thai tea"],
  [/\bice(?:d)? ?coffees?\b/g, "iced coffee"],
  [/\bice ?(?:maker|machine)(s?)\b/g, "icemachine$1"],
  // Who's asking, not what they want, unless it's in a name here: "Matcha Zen Café Blend", "Café Caramel Latte".
  [/\b(?:coffee|tea|juice|smoothie|sandwich|dessert|ice ?cream|boba|milk ?tea|bubble tea|pizza|burger|ramen|food) (?:shops?|stands?|trucks?|kiosks?|trailers?|carts?|joints?|bars?)\b/g, "restaurant"],
  [/\b(?:zen cafe|cafes?(?! (?:blend|caramel|latte|mocha|style)\b| (?:c|ca|car|cara|caram|carame|b|bl|ble|blen|l|la|lat|latt)$))\b/g, (all) => (all === "zen cafe" ? all : "restaurant")],
  // Diet words come before "sugar free", which is a kind of syrup.
  [/\bno added sugar\b|\bno sugar added\b/g, "noaddedsugar"],
  [/\b(?:un|non ?)sweetened\b/g, "unsweetened"],
  [/\b(?:gluten ?free|no gluten|co?eliacs?(?: disease| friendly| safe)?|gf)\b/g, "glutenfree"],
  [/\b(?:dairy ?free|non ?dairy|no dairy|milk free)\b/g, "dairyfree"],
  [/\b(?:lactose ?free|lactose intolerant|no lactose)\b/g, "lactosefree"],
  [/\b(?:caffeine ?free|no caffeine|non ?caffeinated|uncaffeinated)\b/g, "caffeinefree"],
  [/\b(?:pea)?(?:nut) ?free\b|\bno nuts\b|\bnut allergy\b/g, "nutfree"],
  [/\bsoy ?free\b|\bno soy\b/g, "soyfree"],
  [/\b(?:fat ?free|non ?fat|no fat)\b/g, "fatfree"],
  [/\blow ?(fat|carb|calorie|sugar)s?\b/g, "low$1"],
  [/\bplant ?based\b/g, "plantbased"],
  [/\b(?:non ?gmo|gmo free)\b/g, "nongmo"],
  [/\b(?:no sugar|sugarless|skinny|without (?:any )?sugar|s f|sf)\b/g, "sugarfree"],
  [/\bsugar ?free\b/g, "sugarfree"],
  [/\bzero sugar\b/g, "zerosugar"],
  [/\bblue (?:mt|mtn|mnt)\b|\b(?:mt|mtn|mnt|mountain) blue\b/g, "blue mountain"],
  [/\bwhite mocha\b/g, "white chocolate"],
  [/\bfilter coffee\b/g, "filtro"],
  [/\bwhole ?beans?\b/g, "wholebean"],
  [/\benergy ?drinks?\b/g, "energydrink"],
  [/\bmilk ?teas?\b/g, "milktea"],
  [/\bbubble ?teas?\b/g, "bubble tea"],
  [/\btea ?bags?\b/g, "tea teabag"],
  [/\bloose ?leaf\b/g, "looseleaf"],
  [/\bcold ?brews?\b/g, "coldbrew"],
  [/\bitalian sodas?\b/g, "italiansoda"],
  [/\bflat whites?\b/g, "flatwhite"],
  [/\bfrench press(?:es)?\b/g, "frenchpress"],
  [/\bfrench vanilla\b/g, "vanilla"],
  [/\bice creams?\b/g, "icecream"],
  [/\bwhip(?:ped)? cream\b/g, "whippedcream"],
  [/\bhalf (?:and |n )?half\b/g, "halfandhalf"],
  [/\birish cream\b/g, "irishcream"],
  [/\bcookies? (?:and |n |& )?cream\b/g, "cookiescream"],
  [/\bpumpkin spice\b/g, "pumpkinspice"],
  [/\bdragon fruit\b/g, "dragonfruit"],
  // The Hawaiian and Spanish names for it.
  [/\bliliko i\b|\blilikoi\b|\bmaracuya\b/g, "passion fruit"],
  // A gourd of its own, and a milk tea flavor. Nothing to do with watermelon.
  [/\bwinter ?melons?\b/g, "wintermelon"],
  [/\bmonk fruit\b/g, "stevia"],
  [/\bhow much\b/g, "price"],
  [/\bpick ?up\b/g, "pickup"],
  [/\bgift ?cards?\b/g, "giftcard"],
  [/\bcredit ?cards?\b/g, "creditcard"],
  [/\bgroup ?heads?\b/g, "grouphead"],
  [/\bnot working\b/g, "broken"],
  [/\bsanta rita\b/g, "santarita"],
  [/\bchalan pago\b/g, "chalanpago"],
  [/\bmarshall islands?\b/g, "marshalls"],
  [/\bfederated states(?: of micronesia)?\b/g, "fsm"],
];

/** Sizes become one word: "5 lb", "5lb" and "five-pound" are all "5lb", so a size never matches part of another number. */
const UNITS: [RegExp, string][] = [
  [/^gall?ons?$|^gals?$/, "gal"],
  [/^lbs?$|^pounds?$/, "lb"],
  [/^oz$|^ounces?$/, "oz"],
  [/^kgs?$|^kilos?$|^kilograms?$/, "kg"],
  [/^g$|^grams?$|^gms?$/, "g"],
  [/^mls?$|^millilit(?:er|re)s?$/, "ml"],
  [/^l$|^lit(?:er|re)s?$/, "l"],
  [/^ct$|^counts?$|^pcs?$|^pieces?$|^packs?$|^pk$/, "ct"],
];
export const unit = (word: string) => UNITS.find(([is]) => is.test(word))?.[1];

const NUMBERS = table({ one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", ten: "10", twelve: "12", twenty: "20", fifty: "50", dozen: "12" });
const VESSEL = "cases?|boxe?s?|bags?|bottles?|jugs?|jars?|cartons?|pouch(?:es)?|tubs?|cans?|sacks?|sleeves?|packs?|units?|cs|ctns?|btls?|bx";
const SOME = "couple|pair|few|several|handful|bunch|dozen";
/** "2 cases of taro" and "a couple of cases of taro" are taro. How many they want isn't what it is, though the message keeps it. */
const QUANTITY = new RegExp(`\\b(?:(?:\\d+|half|a|an|another|some|(?:${SOME})(?: of)?) )+(?:more )?(?:${VESSEL}) (?:of )?(?=[a-z]|\\d+pct|\\d+(?:p\\d+)? ?(?:lbs?|pounds?|oz|ounces?|gal|gall?ons?|kgs?|kilos?|g|ml)\\b)(?!per\\b|each\\b|a case|of\\b)`, "g");
const LOOSELY = new RegExp(`\\b(?:a |some )?(?:${SOME})(?: more)? of (?=[a-z])`, "g");

const MEASURE = "lbs?|pounds?|oz|ounces?|kgs?|kilos?|g|grams?|gal|gallons?|ml|l|liters?";
const FULL = new Set(PRODUCTS.flatMap((p) => {
  const count = /(\d+) (?:jars? |bags? |bottles? )?per case/.exec(p.pack.replace(/[\u00a0\u2060]/g, " "))?.[1];
  const size = /^([\d.]+)\s*(\w+)/.exec(p.pack.replace(/[\u00a0\u2060]/g, " "));
  return count && size ? [`${count}x${size[1]}${unit(size[2]!) ?? size[2]}`] : [];
}));
/** "6 x 2.2 lb", "6/2.2 lb" and "2.2 lb x 6" are a case of six 2.2 lb bags, when that's how something is packed. Otherwise the first number is how many they want. */
function packed(text: string): string {
  const say = (all: string, count: string, size: string, measure: string) => {
    const is = `${count}x${size}${unit(measure.toLowerCase()) ?? measure}`;
    return FULL.has(is) ? ` ${size} ${measure} ${count} per case ` : /[x×*]/i.test(all) ? ` ${size} ${measure} ` : all;
  };
  return text
    .replace(new RegExp(`(?:^|\\b)(\\d{1,3})\\s?(?:(?:cans?|bags?|bottles?|btls?|jars?|jugs?|packs?|pk|ct|count|pcs)\\s?)?(?:[x×*/]|of)\\s?(\\d+(?:\\.\\d+)?)\\s?-?(${MEASURE})\\b`, "gi"), say)
    .replace(new RegExp(`\\b(\\d+(?:\\.\\d+)?)\\s?(${MEASURE})\\b(?: (?:bags?|bottles?|jars?|jugs?))?\\s?[x×*/]\\s?(\\d{1,3})\\b(?!\\s?(?:${MEASURE})\\b)`, "gi"), (all, size: string, measure: string, count: string) => say(all, count, size, measure))
    .replace(/[^\S\n]+/g, " ");
}

/** Every brand of more than a few letters, with or without the spaces, dots and dashes: "Mo Cafe", "Bigtrain", "Da Vinci", "Dr.Smoothie". */
const SPACED = [...new Set([...PRODUCTS.map((p) => p.brand), ...PARTNERS, ...MACHINE_BRANDS, "DaVinci"])]
  .map((name) => [name.replace(/[^\p{L}\p{N}]/gu, ""), name.replace(/[.]/g, "")] as const)
  .filter(([letters]) => letters.length > 5)
  .map(([letters, name]) => [new RegExp(`(^|[^\\p{L}\\p{N}])${[...letters].join("[ .-]?")}(?![\\p{L}\\p{N}])`, "giu"), name] as const);
const branded = (text: string) => SPACED.reduce((all, [is, name]) => all.replace(is, (typed, before: string) => (typed.slice(before.length).toLowerCase() === name.toLowerCase() ? typed : `${before}${name}`)), text);

/** Without the characters nobody can see, with every kind of dash as a hyphen, and with brands spaced the way they are. */
export const visible = (text: string) => branded(text.replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\u00a0/g, " "));

const tidied = new Map<string, readonly string[]>();
/** One spelling, one spacing and one set of units, before anything is looked up. How many they want is left out. */
export function tidy(text: string): string[] {
  // A long order asks about the same words many times over.
  const before = tidied.get(text) ?? tidyUp(text);
  if (tidied.size > 2000) tidied.clear();
  tidied.set(text, before);
  return [...before];
}

function tidyUp(text: string): string[] {
  let folded = space(
    fold(
      packed(visible(text))
        .replace(/(\d) ?(?:-|to) ?(\d+) ?(?=oz|ounce|lb|pound|gal)/gi, "$1to$2")
        .replace(/½|\b1\/2\b/g, "half")
        // "100% crushed" is part of a name. It isn't a hundred of anything.
        .replace(/(\d) ?(?:%|percent\b)/gi, "$1pct ")
        .replace(/(\d)\.(\d)/g, "$1p$2"),
    ),
  );
  for (const [from, to] of PHRASES) folded = typeof to === "string" ? folded.replace(from, to) : folded.replace(from, to);
  return folded
    .replace(/\ba dozen\b/g, "dozen")
    .replace(/\b[a-z]+\b/g, (word) => NUMBERS[word] ?? word)
    .replace(/\bhalf (?=gal|pound|lb)/g, "0p5")
    // "Box of 24 pouches" is a size.
    .replace(QUANTITY, (all, at: number, whole: string) => (/\b(?:box|case|pack|bag) of $/.test(whole.slice(0, at)) ? all : ""))
    .replace(LOOSELY, "")
    // "2x caramel syrup"
    .replace(/^(?:x ?\d+|\d+ ?x) (?=[a-z])/, "")
    // "earl grey 2 boxes", "super crema x3".
    .replace(/([a-z]) (?:\d+ (?:cases|boxes|bags|bottles|jugs|jars|cartons|pouches|cans|units|cs|ctns?|btls?|bx)|x ?\d+|\d+ ?x)(?: each| ea)?$/, "$1")
    .replace(/([a-z]) \d+ (?:each|ea)$/, "$1")
    .replace(/\b(?:box|case|pack|bag)(?:es|s)? of (\d+)\b/g, (all, n: string) => `${all.startsWith("box") ? "box " : all.startsWith("case") ? "case " : ""}${n}ct`)
    .replace(/\b(\d+) (jars? |bags? |bottles? )?(?:per|a|to a) (case|box)\b/g, "$1ct $2$3")
    .replace(/(\d) ?([a-z]+)\b/g, (all, n: string, word: string) => (unit(word) ? `${n}${unit(word)}` : all))
    .split(" ")
    .filter(Boolean)
    .map((word) => (word.length > 1 ? unit(word) : undefined) ?? word);
}

export const isSize = (word: string) => /^\d+(?:(?:p|to)\d+)?(?:gal|lb|oz|kg|g|ml|l|ct)?$/.test(word) || (word.length > 1 && unit(word) === word);

/** Real spellings, and the usual misspellings, of the same word. */
export const SAME = table<string>({
  cream: "creme",
  flavour: "flavor",
  flavoured: "flavor",
  flavored: "flavor",
  flavoring: "flavor",
  flavorings: "flavor",
  gray: "grey",
  columbian: "colombian",
  columbia: "colombian",
  colombia: "colombian",
  decaffeinated: "decaf",
  taroni: "torani",
  toroni: "torani",
  tarani: "torani",
  macha: "matcha",
  maccha: "matcha",
  machaa: "matcha",
  mattcha: "matcha",
  cappucino: "cappuccino",
  cappuccinos: "cappuccino",
  capuccino: "cappuccino",
  capucino: "cappuccino",
  cappucinno: "cappuccino",
  mocca: "mocha",
  moka: "mocha",
  moca: "mocha",
  mocah: "mocha",
  drizzle: "sauce",
  frap: "frappe",
  frappes: "frappe",
  fraps: "frappe",
  frappuccino: "frappe",
  frappucino: "frappe",
  frapuccino: "frappe",
  frapucino: "frappe",
  frape: "frappe",
  frapes: "frappe",
  frappy: "frappe",
  blubery: "blueberry",
  bluberry: "blueberry",
  bluebery: "blueberry",
  coco: "coconut",
  cocunut: "coconut",
  pina: "pineapple",
  kape: "coffee",
  kapeng: "coffee",
  tsaa: "tea",
  sum: "some",
  camomile: "chamomile",
  strawbery: "strawberry",
  fruity: "fruit",
  fruits: "fruit",
  blk: "black",
  choc: "chocolate",
  choco: "chocolate",
});

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
export function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min((last[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (before[j - 2] ?? 0) + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

const letters = (word: string) => [...word].sort().join("");
const guesses = new Map<string[], Map<string, string[]>>();
/** The closest of these to a misspelled word, best first. All the right letters in the wrong order is the closest there is: "tapoica". */
export function closest(list: string[], word: string): string[] {
  const seen = guesses.get(list) ?? new Map<string, string[]>();
  guesses.set(list, seen);
  const before = seen.get(word);
  if (before) return before;
  // Nothing here is this long, and working that out letter by letter would hold up the page.
  if (word.length > 24) return [];
  const mixed = word.length > 4 ? list.filter((t) => t[0] === word[0] && letters(t) === letters(word)) : [];
  const best = mixed.length > 0 ? mixed : searchItems(list, word, (t) => t);
  seen.set(word, best);
  return best;
}

const OPENERS: RegExp[] = [
  /^(?:just )?(?:checking|asking|inquiring|wondering|curious|looking)(?: (?:about|on|at|into|for))?(?: (?:the|your))?(?: (?:prices?|pricing|costs?|availability|stock))?(?: (?:on|of|for|about))?\b\s+(?!if\b|whether\b)/i,
  /^(?:i(?:['’]?d)? |we(?:['’]?d)? |would )?(?:prefer(?:ably)?|rather have)\b\s*/i,
  /^(?:(?:i['’]?m |i am |i was |we were |we['’]?re )?(?:just )?(?:checking|wondering|curious|asking|seeing)|(?:just )?want(?:ed)? to (?:ask|know|check|see)|(?:can|could) you tell me|do you know|let me know) (?:if|whether)\b[\s,]*(?:you|u|ya|y['’]?all|they)?(?: guys)? (?:also |still |even )?(?:have|carry|sell|stock|offer|do|supply|got|get)?\b\s*/i,
  /^(?:hi|hello|hey|hafa adai|håfa adai|(?:good )?(?:morning|afternoon|evening)|buenas|yo)\b[\s,!.]*/iu,
  /^(?:please|also|ok|so|um)\b[\s,]*/i,
  /^(?:do|does|did|would|can|could) (?:you|u|ya|y['’]?all|they|your (?:shop|store))(?: guys)? (?:also |still |even )?(?:have|carry|sell|stock|offer|do|supply|got|get|source|order|bring in)\b\s*/i,
  /^(?:can|could|may) (?:i|we) (?:get|order|buy|have)\b|^(?:can|could|would|will) (?:you|u|ya) (?:please |pls )?(?:put (?:me|us) down for|send(?: me| us)?|bring(?: me| us)?|set aside)\b\s*/i,
  /^(?:have you got|got|are there|is there|you have|you carry|you sell|where can (?:i|we) (?:get|buy|find))\b\s*/i,
  /^(?:i|we)(?:['’]?(?:m|re|d|ll)| am| are| would| will| really)? ?(?:need|want|like|looking for|searching for|looking|after|order|buy|get|interested in)(?: to (?:buy|order|get|find|see))?\b\s*/i,
  /^(?:need|want|looking for|searching for|find|show me|get me|give me|send me|buy|to buy|to order)\b\s*/i,
  /^(?:how much (?:is|are|for|does|do|would)|how much|what(?:['’]?s| is| are| does| do)(?: the| your)? (?:prices?|costs?)(?: of| for| on)?|(?:the )?(?:price|pricing|cost|prices)(?: of| for| on))\b\s*/i,
  /^(?:any|some|the|a|an|your|more|of)\s+/i,
];
const CLOSERS = /[\s,]+(?:please|thanks|thank you|pls|thx|tnx|ty)$/i;
const TIMES = /[\s,]+(?:in stock|available|for sale|by (?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|this week|next week|asap)$/i;

/** "Please", "thanks" and "hi" never change what's found: "buns, no taro please" is "buns, no taro". The message keeps them. */
const MANNERS = /\b(?:please+|pls+|plz+|thanks+|thank you|thank u|thx+|tnx+|thnx|tnks|tks|thanx|tysm|many thanks|(?:maraming )?salamat|arigato)(?: (?:so|very) much| a lot| again| in advance| po)?\b|(?:^|[\s,])(?:po|sir|ma['’]?am|ty|hi+|hello+|hey+)(?=[\s?.!,]*$)|^\s*ty\b/gi;
const GREETING = /^\s*(?:hi+|hey+|hello+|yo|buenas|h[aå]fa adai|good (?:morning|afternoon|evening|day))\b(?: (?:there|guys|team|all(?!\s+(?:but|except|arabica|the|of|your|coffees?|teas?|syrups?|flavou?rs?|powders?)\b)|everyone|folks|po|sir|ma['’]?am)\b)?[\s,!.]*/iu;
export function mannerly(text: string): string {
  const left = text.replace(MANNERS, (all, at: number) => (/\bno\s*$/i.test(text.slice(0, at)) ? all : " ")).replace(GREETING, "").replace(/[^\S\n]+/g, " ").replace(/ (?=[,.;:?!\n]|$)/g, "").replace(/^[\s,.;:!]+|[\s,;]+[!.]*$/g, "");
  // Nothing but manners is still something they typed.
  return /[\p{L}\p{N}]/u.test(left) ? left : text;
}

/** The thing itself: no "do you have", no "please", no question mark. Only for finding it; the message keeps every word. */
export function thing(text: string, times = true): string {
  let out = text.trim();
  for (let before = ""; before !== out; ) {
    before = out;
    for (const opener of OPENERS) {
      const next = out.replace(opener, "");
      if (next) out = next;
    }
    out = out.replace(/[\s?!.,;:]+$/u, "").replace(CLOSERS, "");
    if (times) out = out.replace(TIMES, "");
  }
  return out;
}
