import { fold, searchItems } from "../../kit/search";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS } from "./data";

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
  [/\brobo(?:t)? ?co(?:u|o|up|op|oup)p?e?\b/g, "robot coupe"],
  [/\bchai (?:tea )?lattes?\b|\bchai teas?\b/g, "chai"],
  [/^drip$|\bdrip coffees?\b(?! (?:machine|maker|brewer|pot))|\bcoffees? drip$/g, "filtro"],
  [/\bk ?cups?\b/g, "kcups"],
  [/\bdr smoothie\b|\bdoctor smoothie\b|\bdrsmoothie\b/g, "drsmoothie"],
  [/\bfrozen bean\b/g, "frozenbean"],
  [/\btea ?zone\b/g, "teazone"],
  [/\bturbo ?(chef|air)\b/g, "turbo $1"],
  [/\bmo cafe\b/g, "mocafe"],
  [/\badd ?(?:in|on)s?\b/g, "addin"],
  [/\b(to|2) go\b/g, "togo"],
  [/\btake ?(?:out|away)\b/g, "takeout"],
  [/\bice(?:d)? ?teas?\b/g, "iced tea"],
  [/\bthai iced tea\b/g, "thai tea"],
  [/\bice(?:d)? ?coffees?\b/g, "iced coffee"],
  [/\bice ?(?:maker|machine)(s?)\b/g, "icemachine$1"],
  // Diet words come before "sugar free", which is a kind of syrup.
  [/\bno added sugar\b|\b(?:un|non ?)sweetened\b|\bno sugar added\b/g, "noaddedsugar"],
  [/\b(?:gluten ?free|no gluten|celiac|gf)\b/g, "glutenfree"],
  [/\b(?:dairy ?free|non ?dairy|no dairy|milk free)\b/g, "dairyfree"],
  [/\b(?:lactose ?free|lactose intolerant|no lactose)\b/g, "lactosefree"],
  [/\b(?:caffeine ?free|no caffeine|non ?caffeinated|uncaffeinated)\b/g, "caffeinefree"],
  [/\b(?:pea)?(?:nut) ?free\b|\bno nuts\b|\bnut allergy\b/g, "nutfree"],
  [/\bsoy ?free\b|\bno soy\b/g, "soyfree"],
  [/\b(?:fat ?free|non ?fat|no fat)\b/g, "fatfree"],
  [/\blow ?(fat|carb|calorie|sugar)s?\b/g, "low$1"],
  [/\bplant ?based\b/g, "plantbased"],
  [/\b(?:non ?gmo|gmo free)\b/g, "nongmo"],
  [/\b(?:sugar ?free|no sugar|sugarless|diet|skinny|without sugar)\b/g, "sugarfree"],
  [/\bzero sugar\b/g, "zerosugar"],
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

const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", ten: "10", twelve: "12", twenty: "20", fifty: "50", dozen: "12" };
const VESSEL = "cases?|boxe?s?|bags?|bottles?|jugs?|jars?|cartons?|pouch(?:es)?|tubs?|cans?|sacks?|sleeves?|packs?|units?";
/** They've said how many, or in what. */
export const AMOUNT = new RegExp(`\\b(?:${VESSEL}|dozen|half|two|three|four|five|six|ten|twelve|twenty|fifty)\\b`, "i");
/** "2 cases of taro" is taro. How many they want isn't what it is, though the message keeps it. */
const QUANTITY = new RegExp(`\\b(?:\\d+|a|an|another|some)(?: more)? (?:${VESSEL}) (?:of )?(?=[a-z]|\\d+pct)(?!per\\b|each\\b|a case|of\\b)`, "g");

/** Without the characters nobody can see, and with every kind of dash as a hyphen. */
export const visible = (text: string) => text.replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "").replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\u00a0/g, " ");

/** One spelling, one spacing and one set of units, before anything is looked up. */
export function tidy(text: string): string[] {
  let folded = space(
    fold(
      visible(text)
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
    .replace(QUANTITY, "")
    .replace(/\b(?:box|case|pack|bag)(?:es|s)? of (\d+)\b/g, (all, n: string) => `${all.startsWith("box") ? "box " : all.startsWith("case") ? "case " : ""}${n}ct`)
    .replace(/\b(\d+) (jars? |bags? |bottles? )?(?:per|a|to a) (case|box)\b/g, "$1ct $2$3")
    .replace(/(\d) ?([a-z]+)\b/g, (all, n: string, word: string) => (unit(word) ? `${n}${unit(word)}` : all))
    .split(" ")
    .filter(Boolean)
    .map((word) => (word.length > 1 ? unit(word) : undefined) ?? word);
}

export const isSize = (word: string) => /^\d+(?:(?:p|to)\d+)?(?:gal|lb|oz|kg|g|ml|l|ct)?$/.test(word) || (word.length > 1 && unit(word) === word);

/** Real spellings, and the usual misspellings, of the same word. */
export const SAME: Record<string, string> = {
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
  cappucino: "cappuccino",
  cappuccinos: "cappuccino",
  capuccino: "cappuccino",
  capucino: "cappuccino",
  cappucinno: "cappuccino",
  mocca: "mocha",
  moka: "mocha",
  drizzle: "sauce",
  frap: "frappe",
  frappes: "frappe",
  fraps: "frappe",
  frappuccino: "frappe",
  frappucino: "frappe",
  frapuccino: "frappe",
  frapucino: "frappe",
  camomile: "chamomile",
  strawbery: "strawberry",
};

/** The closest of these to a misspelled word, best first. */
export const closest = (list: string[], word: string) => searchItems(list, word, (t) => t);

const NAMES = [
  ...new Set(PRODUCTS.map((p) => p.brand.replace(/ Tea$/, ""))),
  ...PARTNERS,
  ...MACHINE_BRANDS,
  ..."Saipan|Tinian|Rota|Palau|Koror|CNMI|FSM|Micronesia|Chuuk|Pohnpei|Yap|Kosrae|Guam|Hawaii|Kona|Jamaican|Ethiopian|Ethiopia|Guatemalan|Guatemala|Sumatra|Brazilian|Brazil|Kenya|Darjeeling|Turkish|Vietnamese|Irish|Dutch|Colombian|Belgian|Japanese|English|Thai|French|Italian|Earl Grey|Assam|Vitamix|Blendtec|Bunn|La Marzocco|Marzocco|Nuova Simonelli|Simonelli|Mahlkonig|Hoshizaki|Breville|Keurig|Nespresso|Monin|DaVinci|Ghirardelli|Starbucks|Hershey|Oatly|Splenda|Friday|Monday|Tuesday|Wednesday|Thursday|Saturday|Sunday|Tamuning|Dededo|Yigo|Mangilao|Barrigada|Tumon|Hagåtña|Harmon|Philippines|Japan|Korea|Monster|Red Bull".split("|"),
].map((name) => [new RegExp(`\\b${name.replace(/\./g, "\\.?").replace("&", "(?:&|and)").replace(/ /g, "\\s?")}\\b`, "gi"), name] as const);

/** What they typed, written the way it sits in the middle of a sentence. */
export function say(text: string): string {
  let out = text.trim();
  if (/^\p{Lu}[^\p{Lu}]*$/u.test(out) || (out.length > 4 && out === out.toUpperCase())) out = out.toLowerCase();
  return named(out).replace(/\b(?:c?app?uc+h?in+o|cap+uc+ino)(s?)\b/gi, "cappuccino$1");
}

/** Names in their own capitals; everything else as it was typed. */
function named(text: string): string {
  let out = text;
  for (const [from, to] of NAMES) out = out.replace(from, to);
  return out.replace(/\bk[- ]?cups?\b/gi, "K-Cups").replace(/\bi\b/g, "I");
}

/** Their own words, unchanged but for the capital and the full stop. */
export function typed(text: string, end: "?" | "." | ":" = "."): string {
  const out = named(text.trim()).replace(/[\s?.!,;:]+$/, "");
  return `${out.charAt(0).toUpperCase()}${out.slice(1)}${end}`;
}

const OPENERS: RegExp[] = [
  /^(?:hi|hello|hey|hafa adai|håfa adai|good (?:morning|afternoon))\b[\s,!.]*/iu,
  /^(?:please|also|ok|so|um)\b[\s,]*/i,
  /^(?:do|does|did|would|can|could) (?:you|u|ya|y['’]?all|they|your (?:shop|store))(?: guys)? (?:also |still |even )?(?:have|carry|sell|stock|offer|do|supply|got|get|source|order|bring in)\b\s*/i,
  /^(?:can|could|may) (?:i|we) (?:get|order|buy|have)\b\s*/i,
  /^(?:have you got|got|are there|is there|you have|you carry|you sell|where can (?:i|we) (?:get|buy|find))\b\s*/i,
  /^(?:i|we)(?:['’]?(?:m|re|d|ll)| am| are| would| will| really)? ?(?:need|want|like|looking for|searching for|looking|after|order|buy|get|interested in)(?: to (?:buy|order|get|find|see))?\b\s*/i,
  /^(?:need|want|looking for|searching for|find|show me|get me|give me|send me|buy|to buy|to order)\b\s*/i,
  /^(?:how much (?:is|are|for|does|do|would)|how much|what(?:['’]?s| is| are| does| do)(?: the| your)? (?:prices?|costs?)(?: of| for| on)?|(?:the )?(?:price|pricing|cost|prices)(?: of| for| on))\b\s*/i,
  /^(?:any|some|the|a|an|your|more|of)\s+/i,
];
const CLOSERS = /[\s,]+(?:please|thanks|thank you|pls)$/i;
const TIMES = /[\s,]+(?:in stock|available|for sale|by (?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|this week|next week|asap)$/i;

function strip(text: string, times: boolean): string {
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

/** The thing itself: no "do you have", no "please", no question mark. */
export const thing = (text: string) => strip(text, true);
/** The same, keeping "by Friday" and "in stock". */
export const allOfIt = (text: string) => strip(text, false);

/** "matcha price" and "how much does taro cost" are about matcha and taro. */
export const withoutPrice = (text: string) =>
  thing(
    thing(text)
      .replace(/(^|\s)(?:prices?|pricing|costs?)(?=\s|[?!.,]|$)/gi, "$1")
      .replace(/^\s*(?:for|of|on)\s/i, "")
      .replace(/\s+/g, " ")
      .replace(/\s(?:for|of|on)\s*$/i, ""),
  );

const ASKS = /^(?:what(?:['’]?s)?|which|where(?:['’]?s)?|when|who(?:['’]?s)?|why|how(?:['’]?s)?|is|are|am|could|do|does|did|will|would|should|may|have (?:you|they)|has|can(?! (?:openers?|sealers?|coolers?|lids?|liners?)\b)|any ?(?:one|body)|got)\b/i;
/** A whole question. It is sent as they wrote it, never put inside one of ours. */
export const isQuestion = (text: string) => {
  const said = text.trim().replace(/^(?:hi|hello|hey|h[aå]fa adai|good (?:morning|afternoon)|please|so|ok)\b[\s,!.]*/iu, "");
  const count = said.split(/\s+/).length;
  return count > 2 && (ASKS.test(said) || /\?$/.test(said));
};
export const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

const PLURAL_OK = /(?:ss|us|is|vitamix)$/i;
export const isPlural = (text: string) => /s$/i.test(text) && !PLURAL_OK.test(text);

/** "Do you carry energy drink?" wants an s. */
export const asSome = (text: string) =>
  text.replace(/\b(drink|cup|lid|straw|filter|mug|plate|bowl|spoon|fork|napkin|tumbler|jacket|sleeve|container|pod|capsule|stirrer|pitcher|shaker|scoop|tamper|pump|thermometer|apron|tray|holder|carrier|sealer|cooler|bag|cookie|sweetener)$/i, "$1s");
