import { saysNo as saysNoTo } from "../../kit/diet";
import { partsToShow, unsureWords } from "../../kit/plain";
import { hasPack, readPacks } from "./packs";
import { CONTACT, decimal, flat, GROUPS, ITEMS, kindOf, PLAIN, questionOf, SOURCE, STEAM, subjectOf, twoSizes, variantOf, type Item, type Subject } from "./lib";
import { codesKept, factsOf, rulesIn, sayRules, verdict, type Rule } from "./facts";
import { heard, turnedDown, type Words } from "./heard";
import { chartFor, FIT, lidsOf, shapeOf, type Chart } from "./lids";
import { notListed, saysOf, traitAt, wantedIn, type Says, type Trait, type Wanted } from "./asked";
import { amountsIn, cutsOf, LIST, stripAmounts, type Cut, type Known } from "./orders";
import { AFTER_NUMBER, DIVIDED, NO_NUMBER, NO_WALLS, numbersAt, refusedIn, sayRefused, spelled, type Refused, type Unit } from "./numbers";
import { pairSubject, type CupLids } from "./pairs";
import { lastCheck, namedNos, nosIn, onlyNos, sorted, struckIn, turnsDown as refusesIt } from "./lastCheck";

import { afterNo, ways, type AfterNo } from "./afterNo";
import { linesOf, printedNos, type PrintedNo } from "./printedNos";
import { settled } from "./settled";
import { asWritten, codesJoined, written, type Spelling } from "./written";

/**
 * Finds items the way a kitchen asks for them. Words, measurements and codes are matched separately:
 * a size only matches a size in the same unit, and a code only matches itself. What doesn't match everything
 * asked for is never counted as a match. It waits under its own heading.
 */

export interface Rows {
  title?: string;
  items: Item[];
}
export interface Answer {
  /** The search exactly as it was typed. */
  raw: string;
  /** What was asked for, for matching: without "do you have", and with slips mended. */
  core: string;
  /** Has everything that was asked for. */
  found: Item[];
  /** Close, but not what was asked for. The heading says how, unless the difference is only a word nothing answers to. */
  near: Item[];
  nearTitle?: string;
  /** More that's close, each group under its own heading. */
  more: Rows[];
  /** Cups with the lids listed for each. */
  chart?: Chart;
  /** What the search was read as, when something was ruled out: "Hinged boxes without foam". */
  title?: string;
  /** Said when nothing is listed. */
  head?: string;
  say?: string;
  /** Several things asked for at once, each under the buyer's own words. */
  parts?: { title: string; answer: Answer; /** Said when nothing is left under it. */ none?: string }[];
  /** Codes they typed that the list doesn't have. */
  missing?: string[];
  /** Things they turned down, when nothing above the rows says so. None of the rows is one of them. */
  out?: string[];
  /** What every row was checked against, for the codes inside a row. */
  rules?: Rule[];
  /** Things asked for that brought nothing back. */
  also?: string[];
  /** Several codes in one request, so it's also sent whole, about no one item. */
  order?: boolean;
  /** Something typed wasn't used to find these, so they're the closest and not the answer. */
  left?: boolean;
  /** "Large only": every size or color shown has one of each of these. */
  only?: string[][];
  /** Each way it was looked for, when one name covers several: "red", "green". */
  asked?: string[];
  /** What was matched for the pieces that read plainly, when the sentence may mean something else. It's listed only once they ask for it. */
  held?: Answer;
  /** The sentence may mean something else, whether or not a piece of it can be shown. */
  unclear?: boolean;
  /** Codes they turned down, for the codes inside a row. */
  noCodes?: string[];
  /** One size of several under one code, turned down: "79|12". */
  noSizes?: string[];
  /** "Cups, no straws, napkins and gloves" can be read two ways. What it may or may not include, and which way they picked. */
  choose?: { said: string; picked?: "yes" | "no" };
  /** A place on the site that answers it. */
  go?: { to: string; say: string };
}

/* ---------- Reading text ---------- */

const FRACTION: Record<string, number> = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅙": 1 / 6, "⅑": 1 / 9, "⅜": 3 / 8, "⅞": 7 / 8, "⅛": 1 / 8 };
const round = (n: number) => String(Math.round(n * 1000) / 1000);

/** Lowercase, no accents, and every number and unit written one way: 5½ and 5 1/2 are 5.5, 9″ is 9in. */
function canon(text: string): string {
  return text
    .replace(/(\d+)?\s?([½⅓⅔¼¾⅙⅑⅜⅞⅛])/g, (_, n: string | undefined, f: string) => (n ? round(Number(n) + FRACTION[f]!) : ` 1/${{ "½": 2, "⅓": 3, "¼": 4, "⅙": 6, "⅑": 9 }[f] ?? f} `.replace(/1\/([⅔¾⅜⅞⅛])/, (_all, one: string) => ({ "⅔": "2/3", "¾": "3/4", "⅜": "3/8", "⅞": "7/8", "⅛": "1/8" })[one]!)))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/(\d+)[ -](\d)\/(\d+)(?!\d)/g, (_, n: string, a: string, b: string) => round(Number(n) + Number(a) / Number(b)))
    .replace(/(?<![\d./])(\d)\/(\d+)(?=\s*-?\s*(?:″|"|inch|in\b|oz\b|ounce))/g, (_, a: string, b: string) => round(Number(a) / Number(b)))
    .replace(/([x×]\s*)([1-8])\/([2-9])(?!\d|\s*pan)/g, (_, by: string, a: string, b: string) => `${by}${round(Number(a) / Number(b))}`)
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/[’'`]s\b/g, "s")
    .replace(/[“”″]|''/g, '"')
    .replace(/(\d)\s*(?:"|-?\s?inch(?:es)?\b|\s?in\b(?!\s+(?:stock|a|the|white|black|red|green|blue)\b)|-in\b)/g, "$1in ")
    .replace(/(\d)\s*-?\s*(?:ounces?|oz)\b\.?/g, "$1oz ")
    .replace(/(\d)\s*-?\s*(?:gallons?|gals?)\b\.?/g, "$1gal ")
    .replace(/(\d)\s*-?\s*(?:mm|millimet(?:er|re)s?)\b/g, "$1mm ")
    .replace(/(\d)\s*-?\s*(?:pounds?|lbs?|#(?=\s|$))\.?/g, "$1lb ")
    .replace(/(\d)\s*-?\s*(?:feet|foot|ft)\b/g, "$1ft ")
    .replace(/(\d)\s*-?\s*(?:mic(?:rons?)?)\b/g, "$1mic ")
    .replace(/(\d)\s*-?\s*mil\b/g, "$1mil ")
    .replace(/(\d)\s*-?\s*ply\b/g, "$1ply ")
    .replace(/(\d)\s*-?\s*(?:qts?|quarts?)\b/g, "$1qt ")
    .replace(/(\d)\s*-?\s*(?:ml|milliliters?)\b/g, "$1ml ")
    .replace(/(\d)\s*-?\s*(?:cm)\b/g, "$1cm ")
    .replace(/(\d)\s*(?:"|in)?\s+deep\b/g, "$1in deep")
    // Four digits or more is a code, not a size like #16.
    .replace(/(?:\bnumber|\bno\.?|#)\s*(?=\d{4})/g, " ")
    .replace(/(?:\bnumber|\bno\.?|#)\s*(\d+)/g, " #$1 ")
    .replace(/(\d)in\s*(?=[x×])/g, "$1")
    .replace(/(\d)(?:\s*|-)(?:x|×|by)(?:\s*|-)(?=\d)/g, "$1x")
    .replace(/\b(?:no|without|w\/o|non)[- ]powder(?:ed)?\b|\bpowderless\b/g, "powderfree")
    .replace(/\blge?\b/g, "large").replace(/\bmed\b/g, "medium").replace(/\bsml?\b/g, "small")
    .replace(/\b(?:extra|x)[- ]?large\b/g, "xl")
    .replace(/\b(?:extra|x)[- ]?small\b/g, "xs")
    .replace(/\b(powder|latex|bpa|gluten|sugar|dairy|nut)[- ]free\b/g, "$1free")
    .replace(/\bnon[- ]?stick\b/g, "nonstick")
    .replace(/\bbevs?\b/g, "beverage")
    .replace(/(?<!wet[- ])\bnaps\b/g, "napkins")
    .replace(/\bmicro-?wav(?:e|able|eable)(?:[- ]safe)?\b/g, "microwavable")
    .replace(/\b(dishwasher|oven|freezer|food)[- ](safe|grade|proof)\b/g, "$1$2")
    // "9x9 3c" the way Evertrade's own KE-BHC99-3C is written. "3 cs" is three cases.
    .replace(/(?<![\w./-])([1-9])(?:c|comps?|compts?)\b/g, "$1 compartment")
    .replace(/\bcompartments?\b|\bcompts?\b|\bcomps?\b/g, "compartment")
    .replace(/\bheavy[- ]duty\b/g, "heavyduty")
    // A paper-wrapped straw isn't a paper straw.
    .replace(/\bpaper[- ]wrapped\b/g, "paperwrapped wrapped")
    .replace(/\bc[- ]?fold\b/g, "cfold")
    .replace(/\bhigh ?balls?\b/g, "hi ball")
    .replace(/(?<!iced? )\btea spoons?\b/g, "teaspoon")
    .replace(/\b(\d)[- ](?=compartment)/g, "$1 ");
}

const KEEP_S = /(?:ss|us|is)$|^(?:gas|glass)$/;
function single(word: string): string {
  if (/^k?ni[fv]e?s?$/.test(word)) return "knife";
  if (word.length < 4 || /\d/.test(word) || KEEP_S.test(word)) return word;
  if (/ies$/.test(word) && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(?:ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.replace(/s$/, "");
}

/** Measurements, each with its unit: "12oz", "33in", "9x9", "#8". Ranges and lists carry their unit back. */
const spread = (text: string) =>
  text
    .replace(/(\d+)–(\d+) ?(oz|gal)/g, (_, a: string, b: string, unit: string) => Array.from({ length: Number(b) - Number(a) + 1 }, (_x, i) => `${Number(a) + i} ${unit}`).join(" "))
    .replace(/((?:[\d.½⅓⅔¼¾⅜⅞]+(?:, | and |, and ))+)([\d.½⅓⅔¼¾⅜⅞]+) ?(oz|mm|″|in\b)/g, (_, first: string, last: string, unit: string) => [...first.split(/, | and |, and /).filter(Boolean), last].map((n) => `${n} ${unit}`).join(" "));
function measures(text: string): string[] {
  const out: string[] = [];
  for (const [token] of canon(spread(text)).matchAll(/#\d+|\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+|(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply)\b/g)) {
    out.push(token);
    if (token.includes("x")) {
      const sides = token.split("x");
      // Two sides in either order, and the first side alone in inches.
      out.push(`${sides[0]}x${sides[1]}`, `${sides[1]}x${sides[0]}`, `${sides[0]}in`);
    }
  }
  return out;
}
const PART = /(?<![\d/.])(?:1\/[2-9]|2\/3)(?!\d)/;

/* ---------- What each item answers to ---------- */

/** Other names a kitchen uses for the same thing. */
const ALSO: [RegExp, string][] = [
  [/^Paper cup.*(80|90) mm rim/, "coffee cup hot cup to go cup hot tea"],
  [/^Paper cup, white 4/, "espresso"],
  [/^Clear plastic cup/, "cold cup party cup iced tea bubble tea boba cup milktea"],
  [/^Squat plastic cup/, "party cup"],
  [/^Portion cup/, "sauce cup ramekin souffle cup condiment cup dipping cup finadene cup jello shot"],
  [/^Toilet tissue|^Jumbo toilet tissue/, "toilet paper bathroom tissue bath tissue tp"],
  [/paper towel/i, "hand towel papertowel"],
  [/^Hair net/, "hairnet"],
  [/^Bouffant cap/, "hair cover"],
  [/^Trash bag.* 12–16 gal/, "kitchen bag"],
  [/^Trash bag/, "trashbag garbage bag rubbish bag can liner bin liner drum liner"],
  [/^PVC film wrap/, "plastic wrap cling wrap cling film food wrap"],
  [/^Meat film wrap/, "plastic wrap cling wrap"],
  [/^Pallet stretch wrap/, "shrink wrap stretch film"],
  [/^Aluminum foil/, "tin foil tinfoil roll interfold"],
  [/^Aluminum (pan|oval|rectangle)/, "foil pan catering pan disposable pan"],
  [/^Aluminum pan, full/, "full size"],
  [/^Aluminum pan, half/, "half size"],
  [/^Aluminum pan cover/, "foil pan lid"],
  [/^Parchment/, "baking paper baking sheet liner"],
  [/^Steam table pan/, "hotel pan steam pan chafing pan insert pan"],
  [/^Disher/, "ice cream scoop scooper food scoop handle"],
  [/^Food portioner/, "spoodle portion spoon"],
  [/^(Super Mug|Mug|Maxim mug)/, "beer mug beer glass"],
  [/^(Pint|Flare pilsner)/, "beer glass"],
  [/^Cocktail glass/, "martini glass"],
  [/^(Wine|Tall wine)/, "wine glass"],
  [/^Champagne|^Flute/, "champagne glass"],
  [/^Tequila shooter|^Tall whiskey/, "shot glass"],
  [/^Frying pan/, "skillet fry pan"],
  [/^Cutting board/, "chopping board"],
  [/^Hinged container/, "clamshell to go box togo box takeout box take out box takeaway food container platelunch tray"],
  [/^Hinged container.*3 compartments/, "lunch box"],
  [/^Hinged container.*1 compartment/, "burger box sandwich box"],
  [/^Gourmet food container/, "deli container deli cup deli tub"],
  [/^Microwavable/, "food container deli container to go container togo container takeout container meal prep"],
  [/^Colossal straw/, "boba straw smoothie straw bubble tea straw wide straw"],
  [/^Beverage napkin/, "cocktail napkin bar napkin"],
  [/tambo broom/, "walis tambo soft broom"],
  [/^Coconut stick broom/, "walis tingting"],
  [/^Stainless steel (sponge|scrubber)/, "steel wool"],
  [/^Fold-To-Go/, "takeout box take out box togo box food container"],
  [/food (container|bowl)/, "soup container soup bowl to go noodle saimin ramen container"],
  [/Camwear/, "cambro"],
  [/^Goblet/, "water beer stemmed"],
  [/^Frill toothpick/, "frill pick party pick"],
  [/^Cutlery kit/, "packet pack napkin"],
  [/^Cutlery kit/, "utensil set cutlery set disposable cutlery"],
  [/^Plastic (fork|spoon|knife|spork)|^Wooden (fork|spoon)/, "disposable cutlery utensil"],
  [/^Housekeeping gloves/, "rubber gloves cleaning gloves"],
  [/[Ss]crub|[Ss]couring|sponge/, "scrubber sponge scrub pad scouring"],
  [/^T-shirt bag/, "tshirt bag plastic bag shopping bag grocery bag"],
  [/paper bag/, "lunch bag grocery bag sack"],
  [/[Ss]tirrer|stir straw/, "coffee stirrer stir stick stirring stick"],
  [/^Toothpick.*cello wrap/, "wrapped"],
  [/^Pleated chef hat|^Cook's hat/, "chef hat"],
  [/^Foam plate/, "styrofoam plate"],
  [/^Microwavable round/, "microwavable bowl"],
  [/^Poly food/, "plastic gloves food service gloves food prep gloves disposable gloves"],
  [/^(Vinyl|Blue vinyl|Latex exam|Nitrile) gloves/, "disposable gloves food service gloves"],
  [/^Moist towelette/, "wet wipes hand wipe wet nap wetnap"],
  [/^Griddle|^Grill brick/, "griddle cleaner grill cleaner"],
  [/^Cocktail shaker/, "bar shaker martini shaker tin"],
  [/^Bento box/, "container"],
  [/^Pitcher/, "water pitcher water jug"],
  [/^(Beverage glass|Hi-Ball|Collins)/, "water glass drinking glass"],
  [/^Tumbler/, "plastic cup water cup"],
  [/^Cocktail parasols/, "umbrella pick drink umbrella"],
  [/^Pocket test|^Digital thermometer/, "food thermometer meat thermometer probe thermometer"],
  [/fry thermometer/, "fryer thermometer"],
  [/^Cook's knife/, "chef knife"],
  [/^Hamburger turner/, "burger"],
  [/^Square end|^Turner|^Stiff turner|^Hamburger turner|^Perforated turner/, "spatula flipper"],
];
/** Other tools for the same job. They're offered as close, never as a match. */
const SIMILAR: [RegExp, RegExp][] = [
  [/\bbento\b/, /^Hinged container.*3 compartments/],
  [/\bknife sharpen|\bsharpen(er|ing)|\bhoning/, /^Butcher sharpening steel/],
  [/\bsalad (box|bowl|container)|\bsandwich container/, /^Hinged container/],
  [/\bbamboo pick/, /^(?:Bamboo chopsticks|Sword picks|Frill toothpick)/],
  [/^(?=.*\b(?:sauce|dressing|dip|dipping|condiment|salsa)\b)(?=.*\b(?:container|tub)\b)/, /^Portion cup/],
  [/\bsheet pans?$/, /^Parchment pan liner/],
  [/\bserving trays?$/, /^(?:Tray|Nacho tray)/],
  [/\btowel (holder|rack)/, /^Dispenser for .*towel/],
  [/\bbroom$/, /broom/],
  [/\bnapkin (holder|rack)/, /^Dispenser for .*napkin/],
  // Another maker's name for the same kind of thing.
  [/\b(margarita|daiquiri|coupe) glass$/, /^Cocktail glass/],
  [/\bsolo\b/, /^(Clear|Squat) plastic cup/],
  [/\bdixie\b/, /^Paper cup/],
  [/\bsaran\b/, /^(PVC|Meat) film wrap/],
  [/^(?:\w+ )*paper straw$/, /^(?!.*\bpaper straw).*straw, paper wrapped/i],
];
/** What the list says about the near ones, when that's the point. */
const SIMILAR_TITLE: [RegExp, string][] = [[/\bpaper straw$/, "Straws wrapped in paper"]];
const BY_GROUP: Record<string, string> = { glass: "glass glassware libbey", flatware: "silverware flatware cutlery" };
const SPOKEN: Record<string, string> = { S: "small", M: "medium", L: "large", XL: "xl", XXL: "xxl" };

/** One code of an item, with everything that's true of that code. */
interface Face {
  label: string;
  code: string;
  words: Set<string>;
  sizes: Set<string>;
  /** Numbers that stand alone or in a size. */
  numbers: Set<string>;
  /** Every number printed for it, by what it measures, for when one is ruled out. */
  printed: Map<Unit, Set<number>>;
}
interface Entry {
  one: Item;
  faces: Face[];
  own: Set<string>;
  codes: string[];
}

const wordsIn = (text: string) =>
  canon(text)
    .replace(/#\d+|\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+/g, " ")
    .replace(/(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map(single);
const numbersIn = (text: string) => canon(text).match(/(?<![a-z\d.])\d+(?:\.\d+)?/g) ?? [];

/** Every number the list prints for one code: its sizes, its rim, how thick, how many compartments and how many to a case. */
function printedOn(text: string, pack: string): Map<Unit, Set<number>> {
  const out = new Map<Unit, Set<number>>();
  const add = (unit: Unit, n: string | number) => out.set(unit, (out.get(unit) ?? new Set()).add(Number(n)));
  const all = canon(spread(text));
  for (const [token, unit] of all.matchAll(/\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+(ft)?/g)) {
    const sides = token.replace("ft", "").split("x");
    sides.forEach((side, i) => add(unit && i === sides.length - 1 ? "ft" : "in", side));
  }
  for (const [, n, unit] of all.matchAll(/(?<![\w.#])(\d+(?:\.\d+)?)(oz|gal|mm|in|ft|mic|mil|ply|lb)\b/g)) add(unit as Unit, n!);
  for (const [, n] of all.matchAll(/#(\d+)/g)) {
    add("#", n!);
    if (/paper bag/.test(all)) add("lb", n!);
  }
  for (const [, n] of all.matchAll(/(\d+) compartment/g)) add("compartment", n!);
  for (const n of numbersIn(all)) add("", n);
  for (const sizes of [...out.values()]) for (const n of sizes) add("", n);
  const packed = `${pack} ${/\d+ sheets/.exec(text)?.[0] ?? ""}`.replace(/(\d),(?=\d{3})/g, "$1");
  for (const [n] of packed.matchAll(/\d+/g)) add("count", n);
  for (const [, a, b] of packed.matchAll(/(\d+)(?: [a-z]+ of| ×|\/) ?(\d+)/g)) add("count", Number(a) * Number(b));
  return out;
}

const ENTRIES: Entry[] = ITEMS.map((one) => {
  const codes = one.codes?.length ? one.codes : [["", ""] as [string, string]];
  const many = codes.length > 1;
  const said = `${(one.detail ?? "").replace(/(^|\. )(Lids sold separately|Compostable bagasse|Ice cream disher)/g, "").replace(" plastic cups", " cups")}${/ompostable/.test(one.detail ?? "") ? ". Compostable" : ""}`.split(". ").filter((bit) => !/^(Does not|Its listing|Listed for)/.test(bit)).join(" ");
  const also = ALSO.filter(([test]) => test.test(`${one.title} ${one.size ?? ""} ${one.detail ?? ""}`)).map(([, words]) => words);
  const names = wordsIn([one.title, said, ...also, codes.some(([, code]) => code.startsWith("3M")) ? "3m threem" : "", codes.some(([, code]) => /dart$/i.test(code)) ? "dart" : "", one.tags?.includes("foam") ? "foam styrofoam" : "", BY_GROUP[one.group] ?? "", /sheets/.test(one.size ?? "") ? "sheet" : ""].join(" "));
  // An item with several sizes says each beside its code, so only colors share the item's own size.
  const shared = many && kindOf(one) === "sizes" ? "" : (one.size ?? "");
  const square = /^Hinged/.test(one.title) && !shared.includes("×") ? ` ${parseInt(shared)} × ${parseInt(shared)}` : "";
  const pounds = /paper bag/.test(one.title) ? ` ${shared.replace(/#(\d+)/, "$1 lb")}` : "";
  return {
    one,
    own: new Set(wordsIn(`${one.title} ${many ? codes.map(([label]) => label).join(" ") : ""}`)),
    // "BHC99-1C" is how KE-BHC99-1C gets written down.
    codes: codes.flatMap(([, code]) => [code, ...code.split(/, | or |[():]/), ...(/^[A-Z]{1,2}-(?=[A-Z0-9-]*\d)[A-Z0-9-]{4,}$/.test(code) ? [code.replace(/^[A-Z]+-/, "")] : [])]).map(flat).filter(Boolean),
    faces: codes.map(([label, code]) => {
      const text = `${one.title} ${one.group === "bags" || one.group === "bags2" || /mm rim|Its listing/.test(one.detail ?? "") ? (one.detail ?? "") : ""} ${shared}${square}${pounds} ; ${label}`;
      const part = PART.exec(canon(`${shared === "Half" ? "½" : shared} ${label}`))?.[0];
      const letters = shared.split(", ").flatMap((size) => SPOKEN[size] ?? []);
      const sizes = measures(text);
      if (pounds) sizes.push(...(canon(pounds).match(/\d+lb/g) ?? []));
      if (part) sizes.push(part);
      return { label, code, words: new Set([...names, ...wordsIn(label), ...letters, ...(shared === "Full" ? ["full"] : [])]), sizes: new Set(sizes), numbers: new Set([...numbersIn(text), ...sizes.flatMap((size) => size.match(/[\d.]+/g) ?? [])]), printed: printedOn(`${one.title} ; ${shared} ; ${label} ; ${one.detail ?? ""}`, one.pack ?? "") };
    }),
  };
});
const ENTRY = new Map(ENTRIES.map((entry) => [entry.one.id, entry]));

/* ---------- Reading a search ---------- */

/** Words that say nothing about which item. */
const QUIET = new Set(
  // What it will hold. "Lumpia trays" are trays.
  ("thanks thank thx tnx thnx tanx tks tysm plz ty kindly so then anybody anyone miso udon pho saimin chili curry stew gravy broth congee oatmeal kimchi kimchee lumpia pancit kelaguen bbq barbecue halo halohalo adobo tinaktak bistek empanada titiyas latiya poke musubi " +
    "a an all every and of the for with x in on at to by or my our your some any please size sized type kind kinds item product supply supplie supplies stuff brand restaurant commercial i we you me is are do have that this " +
    "us contain containing made those these want per each pcs pc cheap best quality good new wholesale bulk buy order get rim style great big from it as also set piece pair ones one more " +
    "guam tumon tamuning dededo harmon hagatna agana yigo mangilao barrigada saipan rota tinian today tomorrow tonight asap now friday monday tuesday wednesday thursday saturday sunday week morning afternoon evening noon early latest delivery stock available sale sold overall " +
    // Who it's for and what it's for, and the words around an order. None of them names an item.
    "hey hello hafa adai buenas po maam sir guys guy folks anybody anyone someone somebody everyone everybody people person friend friends neighbor cousin auntie aunty aunt uncle mom mother dad father grandma grandpa nana tata son daughter kid kids child children baby husband wife brother sister boss manager owner staff crew team server waiter teacher coach pastor inspector customer guest member class student " +
    "birthday christening baptism nobena novena rosary wedding shower graduation reunion funeral fundraiser anniversary quinceanera potluck picnic banquet luncheon event festival carnival tournament softball baseball basketball volleyball soccer practice catering cater caterer job occasion celebration june july august september october november december january february march april " +
    "school church office cafe canteen cafeteria daycare hospital clinic resort village program department business shop store place bakery baker barbershop gym boat saturdays weekend month year " +
    "bother sorry quick question questions just still again really actually maybe probably like looking look need needed needing trying try find finding found asking ask asked told says said know wonder wondering thinking think planning plan plans hoping hope checking check see saw seen love would could should may might must gonna going gotta doing getting make making made run running opened opening started starting start busy broke broken fast soon before after since because where when what which who how much many price pricing cost quote total supplier supplying carry selling sell keep keeps restock restocking reorder refill pickup pick grab drop pass stop send deliver delivered deliveries sturdy decent everywhere anywhere something anything thru through about around been she he her his him they them biggest bigger largest smallest smaller adding add added idea ideas buffet brunch lunch dinnertime home other another mix mixed pallet someplace talk whos random wanna house christmas ahead lot own owned usual regularly community center handling whatever if but").split(" "),
);
/** Words that describe a thing. They can go unmatched and still leave something close, but they never name the thing. */
const DESCRIBING = new Set(
  ("black white red blue green yellow tan beige brown clear gray grey pink purple orange amber gold silver colored color natural kraft small medium large xl xs xxl jumbo mini giant tall short long wide deep shallow " +
    "heavy heavyduty duty light weight standard thick thin plain round square rectangular oval regular disposable reusable paper plastic wooden wood foam styrofoam steel stainless metal aluminum glass bamboo rubber latex vinyl nitrile poly nylon cotton silicone " +
    "bagasse compostable biodegradable eco recyclable recycled bio latexfree bpafree powderfree dishwashersafe ovensafe freezersafe foodsafe foodgrade nonstick microwavable wrapped unwrapped pet pete pp ps pla cpla hdpe polypropylene polystyrene polyethylene polycarbonate acrylic perforated flat full half folded cfold bathroom compartment can").split(" "),
);
const COLOR = /^(black|white|red|blue|green|yellow|tan|beige|brown|clear|gr[ae]y|pink|purple|orange|amber|gold|silver|natural|kraft|colored?)$/;
const ECO = /^(compostable|biodegradable|eco|recyclable|recycled|bio)$/;
/** Real things a kitchen asks for that aren't on the list. They're never read as a misspelling of something that is. */
const REAL = new Set(
  ("squeegee matchstick pie skewer ladle packet tub shrimp egg pizza cutter rolling pin peeler zester mandoline sieve funnel corkscrew dishwasher whisk wool fuel scale platter saucer candle kettle mixer blender grater greater basket scissor shear sterno pizza cake carrier sleeve holder coat shoe mat rag soap bleach sanitizer degreaser bucket cart table chair wok burner stove oven toaster " +
    "teapot thermos cooler ice machine rice cooker juicer sieve colander funnel tray plate rack shelf timer torch lighter label tape marker pen towel cloth linen menu sign syrup sugar salt pepper sauce soup salad sandwich burger bread butter beef pork " +
    "fish chicken noodle pasta coffee tea water wine beer soda milk cream dixie rubbermaid hobart vitamix parking saran solo ziploc glad charger bowl dish mug pot stock mask goggle vest boot trap filter battery bulb wax butcher waffle crepe donut cookie cone cork opener corkscrew " +
    "flour sifter offset pancake silicone cooling jigger muddler strainers cloche carafe decanter chafer chafing slicer dicer pitter baster timer apple whisky dough batter spreader spurtle trivet placemat runner centerpiece vase tealight lantern bench cutters sifters jiggers bussing gloveboxes hotplate griddles smoker rotisserie spatter splatter peelers zester masher tenderizer tablecloth doily skewer potato sushi hood vent sink faucet drain grease freezer refrigerator fridge wire cable paint hammer drill screw nail wrench ladder hose spray bottle jar tin box crate pallet bin").split(" ").flatMap((word) => [word, single(word)]),
);
/** Everyday words that are a letter or two from something on the list. They're never a misspelling of it: "place" isn't "plate". */
const EVERYDAY = new Set(
  ("along apart around auto back bank bare bear bind blocker break breaking brother browser calling camp cause checked convert converted converter could count customer desert ever express extract fill " +
    "form four free fully general grand grant grass ground hard hash heard heart hold host house inspect issue late later legacy limited list listen man manually maximum meta mode month most must new news " +
    "next once open over paid pain passing place plan play point port position print problem prop props prove purpose read real sand sans seat seen sent serving shall shanker shipping shoot short shout " +
    "sick similar sing skill smell soon speak splat spoke sport stable stack staff stairs stair stand starting station steal stranger stream string sweet team than them then they thing think tiny track trip " +
    "weather went west while whole width win wind write").split(" "),
);
const VOCABULARY = new Map<string, number>(GROUPS.flatMap((g) => wordsIn(g.name)).map((word) => [word, 1]));
for (const entry of ENTRIES) for (const word of new Set(entry.faces.flatMap((face) => [...face.words]))) VOCABULARY.set(word, (VOCABULARY.get(word) ?? 0) + 1);

/** "No hi-ball", "not the straw-less": typed as it's printed, it's one word. */
const HYPHENED = new Map(ITEMS.map((one) => [one.id, new Set(one.title.toLowerCase().match(/\b[a-z]{2,}-[a-z]{3,}\b/g) ?? [])]));
for (const all of HYPHENED.values()) for (const word of all) VOCABULARY.set(word, 1);

/** How far one word is from another. A letter left out, doubled or swapped with its neighbor costs less than a wrong one. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1.2));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}
const respelled = new Map<string, string | undefined>();
/** The word on the list a misspelling was meant to be. */
function respell(word: string): string | undefined {
  if (!respelled.has(word)) {
    if (respelled.size > 5000) respelled.clear();
    respelled.set(word, nearest(word));
  }
  return respelled.get(word);
}
function nearest(word: string): string | undefined {
  if (word.length < 4 || /\d/.test(word) || REAL.has(word) || QUIET.has(word) || EVERYDAY.has(word)) return undefined;
  const allowed = word.length > 6 ? 2.4 : 1.2;
  let best: [string, number] | undefined;
  const cost = (known: string) => slips(word, known) + (known[0] === word[0] ? 0 : 0.6);
  for (const [known, count] of VOCABULARY) {
    if (known.length < 3 || /[\d-]/.test(known) || Math.abs(known.length - word.length) > 2) continue;
    // Four letters are too few to change one: "wool" isn't "wood".
    const far = cost(known);
    const limit = word.length === 4 ? 1 : known[0] === word[0] ? allowed : 1.7;
    if (far > limit) continue;
    const at = far - Math.min(count, 50) / 1000;
    if (!best || at < best[1]) best = [known, at];
  }
  if (!best) return undefined;
  const far = cost(best[0]);
  if (far <= CLOSE_SPELLING) return best[0];
  // "Squegee" is nearer to a squeegee than to a squeeze bottle, and there's no squeegee on the list.
  if (meantFor(word) !== undefined) return undefined;
  return KIND.test(best[0]) || DESCRIBING.has(best[0]) || BRAND.test(best[0]) || ENDING.test(best[0]) ? best[0] : undefined;
}
/** Further off than this, a spelling is a guess and is said to be one. */
const CLOSE_SPELLING = 1.25;
/** The real thing a misspelling names, when the list doesn't have it. */
function meantFor(word: string): string | undefined {
  if (word.length < 5 || /\d/.test(word)) return undefined;
  return [...REAL].find((one) => one.length > 3 && !VOCABULARY.has(one) && Math.abs(one.length - word.length) < 3 && slips(word, one) + (one[0] === word[0] ? 0 : 0.6) <= 1.25);
}
/** A real thing the list doesn't have, spelled right or nearly. */
const real = (word: string) => REAL.has(word) || (!EVERYDAY.has(word) && !VOCABULARY.has(word) && meantFor(word) !== undefined);
/** Whether a word was only guessed at. */
const guessed = (word: string) => {
  const meant = VOCABULARY.has(word) || DESCRIBING.has(word) ? undefined : respell(word);
  return meant !== undefined && slips(word, meant) + (meant[0] === word[0] ? 0 : 0.6) > CLOSE_SPELLING;
};

interface Ask {
  raw: string;
  core: string;
  withLid?: string[];
  words: string[];
  sizes: string[];
  numbers: string[];
  codes: string[];
  /** "Gloves, not latex": what it can't be. */
  not: string[];
  /** Codes ruled out: "cups, not C-KC16". */
  notCodes: string[];
  /** "Under 10 oz". */
  range: Range[];
  /** Codes that aren't on the list, one or two slips from one that is. */
  mistyped: string[];
  /** Words after "for", which say what it's for and not what it is. */
  purpose: string[];
  /** Words nothing on the list has. */
  unknown: string[];
}

/** "PET cups", "PP deli containers". The list only ever says plastic, so which plastic is something to ask about. */
const WHICH_PLASTIC = /(?<![\w-])(?:pete?|pp|ps|c?pla|hdpe|polypropylene|polyethylene|polycarbonate|acrylic)\b(?=\s+(?:(?:clear|plastic|cold|hot|dome|flat|portion|deli|sauce|disposable|\d+\s?oz)\s+)*(?:cups?|lids?|containers?|tubs?|bowls?|boxe?s?|clamshells?|trays?|plates?|forks?|spoons?|knives|cutlery|straws?|bags?|pitchers?|tumblers?|glasses)\b)/i;
/** Slips and short forms that spelling alone wouldn't catch. */
const SLIPS: [RegExp, string][] = [
  [/\bw\/\s*/gi, "with "],
  [/\bt(?:ou|u)nge?(s?)\b/gi, "tong$1"],
  [/\bclening\b/gi, "cleaning"],
  [/\b(?:ketsup|catsup|catchup|ketchap)\b/gi, "ketchup"],
  [/\bv[iy]n[iyae]l\b/gi, "vinyl"],
  [/\bstyro\b/gi, "styrofoam"],
  [/\bplate[- ]?lunch(?:es)?\b(?:\s+(?:to[- ]?go|take[- ]?out)\b)?/gi, "platelunch"],
  [new RegExp(`${WHICH_PLASTIC.source}(?!\\s+plastic)`, "gi"), "plastic"],
  [/\bmilk teas?\b/gi, "milktea"],
  [/\bc[- ]fold(?:ed)?\b/gi, "cfold"],
  [/\bez\b/gi, "easy"],
  [/\bscrubb(?:ies|ys?|ie)\b/gi, "scrubber"],
  [/\bany (?:colou?r|material|kind|type|size)\b/gi, ""],
  // The list calls them pans.
  [/\b(alumin[iu]u?m|foil) (?=(?:(?:half|full)(?: size)? |deep |shallow |medium )*trays?\b)((?:(?:half|full)(?: size)? |deep |shallow |medium )*)tray(s?)\b/gi, "$1 $2pan$3"],
];
const tidy = (text: string) => SLIPS.reduce((all, [slip, right]) => all.replace(slip, right), text.trim().replace(/\s+/g, " "));

const LEAD = /^(?:hi|hello|hafa adai|good (?:morning|afternoon))?[\s,!.]*(?:(?:do|does|can|could|would|will) (?:you|u|they|i|we|evertrade)(?: guys)? (?:have|carry|sell|stock|supply|get|order|buy)|have you got|got|how much (?:is|are|for|does|do)|what(?:'s| is| are) the (?:price|cost)s? (?:of|for|on)|(?:price|cost|quote)s? (?:of|for|on)|i(?:'m| am) looking for|looking for|i(?:'d| would) like|(?:i |we )?(?:need|want)(?: to (?:buy|order|get))?|show me|where can i (?:get|buy|find)|find)\s+(?:a (?:price|quote) (?:on|for)\s+)?(?:(?:any|some|a|an|the|your)\s+)?/i;
const TAIL = /[\s,]*(?:please|thanks|thank you|pls|in stock|available|for sale|cost|prices?|pricing|do you have (?:it|them)|how much)?[\s?.!]*$/i;
/** How many to buy. It stays in the message and never decides what matches. */
const HOW_MANY = /(?<![\w.#/-])(?:(?:\d+(?:\.\d+)?|a|an|one|two|three|four|five|six|ten|half a)\s*-?\s*|-\s{0,3})?(?:cases?|cs|cartons?|dozens?|doz|dz|packs? of|packages? of|boxes of|box of|bags of|rolls of|sleeves? of|pieces?|pcs?|counts?|ct|pk|packs?|each|ea)\b(?: of)?(?=\s|$|[,;])/gi;
/** Dates are never sizes: "by 12/20", "Dec 5", "the 12th". */
const DAY = /(?<![\w./-])(?:0?[1-9]|1[0-2])\/(?:1\d|2\d|3[01])(?:\/\d{2,4})?(?![\w./]|\s*(?:x|×|"|″|-?\s*(?:oz|ounce|in\b|inch|mm|gal|lb|ft|ct|pcs?|case|cs|per)))/g;
const DATE = /\b(?:by|before|until|due|on|for)\s+(?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])(?:\/\d{2,4})?(?![\w./]|\s*(?:x|×|"|″|-?\s*(?:oz|ounce|in\b|inch|mm|gal|lb|ft)))|(?<!(?:^|\s)\d+(?:\.\d+)?\s?)\b(?:by|before|until|due|on)\s+(?:the\s+)?\d{1,2}(?:\/\d{1,2}(?:\/\d{2,4})?)?(?:st|nd|rd|th|\s?[ap]\.?m\.?)?\b(?!\s*(?:x|×|"|″|\/|by\b|-?\s*(?:oz|ounce|in\b|inch|mm|gal|lb|ft)))|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}(?:st|nd|rd|th)\b|\b(?:(?:for|by|on|before|until|this|next)\s+)?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|today|tomorrow|tonight)\b(?:\s+(?:morning|afternoon|evening|night|noon|delivery|pickup))*|\b(?:for|serves?|feeds?)\s+(?:about\s+)?\d+\s+(?:people|guests|persons?|pax)\b/gi;
const WITH_LID = /\s*(?:\b(?:with|and)|&|\+)\s*(?:(?:matching|the|their|clear|plastic) )*((?:(?:domed?|flat|sipper|straw|strawless)[- ])*)(?:lids?|covers?|tops?)\b/i;

/** Who it's for: "to our hotel in Tumon", "for the school cafeteria". A "hotel pan" is a pan. */
const PLACE = /\b(?:(?:this|it) is )?(?:for|to|at|in|stock(?:ing)?|open(?:ing|ed)?|owns?|runs?|we'?re|i'?m|are|is|am|got|have) (?:our|my|the|a) (?:(?:hotel|school|church|office|mom and pop|small|new|boba|ramen|sushi|tea|coffee|catering) )*(?:hotel|fiesta|place|business|school|church|office|cafeteria|cafe|restaurant|store|shop|kitchen|bar|bakery|truck|food truck|daycare|hospital|clinic|resort|canteen|menu|house|home)\b(?!\s+pans?\b)/gi;
/** A hotel is who they are, not what they want: "hotel wine glasses", "toilet paper for guest rooms". Only a hotel pan is a thing. */
const WHO = /\b(?:for |at |in )?(?:(?:our|my|the|a|your) )?(?:(?:hotels?|motels?|resorts?)(?!(?:[\s-]+(?:size|sized|style|steam|table|food|full|half|third|quarter|sixth|ninth|long|deep|shallow|stainless|steel|inch|in|\d\S*))*[\s-]+pans?\b)|restaurants?|caf[eé]s?|cafeterias?|canteens?|caterings?|caterers?|(?:food[\s-]?)?trucks?|schools?|bakery|diner|guest[\s-]?rooms?|(?<=\b(?:for|our|my|the|hotel|your) )rooms?)(?: rooms?)?(?:'s|s)?\b/gi;
/** "Under 10 oz", "no bigger than 16 oz", "33 gal or bigger", "12 oz and up". */
const RANGED = /\b((?:no|not|none|nothing) (?:more|bigger|larger|taller|less|smaller|over|under)(?: than)?|under|below|less than|smaller than|lower than|over|above|more than|bigger than|larger than|greater than|at (?:least|most)|up to|max(?:imum)?(?: of)?|min(?:imum)?(?: of)?|within) (\d+(?:\.\d+)?)(oz|gal|mm|in|mic|mil|lb)\b|(?<![\w.])(\d+(?:\.\d+)?)(oz|gal|mm|in|mic|mil|lb)\s*((?:(?!(?:and|or)\b)[a-z-]+\s+){0,3})(?:and|or|&)\s*((?:up|over|above|more|bigger|larger|greater|under|below|less|smaller|down)\b)/g;
/** A long list says the same things over and over. Within one search, each is looked up once. */
const LOOKED = new Map<string, unknown>();
function remembered<T>(what: string, query: string, group: string, look: () => T): T {
  const key = `${what}|${group}|${query}`;
  if (!LOOKED.has(key)) LOOKED.set(key, look());
  return LOOKED.get(key) as T;
}
/** A copy each time: what reads it may add to it. */
function read(raw: string): Ask {
  const kept = remembered("read", raw, "", () => readOnce(raw));
  return { ...kept, ...(Object.fromEntries(Object.entries(kept).flatMap(([key, value]) => (Array.isArray(value) ? [[key, [...value]]] : []))) as Partial<Ask>) };
}
/** The same words in what they typed, which turn nothing around there: "over 14 oz", "12 oz or less". */
const RANGE_SAID = /\bbetween(?=\s+\d)|\b(?:(?:no|not|none|nothing) (?:(?:more|bigger|larger|taller|less|smaller) than|over|under)|under|below|less than|smaller than|lower than|(?<!\b(?:i['’]?m|i am|we['’]?re|we are)(?: so| just| kinda| totally)? )over|above|more than|bigger than|larger than|greater than|at (?:least|most)|up to|max(?:imum)?(?: of)?|min(?:imum)?(?: of)?)(?=\s+\d+(?:[./]\d+)?\s*-?\s*(?:oz|ounces?|gal(?:lons?)?s?|mm|in(?:ch(?:es)?)?|mic|mil|lbs?|"|″)(?![a-z]))|(?<=\d\s*-?\s*(?:oz|ounces?|gal(?:lons?)?s?|mm|in(?:ch(?:es)?)?|mic|mil|lbs?|"|″)\s+(?:[a-z-]+\s+){0,3})(?:and|or|&)\s+(?:up|over|above|more|bigger|larger|greater|under|below|less|smaller|down)\b/gi;
function readOnce(query: string): Ask {
  let core = tidy(query);
  const bare = core.replace(LEAD, "").replace(TAIL, "").trim();
  if (bare) core = bare;
  const lid = WITH_LID.exec(core);
  let text = core.replace(/\b(?:hi|hey|hello)\b(?: there\b)?(?![\s-]*ball)/gi, " ").replace(/\b(?:(?:any|some)thing for|do|does|sells?|makes?) shaved? ice\b/gi, " ").replace(/\bhow (?:heavy|thick|thin|big|small|long|short|wide|tall|deep|large) (?=(?:is|are|do|does)\b)/gi, " ").replace(/\b\d+ more\b/gi, " ").replace(/\b(?:i|we|you|u) can\b(?! opener)/gi, " ").replace(/\bcan (?=(?:you|u|ya|yall|i|we|my|he|she|they|someone|somebody|anyone)\b)/gi, " ").replace(WHO, " ").replace(/\bfood (?=stand|stall|booth)/gi, " ").replace(/^(?:is|are) there (?:(?:a|an|any) )?/i, "").replace(new RegExp(WITH_LID, "gi"), " ").replace(DATE, " ").replace(DAY, " ").replace(PLACE, " ").replace(WHO, " ");
  text = stripTimes(text);
  text = text.replace(HOW_MANY, (all, at: number) => (/^\s*(each|ea|packs?|pcs?|pieces?)\s*$/i.test(all) && at === 0 ? all : " "));
  // "Large gloves 2 boxes" is how many boxes of gloves. "2 boxes" alone is boxes.
  const amount = /(?<![\w.#/×-])\d+\s+(?:boxes|box|bags?|rolls?|sleeves?|bundles?|tubes?)\b(?!\s+(?:cutter|liner))/i.exec(text);
  if (amount) {
    const rest = text.replace(amount[0], " ");
    if (rest.toLowerCase().split(/[^a-z0-9-]+/).some((word) => KIND.test(single(word)) || (flat(word).length > 3 && CODES.has(flat(word))) || CODES.has(`c${flat(word)}`))) text = rest;
  }
  const pan = /\bpans?\b/i.test(text) && !/sheet|liner|parch|fry|dust/i.test(text);
  if (pan) for (const [word, part] of [["half", "1/2"], ["third", "1/3"], ["quarter", "1/4"], ["sixth", "1/6"], ["ninth", "1/9"]] as const) text = text.replace(new RegExp(`\\b${word}\\b`, "gi"), ` ${part} `);
  const out: Ask = { raw: query.trim(), core, withLid: lid ? (lid[1] ?? "").toLowerCase().split(/[\s-]+/).filter(Boolean) : undefined, words: [], sizes: [], numbers: [], codes: [], not: [], notCodes: [], range: [], mistyped: [], purpose: [], unknown: [] };
  // "TB-XL(#7)" is one code, not a #7.
  text = canon(text.replace(/([a-z]-?[a-z]+)\(#(\d+)\)/gi, "$1$2")).replace(/\b(?:between|from) (\d+(?:\.\d+)?)(oz|gal|mm|in|mic|mil|lb)?\s*(?:and|to|-)\s*(\d+(?:\.\d+)?)(oz|gal|mm|in|mic|mil|lb)\b/g, (_all, lo: string, _unit: string, hi: string, unit: string) => {
    out.range.push({ unit: unit as Unit, lo: Number(lo), hi: Number(hi) });
    return " ";
  }).replace(RANGED, (_all, before: string | undefined, n1: string, unit1: string, n2: string, unit2: string, name: string | undefined, after: string | undefined) => {
    const [n, unit, said] = [Number(n1 ?? n2), (unit1 ?? unit2) as Unit, before ?? after!];
    const less = (/under|below|less|small|low|up to|most|max|down|within/.test(said) && !/^no/.test(said)) || /^no.* (?:more|big|larg|tall|over)/.test(said);
    // "Under 10 oz" isn't 10 oz. "Up to 10 oz" is.
    const open = before !== undefined && !/up to|most|least|max|min|^no|within/.test(before);
    out.range.push(less ? { unit, lo: 0, hi: open ? n - 0.001 : n } : { unit, lo: open ? n + 0.001 : n, hi: Infinity });
    return ` ${name ?? ""} `;
  }).replace(/\b(?:not|without|except|no|minus|other than|instead of|anything but)\s+(?:for\s+)?(?:(?:the|a|an|any)\s+)?(?!(?:straw[ -]?)?(?:holes?|slots?)\b)(x[sl]\b|[a-z0-9][\w-]{2,})((?:\s*(?:,\s*)?\b(?:or|nor)\s+(?:the\s+|any\s+)?[\w-]{3,})*)/g, (all, word: string, more: string) => {
    const names = [word, ...more.split(/\s*(?:,\s*)?\b(?:or|nor)\s+(?:the\s+|any\s+)?/).filter(Boolean)];
    if (names.some((name) => /^\d/.test(name) && !CODES.has(flat(name)))) return all;
    for (const name of names) {
      const code = [flat(name), `c${flat(name)}`].find((one) => /\d/.test(one) && CODES.has(one));
      if (code) out.notCodes.push(code);
      else out.not.push(single(name));
    }
    return " ";
  });
  const allergy = /\b(latex|nut|dairy|gluten)\s+allerg\w*/.exec(text);
  if (allergy) {
    out.not.push(allergy[1]!);
    text = text.replace(allergy[0], " ");
  }
  text = text.replace(PART, (all) => {
    out.sizes.push(all);
    return " ";
  });
  text = text.replace(/#\d+|(?<![\w.])\d+(?:\.\d+)?(?:x\d+(?:\.\d+)?)+(?:in\b)?|(?<![\w.])\d+(?:\.\d+)?(?:oz|gal|mm|in|ft|mic|mil|ply|lb|qt|ml|cm)\b/g, (all) => {
    out.sizes.push(all.replace(/(x.*)in$/, "$1"));
    return " ";
  });
  const after = / for (.*)$/.exec(text)?.[1] ?? "";
  out.purpose = after.split(/[^a-z0-9]+/).filter(Boolean).map(single);
  const typed = text.split(/[^a-z0-9._\-()/]+/).map((w) => w.replace(/^[-_./()]+|[-_./()]+$/g, "")).filter(Boolean);
  for (const word of typed) {
    const code = flat(word);
    const alone = typed.length === 1 && !out.sizes.length;
    if ((/\d/.test(code) && /[a-z]/.test(code) && code.length > 2) || /^\d{4,}$/.test(code) || (alone && /^\d{2,3}$/.test(code) && PRINTED.has(code))) {
      if (CODES.has(code) || CODES.has(`c${code}`)) {
        out.codes.push(CODES.has(code) ? code : `c${code}`);
        continue;
      }
      // "KE-BHC99" is how two of them start.
      if (code.length > 4 && ENTRIES.some((entry) => entry.codes.some((one) => one.startsWith(code) || one.startsWith(`c${code}`)))) {
        out.words.push(code);
        continue;
      }
      if (nearCodes(code, alone).length) {
        out.mistyped.push(code);
        continue;
      }
    }
    if (/^\d+(\.\d+)?$/.test(word)) out.numbers.push(round(Number(word)));
    else out.words.push(...word.replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).map(single));
  }
  // "Gloves L" is a size. Anywhere else a letter alone says nothing.
  if (out.words.length > 1) out.words = out.words.map((word) => (word === "s" ? "small" : word === "m" ? "medium" : word === "l" ? "large" : word));
  out.words = out.words.filter((word) => (!QUIET.has(word) || (word === "pick" && /\bpicks\b/.test(text))) && word.length > (/\d/.test(word) ? 0 : 1));
  return out;
}
const CODES = new Set(ENTRIES.flatMap((entry) => entry.codes));
/** Whole codes. "12" is only the end of "TB-XXL (#12)", so on its own it's a number. */
const PRINTED = new Set(ITEMS.flatMap((one) => (one.codes ?? []).map(([, code]) => flat(code))));
/** Names as the list prints them, commas and all. */
const TITLES = new Set(ITEMS.flatMap((one) => [one.title, `${one.title} ${one.size ?? ""}`, `${one.size ?? ""} ${one.title}`]).map(flat));
const PAIRED = new Set(ENTRIES.flatMap((entry) => entry.faces.flatMap((face) => [...face.sizes].filter((size) => size.includes("x")))));
const KNOWN: Known = { pair: (pair) => PAIRED.has(pair), code: (word) => CODES.has(flat(word)) || CODES.has(`c${flat(word)}`), printed: (word) => PRINTED.has(flat(word)) };
/** "6 x 1/6 pans" and "36 x 8455" are how many. A printed name or code is left alone. */
const stripTimes = (text: string) => (CODES.has(flat(text)) ? text : amountsIn(text, KNOWN).filter(({ from, to }) => !/[a-z]{2}/i.test(text.slice(from, to).replace(/\bx\b/i, ""))).reduceRight((all, { from, to }) => `${all.slice(0, from)} ${all.slice(to)}`, text));
/** Up to three codes on the list that a mistyped one was likely meant to be: a letter wrong, missing, extra or swapped. */
function nearCodes(typed: string, alone = true): Item[] {
  const key = `${alone} ${typed}`;
  const known = NEAR.get(key);
  if (known) return known;
  // A paste of sixty codes that aren't on the list isn't sixty slips.
  if (!looksLeft) return [];
  looksLeft -= 1;
  const near = nearestCodes(typed, alone);
  if (NEAR.size > 500) NEAR.clear();
  NEAR.set(key, near);
  return near;
}
const NEAR = new Map<string, Item[]>();
let looksLeft = 60;
function nearestCodes(typed: string, alone: boolean): Item[] {
  const letters = /[a-z]/.test(typed);
  if (typed.length < 4 || (!letters && !alone) || /^\d+(?:x\d+)+$|^\d{1,3}(?:ct|pc|pcs|pk|c|comp|compartment|count|case|cases|cs|oz|in|th|st|nd|rd|pack|ply|inch|cup|cups|pan|deep|dz|day|week|am|pm)$/.test(typed)) return [];
  if (ENTRIES.some((entry) => entry.codes.some((code) => code.startsWith(typed) || code.startsWith(`c${typed}`)))) return [];
  const limit = typed.length < 6 ? 1.2 : 2;
  const far = (code: string): number => {
    if (!/\d/.test(code)) return 9;
    // "C-KC625" is one off the start of C-KC626TS.
    const start = typed.length > 5 && code.length > typed.length ? slips(typed, code.slice(0, typed.length)) + 0.3 : 9;
    return Math.min(start < 1.6 ? start : 9, Math.abs(code.length - typed.length) > 2 ? 9 : Math.min(slips(typed, code), slips(`c${typed}`, code)));
  };
  const all = ENTRIES.map((entry) => ({ one: entry.one, at: Math.min(...entry.codes.map(far)) })).filter(({ at }) => at <= limit);
  const best = Math.min(...all.map(({ at }) => at));
  return all.filter(({ at }) => at <= best + 0.25).map(({ one }) => one).slice(0, 3);
}

/** Joins and splits words the way the list writes them ("tea spoon", "papertowel"), then mends spelling. */
function mend(ask: Ask): { words: Set<string>[]; plain: string[] } {
  const words = [...ask.words];
  for (let i = 0; i + 1 < words.length; i += 1) {
    const joined = words[i]! + words[i + 1]!;
    if (VOCABULARY.has(joined) && !(VOCABULARY.has(words[i]!) && VOCABULARY.has(words[i + 1]!) && ENTRIES.some((e) => e.faces[0]!.words.has(words[i]!) && e.faces[0]!.words.has(words[i + 1]!)))) words.splice(i, 2, joined);
  }
  const plain: string[] = [];
  const sets = words.flatMap((word, i): Set<string>[] => {
    // Wood, wooden and hardwood are one material.
    if (/^wood(?:en)?$/.test(word)) {
      plain.push(word);
      return [new Set(["wood", "wooden", "hardwood"])];
    }
    if (VOCABULARY.has(word)) {
      plain.push(word);
      return [new Set([word])];
    }
    for (let at = 3; at <= word.length - 3 && !EVERYDAY.has(word); at += 1) {
      const [a, b] = [single(word.slice(0, at)), single(word.slice(at))];
      if (VOCABULARY.has(a) && VOCABULARY.has(b)) {
        plain.push(a, b);
        return [new Set([a]), new Set([b])];
      }
    }
    // Still typing: the start of a word finds the words that start with it.
    const starts = (i === words.length - 1 ? word.length > 1 : word.length > 4) && !REAL.has(word) && !EVERYDAY.has(word) && !DESCRIBING.has(word) ? [...VOCABULARY.keys()].filter((known) => known.startsWith(word) && !known.includes("-")) : [];
    if (starts.length) {
      plain.push(starts.length === 1 ? starts[0]! : word);
      return [new Set(starts)];
    }
    const meant = DESCRIBING.has(word) ? undefined : respell(word);
    if (meant) {
      plain.push(meant);
      return [new Set([meant])];
    }
    ask.unknown.push(word);
    plain.push(word);
    return [new Set([word])];
  });
  return { words: sets, plain };
}

/* ---------- What's ruled out ---------- */

const MATERIAL = /^(?:plastic|paper|wood|wooden|hardwood|metal|steel|stainless|aluminum|rubber|latex|vinyl|nitrile|poly|foam|styrofoam|bagasse|bamboo|glass)$/;
const METAL = /^(?:metal|steel|stainless|aluminum)$/;
/** Whether the list says what an item is made of, in its name or in the kind it's filed under. A wrapper isn't the straw inside it. */
const saysMaterial = (one: Item) => one.group !== "lids" && saysMade(one);
const saysMade = (one: Item) => /foam|plastic|paper|wood|bamboo|coconut stick|steel|alumin|\btin\b|wire|glass|vinyl|nitrile|latex|poly|bagasse|nylon|cotton|rayon|rubber|silicone|pvc|ldpe|\babs\b/i.test(`${one.title} ${one.detail ?? ""}`.replace(/\b(?:paper|poly|cello|plastic)[- ]wrap(?:ped)?\b/gi, "")) || /^(?:glass|flatware)$/.test(one.group) || /napkin|tissue|parchment/i.test(one.title) || Boolean(one.tags?.some((tag) => /foam|plastic/.test(tag)));
/** Silverware is metal, and portion cups are filed under Plastic Cups, though neither says so in its name. */
const filedAs = (one: Item, word: string) => (ECO.test(word) ? Boolean(one.tags?.includes("bio")) : METAL.test(word) ? (one.group === "flatware" && word !== "aluminum") || (word === "metal" && /\btin\b|\bwire\b/i.test(one.title)) : (one.tags ?? []).includes(word) && word === "plastic");
/** Whether a number they ruled out is on this one. */
const prints = (face: Face, { unit, lo, hi, as }: Refused) => (as ? face.sizes.has(as) || (unit === "x" && face.sizes.has(as.split("x").slice(0, 2).join("x"))) : [...(face.printed.get(unit) ?? [])].some((n) => n > lo - 0.002 && n < hi + 0.002));
/** Sold as one: "Microwavable rectangular container and lid". */
const WITH_ITS_LID = /\band lid\b/i;
/** "Under 10 oz", "33 gallons or bigger". */
interface Range {
  unit: Unit;
  lo: number;
  hi: number;
}
const within = (face: Face, { unit, lo, hi }: Range) => [...(face.printed.get(unit) ?? [])].some((n) => n >= lo && n <= hi);
/**
 * Every other name on the list that holds a thing's name, or is one of them. "No spoons" is no teaspoons, soup spoons,
 * sporks or spoodles either. Names in two words ("soup spoon", "dinner fork") hold the word already.
 */
const COVERS = new Map<string, string[]>([
  ["spoon", ["teaspoon", "tablespoon", "spork", "spoodle"]],
  ["fork", ["spork"]],
  ["utensil", ["fork", "spoon", "knife", "spork", "teaspoon", "spoodle", "chopstick", "cutlery", "silverware"]],
  ["cutlery", ["spork", "utensil", "silverware"]],
  ["bag", ["trashbag"]],
  ["liner", ["trashbag"]],
  ["net", ["hairnet"]],
  ["pick", ["toothpick"]],
  ["stick", ["chopstick", "stirrer"]],
  ["towel", ["papertowel"]],
  ["glass", ["glassware"]],
  ["scoop", ["scooper", "disher", "spoodle"]],
  ["stir", ["stirrer"]],
  ["napkin", ["nap"]],
  ["fold", ["interfold", "interfolded", "multifold", "cfold"]],
  ["folded", ["fold", "interfold", "interfolded", "multifold", "cfold"]],
  ["ice", ["iced"]],
]);
const coveredBy = (word: string) => [word, ...(COVERS.get(word) ?? [])];
/** Kinds of plastic. The list names one for a few things, and for the rest it only says plastic, or foam. */
const RESIN = /^(?:pete?|pp|ps|pla|cpla|hdpe|ldpe|pvc|abs|polypropylene|polystyrene|polyethylene|polycarbonate|acrylic|resin)$/;
const PLASTICS = ["plastic", "foam", "styrofoam", "poly", "polypropylene", "polystyrene", "vinyl", "pvc", "ldpe", "abs"];
const isPlastic = (one: Item) => ENTRY.get(one.id)!.faces.some((face) => PLASTICS.some((word) => face.words.has(word)));
const namesResin = (one: Item) => ENTRY.get(one.id)!.faces.some((face) => [...face.words].some((word) => RESIN.test(word)) || CODED.test(face.code));
/** "C-KDL96-PP": the plastic is only in the code. */
const CODED = /-(?:pp|pet|ps)$/i;
/** The colors, sizes and codes of an item that are left once some are ruled out. "No red" leaves the green board. */
function facesLeft(entry: Entry, { not, notCodes, range }: Pick<Ask, "not" | "notCodes" | "range">, beside = false): Face[] {
  if (!not.length && !notCodes.length && !range.length) return entry.faces;
  const { one } = entry;
  const gone = (word: string) => (RESIN.test(word) && entry.faces.every((face) => new RegExp(`-${word}$`, "i").test(face.code))) || (/^(?:lid|cover|top)$/.test(word) ? isLid(one) || WITH_ITS_LID.test(one.title) : filedAs(one, word) || (/\d/.test(word) && entry.codes.includes(word)) || shapeOf(word, one.id));
  if (not.some(gone)) return [];
  // "Black, blue, green, red or white handle" has others to choose from, so "no red" keeps it.
  const choice = (word: string) => COLOR.test(word) && !entry.own.has(word) && wordsIn(one.detail ?? "").filter((each) => COLOR.test(each)).length > 2;
  // A lid beside its cup gives the ounces it's listed for. "No 12 oz" is about the cup.
  const numbers = not.flatMap((word) => refusedIn(word) ?? []).filter((one) => !beside || !/^(?:oz)?$/.test(one.unit));
  return entry.faces.filter((face) => (beside || range.every((one) => within(face, one))) && !numbers.some((one) => prints(face, one)) && !not.some((word) => (word.includes("-") ? HYPHENED.get(one.id)!.has(word) : coveredBy(word).some((each) => face.words.has(each))) && !choice(word) && !/^(?:for|with|lid|cover|top)$/.test(word)) && !notCodes.some((code) => (entry.faces.length === 1 ? entry.codes.includes(code) : [face.code, ...face.code.split(/, | or |[():]/)].some((mine) => flat(mine) === code))));
}
const itemOf = (id: number) => ENTRY.get(id)!.one;
/** Every maker the list names, the two-word ones by the word that's kept for them. */
const BRANDED = /^(?:karat|cambro|camwear|libbey|alegacy|dart|convermex|prestige|western|safeguard|wetnap|eagleware|dorado|grove|threem|scotch)$/;
const ORIGIN = /^(?:china|chinese|japan|japanese|taiwan|taiwanese)$/;
/** What a listing can leave out, so nobody can tell whether it's what they ruled out. */
interface Gap {
  title: string;
  /** Said when that's true of everything there is. */
  head: (one: boolean) => string;
  says: (one: Item) => boolean;
}
const GAPS: { about: (word: string) => boolean; gap: Gap; name: NonNullable<CupLids["unsaid"]> }[] = [
  // Foam has a kind of its own on the list, so whatever isn't filed there isn't foam.
  { about: (word) => MATERIAL.test(word) && !/foam$/.test(word), gap: { title: "Material not listed: ask Evertrade", head: (one) => `The list doesn't say what ${one ? "this is" : "these are"} made of. Ask Evertrade.`, says: saysMaterial }, name: "material" },
  { about: (word) => RESIN.test(word), gap: { title: "Kind of plastic not listed: ask Evertrade", head: () => "The list doesn't say which kind of plastic. Ask Evertrade.", says: (one) => namesResin(one) || (!isPlastic(one) && saysMaterial(one)) }, name: "kind of plastic" },
  { about: (word) => COLOR.test(word), gap: { title: "Color not listed: ask Evertrade", head: (one) => `The list doesn't say what color ${one ? "this is" : "these are"}. Ask Evertrade.`, says: (one) => ENTRY.get(one.id)!.faces.some((face) => [...face.words].some((word) => COLOR.test(word) || word === "color")) }, name: "color" },
  { about: (word) => ORIGIN.test(word), gap: { title: "Origin not listed: ask Evertrade", head: (one) => `The list doesn't say where ${one ? "this is" : "these are"} made. Ask Evertrade.`, says: (one) => /\((?:China|Japan|Taiwan)\)/.test(one.title) }, name: "origin" },
  { about: (word) => BRANDED.test(word), gap: { title: "Brand not listed: ask Evertrade", head: (one) => `The list doesn't say what brand ${one ? "this is" : "these are"}. Ask Evertrade.`, says: (one) => ENTRY.get(one.id)!.faces.every((face) => [...face.words].some((word) => BRANDED.test(word))) }, name: "brand" },
];
/**
 * The last word on every "no". It goes over everything a search is about to show, whatever put it there.
 * What the list gives no material, color or origin for stands apart, since it could be the one they ruled out.
 */
function obeyed(answer: Answer): Answer {
  const ask = read(answer.core);
  if (!ask.not.length && !ask.notCodes.length && !ask.range.length) return answer;
  const kept = (one: Item, beside = false) => facesLeft(ENTRY.get(one.id)!, ask, beside).length > 0;
  const gaps = GAPS.filter(({ about }) => ask.not.some(about)).map(({ gap }) => gap);
  const open = (one: Item) => gaps.find((gap) => !gap.says(one));
  const clear = (one: Item) => kept(one) && !open(one);
  const all = [...new Set([...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items)])].filter((one) => kept(one));
  const unsaid = gaps.map((gap) => ({ gap, items: all.filter((one) => open(one) === gap) })).filter(({ items }) => items.length);
  const made = gaps.find((gap) => gap.says === saysMaterial);
  const cup = (id: number) => kept(itemOf(id)) && (!made || made.says(itemOf(id)));
  const chart = answer.chart && {
    ...answer.chart,
    cups: answer.chart.cups
      .filter((one) => one.ids.some(cup))
      .map((one) => {
        const lids = one.lids.map((ids) => ids.filter((id) => kept(itemOf(id), true))).filter((ids) => ids.length);
        const said = lids.filter((ids) => !open(itemOf(ids[0]!)));
        return { ...one, ids: one.ids.filter(cup), lids: said, ask: one.ask?.map((ids) => ids.filter((id) => kept(itemOf(id), true) && !open(itemOf(id)))).filter((ids) => ids.length), unsaid: said.length < lids.length ? GAPS.find(({ gap }) => lids.some((ids) => open(itemOf(ids[0]!)) === gap))!.name : one.unsaid };
      }),
    sold: answer.chart.sold.filter(clear),
    lids: answer.chart.lids.filter(clear),
  };
  const charted = chart && (chart.cups.length || chart.sold.length || chart.lids.length) ? chart : undefined;
  const found = answer.found.filter(clear);
  const near = answer.near.filter(clear);
  const more = answer.more.map((part) => ({ ...part, items: part.items.filter(clear) })).filter((part) => part.items.length);
  const bare = !found.length && !near.length && !more.length && !charted;
  // The cups stay beside their lids, with a line that says what the list leaves out about them.
  const cupGap = charted?.cups.map((one) => open(itemOf(one.ids[0]!))).find(Boolean);
  const rest = { ...answer, chart: charted, found, near, more, ...(cupGap && { say: answer.say ?? cupGap.head(charted!.cups.length === 1), left: true }) };
  if (!unsaid.length) {
    // "Microwavable containers without lids": every one of them is sold with its lid.
    const lidded = bare && ask.not.some((word) => /^(?:lid|cover|top)$/.test(word)) && [...answer.found, ...answer.near].some((one) => WITH_ITS_LID.test(one.title));
    return bare ? { ...rest, head: lidded ? ONLY_LIDDED : (answer.head ?? CANT_TELL) } : rest;
  }
  if (bare) return { ...rest, near: unsaid[0]!.items, nearTitle: unsaid[0]!.gap.title, more: unsaid.slice(1).map(({ gap, items }) => ({ title: gap.title, items })), head: unsaid[0]!.gap.head(unsaid[0]!.items.length === 1), left: true };
  return { ...rest, more: [...more, ...unsaid.map(({ gap, items }) => ({ title: gap.title, items }))] };
}
/** "Stemmed", "with stems". The list never says which glass has one. */
const STEMS = /,?\s*\b(?:with |that have |having |w\/ ?)?(?:a |the )?(?:long |tall |short )?(?:stems?|stemmed|stemware)\b/i;
/** "Glasses no stem": when nothing they asked for says whether it has one, there is nothing to list and only one thing to say. */
function unrecorded(query: string, group: string): Answer | null {
  const ask = read(query);
  if (STEMS.test(query) && ask.words.some((word) => /^stem/.test(word))) {
    const wine = matched(query.replace(STEMS, " ").replace(/ {2,}/g, " ").trim(), group);
    // A goblet or a wine glass comes closest to any glass with a stem. The rest of the glasses don't.
    const named = [...wine.found, ...wine.near];
    const close = named.filter((one) => /\b(?:goblet|wine|champagne|flute|brandy)\b/i.test(one.title));
    if (!named.length || !named.every((one) => one.group === "glass")) return null;
    const what = plural(ask.words.filter((word) => /^(?:glass|goblet)$/.test(word)).at(-1) ?? "glass");
    return { ...none(ask), near: close, nearTitle: "Stems not listed: ask Evertrade", say: `The list doesn't say which ${what} have stems. Ask Evertrade.`, left: true };
  }
  const feature = ask.not.find((word) => FEATURE.test(word));
  if (!feature) return null;
  const answer = matched(query.replace(new RegExp(` not ${feature}\\b`, "g"), ""), group);
  const all = [...answer.found, ...answer.near, ...(answer.chart?.cups.flatMap((cup) => cup.ids.map(itemOf)) ?? [])];
  if (all.some((one) => ENTRY.get(one.id)!.faces.some((face) => face.words.has(feature)))) return null;
  const kind = ask.words.filter((word) => KIND.test(word) || LID_WORD.test(word)).at(-1);
  const name = /^(?:bpa|pfas|pfoa)$/.test(feature) ? feature.toUpperCase() : MASS.test(feature) || feature === "foot" ? feature.replace("foot", "feet") : plural(feature);
  // A goblet has a stem whether or not the list says so. A logo is only something to ask about.
  const visible = /^(?:stem|handle|foot)$/.test(feature);
  const says = `The list doesn't say which ${kind ? plural(kind) : "ones"} have ${name}. Ask Evertrade.`;
  if (answer.chart && !visible) return { ...answer, raw: ask.raw, core: ask.core, say: says, left: true };
  return none(ask, { ...(!visible && { near: all }), head: all.length ? says : answer.head, left: true });
}
const plural = (word: string) => (/^(?:foil|film|wrap|cutlery|glassware|silverware|flatware|tissue|paper|parchment|stainless)$/.test(word) || /[^s]s$/.test(word) ? word : /^knife$/.test(word) ? "knives" : /(?:s|x|ch|sh)$/.test(word) ? `${word}es` : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`);

/* ---------- Matching ---------- */

const hasWord = (face: Face, any: Set<string>) => {
  for (const word of any) if (face.words.has(word)) return true;
  return false;
};
const hasSize = (face: Face, size: string) => face.sizes.has(size);
const hasNumber = (face: Face, n: string) => face.numbers.has(n);

interface Wants {
  words: Set<string>[];
  sizes: string[];
  numbers: string[];
}
const fitsAll = (face: Face, want: Wants) => want.words.every((any) => hasWord(face, any)) && want.sizes.every((size) => hasSize(face, size)) && want.numbers.every((n) => hasNumber(face, n));
const matches = (entry: Entry, want: Wants) => entry.faces.some((face) => fitsAll(face, want));

const PAN_COVERS = "The pan cover listed";
const PAN_COVER = /^Aluminum pan cover/;
const isLid = (one: Item) => one.group === "lids" || one.title.startsWith("Aluminum pan cover");
/** A dispenser or a spare part goes with something else, so it follows that thing unless it was asked for. */
const partOf = (one: Item) => (one.title.startsWith("Dispenser for") ? "dispenser" : one.title.startsWith("Economy triple glass brush") ? "brush" : /dust pan$/.test(one.title) ? "dust" : /^Parchment pan liner/.test(one.title) ? "liner" : (/^Cutting board (rack)|^Can opener (blade)|^Knife (holder) part/.exec(one.title)?.slice(1).find(Boolean) ?? ""));

function rank(entries: Entry[], plain: string[], pan: boolean): Item[] {
  const noun = plain.filter((word) => !DESCRIBING.has(word)).at(-1) ?? plain.at(-1) ?? "";
  const place = ({ one, own }: Entry) => {
    const part = partOf(one);
    if (part === "dispenser" && plain.includes("dispenser") && /napkin|towel/.test(plain.join(" "))) return -1;
    const starts = (word: string) => own.has(word) || [...own].some((mine) => mine.startsWith(word));
    const title = wordsIn(one.title.split(/,| for | with /)[0]!);
    return (part && !plain.includes(part) ? 5 : 0) + (isLid(one) && !plain.includes("lid") ? 4 : 0) + (plain.every(starts) ? 0 : starts(noun) ? 1.5 : 3) + (title.at(-1) === noun || title[0] === noun ? 0 : 0.5) + (pan && one.id !== STEAM ? 0.7 : 0)
      // "Bags for bread" aren't trash bags first.
      + (/^Trash/.test(one.title) && !plain.some((word) => /^(trash|garbage|rubbish|liner|can|bin|trashbag)$/.test(word)) ? 2 : 0);
  };
  return entries.map((entry) => ({ entry, at: place(entry) })).sort((a, b) => a.at - b.at).map(({ entry }) => entry.one);
}

/** How far a size asked for is from what an item comes in, in the same unit. */
function away(entry: Entry, sizes: string[]): number {
  let far = 0;
  for (const size of sizes) {
    const [, n, unit] = /^#?([\d.]+)(\D*)/.exec(size) ?? [];
    // A bare "scoop size 16" is a number like #16 when the item goes by number.
    const kin = size.startsWith("#") || (!unit && entry.faces.some((face) => [...face.sizes].some((have) => have.startsWith("#")))) ? "#" : size.includes("x") ? "x" : unit;
    const mine = entry.faces.flatMap((face) => [...face.sizes]).filter((have) => (kin === "#" ? have.startsWith("#") : kin === "x" ? have.includes("x") : have.endsWith(kin!) && !have.includes("x") && !have.startsWith("#") && !have.includes("/")));
    far += mine.length ? Math.min(...mine.map((have) => Math.abs(parseFloat(have.replace("#", "")) - Number(n)))) : 1000;
  }
  return far;
}

const CANT_TELL = "We can't tell from here. Ask Evertrade.";
/** Only when not one of the words is on the list. */
const NOT_LISTED = `We didn't find that on ${SOURCE}. Ask Evertrade.`;
const PARTLY = "Nothing listed matches all of that. Ask Evertrade.";
const UNREAD = "We couldn't match that wording. Ask Evertrade.";
/** Gloves whose listings name another material are shown, and the list can't promise more than that. */
const FOR_ALLERGY = "If it's for an allergy, ask Evertrade before you order.";
const ONLY_LIDDED = "The list only has these with their lids. Ask Evertrade.";
const CLOSE = "Not the same, but close";
const NO_OPENING = "Opening not listed: ask Evertrade";
/** Allergies, and what something is made of or safe for. Only the list's own words answer these. */
const CLAIM = /free$|safe$|grade$|proof$|^(allerg\w*|halal|kosher|organic|vegan|nsf|compostable|biodegradable|eco|recyclable|recycled|bio|microwavable)$/;
/** What to say beside the nearest rows when nothing on them answers a claim. */
const unclaimed = (word: string): string | undefined => (!word ? undefined : /^(?:latex|allerg)/.test(word) ? FOR_ALLERGY : `The list doesn't say these are ${word.replace(/(free|safe|grade|proof)$/, " $1").replace(/^bpa/, "BPA").replace(/^nsf$/, "NSF listed").replace(/^eco$/, "eco friendly").replace(/^bio$/, "biodegradable").trim()}. Ask Evertrade.`);
/** Real things made for or named with something that is on the list. */
const UNLISTED = /\bchina cap$|\b(bench|dough|bowl) scraper|\b(pizza|cake|cupcake|donut|egg|tool|tackle) (box|carton|container|tray)|\b(toilet|paint|tooth|basting|pastry) brush|\b(mop|ice|champagne) bucket|\b(trash|garbage|soda|beer|recycling) (can|bin)$|\bbaking (tray|sheet|pan)$|\b(wine|letter) opener|\b(can|pot|tumbler|jar|mug|bin|bucket) lid$|\blid\b.*\b(tumbler|mug|jar|pot|bucket|glass)$|\b(wax|deli|butcher|sandwich|freezer|copy|printer) paper$|\bbus tub$|\bcoffee (filter|pot|maker|machine)|\bice (scoop|machine|cooler|cube|bag)|\b(cookie|mason|glass) jar|\b(rice|slow|pressure) cooker|\bsugar packet|\b(paper|receipt|thermal|register) roll$/;

const none = (ask: Ask, more: Partial<Answer> = {}): Answer => ({ raw: ask.raw, core: ask.core, found: [], near: [], more: [], ...more });
/** Nothing close. A thing the list is known not to have is said to be missing. Anything else wasn't understood. */
const nothing = (ask: Ask, plain: string[] = []): Answer => {
  const claim = plain.some((word) => CLAIM.test(word)) || ask.not.length > 0;
  const known = plain.length > 0 && plain.length < 5 && (UNLISTED.test(plain.join(" ")) || (ask.unknown.every(real) && real(plain.at(-1)!)));
  return none(ask, { head: claim ? CANT_TELL : !known ? UNREAD : plain.some((word) => VOCABULARY.has(word)) ? PARTLY : NOT_LISTED });
};

/* ---------- Questions about the business, not an item ---------- */

const SERVICE: [RegExp, string, string][] = [
  [/\bdeliver(?:y|ies|s)?\b|\bshipping\b|\bship\b/i, "Order before noon for same-day delivery", "Orders after 12 PM are delivered the next day. After noon on Saturday, ask which day."],
  [/\b(?:hours?|open(?:ing)? (?:today|now|late|sunday|saturday|on)|closed?|closing|what time)\b/i, "Open Monday to Saturday", "Monday to Thursday 8:30 AM to 4:00 PM, Friday to 5:00 PM, Saturday to 12:30 PM."],
  [/\b(?:address|location|located|directions|where are you|pick ?up|park(?:ing)?)\b/i, "In Harmon", `${CONTACT.street}, ${CONTACT.city}`],
  [/\b(?:phone|email|fax|contact)\b/i, `Call ${CONTACT.phone}`, `Fax and email are on the contact page.`],
  [/\b(?:jobs?|hiring|career|repair|fix|broken|install(?:ation)?|parts|rental?|rent|lease|credit|account|invoice|payment|pay|returns?|refund|price list|catalog(?:ue)?|discounts?|terms|minimum order|samples?|warranty)\b|\b(?:cards?|cash|checks?|visa|mastercard|apple pay)\b/i, "Ask Evertrade about that", "This list only covers items. Send the question as you typed it, or call."],
];

function service(ask: Ask): Answer | null {
  const hit = SERVICE.find(([test]) => test.test(ask.core));
  return hit ? none(ask, { head: hit[1], say: hit[2], go: { to: "/contact", say: "Hours, delivery and how to reach them" } }) : null;
}

/* ---------- Search ---------- */

const FOR_IT = /^(?:(?:deep|gas|electric|flat) )?(?:fryer|refrigerator|freezer|fridge|oven|grill|griddle|broiler|ketchup|mustard|salt|pepper|salt pepper|cheese|candy|jelly|ice cream|noodle|spaghetti|salad)$/;
/** Things the list has several of. With one of these left, another word can go and still leave something close. */
const KIND = /^(plate|box|clamshell|container|cup|bag|liner|glove|napkin|tissue|straw|stirrer|fork|spoon|knife|spork|cutlery|utensil|pan|bowl|tong|glass|glassware|mug|foil|apron|broom|mop|brush|sponge|scrubber|pad|shaker|pitcher|tumbler|opener|thermometer|board|skimmer|strainer|disher|scoop|scooper|turner|spatula|towel|dispenser|toothpick|pick|chopstick|hat|cap|hairnet|scraper|squeegee|teaspoon|tablespoon|wrap|film)$/;

const unitOf = (size: string) => (size.startsWith("#") ? "#" : size.includes("x") ? "x" : PART.test(size) ? "/" : /[a-z]+$/.exec(size)?.[0] ?? "");

/** A code and a size that don't agree: "88164 6 deep", "C-KC12 92mm". Both are shown. */
function atOdds(ask: Ask, exact: Entry[], pool: Entry[], group: string): Answer | null {
  if (exact.length !== 1) return null;
  const [entry] = exact as [Entry];
  // "5112 full pan": the code is a half pan, so both the code and full pans are shown.
  const { plain } = mend({ ...ask, words: [...ask.words], unknown: [] });
  const wrong = plain.filter((word) => (DESCRIBING.has(word) || CLAIM.test(word)) && !entry.faces.some((face) => face.words.has(word)));
  const part = ask.sizes.find((size) => PART.test(size) && !entry.faces.some((face) => hasSize(face, size)));
  if (wrong.length || part) {
    const claim = wrong.some((word) => CLAIM.test(word));
    const kin = (one: Item) => one.title.split(/[ ,]/)[0] === entry.one.title.split(/[ ,]/)[0];
    const other = plain.some((word) => !DESCRIBING.has(word)) && !claim ? matchedBy(ask.raw.split(/\s+/).filter((word) => ![flat(word), `c${flat(word)}`].some((code) => ask.codes.includes(code))).join(" "), group).found.filter((one) => one !== entry.one).sort((a, b) => Number(kin(b)) - Number(kin(a))) : [];
    return none(ask, { near: [entry.one], nearTitle: "The code you typed", more: other.length ? [{ title: "Listed for the rest of what you typed", items: other.slice(0, 12) }] : [], say: claim ? unclaimed(wrong.find((word) => CLAIM.test(word))!) : undefined });
  }
  const mine = entry.faces.filter((face) => face.code === "" || ask.codes.includes(flat(face.code)) || ask.codes.includes(`c${flat(face.code)}`));
  const faces = mine.length ? mine : entry.faces;
  const off = ask.sizes.filter((size) => !faces.some((face) => hasSize(face, size)) && faces.some((face) => [...face.sizes].some((have) => unitOf(have) === unitOf(size))));
  if (!off.length) return null;
  const has = (one: Entry) => one.faces.some((face) => off.every((size) => hasSize(face, size)));
  const kin = pool.filter((one) => one !== entry && one.one.title === entry.one.title && has(one));
  const near = (one: Entry) => Math.abs(parseFloat(one.one.size ?? "") - parseFloat(entry.one.size ?? ""));
  kin.sort((a, b) => near(a) - near(b));
  return none(ask, { near: [entry.one], nearTitle: "The code you typed", more: kin.length ? [{ title: "The size you typed", items: kin.map((one) => one.one) }] : [] });
}

const BOX = /^(box|clamshell|hinged|container|takeout|togo)$/;
/** Hinged boxes by their inches, or the nearest ones there are. */
function boxes(ask: Ask, words: Set<string>[], plain: string[], pool: Entry[]): Answer | null {
  const [size] = ask.sizes;
  if (ask.sizes.length !== 1 || !/^[\d.]+in$|^[\d.]+x[\d.]+$/.test(size!) || !plain.some((word) => BOX.test(word)) || UNLISTED.test(plain.join(" "))) return null;
  const hinged = (want: Set<string>[]) => pool.filter((entry) => /^Hinged/.test(entry.one.title) && entry.faces.some((face) => want.every((any) => hasWord(face, any)) && ask.numbers.every((n) => Number(n) > 3 || hasNumber(face, n))));
  let all = hinged(words);
  // None come in black, but the size still finds something.
  const colored = !all.length && plain.some((word) => COLOR.test(word));
  if (colored) all = hinged(words.filter((any) => ![...any].some((word) => COLOR.test(word))));
  if (!all.length) return null;
  const right = all.filter((entry) => entry.faces.some((face) => hasSize(face, size!)));
  // An aluminum sheet that comes in a box isn't one.
  if (right.length) return colored ? none(ask, { near: rank(right, plain, false), nearTitle: "The same size in other colors" }) : { ...none(ask), found: rank(right, plain, false) };
  const side = parseFloat(size!);
  const sideOf = (entry: Entry) => parseFloat(entry.one.size ?? "");
  const sides = [...new Set(all.map(sideOf))].sort((a, b) => a - b);
  const near = [...sides].sort((a, b) => Math.abs(a - side) - Math.abs(b - side) || b - a)[0]!;
  const rest = all.filter((entry) => sideOf(entry) !== near).sort((a, b) => Math.abs(sideOf(a) - side) - Math.abs(sideOf(b) - side));
  return none(ask, { near: all.filter((entry) => sideOf(entry) === near).map((entry) => entry.one), nearTitle: `The ${near} inch boxes`, more: rest.length ? [{ title: "Other sizes", items: rest.map((entry) => entry.one) }] : [] });
}

function general(ask: Ask, group: string): Answer {
  const pool = ENTRIES.filter((entry) => !group || entry.one.group === group).flatMap((entry) => {
    const faces = facesLeft(entry, ask);
    return faces.length === entry.faces.length ? [entry] : faces.length ? [{ ...entry, faces }] : [];
  });
  const base = { raw: ask.raw, core: ask.core, near: [] as Item[], more: [] as Rows[] };

  // A code finds itself. Codes that only start the same are close, not the same.
  const whole = flat(ask.core);
  const begins = !ask.codes.length && whole.length > 3 && /\d/.test(whole) && /[a-z]/.test(whole) && !ask.sizes.length && ENTRIES.some((entry) => entry.codes.some((code) => code.startsWith(whole) || code.startsWith(`c${whole}`)));
  const spelled = CODES.has(whole) && whole.length > 2 && (!/^\d{1,3}$/.test(whole) || PRINTED.has(whole));
  if (ask.mistyped.length) {
    const near = [...new Set(ask.mistyped.flatMap((code) => nearCodes(code)))].filter((one) => pool.some((entry) => entry.one === one));
    const right = pool.filter((entry) => ask.codes.some((code) => entry.codes.includes(code))).map((entry) => entry.one);
    if (near.length || right.length) return { ...base, found: right, near, nearTitle: "Did you mean", left: true, order: true };
  }
  if (ask.codes.length || begins || spelled || (ask.words.length + ask.numbers.length === 1 && !ask.sizes.length)) {
    const typed = ask.codes.length && !spelled ? ask.codes : /^\d{1,3}$/.test(whole) && !PRINTED.has(whole) ? [] : [whole];
    const exact = pool.filter((entry) => typed.some((code) => entry.codes.includes(code)));
    const starts = (code: string) => typed.some((one) => one.length > 3 && /\d/.test(one) && code !== one && (code.startsWith(one) || code.startsWith(`c${one}`)));
    const alike = pool.filter((entry) => !exact.includes(entry) && entry.codes.some(starts));
    // "TB-M" is one bag's whole code and only the start of "TB-M (BIO)".
    const entire = (entry: Entry) => Number(!entry.faces.some((face) => typed.includes(flat(face.code)) || typed.includes(flat(face.code).replace(/^c(?=k|h)/, ""))));
    exact.sort((a, b) => entire(a) - entire(b));
    if (new Set(ask.codes).size > 1 && !spelled) {
      const at = (entry: Entry) => typed.findIndex((code) => entry.codes.includes(code));
      const found = exact.sort((a, b) => at(a) - at(b)).map((entry) => entry.one);
      if (found.length) return { ...base, found, order: true };
    }
    if (exact.length) return (!spelled && atOdds(ask, exact, pool, group)) || { ...base, found: exact.map((entry) => entry.one), near: alike.map((entry) => entry.one), nearTitle: "Codes that start the same" };
    if (alike.length) return { ...base, found: alike.sort((a, b) => a.codes[0]!.length - b.codes[0]!.length).map((entry) => entry.one) };
  }

  const { words, plain } = mend(ask);
  // One pan cover is listed. It's a full pan's, so any other pan gets it as close.
  if (plain.includes("pan") && plain.some((word) => /^(lid|cover)$/.test(word)) && (plain.includes("steam") || ask.sizes.some((size) => PART.test(size)))) {
    const cover = pool.filter((entry) => PAN_COVER.test(entry.one.title)).map((entry) => entry.one);
    if (cover.length) return none(ask, { near: cover, nearTitle: PAN_COVERS });
  }
  const box = boxes(ask, words, plain, pool);
  if (box) return box;
  const pan = plain.includes("pan") && !plain.some((word) => /^(aluminum|foil|fry|frying|parchment|liner|dust|sheet|disposable|catering|oval|roaster)$/.test(word));
  // The list prints no box height, so 9x9x3 is a 9 × 9 box.
  let tall = false;
  const sizes = ask.sizes.map((size) => {
    const [a, b, c] = size.split("x");
    if (!c || pool.some((entry) => entry.faces.some((face) => hasSize(face, size))) || !pool.some((entry) => /^Hinged/.test(entry.one.title) && entry.faces.some((face) => hasSize(face, `${a}x${b}`)))) return size;
    tall = true;
    return `${a}x${b}`;
  });
  // "500 clear cups" is how many, unless a size or a pack says 500.
  const numbers = ask.numbers.filter((n) => !(Number(n) >= 20 && Number.isInteger(Number(n)) && words.length));
  const want: Wants = { words, sizes, numbers };
  if (!words.length && !want.sizes.length && !want.numbers.length && !ask.range.length) return nothing(ask);

  // "Bowls for ramen" are bowls first.
  const mainly = plain.filter((word) => !ask.purpose.includes(word));
  const about = mainly.length ? mainly : plain;
  const text = plain.join(" ");
  const similar = SIMILAR.filter(([test]) => test.test(text)).flatMap(([, title]) => pool.filter((entry) => title.test(entry.one.title)));
  const similarTitle = SIMILAR_TITLE.find(([test]) => test.test(text))?.[1] ?? CLOSE;
  const refused = UNLISTED.test(text) || /\bice scoop\b/.test(text) || (/\bsheet pan$/.test(text) && !/liner|parchment/.test(text)) || (/\bcan$/.test(text) && !/opener/.test(text) && !ask.purpose.includes("can"));

  let hits = refused ? [] : pool.filter((entry) => matches(entry, want));
  const rimmed = want.sizes.some((size) => size.endsWith("mm"));
  if (!plain.includes("lid") && (!rimmed || plain.some((word) => KIND.test(word))) && hits.some((entry) => !isLid(entry.one))) hits = hits.filter((entry) => !isLid(entry.one));
  // The name of a whole kind ("kitchen", "cleaning supplies") brings that kind, unless an item carries the word itself.
  if (!refused && plain.length && !want.sizes.length && !want.numbers.length && !hits.some((entry) => plain.every((word) => entry.own.has(word)))) {
    const kinds = GROUPS.filter((g) => plain.every((word) => wordsIn(g.name).some((mine) => mine === word || (word.length > 4 && mine.startsWith(word)))));
    // "Foil pans" are pans, though the foil and the pans are filed under one name.
    if (kinds.length && kinds.length < 3 && !(hits.length && plain.length > 1 && KIND.test(plain.at(-1)!))) hits = [...hits, ...pool.filter((entry) => kinds.some((g) => g.id === entry.one.group) && !hits.includes(entry))];
  }
  // A blade or a rack is only listed when they ask for one, and a dispenser never comes back in what's left after a "no".
  const loose = ({ one }: Entry) => (partOf(one) !== "" && !plain.includes(partOf(one)) && !ask.codes.length && (partOf(one) !== "dispenser" || ask.not.length > 0)) || (/plate scraper/.test(one.title) && plain.at(-1) === "plate") || (plain.at(-1) === "box" && one.group !== "takeout" && plain.slice(0, -1).every((word) => DESCRIBING.has(word)));
  if (hits.some((entry) => !loose(entry))) hits = hits.filter((entry) => !loose(entry));
  const near = similar.map((entry) => entry.one);
  // "Deep fryer" and "ketchup" are named by things made for them. Those aren't the fryer or the ketchup.
  if (hits.length && FOR_IT.test(text)) return none(ask, { near: rank(hits, about, pan), nearTitle: "Not the same, but made for it" });
  if (hits.length) {
    const found = rank(hits, about, pan);
    if (tall) return none(ask, { near: found, nearTitle: "The same length and width" });
    // The rest of the tumblers, not a pitcher from the same shelf.
    if (ask.not.length && thingOf(plain) && !hits.some((entry) => entry.faces.some((face) => face.words.has(thingOf(plain)!)))) return nothing(ask, plain);
    return { ...base, found, near: near.filter((one) => !found.includes(one)), nearTitle: similarTitle };
  }
  if (similar.length) return none(ask, { near: want.sizes.length ? [...similar].sort((a, b) => away(a, want.sizes) - away(b, want.sizes)).map((entry) => entry.one) : near, nearTitle: similarTitle });
  if (refused) return nothing(ask, plain);

  // Leave out as little as possible, descriptions before sizes, and never the thing itself.
  // "Toothpicks individually wrapped" and "bags with handles" are toothpicks and bags. A "rice cooker" is neither.
  const named = plain.filter((word) => !ask.purpose.includes(word) && !DESCRIBING.has(word));
  const noun = (named.at(-1) === "lid" || REAL.has(named.at(-1) ?? "") ? undefined : named.filter((word) => KIND.test(word)).at(-1)) ?? named.at(-1) ?? "";
  const kind = KIND.test(noun);
  if (!kind && ask.unknown.some((word) => !DESCRIBING.has(word))) return nothing(ask, plain);
  const holds = plain.some((word) => /^(cup|container|bag|lid|bowl)$/.test(word));
  const droppable: { cost: number; token: string; from: Partial<Wants> }[] = [
    ...plain.flatMap((word, i) => {
      // "Clear bags for produce": there is a produce bag, so that says more than the color.
      const made = kind && word !== noun && ENTRIES.some((entry) => entry.own.has(word) && entry.own.has(noun));
      const cost = ask.purpose.includes(word) && plain.length > ask.purpose.length ? (made ? 2.4 : 0.5) : DESCRIBING.has(word) ? (word === "clear" && holds ? 2.3 : COLOR.test(word) || CLAIM.test(word) ? 1 : /^(foam|styrofoam|paper|bagasse|steel|stainless|bamboo|wooden|wood)$/.test(word) ? 2.4 : /^(small|medium|large|xl|xs|xxl)$/.test(word) ? 1.2 : 1.6) : kind && word !== noun ? (ask.unknown.includes(word) ? 0.4 : made ? 2.4 : 1.1) : 0;
      return cost ? [{ cost, token: word, from: { words: [words[i]!] } }] : [];
    }),
    ...want.sizes.map((size) => ({ cost: PART.test(size) ? 3 : 2, token: size, from: { sizes: [size] } })),
    ...want.numbers.map((n) => ({ cost: 1.8, token: n, from: { numbers: [n] } })),
  ].sort((a, b) => a.cost - b.cost).slice(0, 9);
  let best: { cost: number; entries: Entry[]; tokens: string[] } | undefined;
  /** What each row lacks, one bit for each thing that can be let go. A row that lacks anything else never fits. */
  const bit = (kind: "words" | "sizes" | "numbers", one: Set<string> | string) => {
    const at = droppable.findIndex((each) => (each.from[kind] as (Set<string> | string)[] | undefined)?.includes(one));
    return at < 0 ? -1 : 1 << at;
  };
  const needs = [
    ...words.map((any) => ({ bit: bit("words", any), met: (face: Face) => hasWord(face, any) })),
    ...want.sizes.map((size) => ({ bit: bit("sizes", size), met: (face: Face) => hasSize(face, size) })),
    ...want.numbers.map((n) => ({ bit: bit("numbers", n), met: (face: Face) => hasNumber(face, n) })),
  ];
  const lacking = pool.flatMap((entry) => {
    const lacks = entry.faces.flatMap((face) => {
      const unmet = needs.filter((need) => !need.met(face));
      return unmet.some((need) => need.bit < 0) ? [] : [unmet.reduce((all, need) => all | need.bit, 0)];
    });
    return lacks.length ? [{ entry, lacks }] : [];
  });
  // The least that can be let go is tried first.
  const ways = !lacking.length ? [] : noun || plain.at(-1) !== "can" ? Array.from({ length: (1 << droppable.length) - 1 }, (_, i) => ({ mask: i + 1, cost: droppable.reduce((sum, one, at) => sum + ((i + 1) & (1 << at) ? one.cost : 0), 0) })).sort((a, b) => a.cost - b.cost || a.mask - b.mask) : [];
  for (const { mask, cost } of ways) {
    if (best && cost >= best.cost) break;
    const gone = droppable.filter((_, i) => mask & (1 << i));
    const names = plain.filter((word) => !gone.some((g) => g.token === word));
    // Something has to be left that names a thing.
    if (!names.some((word, i) => !DESCRIBING.has(word) || (i === names.length - 1 && /^(glass|foil|foam)$/.test(word)))) continue;
    const free = gone.find((g) => /free$/.test(g.token))?.token.replace(/free$/, "");
    const entries = lacking.filter(({ entry, lacks }) => lacks.some((each) => (each & ~mask) === 0) && !(free && entry.own.has(free)) && (!isLid(entry.one) || plain.includes("lid"))).map(({ entry }) => entry);
    // A kit that only has a fork in it costs more than the forks themselves.
    const whole = cost + (kind && entries.length && !entries.some((entry) => entry.own.has(noun)) ? 1.8 : 0);
    if (best && whole >= best.cost) continue;
    if (entries.length) best = { cost: whole, entries, tokens: gone.map((g) => g.token) };
  }
  if (!best) return nothing(ask, plain);
  const eco = best.tokens.some((token) => ECO.test(token));
  const lost = best.tokens.filter((token) => /\d/.test(token) && !PART.test(token));
  const sorted = rank(best.entries, about, pan).map((one) => ENTRY.get(one.id)!);
  sorted.sort((a, b) => (eco ? Number(!b.one.tags?.includes("bio")) * -1 + Number(!a.one.tags?.includes("bio")) : 0) || (lost.length && !pan ? away(a, lost) - away(b, lost) : 0));
  // Another size, color or material is a different thing. A word nothing answers to is only a word.
  const differs = best.tokens.some((token) => /\d/.test(token) || DESCRIBING.has(token) || CLAIM.test(token) || VOCABULARY.has(token));
  return none(ask, {
    near: sorted.slice(0, 12).map((entry) => entry.one),
    nearTitle: differs ? CLOSE : undefined,
    say: unclaimed(best.tokens.find((token) => CLAIM.test(token)) ?? (ask.not.includes("latex") ? "latex" : "")),
  });
}

/** Words that say something about the request but not which item. */
const LOOSE = /[$@]|\bplate[- ]?lunch|\b(?:lumpia|pancit|kelaguen|bbq|barbecue|halo|halohalo|adobo|tinaktak|bistek|empanada|titiyas|latiya|poke|musubi|cheap(?:est|er)?|best|good|new|big|great|wholesale|bulk|sale|style|brand|commercial|people|guests?|persons?|pax|guam|tumon|tamuning|dededo|harmon|hagatna|agana|yigo|mangilao|barrigada|saipan|rota|tinian)\b/i;

/** One thing asked for, and all that comes back for it. */
const oneThing = (query: string, group: string): Answer => ({ ...remembered("thing", query, group, () => foundFor(query, group)) });
const saysNo = (text: string, names: Parameters<typeof saysNoTo>[1]): boolean => remembered("no", text, names === NAMES ? "" : "other", () => saysNoTo(text, names));
const foundFor = (query: string, group: string): Answer => {
  const answer = unrecorded(query, group) ?? sizeUnsaid(obeyed(matched(query, group)));
  if (answer.found.length || answer.chart || !/ no(?:t)? /.test(query)) return answer;
  const none = noneLeft(query, group);
  return none.head ? { ...answer, near: [], nearTitle: undefined, more: [], ...none } : answer;
};
/** "Large nitrile gloves": they're only close because the listing gives no size, so that's what it says. */
function sizeUnsaid(answer: Answer): Answer {
  if (answer.found.length || answer.nearTitle !== CLOSE || answer.chart || !answer.near.length) return answer;
  const ask = read(answer.core);
  if (!(ask.words.some((word) => LETTERED.test(word)) || ask.sizes.length) || answer.near.some(NO_SIZE.says)) return answer;
  const rest = ask.words.filter((word) => !LETTERED.test(word));
  if (!answer.near.every((one) => ENTRY.get(one.id)!.faces.some((face) => rest.every((word) => hasWord(face, new Set(SAME.find(([test]) => test.test(word))?.[1] ?? [word])))))) return answer;
  return { ...answer, nearTitle: NO_SIZE.title, say: answer.say ?? NO_SIZE.head(answer.near.length === 1) };
}
/** "Pan covers, not full size": when every one listed is what they turned down, that's the answer. */
function noneLeft(query: string, group: string): Partial<Answer> {
  const ask = read(query);
  const [word] = ask.not;
  if (!word || ask.not.some((one) => refusedIn(one)) || ask.notCodes.length || !ask.words.some((one) => KIND.test(one) || LID_WORD.test(one))) return {};
  const { left: loose, ...all } = matched(query.replace(/ not [\w-]+/g, "").replace(/ no lids/g, ""), group);
  // "Chopsticks, individually wrapped, no bamboo": the ones that come closest are bamboo too.
  const closest = loose && !all.found.length && ask.words.length < 4 && MATERIAL.test(word);
  const left = loose && !closest;
  const found = all.found.length || (all.nearTitle !== PAN_COVERS && !closest) ? all.found : all.near;
  // Only what the listing itself says. "Plastic" is also what shoppers call a bag that doesn't say.
  const what = word === "full" || word === "half" ? `${word} size` : ECO.test(word) ? "biodegradable" : BRAND.test(word) ? capital(word) : /foam$/.test(word) ? "foam" : MATERIAL.test(word) || COLOR.test(word) || word === "perforated" ? word : "";
  const same = SAME.find(([test]) => test.test(word))?.[1] ?? [word];
  const name = nameAsked({ ...ask, words: ask.words.filter((one) => one !== "size") });
  if (!what || !found.length || left || name.split(" ").length > 3 || name.toLowerCase().includes(what.toLowerCase()) || !found.every((one) => same.some((each) => factsOf(one).words.has(each) || (each === "libbey" && one.group === "glass")))) return {};
  return { head: everyIs(found.length, name, what), say: undefined };
}
function matched(query: string, group: string): Answer {
  const answer = results(query, group);
  if (TITLES.has(flat(answer.core))) return answer;
  // A number on its own could be anything, so the ones that size come first.
  if (/^\d{1,3}$/.test(answer.raw) && !PRINTED.has(answer.raw)) {
    const that = (one: Item) => Number(!new RegExp(`^${answer.raw}\\b(?! ×|/)`).test(one.size ?? ""));
    return { ...answer, found: [...answer.found].sort((a, b) => that(a) - that(b)), left: true };
  }
  if (answer.found.length && CODES.has(flat(answer.core)) && /[a-z]\W*\d|\d\W*[a-z]/i.test(answer.core)) return answer;
  if (LOOSE.test(answer.raw)) return { ...answer, left: true };
  if (read(answer.core).words.some(guessed)) return { ...answer, left: true };
  if (!answer.found.length) return answer;
  const { words } = mend({ ...read(answer.core), unknown: [] });
  const faces = answer.found.flatMap((one) => ENTRY.get(one.id)!.faces);
  const said = (any: Set<string>) => faces.some((face) => hasWord(face, any)) || answer.found.some((one) => ENTRY.get(one.id)!.codes.some((code) => /\d/.test([...any][0]!) && code.startsWith([...any][0]!))) || /^(sleeve|roll|case|pack|lid|cover|top|no|with|out|hole|slot)$/.test([...any][0]!) || ([...any][0] === "straw" && answer.found.every(isLid));
  return words.every(said) ? answer : { ...answer, left: true };
}

function results(query: string, group: string): Answer {
  const glass = glassNamed(query);
  if (glass) return { ...results(glass, group), raw: query.trim() };
  const typed = read(query);
  const pool = group ? ITEMS.filter((one) => one.group === group) : ITEMS;
  // "C-KC16 1/12" is a date, unless that item is packed 1 by 12.
  const coded = ITEMS.filter((one) => typed.codes.some((code) => ENTRY.get(one.id)!.codes.includes(code)));
  const undated = stripTimes(typed.core).replace(DATE, " ").replace(DAY, (all) => {
    const [a, b, year] = all.split("/").map(Number);
    return !year && (coded.length ? coded : ITEMS).some((one) => hasPack(one, { by: [a!, b!] })) ? all : " ";
  });
  // A printed code is matched whole, before anything in it is read as a size or a pack.
  const { rest, packs } = CODES.has(flat(typed.core)) ? { rest: typed.core, packs: [] } : readPacks(undated, (pair) => PAIRED.has(pair), ITEMS, (n) => CODES.has(n.toLowerCase()));
  if (!packs.length) return find(query, group);
  const fits = (one: Item) => packs.every((pack) => hasPack(one, pack));
  const left = read(rest);
  const bare = !left.words.length && !left.sizes.length && !left.codes.length;
  const answer = bare ? none(typed) : find(rest, group);
  if (answer.chart) return { ...answer, raw: typed.raw, core: typed.core, left: true };
  const all = bare ? pool.filter(fits) : answer.found;
  const found = all.filter(fits);
  const others = all.filter((one) => !fits(one));
  const base = { ...answer, raw: typed.raw, core: typed.core };
  if (found.length) return { ...base, found, near: others.length ? others : answer.near, nearTitle: others.length ? "The same kind, in other packs" : answer.nearTitle, head: undefined, say: undefined };
  if (!others.length) return { ...base, found: [], head: answer.head ?? (answer.near.length ? undefined : UNREAD) };
  return { ...base, found: [], near: others, nearTitle: "The same kind, in other packs", more: [], head: undefined, say: undefined };
}

/** One word with its spelling put right, for the lid chart. */
const mended = (word: string) => {
  const one = single(word.toLowerCase());
  return VOCABULARY.has(one) || DESCRIBING.has(one) ? word : (respell(one) ?? word);
};

/** "From 12 oz to 16 oz" beside lids: each cup size there is from one to the other. */
const OUNCES = [...new Set(ITEMS.flatMap((one) => (one.group === "cups" && one.size ? [...one.size.matchAll(/\d+(?:\.\d+)?(?=[^a-z]*oz)/g)].map(([n]) => Number(n)) : [])))].sort((a, b) => a - b);
const eachOunce = (text: string) =>
  text.replace(/\bfrom (\d+(?:\.\d+)?) ?oz to (\d+(?:\.\d+)?) ?oz\b/gi, (all, a: string, b: string) => OUNCES.filter((n) => n >= Number(a) && n <= Number(b)).map((n) => `${n} oz`).join(" and ") || all);
const NO_LIDS = /[\s,]*\b(?:no|without|w\/o|minus)(?: (?:the|a|any))? (?:lids?|covers?)\b(?:\s+(?:needed|necessary|required))?[\s,]*/i;

function find(query: string, group: string): Answer {
  const ask = read(query);
  // "No lids, 12 oz foam cup" is a cup.
  const bare = NO_LIDS.test(ask.core) ? ask.core.replace(NO_LIDS, " ").trim() : "";
  if (bare) return { ...find(bare, group), raw: ask.raw, core: ask.core };
  const whole = CODES.has(flat(ask.core)) || (TITLES.has(flat(ask.core)) && !/^lid for/i.test(ask.core));
  if (!whole && !ask.mistyped.length && (!group || /^(?:lids|cups|takeout)$/.test(group))) {
    const text = stripTimes(eachOunce(ask.core)).replace(WHO, " ").replace(DATE, " ").replace(DAY, " ").replace(HOW_MANY, " ").replace(/[a-z]{4,}/gi, mended);
    // Which plastic a cup is isn't on the list, so "no PET" never drops the clear ones here. What's shown says so instead.
    const chart = chartFor(text.replace(/ not (?:pete?|pp|ps|polypropylene|polystyrene|polycarbonate)\b/g, ""));
    if (chart) return none(ask, { chart, left: chart.closest });
    const shaped = lidsOf(text);
    if (shaped) return shaped.found.length ? none(ask, { found: shaped.found, more: shaped.unsaid.length ? [{ title: NO_OPENING, items: shaped.unsaid }] : [] }) : none(ask, { near: shaped.unsaid, nearTitle: NO_OPENING, left: true });
  }
  // "Foil pans with lids" is about the pans, then the cover listed for them.
  const pans = ask.withLid && ask.core.replace(new RegExp(WITH_LID, "gi"), " ");
  const answer = general({ ...ask, words: [...ask.words], unknown: [] }, group);
  if (pans) {
    const rows = answer.found.length ? answer.found : answer.near;
    if (!rows.length || !rows.slice(0, 3).every((one) => /^Aluminum (pan,|oval|rectangle)|^Steam table pan/.test(one.title))) return { ...answer, left: true };
    const cover = { title: PAN_COVERS, items: ITEMS.filter((one) => PAN_COVER.test(one.title)) };
    return { ...answer, more: [...answer.more, cover] };
  }
  if (!answer.found.length) {
    const about = service(ask);
    if (about) {
      const rest = ask.core.replace(PLACE, " ").replace(SERVICE.find(([test]) => test.test(ask.core))![0], " ").replace(/\b(?:do|does|you|can|free|same|day|is|are|the|what|your|on|to|for|of|time|late|how|much|when|where|time|open|opening|close|closed|closing|hours?)\b/gi, " ").trim();
      const items = rest && read(rest).words.length ? oneThing(rest, group) : undefined;
      return items?.found.length ? { ...items, raw: ask.raw, core: ask.core, say: about.say, go: about.go } : about;
    }
  }
  return answer;
}

/* ---------- Several things in one search ---------- */

/** A thing, though the search knows it by the word before it: "squeeze bottle", "nacho tray". */
/** Things to buy that KIND leaves out, as most of them are also said of something else. */
const GOODS = /^(?:goblet|cleaver|net|bottle|tray|rack|ladle|parasol|bib|mitt|towelette|kit|skewer|holder|umbrella)$/;
const THING = /^(?:bottle|tray|rack|ladle|parasol|bib|mitt|handle|towelette|parchment|brick|portioner|kit|skewer|holder|blade|umbrella|scoop)$/;
const LID_WORD = /^(?:lid|cover|top)$/;
const LID_SHAPE = /^(?:dome|domed|flat|sipper|sip|straw|strawles|strawless|hole|no|without|slot|match|matching)$/;
/** The thing itself, among its descriptions. */
const thingOf = (plain: string[]) => plain.filter((word) => KIND.test(word)).at(-1);
/** What sets one of a list apart from the next: its size, its color, what it's made of. */
const classOf = (word: string) => (/\d/.test(word) ? "size" : /^clear$/i.test(word) ? "material" : /^(?:small|sml?|medium|med|large|lge?|xl|xs|xxl|s|m|l)$/i.test(word) ? "letter" : COLOR.test(single(word)) ? "color" : /^(?:paper|plastic|foam|styrofoam|wooden|wood|bamboo|vinyl|nitrile|latex|poly|bagasse|steel|glass|aluminum)$/.test(single(word)) ? "material" : single(word));
const UNITS = /(\d)\s*-?\s*(oz|ounces?|gal(?:lons?)?|mm|inch(?:es)?|in(?=\s|$)|lbs?|"|″)/gi;

/** Only a greeting or "we need", with nothing asked for yet. */
const CHAT = /^(?:[^a-z0-9]|\b(?:hi|hello|hey|hafa|adai|good|morning|afternoon|evening|there|i|we|im|id|need|needs|want|please|pls|get|me|us|can|could|you|would|like|to|order|buy|quote|a|an|the|price|prices|for|on|of|also|my|our|is|are|looking|send|have|do|thanks|thank|cheers|asap|regards|following|items?|list|this|these|next)\b)*$/i;

interface Thing {
  from: number;
  to: number;
  counted: boolean;
  /** Each way to look for it: "8 oz paper cups", "12 oz paper cups". */
  texts: string[];
  /** Something said beside the order. It's never looked up, and it's shown as part of the question. */
  aside?: boolean;
}
/** A count of its own needs its own name: "2 cases 8 oz, 3 cases 12 oz paper cups" shares one, "4 cases 9x9 foam, 2 cases forks" doesn't. */
const classesOf = (text: string) => new Set(text.replace(UNITS, "$1$2").split(/\s+/).map((word) => (classOf(word) === "size" ? word.toLowerCase().replace(/[\d./#]+/g, "0") : classOf(word))));
const shares = (attr: string, name: string) => {
  const theirs = classesOf(name);
  return /^\s*#?\d+(?:\.\d+)?\s*$/.test(attr) || [...classesOf(attr)].every((one) => theirs.has(one));
};
/** Another of the same kind of word: two sizes, two colors. */
const alike = (text: string, name: string) => /^\d+(?:\.\d+)?$/.test(text.trim()) || [...classesOf(text)].some((one) => classesOf(name).has(one));
/** "Lids for them", "covers for the party": lids, with nothing else named. */
const LIDS_FOR = /^\W*(?:(?:the|some|matching|\w+) ){0,3}?(?:lids?|covers?|tops?)\s+(?=(?:for|to|by|on)\b)/i;

/** "Small", "medium" and "large vinyl gloves" are three kinds of glove: each takes the rest of the name from the last. */
function lend(attr: string, name: string): string {
  const lone = /^\s*#?\d+(?:\.\d+)?\s*$/.test(attr);
  const tidyName = name.replace(UNITS, "$1$2");
  const unit = lone ? (/\d(oz|ounces?|gal(?:lons?)?|mm|inch(?:es)?|in|lbs?|"|″)/i.exec(tidyName)?.[1] ?? "") : "";
  const mine = `${attr.trim()}${unit}`.replace(UNITS, "$1$2");
  const classes = new Set(mine.split(/\s+/).map(classOf));
  return `${mine} ${tidyName.split(/\s+/).filter((word) => !classes.has(classOf(word))).join(" ")}`.trim();
}

/** "8, 12 and 16 oz paper cups", once for each size. */
function listed(typed: string): string[] {
  // "8 12 16 oz paper cups".
  const text = typed.replace(/(?<![\w.#/×-])(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})(?=\s*-?\s*(?:oz|ounces?|gal)\b)/i, "$1, $2, $3");
  const all = LIST.exec(text)?.[0];
  // "Between 8 and 12 oz" is every size from one to the other.
  if (!all || /\bbetween\s*$/i.test(text.slice(0, text.indexOf(all)))) return [text];
  const unit = /[^\d.\s-]+$/.exec(all)![0];
  return all.match(/\d+(?:\.\d+)?/g)!.map((n) => text.replace(all, `${n} ${unit}`));
}

/* "plates forks napkins", with nothing between them. */
/** Goes with what comes before or after it, so a list never breaks beside one. */
const GLUE = /^(?:with|for|of|in|to|on|that|which|from|by|or|per|w\/|&|\+|-)$/i;
/** "Knives sharpener" and "glasses rack" are one thing that goes with another. */
/** What a thing is for. "Beer pitcher" is one thing, "tongs ladle" is two. */
const FOOD = /^(?:shrimp|egg|pizza|cake|candle|fuel|sterno|syrup|sugar|salt|pepper|sauce|soup|salad|sandwich|burger|bread|butter|beef|pork|fish|chicken|noodle|pasta|coffee|tea|water|wine|beer|soda|milk|cream|potato|sushi|waffle|crepe|donut|cookie|ice|rice|butcher|pot|jar|tin|table|bottle|bowl|oven|stove|bar|sign|dixie|solo|saran|rubbermaid|stock)$/;
/** The last word of a thing that isn't counted among the kinds. */
const ENDING = /^(?:paper|foil|parasol|blade|net|bib|mitt|handle|towelette|wipe|parchment|sheet|kit|set|brick|screen|steel|liner|bottle|portioner|stand)$/;
const GOES_WITH = /^(?:rack|holder|sharpener|sharpening|caddy|stand|carrier|organizer|cover|washer|warmer|opener|basket|sleeve|machine|dispenser|kit|set|liner|lid|top|roll)s?$/i;
/** Also what something is made of, so on its own it hardly ever ends a name. */
const SOFT = /^(?:foil|glass|paper|film|steel|bamboo|wire)$/;
/** "Kit with fork, knife and napkin", "fork knife spoon kits": what's in it, not a list. */
const KIT = /\b(?:kit|set)s?\s+(?:with|of|that|incl\w*|has|have|w\/)|\b(?:fork|knife|spoon|spork|napkin)\s+(?:(?:fork|knife|spoon|spork|napkin|and|&|n)\s+)*(?:kit|set)s?\b/i;
/** Straws named on their own, beside cups and lids. */
const APART = /\b(?:lids?|covers?|tops?)\b.*(?<!\b(?:for|hole|holes|slot|slots|a|the) )\bstraws\b|\bstraws\b(?!\s*(?:hole|slot)).*\b(?:lids?|covers?|tops?)\b/i;
const SEEN = new Map<string, { fits: boolean; cost: number }>();
/** Whether something on the list has every word of this, and how much is left unread if nothing does. */
function reads(text: string): { fits: boolean; cost: number } {
  const had = SEEN.get(text);
  if (had) return had;
  if (SEEN.size > 4000) SEEN.clear();
  const said = stripAmounts(text, KNOWN);
  const ask = read(said);
  const words = [...ask.words];
  const { words: sets, plain } = mend({ ...ask, words, unknown: [] });
  const named = plain.some((word) => KIND.test(word) || LID_WORD.test(word) || ENDING.test(word) || (real(word) && !FOOD.test(word))) || /^(?:glass|foil|foam)$/.test(plain.at(-1) ?? "");
  let fits = false;
  // "Forks napkins" is two things, though a cutlery kit has both.
  const plurals = (said.toLowerCase().match(/[a-z]+s\b/g) ?? []).map(single).filter((word) => KIND.test(word) || /^(?:kit|set)$/.test(word));
  const kinds = new Set(plurals);
  const lids = plain.some((word) => LID_WORD.test(word)) || ask.withLid !== undefined || ask.codes.length > 1;
  // "Cups lids straws" is straws too, and not a lid with a hole for one.
  const apart = APART.test(said) || plurals.length > kinds.size;
  if (lids && !ask.mistyped.length) {
    const chart = chartFor(eachOunce(text).replace(/[a-z]{4,}/gi, mended));
    fits = !apart && Boolean(chart && !chart.closest && (chart.cups.length || chart.sold.length)) || (!apart && lidsOf(text) !== null);
  }
  // "9x9 bagasse" is a box, though it doesn't say so.
  const nouns = (lids || kinds.size < 2) && (plain.some((word) => !DESCRIBING.has(word) || KIND.test(word)) || ask.sizes.some((size) => size.includes("x")));
  if (!fits && !apart && !ask.mistyped.length && ask.codes.length < 2 && !ask.withLid && (ask.codes.length || nouns)) {
    const pool = ask.codes.length ? ENTRIES.filter((entry) => entry.codes.includes(ask.codes[0]!)) : ENTRIES;
    fits = pool.some((entry) => matches(entry, { words: sets, sizes: ask.sizes, numbers: ask.numbers }));
  }
  const all = plain.length + ask.sizes.length + ask.codes.length + ask.mistyped.length;
  const out = { fits, cost: fits ? 1 : !all ? 1.4 : named || ask.codes.length || ask.mistyped.length ? 2 + 1.5 * all : 50 };
  SEEN.set(text, out);
  return out;
}
/** One stretch with several things in it, cut where the next one starts: "paper towels toilet paper trash bags". */
function runsApart(cut: Cut): Cut[] {
  const { text } = cut;
  const words = [...text.matchAll(/\S+/g)].map((hit) => ({ at: hit.index, end: hit.index + hit[0].length, word: hit[0] }));
  if (words.length < 2) return [cut];
  // The rest of a very long line is read on its own.
  if (words.length > 48) {
    const at = words[40]!.at;
    return [...runsApart({ ...cut, to: cut.from + words[39]!.end, text: text.slice(0, words[39]!.end) }), ...runsApart({ from: cut.from + at, to: cut.to, text: text.slice(at), counted: false })];
  }
  // "10 boxes" is how many. It starts the next thing and is never one itself.
  const amounts = amountsIn(text, KNOWN);
  const bare = words.map(({ word }) => word.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9)]+$/g, ""));
  const heads = bare.map((word, i) => {
    if (amounts.some((one) => one.from < words[i]!.end && words[i]!.at < one.to)) return { one: "", amount: true, lid: false, code: false, kind: false, ends: false, many: false };
    const one = VOCABULARY.has(single(word)) ? single(word) : (respell(single(word)) ?? meantFor(single(word)) ?? single(word));
    const code = wholeCode(word) && /\d/.test(word);
    const kind = KIND.test(one) || LID_WORD.test(one) || (REAL.has(one) && !DESCRIBING.has(one) && !FOOD.test(one));
    return { one, amount: false, lid: LID_WORD.test(one), code, kind, ends: code || kind || ENDING.test(one), many: /s$/.test(word) && one !== word };
  });
  const boxed = (i: number) => /^\d[\d.]*\s*[x×]\s*\d/.test(bare[i]!);
  if (heads.filter((one, i) => one.ends || boxed(i)).length < 2 || FIT.test(text) || KIT.test(text) || reads(text).fits) return [cut];
  // One cup or pan and its lid.
  const goods = heads.filter((one) => one.code || (one.kind && !one.lid && !SOFT.test(one.one)));
  if (goods.length < 2 && heads.some((one) => one.lid) && !goods.some((one) => one.code) && /^(?:cup|container|bowl|pan|box|tub|mug|glass)?$/.test(goods[0]?.one ?? "")) return [cut];
  const short = text.trim().toLowerCase();
  if (words.length < 4 && !heads.some((one) => one.many || one.code) && (UNLISTED.test(short) || SIMILAR.some(([test]) => test.test(short)))) return [cut];
  const piece = (from: number, to: number) => text.slice(words[from]!.at, words[Math.min(to, words.length) - 1]!.end);
  const sized = (i: number) => !heads[i]?.amount && (boxed(i) || /^#?\d[\d./]*(?:oz|ounces?|gal(?:lons?)?|in|inch|mm|lb|"|″)?$/.test(bare[i] ?? "") && (/[a-z"″#]/.test(bare[i]!) || /^(?:oz|ounces?|gal(?:lons?)?|in|inch|inches|mm|lbs?)$/.test(bare[i + 1] ?? "")));
  const pans = /\bpans?\b/i.test(text);
  /** "Half pan foil full pan deep full cover": how much of a pan it is, which is a size here. */
  const cutOf = (i: number) => pans && /^(?:half|full|third|quarter|sixth|ninth|1\/[2-9]|2\/3)$/.test(bare[i] ?? "");
  /** A size with a thing of its own after it starts a new line: "2 oz portion cups 32 oz foam cups". One with nothing after it is still about what's before. */
  const starts = words.map((_, at) => {
    let before = at - 1;
    while (before > 0 && !heads[before]!.ends && DESCRIBING.has(heads[before]!.one) && !cutOf(before)) before -= 1;
    if (at === 0 || !heads[before]!.ends || !(sized(at) || cutOf(at))) return false;
    let to = at + 1;
    while (to < words.length && !heads[to]!.ends && !sized(to) && !cutOf(to)) to += 1;
    if (cutOf(at)) return /^(?:pan|cover|lid)$/.test(heads[to]?.one ?? "");
    if (heads[to]?.lid) return false;
    const unit = /[a-z]+$/.exec(read(piece(at, at + 2)).sizes[0] ?? "")?.[0];
    /** "32 oz foam cups": cups come by the ounce, whether or not there's a foam one that size. */
    const comes = unit !== undefined && heads[to]?.kind && bare.slice(at, to).every((word, i) => sized(at + i) || /^(?:oz|ounces?|gal(?:lons?)?|in|inch|inches|mm|lbs?)$/.test(word) || VOCABULARY.has(heads[at + i]!.one) || DESCRIBING.has(heads[at + i]!.one)) && ENTRIES.some((entry) => entry.faces.some((face) => face.words.has(heads[to]!.one) && [...face.sizes].some((size) => size.endsWith(unit))));
    return comes || (Boolean(heads[to]?.ends) && reads(piece(at, to + 1)).fits) || (boxed(at) && reads(piece(at, at + 2)).fits);
  });
  // "Glass pitcher" is a pitcher.
  const glued = (at: number) => (bare[at - 1] === "glass" && heads[at]!.kind) || (bare[at - 1] === "hotel" && /^pans?$/.test(bare[at]!)) || (/^lunch(?:es)?$/.test(bare[at]!) && /^plates?$/.test(bare[at - 1]!)) || (/^(?:box|boxes|containers?|clamshells?|trays?)$/.test(bare[at]!) && /^lunch(?:es)?$/.test(bare[at - 1]!)) || GLUE.test(bare[at - 1] || words[at - 1]!.word) || GLUE.test(bare[at] || words[at]!.word) || GOES_WITH.test(bare[at]!);
  /** A plural or a code ends a thing for sure. Anywhere else, both sides have to be on the list. */
  const ends = (at: number) => heads[at - 1]!.code || (heads[at - 1]!.kind && (heads[at - 1]!.many || /^\d/.test(bare[at]!)));
  /** "Lids for 16 oz" and "large black" wait for the name they belong to. */
  const open = (from: number, to: number) => {
    if (!heads[to - 1]!.amount && !/\d/.test(bare[to - 1]!) && !DESCRIBING.has(heads[to - 1]!.one) && !/^(?:oz|in|inch|gal|mm|size|c|comps?|compts?|compartments?)$/.test(bare[to - 1]!)) return false;
    if (heads[to - 1]!.ends) return false;
    // "9x9 bagasse" is whole as it stands.
    if (bare.slice(from, to).some((_, i) => boxed(from + i)) && bare.slice(from, to).some((word) => /^(?:bagasse|foam|styrofoam)$/.test(word)) && reads(piece(from, to)).fits && !(to < words.length && !boxed(to) && !(to + 1 < words.length && glued(to + 1)) && reads(piece(from, to + 1)).fits)) return false;
    let last = to - 1;
    while (last >= from && !heads[last]!.ends) last -= 1;
    return last < from || bare.slice(last + 1, to).some((word) => GLUE.test(word));
  };
  /** "Cups 2 oz with lids": a size and a lid are still about the cups. */
  const trails = (from: number, to: number) => from > 0 && !starts[from] && heads.slice(from, to).some((one) => one.lid) && !heads.slice(from, to).some((one) => one.code || (one.kind && !one.lid));
  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }];
  for (let to = 1; to <= words.length; to += 1) {
    let now = { cost: Infinity, from: 0 };
    for (let from = Math.max(0, to - 9); from < to; from += 1) {
      if ((from > 0 && glued(from)) || !best[from] || best[from]!.cost === Infinity) continue;
      if ((to < words.length && open(from, to)) || trails(from, to)) continue;
      if (starts.some((start, at) => start && from < at && at < to)) continue;
      // "2 oz portion" names no thing yet.
      const whole = heads.slice(from, to).some((one, i) => one.ends || one.amount || boxed(from + i));
      const cost = best[from]!.cost + reads(piece(from, to)).cost + 0.25 + (whole ? 0 : 1);
      if (cost < now.cost) now = { cost, from };
    }
    best.push(now);
  }
  if (best.at(-1)!.cost >= reads(text).cost + 0.25 && !starts.some(Boolean)) return [cut];
  const at: number[] = [];
  for (let to = words.length; to > 0; to = best[to]!.from) at.unshift(best[to]!.from);
  const pieces = at.map((from, i) => ({ from, to: at[i + 1] ?? words.length }));
  if (pieces.length < 2 || (!at.slice(1).some((from) => starts[from] || ends(from)) && !pieces.every(({ from, to }, i) => reads(piece(from, to)).fits && (i === pieces.length - 1 || to - from > 1 || !SOFT.test(heads[to - 1]!.one) || !reads(piece(from, pieces[i + 1]!.to)).fits)))) return [cut];
  return pieces.map(({ from, to }, i) => ({ from: cut.from + words[from]!.at, to: cut.from + words[to - 1]!.end, text: piece(from, to), counted: i === 0 ? cut.counted : false }));
}

/** "The 9 inch ones", "medium size", "the big roll": more about what's already named. */
const ONES = /^(?:in )?(?:the |a )?(.+?) (?:ones?|sized?)$|^the ((?:big|small|large|long|wide|tall|good|other|regular) (?:roll|pack|box|bag|kind))$|^the (.+) (?:kind|type)$/i;
/** What they're doing, before what they need: "opening a coffee cart next month". */
const STARTING = /^(?:(?:we|i)(?:['’]re|['’]?m| are| am)? )?(?:opening|starting|running|catering|hosting|planning|moving|throwing|having)\b/i;

/** What a search asks for, thing by thing. A word on its own ("large", "lids") belongs to the thing beside it. */
/** Nothing here takes a lid. */
const NO_LID = /^(?:napkin|tissue|glove|straw|stirrer|fork|spoon|knife|spork|cutlery|utensil|tong|plate|bag|liner|trashbag|towel|skewer|toothpick|pick|chopstick|film|foil|wrap|apron|hairnet|scrubber|sponge|mop|broom|silverware|flatware|bib|doily|scoop|ladle|whisk|spatula|disher)$/;
/** What a lid goes on. "Mop heads, dome lids" is two things, and so is "hotel pans, dome lids". */
const TAKES_LID = /^(?:cup|bowl|container|tub|pan|tumbler|clamshell|box|deli|mug|glass|jar|portion|coffee|soup|drink|togo|foam|styrofoam|paper|plastic|clear|bagasse|kraft|foil|aluminum|hot|cold|squat|tall|gourmet|food|one|ones)$/;
const standsApart = (words: string[], text: string) => NO_LID.test(words.at(-1) ?? "") || (words.length > 0 && words.every((word) => VOCABULARY.has(word)) && !words.some((word) => TAKES_LID.test(word))) || (words.includes("pan") && /\b(?:dome|flat|sipper|straw)\b/i.test(text));
const LIDDED = /\s+with\s+[^,;]*\b(?:lids?|covers?|tops?)\b/i;
function thingsIn(raw: string): Thing[] {
  const cuts = cutsOf(raw, KNOWN).flatMap((cut, i, all): Cut[] => {
    // "2 oz portion cups and lids C-KC16 forks": the lids are for the cups before them.
    const lids = i > 0 && /^(?:lids?|covers?|tops?)\s+(?=\S)/i.exec(cut.text)?.[0];
    const rest = lids ? cut.text.slice(lids.length) : "";
    if (!lids || GLUE.test(rest.split(/\s/)[0]!) || !/\b(?:cups?|bowls?|containers?|tubs?|pans?)\s*$/i.test(all[i - 1]!.text) || !/^\s*(?:and|&|\+)\s*$/i.test(raw.slice(all[i - 1]!.to, cut.from)) || !(rest.split(/\s+/).some((word) => KIND.test(single(word.toLowerCase())) || wholeCode(word)) || (/^[a-z]/i.test(rest) && reads(rest).fits))) return [cut];
    return [{ ...cut, to: cut.from + lids.trimEnd().length, text: lids.trimEnd() }, { ...cut, from: cut.from + lids.length, text: rest, counted: false }];
  }).flatMap(runsApart);
  const out: Thing[] = [];
  let waiting: { from: number; to: number; text: string; counted: boolean }[] = [];
  const kinds = cuts.map((cut): { cut: Cut; text: string; kind: string; every?: boolean } => {
    const text = stripAmounts(cut.text, KNOWN).replace(/\s+x$/i, "");
    const sort = ONES.exec(text);
    const only = sort?.slice(1).find(Boolean);
    if (only && cuts.length > 1) {
      const about = read(only);
      if (about.sizes.length || /^(?:small|medium|large|xl)$/i.test(only) || (about.words.length && about.words.every((word) => tells(word)))) return { cut, text: only, kind: "refine" };
      // "Napkins, the fluffy dinner kind": still about the napkins, so it's shown as theirs and not looked up alone.
      if (sort?.[3] && !about.sizes.length && !about.codes.length && !about.words.some((word) => KIND.test(word)) && only.toLowerCase().split(/[^a-z]+/).some((word) => word && !isOurs(word))) return { cut, text, kind: "aside" };
      if (/^(?:big|small|large|good|long|wide|tall|other|regular)(?: \w+)?$/i.test(only)) return { cut, text, kind: "aside" };
    }
    if (cuts.length > 1 && STARTING.test(text) && !read(text).words.some((word) => KIND.test(word) || LID_WORD.test(word))) return { cut, text, kind: "aside" };
    if (CHAT.test(text) || /^\W*(?:thanks|thank you|cheers|regards|sincerely)\b/i.test(text)) return { cut, text, kind: "empty" };
    // "8, 12 and 16 oz".
    if (/^\d{1,2}(?:\.\d+)?$/.test(text)) return { cut, text, kind: "attr" };
    // "Gloves L and M".
    if (/^(?:size )?(?:x{0,2}[sl]|m|sml?|med|lge?|lrg)$/i.test(text)) return { cut, text: text.replace(/^size /i, ""), kind: "attr" };
    const ask = read(text.replace(LEAD, ""));
    const words = ask.words;
    const empty = !words.length && !ask.sizes.length && !ask.numbers.length && !ask.codes.length && !ask.mistyped.length && !ask.not.length && !ask.withLid;
    const lead = LIDS_FOR.exec(text)?.[0] ?? "";
    const after = lead && read(text.slice(lead.length));
    if (after && !after.sizes.length && !after.numbers.length && !after.codes.length && !after.words.some((word) => KIND.test(word)) && read(lead).words.every((word) => LID_WORD.test(word) || LID_SHAPE.test(word) || /^(?:clear|plastic|black|white)$/.test(word))) return { cut, text: lead.trim(), kind: "lids", every: /\b(?:both|all|each|them|these|those|every)\b/i.test(text) };
    const lids = !ask.sizes.length && !ask.numbers.length && !ask.codes.length && !ask.mistyped.length && words.some((word) => LID_WORD.test(word)) && words.every((word) => LID_WORD.test(word) || LID_SHAPE.test(word) || /^(?:clear|plastic|black|white)$/.test(word));
    // "9x9 bagasse" is a box, whatever comes after it.
    const boxed = ask.sizes.some((size) => size.includes("x")) && words.some((word) => /^(?:bagasse|foam|styrofoam)$/.test(word)) && reads(text).fits;
    const attr = !boxed && !ask.codes.length && !ask.mistyped.length && !lids && !empty && words.every((word) => DESCRIBING.has(word) || LID_SHAPE.test(word)) && !words.some((word) => KIND.test(word));
    return { cut, text, kind: empty ? (SERVICE.some(([test]) => test.test(text)) ? "thing" : "empty") : lids ? "lids" : attr ? "attr" : "thing" };
  });
  /** Whether a size or a color is part of the thing beside it. "9x9 foam 3 comp, trash bags" is two things. */
  const belongs = (at: number) => {
    const { cut, text } = kinds[at]!;
    const after = kinds.slice(at + 1).find((one) => one.kind === "thing");
    const plain = !/\s/.test(text.trim()) && !/\d/.test(text);
    const kin = (name?: string) => name !== undefined && (plain || alike(text, name));
    if (cut.counted) return kin(after?.text) && !kinds[at + 1]!.cut.counted && /^(?:attr|thing)$/.test(kinds[at + 1]!.kind);
    return after ? kin(after.text) : out.length === 0 || !/\s/.test(text.replace(UNITS, "$1$2").trim()) || kin(out.at(-1)!.texts[0]);
  };
  /** The last word of what's before is another of the same kind: "gloves L", "cups 12 oz". */
  const ends = (name: string, text: string) => {
    const last = name.replace(UNITS, "$1$2").trim().split(/\s+/).at(-1)!;
    return /\s/.test(name.trim()) && ["size", "letter", "color"].includes(classOf(last)) && !/\s/.test(text.replace(UNITS, "$1$2").trim()) && classOf(text.replace(UNITS, "$1$2").trim()) === classOf(last) && !(classOf(last) === "size" && last.includes("x") !== text.includes("x"));
  };
  for (const [at, { cut, text, kind, every }] of kinds.entries()) {
    const last = out.at(-1);
    if (kind === "empty") continue;
    if (kind === "aside") {
      out.push({ from: cut.from, to: cut.to, counted: false, texts: [text], aside: true });
      continue;
    }
    if (kind === "refine" && (!last || last.aside || waiting.length)) {
      waiting.push({ from: cut.from, to: cut.to, text, counted: cut.counted });
      continue;
    }
    if (kind === "refine") {
      last!.to = cut.to;
      last!.texts = last!.texts.map((name) => `${name} ${text}`);
      continue;
    }
    if (kind === "lids" && last && !waiting.length && /^(?:lids?|covers?)$/i.test(text.trim()) && cut.counted && /\bpans?\b/i.test(last.texts.at(-1)!)) {
      // "Aluminum pans x 2 cases, covers x 2 cases" is two things. A cup's lids stay with the cup.
      out.push({ from: cut.from, to: cut.to, counted: true, texts: [`${/\b(?:full|half|third|quarter)\b/i.exec(last.texts.at(-1)!)?.[0] ?? ""} pan cover`.trim()] });
      continue;
    }
    const under = last && !waiting.length ? read(last.texts.at(-1)!) : undefined;
    if (kind === "lids" && last && under && ((!under.codes.length && standsApart(under.words, text)) || (/^[a-z]+$/i.test(last.texts.at(-1)!.trim()) && !under.codes.length && !under.words.some((word) => KIND.test(word)) && out.some((each) => /\bcups?\b/i.test(each.texts.at(-1)!))))) {
      // "Napkins, lids" is two things. "16 oz cups, napkins, dome lids" asks for the cups' lids.
      const cup = [...out].reverse().find((each) => /\b(?:cups?|bowls?|containers?|tubs?)\b/i.test(each.texts.at(-1)!));
      out.push({ from: cut.from, to: cut.to, counted: cut.counted, texts: [cup ? `${cup.texts.at(-1)!.replace(LIDDED, "")} ${text}` : text] });
      continue;
    }
    if (kind === "lids" && last && !waiting.length) {
      last.to = cut.to;
      // "Lids for both" is a lid for each cup named before it.
      for (const one of every ? out.filter((each) => each === last || (each.texts.some((name) => /\b(?:cups?|bowls?|containers?|tubs?|pans?)\b/i.test(name)) && !each.texts.some((name) => /\b(?:lids?|covers?|tops?)\b/i.test(name)))) : [last]) one.texts = one.texts.map((name) => `${name} with ${text}`);
    } else if (kind === "attr" && last && !waiting.length && !cut.counted && ends(last.texts.at(-1)!, text)) {
      // "Gloves L and M, hairnets": the second size is still about the gloves.
      last.to = cut.to;
      last.texts.push(lend(text, last.texts.at(-1)!));
    } else if (kind === "attr" && belongs(at)) {
      // "3 cases 12 and 16 oz clear cups" is one count for both sizes.
      waiting.push({ from: cut.from, to: cut.to, text, counted: cut.counted });
    } else if (kind === "attr") {
      // "2 cases 8 oz, 3 cases 12 oz paper cups": the name comes from the next thing, or the last.
      const name = cut.counted && [kinds.slice(at + 1).find((one) => one.kind === "thing")?.text, last?.texts[0]].find((one) => one && shares(text, one));
      out.push({ from: cut.from, to: cut.to, counted: cut.counted, texts: [name ? lend(text, name) : text] });
    } else {
      // "8 oz, 12 oz cups" is two sizes. "Black, 33 gallon bags" is one bag that's black.
      // "Mop head and handle" is a mop handle.
      const tool = /^handles?$/i.test(text.trim()) && /\b(?:mop|broom)\b/i.exec(last?.texts[0] ?? "")?.[0];
      if (tool) {
        out.push({ from: cut.from, to: cut.to, counted: cut.counted, texts: [`${tool} handle`] });
        continue;
      }
      const others = waiting.filter((one) => alike(one.text, text));
      const extra = waiting.filter((one) => !others.includes(one));
      out.push({ from: waiting[0]?.from ?? cut.from, to: cut.to, counted: cut.counted || waiting.some((one) => one.counted), texts: [...others.map((one) => lend(one.text, text)), ...listed(text)].map((one) => [...extra.map((each) => each.text), one].join(" ")) });
      waiting = [];
    }
  }
  const last = out.at(-1);
  if (waiting.length && last) {
    // "Gloves, medium and large".
    last.to = waiting.at(-1)!.to;
    last.texts = waiting.length > 1 ? waiting.map((one) => lend(one.text, last.texts[0]!)) : alike(waiting[0]!.text, last.texts[0]!) ? [...last.texts, lend(waiting[0]!.text, last.texts[0]!)] : last.texts.map((one) => `${one} ${waiting[0]!.text}`);
  } else if (waiting.length > 1 && waiting.every((one) => alike(one.text, waiting[0]!.text))) {
    // "Bagasse 9x9 and 6x6".
    out.push({ from: waiting[0]!.from, to: waiting.at(-1)!.to, counted: waiting.some((one) => one.counted), texts: waiting.map((one, i) => (i ? lend(one.text, waiting[0]!.text) : one.text)) });
  } else if (waiting.length) out.push({ from: waiting[0]!.from, to: waiting.at(-1)!.to, counted: false, texts: [raw.slice(waiting[0]!.from, waiting.at(-1)!.to)] });
  return out;
}

/** The sizes in one name, when there are several of the same unit: "clear cups 12oz 16oz 20oz". */
function sizesApart(text: string): string[] {
  // "Squeeze bottles mustard ketchup" is one of each.
  const sauces = /\bketchup\b/i.test(tidy(text)) && /\bmustard\b/i.test(text);
  if (sauces) return ["ketchup", "mustard"].map((other) => tidy(text).replace(new RegExp(`\\b${other}\\b`, "i"), " ").replace(/\s+/g, " ").trim());
  const joined = text.replace(UNITS, "$1$2");
  const words = joined.split(/\s+/);
  const sizes = words.filter((word) => /^\d+(?:\.\d+)?(?:oz|ounces?|gal(?:lons?)?|mm|inch(?:es)?|in|lbs?|"|″)$/i.test(word));
  if (sizes.length < 2 || new Set(sizes.map((size) => size.replace(/[\d.]/g, "").toLowerCase())).size > 1) return [text];
  return sizes.map((size) => words.filter((word) => word === size || !sizes.includes(word)).join(" "));
}
const whole = (answer: Answer) => (answer.found.length > 0 || answer.chart !== undefined) && !answer.left;
export const some = (answer: Answer) => answer.found.length > 0 || answer.near.length > 0 || answer.chart !== undefined || answer.parts !== undefined;
/** Several ways to look for one thing, brought together. */
function together(texts: string[], group: string, typed: string): Answer {
  const joined = texts.length > 1 ? oneThing(typed, group) : undefined;
  if (joined?.chart) return joined;
  const first = texts.map((text) => oneThing(text, group));
  const each = first.length === 1 && !whole(first[0]!) && !first[0]!.chart ? sizesApart(texts[0]!).map((text) => oneThing(text, group)) : first;
  if (each.length < 2 || !each.some((one) => one.found.length)) return first.find(some) ?? first[0]!;
  const every = [...new Set(each.flatMap((one) => one.found))];
  // Cups before tumblers when the first thing found is a cup.
  const found = [...every.filter((one) => one.group === every[0]!.group), ...every.filter((one) => one.group !== every[0]!.group)];
  const near = [...new Set(each.filter((one) => !one.found.length).flatMap((one) => one.near.slice(0, 3)))].filter((one) => !found.includes(one));
  return { ...each[0]!, core: typed, asked: each.map((one) => one.core), found, near, nearTitle: near.length ? CLOSE : undefined, more: [], head: undefined, say: undefined, left: each.some((one) => !whole(one)) };
}
interface Out {
  from: number;
  to: number;
  words: string[];
  /** "No dome lids": a lid's shape, said of every lid here. */
  shape?: boolean;
  /** "Straws, no paper straws": the thing named again, so it says nothing about the cups beside it. */
  of?: string;
}
const KINDS = [["box", "clamshell", "container", "togo"], ["glass", "glassware"], ["silverware", "flatware", "cutlery", "utensil"], ["bag", "sack", "liner", "trashbag"], ["scoop", "scooper", "disher"], ["spatula", "turner"], ["lid", "cover", "top"]];
/** One kind of thing under two names. */
const sameKind = (a: string, b: string) => a === b || KINDS.some((names) => names.includes(a) && names.includes(b));
/** Other words that are a letter or two from a material, a color or a maker here. */
const OWN_WORD = /^(?:ambler|bambino|blown|brow|brownie|brewer|camber|clean|clearly|cleat|clover|coder|comer|corner|cove|covert|cower|foam?er|gloss|glossy|gravy|greed|greet|laid|later|latter|lied|neutral|nitrate|nitrite|pacer|pager|paler|pamper|paver|payer|piper|ploy|redo|reed|rend|robber|robbery|shipper|skipper|slipper|sliver|snipper|solver|spanless|steed|steep|steeple|steer|stem|stern|steak|tang|tank|taper|whistle|whiten|wooded|woody|woolen)$/;
/** What a kind is made to have or go without, that a listing may say nothing about: "no stem", "without handles". */
const FEATURE = /^(?:stem|handle|spout|pocket|logo|print|printing|design|pattern|seam|string|drawstring|tie|strap|elastic|cuff|vent|hinge|grip|base|foot|feet|scent|fragrance|dye|coating|lining|flap|window|slot|zipper|texture|ridge|label|chlorine|bleach|fluoride|pfas|pfoa|bpa|phthalate|wax|gluten|glue|lint|writing|picture|logos|perforation|embossing)$/;
/** Said as it is, with no "s" at the end. */
const MASS = /^(?:printing|elastic|chlorine|bleach|fluoride|pfas|pfoa|bpa|wax|gluten|glue|lint|writing|embossing|feet|texture|fragrance)$/;
/**
 * A word they ruled out. A slip in a material, a color, a maker or a kind of thing is put right. Nothing else is:
 * "no stem" isn't "no steam", and a refusal read as another word lists what they ruled out.
 */
function refusable(typed: string): string {
  const word = single(tidy(typed).toLowerCase());
  // However it's spelled, nothing else starts this way.
  if (/^st[iy]ro?f/.test(word)) return "styrofoam";
  if (/^(?:bio|biodegradeable|biodegradeables)$/.test(word)) return "biodegradable";
  if (VOCABULARY.has(word) || FEATURE.test(word) || OWN_WORD.test(word)) return word;
  const meant = respell(word);
  return meant && !guessed(word) && !ORIGIN.test(meant) && (MATERIAL.test(meant) || COLOR.test(meant) || BRAND.test(meant) || ECO.test(meant) || KIND.test(meant) || LID_WORD.test(meant) || /^(?:dome|sipper|flat)$/.test(meant)) ? meant : word;
}
/** Makers this list doesn't have. "No Dixie" leaves everything, and the page says there's none. */
const ELSEWHERE = "dixie|solo|hefty|reynolds|glad|ziploc|rubbermaid|kirkland|chinet|bounty|charmin|scott|kleenex|tork|georgia[- ]pacific|kimberly[- ]clark|pactiv|genpak|sysco|winco|vollrath|oneida|anchor hocking|corelle|corningware|pyrex|saran|clorox|lysol|tupperware|starbucks|great value|member'?s mark|vanity fair|sterno|carlisle|update international|thunder group";
/** Makers of a few codes here whose names are two words, or start with a number. */
const MAKERS: [RegExp, string, string][] = [[/^el ?dorado$/, "dorado", "El Dorado"], [/^spring ?grove$/, "grove", "Spring Grove"], [/^3 ?m$/, "threem", "3M"], [/^scotch[- ]?brite$/, "scotch", "Scotch-Brite"]];
const NOT_MADE_BY = /\b(?:(?:and|but) )?(?:no|not|without|w\/o|except(?: for)?|excluding|skip|avoid|minus|other than|anything but)[- ]+(?:(?:the|any|from|by|made by) )*(el ?dorado|spring ?grove|3 ?m|scotch[- ]?brite)\b(?:,? (?:or|nor|and) (?:(?:no|not) )?(el ?dorado|spring ?grove|3 ?m|scotch[- ]?brite|karat|cambro|libbey|dart|convermex|prestige)\b)?(?: (?:brand|ones?|stuff|products?|please))*/gi;
const NOT_FROM = new RegExp(`(?:\\b(?:and|but) )?\\b(?:no|non|not|without|w\\/o|except(?: for)?|excluding|skip|avoid|minus|other than|anything but|instead of)[- ]+(?:(?:the|any|from|by|made by) )*((?:${ELSEWHERE})(?:\\s*(?:,|or|nor|and|&)\\s*(?:${ELSEWHERE}))*)\\b(?: (?:brand|ones?|stuff|products?|please))*`, "gi");
const HOLE = /^(?:holes?|slots?)$/i;
/**
 * "No holes or domes", "no domes, holes": one "no" over a list with a hole in it. "No hole" is a kind of lid here, so it
 * stays in the text, and everything else in the list is ruled out like any other word.
 */
function holeLists(text: string): { from: number; to: number; words: string[]; at: [number, number][] }[] {
  const out: { from: number; to: number; words: string[]; at: [number, number][] }[] = [];
  for (const hit of text.matchAll(/\b(?:no|non|not|without|w\/o|minus|except|sans|skip|omit|avoid)\b[ -]+/gi)) {
    let end = hit.index + hit[0].length;
    const names: { word: string; from: number; to: number; joined: string }[] = [];
    let joined = "";
    for (;;) {
      const one = /^((?:(?:a|the|any|with|straw)[ -]+)*)([a-z]+)/i.exec(text.slice(end));
      if (!one) break;
      const word = single(one[2]!.toLowerCase());
      // "No flat lids or holes".
      const lid = /^\s+(?:lids?|covers?|tops?)(?=\s*(?:\/|,?\s*(?:or|nor)\b))/i.exec(text.slice(end + one[0].length))?.[0].length ?? 0;
      const known = HOLE.test(word) || /^(?:domed?|flat|sipper|strawles)$/.test(word) || COLOR.test(word) || MATERIAL.test(word);
      const next = /^\s+([a-z]+)/i.exec(text.slice(end + one[0].length))?.[1]?.toLowerCase() ?? "";
      const loose = !lid && !/^(?:or|nor|\/)/.test(joined);
      // "No holes, black lids": the black lids are what they want.
      if (!known || (names.length > 0 && loose && LID_WORD.test(single(next)))) break;
      // After a comma alone, only another plain "domes" or "holes" is one more "no". "No holes, flat" could be either.
      if (joined === "," && !/s$/i.test(one[2]!) && !/^\s*,?\s*(?:or|nor)\b/i.test(text.slice(end + one[0].length))) break;
      names.push({ word, from: end, to: end + one[0].length + lid, joined });
      end += one[0].length + lid;
      const join = /^\s*(?:(,)\s*(?:(or|nor|and)\b)?|(\/|&|\+)|\b(or|nor|and|n)\b)\s*(?:(?:no|any|the)\b\s*)?/i.exec(text.slice(end));
      if (!join || !/^[a-z]/i.test(text.slice(end + join[0].length))) break;
      joined = (join[2] ?? join[3] ?? join[4] ?? join[1])!.toLowerCase();
      end += join[0].length;
    }
    const hole = names.find((one) => HOLE.test(one.word));
    const others = names.filter((one) => !HOLE.test(one.word));
    if (!hole || !others.length) continue;
    const last = names.at(-1)!;
    const first = hit.index + hit[0].length;
    out.push({ from: hit.index, to: last.to, words: others.map((one) => (one.word === "domed" ? "dome" : one.word)), at: [[first, hole.from], [hole.to, last.to]] });
  }
  return out;
}
interface Ruled {
  text: string;
  outs: Out[];
  /** Makers ruled out that the list doesn't have, as they typed them. */
  elsewhere: string[];
  /** They ruled out something that isn't on the list, so we can't tell what to leave out. */
  unsure: boolean;
}
const NAME = "(?:the |any |a )?([a-z][\\w'-]*(?: (?!and\\b|or\\b|for\\b|with\\b|please\\b|but\\b|by\\b)[a-z][\\w'-]*){0,2}(?: or [a-z][\\w'-]*)*)";
const LEAVE = [
  new RegExp(`\\b(?:(?:but |with )?nothing(?: (?:with|containing|that has|made (?:of|from|with)))?|omit(?:ting)?|avoid(?:ing)?|skip(?:ping)?|exclud(?:e|ing)|leave out|leaving out|keep out|(?:do not|don't|dont) (?:want|need|send|include|like|use)(?: any)?|stay away from|anything without|allergic to) ${NAME}`, "gi"),
  new RegExp(`\\b(?:keep|leave|take|leaving|keeping) ${NAME} out\\b`, "gi"),
  // "No foam" on a line of its own is about the whole order.
  new RegExp(`(?<=^|[,;.\\n&+(]|\\band\\b)\\s*(?:please )?(?:no|not|without|except) ${NAME}(?=\\s*(?:please\\b\\s*)?(?:$|[,;.\\n!)]))`, "gi"),
  // Anywhere else, the one word after it: "cups without foam for me", "anything apart from latex".
  /(?:\b(?:that|which) )?(?:\b(?:but|are|is) (?:please )?)?\b(?:not|aren'?t|isn'?t|without|with out|wihout|witout|withot|whithout|withuot|wihtout|withou|withouth|wthout|w\/(?:o|out)|sin|zero|lacking|in place of|except(?: for)?|excepting|exept|excpet|no|minus|sans|other than|other then|apart from|aside from|besides|instead of|rather than|anything but|everything but|all but) (?:(?:for|the|a|an|any|your|made|of|from|with|out of|in|containing) )*(?!(?:straw |straw-)?(?:holes?|slots?)\b|powder)([a-z][\w'-]{2,}(?: or [a-z][\w'-]*)*)/gi,
  // "Lids not needed", "foam is a no-go".
  /\b([a-z][\w'-]{2,})(?: is| are)? (?:not (?:needed|necessary|required|wanted|ok|okay|allowed|accepted|permitted|welcome)|a no[- ]go|off the table|banned)\b/gi,
];
/** More of the same after the first: "no foam, plastic or paper", "without latex and vinyl for us". */
const MORE = [/^(?:\s+(?:for (?:me|us)|please))?\s*(?:,\s*)?(?:or|nor)\s+(?:the |any |a |no )?([a-z][\w'-]*)/i, /^\s*\/\s*([a-z][\w'-]*)/i, /^\s*,\s*([a-z][\w'-]*)(?=(?:\s*,\s*[a-z][\w'-]*)*\s*,?\s*(?:or|nor)\s)/i];
const AND_MORE = /^\s*(?:and|&|n|'n'?)\s+(?:the |any )?([a-z][\w'-]*)(?=\s*(?:$|[,;.!)\n]|(?:for|please|at all|thanks)\b))/i;
/** "No foam and plastic cups", with nothing named before it. */
const AND_BOTH = /^\s*(?:and|&|n|'n'?)\s+([a-z][\w'-]*)/i;
/** "No" that rules out nothing here: the item's own name, how it should behave, what a store has. */
const RULES_OUT_NOTHING = [
  /\b(?:no|non|not|without)[- ]+(?:a |the |any |with )*(?:straw[- ])?(?:holes?|slots?|powder(?:ed)?|slip|skid)\b/gi,
  /\bpowder[- ]free\b/gi,
  /\b(?:do not|does not|will not|can not|cannot|don'?t|doesn'?t|won'?t|can'?t|not) (?:leak|spill|melt|break|tear|crack|bend|tip|drip|stick|rip|slip|fit|match|care(?! (?:for|about) (?!which|what|whether|how|the (?:size|brand|colou?r|kind)))|matter|decide|work (?:with|on)|go (?:with|on))\w*/gi,
  /\b(?:if )?(?:you|u|they)(?: guys)? (?:do not|don'?t) (?:have(?! to\b)|carry|stock|sell)\b/gi,
  /\b(?:not|no) (?:just|the same|too|as|bigger|larger|smaller|taller|wider|deeper|(?:over|under)(?= \d)|listed)\b/gi,
  /\bnever (?:used|ordered|bought|tried)\b(?=.{0,40}\bbefore\b| (?:from|here|with) )/gi,
  /\b(?:do not|don'?t) forget\b/gi,
  /\b(?:delivery|shipping)(?: is)? free\b|\b(?:is|are) (?:the |your )?(?:delivery|shipping|pickup) free\b/gi,
];
/** Codes ruled out: "cups, not C-KC16 or C-KC20". "No. 5112" is a number, not a refusal. */
const NOT_CODE = /(?<!^\s*)(?<!\bitem )\b(?:not|no|without|except|minus|other than|instead of|anything but)\s+(?:the\s+|any\s+)?([a-z\d][\w()-]*\d[\w()-]*)((?:\s*(?:,\s*)?\b(?:or|nor)\s+[a-z\d][\w()-]*)*)(?!\s*(?:oz|ounce|mm|in\b|inch|gal|"))/gi;
/** "U2005W" is how U2005W_UPC gets typed. */
const startsCode = (word: string) => /^[a-z]*\d{3,}[a-z]*$/i.test(word) && flat(word).length > 4 && ENTRIES.some((entry) => entry.codes.some((code) => code.startsWith(flat(word)) && !/^\d/.test(code.slice(flat(word).length))));
const wholeCode = (word: string) => flat(word).length > 3 && KNOWN.code(word);
/** Other ways to say no that the shared check doesn't have. */
const MORE_NO = /\b(?:in|into|to) the (?:trash|garbage|dumpster)\b(?! (?:cans?|bags?|bins?|liners?))|\blet (?:the|my|our|those|them) [^,;.\n]{2,30} ride\b|\b(?:is|are) on (?:their|its) own\b|\bswimming in\b|\b(?:is|are|been|got) (?:all )?(?:handled|covered|sorted|taken care of)\b|\b(?:hah|pff+t?|pfft|meh|psh+)\b|\b(?:is|are) all good\b(?=\s*[,;.]+\s*(?:just|only|but|we|i|need|send|get)\b)|\bhold (?:the|any)\b(?! (?:order|delivery))|\b(?:itch\w*|rash\w*|hives|react\w*|sensitiv\w*|away from|(?:switch|chang|mov|swap|go|going|convert|transition)\w* (?:[^\n;.]{0,60} )?from(?! (?:you|u|yall|evertrade|them)\b)|tired of|done with|get rid of|anti|ban|bans|quit|quitting|stopped|phas\w* out|against|lose the|scrap the|drop the|noo+|bad|worse|useless|awful|illegal|outlawed|complain\w*|forget|steer clear|hold off|hard pass|pass on|out of the question|aside|problems?|issues?|trouble|needs? to go|other \w+ than|any kind bar)\b|\boff (?:of )?(?:foam|styrofoam|plastic|latex|paper)\b|\b(?:all|any|every)(?: the| of the| your)? [a-z]+ but\b/i;
/** "Foamless", "non-latex", "nofoam". Not "stainless" or "strawless". */
const LESS = /\b(?:no(?:n[- ]?)?([a-z]{3,})|([a-z]{3,})[- ]?less)\b/gi;
/** "Gloves -latex", the way a search engine takes it. A dash that starts a line is only a list. */
const MINUS = /[^\s] +[-!]([a-z]{3,})|\bbut (?:the |a )?([a-z]{3,})(?=\s*(?:$|[,;.!)\n]|(?:for|please|ones?)\b))/gi;
/** Said with a material they do want: "gloves, latex if you have it", "cups, plastic is fine". */
const SAID_OK = /^(?:only|just|fine|ok|okay|good|preferred|prefer|preferably|please|pls|thank|thanks|if|possible|instead|then|both|either|too|also|would|will|be|must|should|need|like|can|could|case|cs|dozen|dz|ideally|maybe|oz|ounce|inch|gal|gallon|mm|kind|ones?|mostly|all|exam|comp|sleeve|pack|per|grade|safe|hi|hello)$/;
/** "Clear cups -C-KC16", "clear cups (- C-KC16)": a code taken out. "Forks - C-KC16" is two things. */
const MINUS_CODE = /(?<=[^\s][ \t,]+|[^\s],)[-\u2212](?=\S*\d)([\w-]+)|(?<=[^\s][ \t]*)[([][ \t]*[-\u2212][ \t]*(?=\S*\d)([\w-]+)/g;
/** A material, a color, a maker or a lid's shape: what someone would rule out. */
const aboutWhat = (word: string) => [word, single(word)].some((one) => DESCRIBING.has(one.toLowerCase()) || BRAND.test(one.toLowerCase()) || /^(?:dome|sipper)$/i.test(one));
/** A "no" in what's left that nothing above could read. */
function stillNo(text: string): boolean {
  // A dash that starts a line is only a list: "-forks 2 cs".
  let left = text.replace(/^[ \t]*[-*•–]+[ \t]*/gm, "");
  for (const pattern of [RANGE_SAID, ...RULES_OUT_NOTHING]) left = left.replace(pattern, " ");
  if ([...left.matchAll(MINUS_CODE)].some((hit) => wholeCode(hit[1] ?? hit[2]!))) return true;
  if (MORE_NO.test(left) || [...left.matchAll(MINUS)].some((hit) => aboutWhat(hit[1] ?? hit[2]!)) || [...left.matchAll(LESS)].some((hit) => !/^(?:straw|stem|stick)$/i.test(hit[1] ?? hit[2]!) && !VOCABULARY.has(single(hit[0].toLowerCase())) && VOCABULARY.has(single((hit[1] ?? hit[2]!).toLowerCase())))) return true;
  // "Styrofoam is illegal now": a line about a material that names nothing to buy. It could be for or against.
  const lines = left.split(/[\n,;:&+]|\. | - |\b(?:but|so|because|cause|since)\b/i).map((line) => line.toLowerCase().split(/\s+/).flatMap((word) => (wholeCode(word) ? [word] : word.split(/[^a-z0-9']+/).filter(Boolean).map(single))));
  const names = (word: string) => KIND.test(word) || LID_WORD.test(word) || wholeCode(word);
  if (lines.some((line) => line.some(names)) && lines.some((line) => !line.some(names) && line.some(aboutWhat) && (unsureWords(line.filter((word) => !SAID_OK.test(word)).join(" "), (word) => isOurs(word) || VOCABULARY.has(word)).length > 0 || unsureWords(line.join(" "), isOurs).some((said) => said.includes(" "))))) return true;
  // "C-K52W0" is a slip in a code, not none of it.
  return saysNo(left.replace(/\b([\w-]{0,20}\d[\w-]{0,20}[a-z])0\b/gi, "$1").replace(/\b(?:wihout|witout|withot|whithout|withuot|wihtout|withou|withouth|wthout|with out|exept|excpet)\b/gi, "without"), NAMES);
}

/** Sizes that go by letter. */
const LETTER: Record<string, string | undefined> = { xs: "xs", xsmall: "xs", extrasmall: "xs", s: "small", sm: "small", small: "small", m: "medium", med: "medium", medium: "medium", l: "large", lg: "large", lrg: "large", large: "large", xl: "xl", xlarge: "xl", extralarge: "xl", xxl: "xxl", xxlarge: "xxl" };
const LETTERS = "(?:x{1,2}l|xs|s|m|l|sm|med|lg|lrg|(?:x|xx|extra)[- ](?:large|small))";
const NO_LETTER = new RegExp(`\\b(?:no|not|without|except|minus|omit|skip|avoid|other than|anything but)\\s+(?:the\\s+|any\\s+|size\\s+|in\\s+)*(${LETTERS}(?:\\s*(?:,|or|nor|\\/|and|&)\\s*${LETTERS})*)(?![\\w'-])`, "gi");
const NAMES = ITEMS.map((one) => one.title);
const WITHOUT = /\b([a-z]+)([- ])free\b|\blatexfree\b/gi;
const ALL_BUT = /(\b(?:all|any|every)\b(?: of)?(?: the| your)? [a-z]+(?: [a-z]+)?),? but (?:the |a )?([a-z]{3,})(?=\s*(?:$|[,;.!)\n]|(?:for|please|ones?)\b))/gi;
const BRAND = /^(?:karat|cambro|libbey|alegacy|dart|convermex|prestige|western|safeguard|wetnap)$/;
/**
 * What they ruled out: "omit latex", "nothing with foam", "Karat-free". Those words come out of the text that's matched,
 * a space for each letter so every place in it stays the same, and nothing that has them is shown.
 */
function ruledOut(text: string): Ruled {
  const outs: Out[] = [];
  let unsure = false;
  let left = text;
  const blank = (from: number, to: number) => (left = left.slice(0, from) + left.slice(from, to).replace(/[^\n]/g, " ") + left.slice(to));
  const elsewhere: string[] = [];
  for (const { from, to, words, at } of holeLists(text)) {
    outs.push({ from, to, words, shape: words.some((word) => LID_SHAPE.test(word)) });
    for (const [a, b] of at) blank(a, b);
  }
  for (const hit of left.matchAll(NOT_FROM)) {
    elsewhere.push(...hit[1]!.split(/\s*(?:,|\bor\b|\bnor\b|\band\b|&)\s*/i).filter(Boolean).map((name) => name.toLowerCase().replace(/(?:^|[\s-])[a-z]/g, (c) => c.toUpperCase())));
    blank(hit.index, hit.index + hit[0].length);
  }
  for (const hit of left.matchAll(NOT_MADE_BY)) {
    outs.push({ from: hit.index, to: hit.index + hit[0].length, words: hit.slice(1).filter(Boolean).map((name) => MAKERS.find(([test]) => test.test(name.toLowerCase()))?.[1] ?? name.toLowerCase()) });
    blank(hit.index, hit.index + hit[0].length);
  }
  for (const hit of left.matchAll(WITHOUT)) {
    const word = single((hit[1] ?? "latex").toLowerCase());
    if (/^(?:powder|nut|dairy|gluten|sugar|bpa|lid)$/.test(word) || !VOCABULARY.has(word) || !(hit[2] === "-" || DESCRIBING.has(word) || BRAND.test(word))) continue;
    outs.push({ from: hit.index, to: hit.index + hit[0].length, words: [word] });
    blank(hit.index, hit.index + hit[0].length);
  }
  // "Non-foam", "nofoam", "foamless".
  for (const hit of left.matchAll(LESS)) {
    const typed = (hit[1] ?? hit[2]!).toLowerCase();
    const word = refusable(typed);
    if (!MATERIAL.test(word) && !BRAND.test(word) && !(ECO.test(word) && VOCABULARY.has(word))) continue;
    outs.push({ from: hit.index, to: hit.index + hit[0].length, words: [word] });
    blank(hit.index, hit.index + hit[0].length);
  }
  // "Every cup but foam".
  for (const hit of left.matchAll(ALL_BUT)) {
    const word = refusable(hit[2]!);
    if (!aboutWhat(word) || !VOCABULARY.has(word)) continue;
    const from = hit.index + hit[1]!.length;
    outs.push({ from, to: hit.index + hit[0].length, words: [word] });
    blank(from, hit.index + hit[0].length);
  }
  const kind = (word: string) => KIND.test(single(word.toLowerCase())) || LID_WORD.test(single(word.toLowerCase()));
  const both = (after: string, at: number) => {
    const hit = AND_BOTH.exec(after);
    return hit && after.slice(hit[0].length).trim().split(/[^\w'-]+/).slice(0, 2).some(kind) && !(/[^\n,;]*$/.exec(left.slice(0, at))![0].split(/[^\w-]+/).some(kind)) ? hit : null;
  };
  // "No 3 compartment", "not 12-14 oz", "without the 9x9".
  const words = (at: string) => at.toLowerCase().split(/[^a-z0-9]+/).map(single);
  const pans = /\bpans?\b/i.test(text);
  const counted = /\b(?:scoop(?:er)?s?|dishers?|bags?)\b/i.test(text);
  /** What else the same "no" covers: "or foam", "or 3 compartment", "or XL". */
  const alsoOut = (from: number): { to: number; words: string[] } | null => {
    const rest = left.slice(from);
    const or = /^\s*(?:,\s*)?(?:or|nor)\s+(?:(?:no|not|the|any|a)\s+)*/i.exec(rest)?.[0];
    if (!or) return null;
    const spec = numbersAt(rest.slice(or.length), pans);
    if (spec) return { to: from + or.length + spec.length, words: spelled(spec.all) };
    const word = /^[a-z][a-z'-]*/i.exec(rest.slice(or.length))?.[0];
    const one = word && (LETTER[word.toLowerCase()] ?? refusable(word));
    return one && !kind(one) && (DESCRIBING.has(one) || BRAND.test(one)) ? { to: from + or.length + word!.length, words: [one] } : null;
  };
  const drop = (from: number, to: number, names: string[]) => {
    let end = to;
    for (let next = alsoOut(end); next; next = alsoOut(end)) {
      end = next.to;
      names.push(...next.words);
    }
    // "No 12 oz foam cups": what it's made of goes with it, and the cups stay if nothing else names them.
    const after = /^(?:[\s-]+(?:ones?|kind|sizes?|sized|deep|rims?|versions?|types?|please|at all)\b)+/i.exec(left.slice(end));
    if (after) end += after[0].length;
    else {
      const rest = words(`${left.slice(0, from)} ${left.slice(end)}`);
      const run = /^((?:[ \t-]+[a-z][a-z'-]*){1,3})/i.exec(left.slice(end))?.[0] ?? "";
      const said = [...run.matchAll(/[a-z][a-z']*/gi)].map((hit) => ({ word: single(hit[0].toLowerCase()), to: hit.index + hit[0].length }));
      const noun = said.findIndex((one) => kind(one.word));
      const tells = said.slice(0, noun < 0 ? said.length : noun);
      const ends = noun >= 0 || /^\s*(?:$|[,;.!)\n])/.test(left.slice(end + run.length));
      const twice = (word: string) => rest.filter((one) => one === word).length > 1;
      if (said.length && ends && tells.every((one) => DESCRIBING.has(one.word) || LID_SHAPE.test(one.word))) {
        for (const one of tells) if (!twice(one.word)) names.push(one.word);
        if (noun < 0 || twice(said[noun]!.word)) end += (said[noun] ?? said.at(-1)!).to;
        else if (tells.length) {
          const at = end + tells.at(-1)!.to;
          blank(end, at);
        }
      }
    }
    outs.push({ from, to: end, words: names });
    blank(from, end);
  };
  for (const hit of left.matchAll(NO_NUMBER)) {
    const from = hit.index + hit[0].length;
    if (!left.slice(hit.index, from).trim()) continue;
    const spec = numbersAt(left.slice(from), pans);
    if (!spec) continue;
    const typed = left.slice(from, from + spec.length);
    // "Napkins, no, 11 trays" changes how many. It rules out no size.
    if (/^\s*\d+$/.test(typed) && /^\s+(?:trays|cases|cs|boxes|packs|bags|rolls|sleeves|pieces|pcs)\b/i.test(left.slice(from + spec.length))) {
      unsure = true;
      continue;
    }
    // "No 16-20" with no unit, and "no 12 x 1 lb", are about something this list doesn't have.
    if ((spec.all[0]!.unit === "" && /\d\s*(?:-|–|to|thru|through)\s*\d/i.test(typed) && !wholeCode(typed)) || /^\s*\d+\s*[x×]\s*\d+\s*lbs?\b/i.test(left.slice(from))) {
      unsure = true;
      continue;
    }
    // "Scoop no 16" is a number 16 scoop, and a code is ruled out as one.
    if (spec.all[0]!.unit === "" && ((counted && /^(?:with |and |but )?no$/i.test(hit[0].trim())) || (spec.all[0]!.lo > 99 && !KNOWN.printed(typed.trim())) || wholeCode(typed))) continue;
    drop(hit.index, from + spec.length, spec.all[0]!.unit === "" && KNOWN.printed(typed.trim()) && spec.all[0]!.lo > 99 ? [typed.trim()] : spelled(spec.all));
  }
  // "Gloves, no XL or L".
  for (const hit of left.matchAll(NO_LETTER)) drop(hit.index, hit.index + hit[0].length, hit[1]!.split(/\s*(?:,|\/|&|\bor\b|\bnor\b|\band\b)\s*/i).flatMap((one) => LETTER[one.trim().toLowerCase().replace(/[- ]/g, "")] ?? []));
  for (const hit of left.matchAll(AFTER_NUMBER)) {
    const spec = numbersAt(hit[1]!, pans);
    if (spec && spec.all[0]!.unit) drop(hit.index, hit.index + hit[0].length, spelled(spec.all));
  }
  for (const hit of left.matchAll(NO_WALLS)) if (/\b(?:box|boxes|containers?|clamshells?|plates?|trays?|bento)\b|\d ?[x×] ?\d/i.test(text)) drop(hit.index, hit.index + hit[0].length, [DIVIDED]);
  for (const hit of left.matchAll(NOT_CODE)) {
    const codes = [hit[1]!, ...hit[2]!.split(/\s*(?:,\s*)?\b(?:or|nor)\s+/i).filter(Boolean)];
    if (!codes.every(wholeCode)) continue;
    outs.push({ from: hit.index, to: hit.index + hit[0].length, words: codes });
    blank(hit.index, hit.index + hit[0].length);
  }
  for (const pattern of LEAVE) for (const hit of left.matchAll(pattern)) {
    // Taken by an earlier match in this pass.
    if (!left.slice(hit.index, hit.index + hit[0].length).includes(hit[1]!)) continue;
    const at = hit.index + hit[0].lastIndexOf(hit[1]!);
    const named = (typed: string, from: number) => ({ from, word: /^(?:needed|necessary|required)$/i.test(typed) ? "" : refusable(typed), typed });
    const on = (word: string) => word !== "" && (FEATURE.test(word) || RESIN.test(word) || (VOCABULARY.has(word) && !QUIET.has(word) && !TURNS.test(word)));
    /** Each side of an "or" is a refusal of its own. */
    let side = 0;
    const names = [...hit[1]!.matchAll(/[\w'-]+/g)].map((one) => named(one[0], at + one.index)).flatMap((one) => {
      if (one.word === "or") side += 1;
      return one.word === "or" ? [] : [{ ...one, side }];
    });
    // A code, or a word that isn't on the list, stays where it stands, and `stillNo` stops at it.
    if (!names.some((one) => on(one.word))) continue;
    let end = hit.index + hit[0].length;
    for (;;) {
      const after = left.slice(end);
      const next = MORE.map((pattern) => pattern.exec(after)).find(Boolean) ?? AND_MORE.exec(after) ?? both(after, hit.index);
      if (!next) break;
      const one = named(next[1]!, end + next[0].lastIndexOf(next[1]!));
      // "No foam and forks" goes on to the next thing.
      // "No forks and knives" is neither.
      const goods = (word: string) => KIND.test(word) || LID_WORD.test(word);
      if (/^\s*(?:and\b|&|n\b|'n)/i.test(next[0]) && (!on(one.word) || (goods(one.word) && !names.every((before) => !on(before.word) || goods(before.word))))) break;
      if (!on(one.word)) unsure = true;
      side += 1;
      names.push({ ...one, side });
      end += next[0].length;
    }
    const extra: string[] = [];
    for (let next = alsoOut(end); next; next = alsoOut(end)) {
      end = next.to;
      extra.push(...next.words);
    }
    end += /^(?:\s+(?:needed|necessary|required|ones?|kind|at all|whatsoever)\b)*/i.exec(left.slice(end))![0].length;
    if (hit[1]!.split(/ or /i).some((some) => !some.split(" ").some((word) => on(named(word, 0).word)))) unsure = true;
    // "Skip the napkins this round": a word that isn't on the list ends what they named.
    if (names.some((one, i) => !on(one.word) && !/^(?:from|on|in|of|at|about)$/.test(one.word) && names.slice(0, i).some((before) => on(before.word)) && names.slice(i).some((after) => on(after.word)))) unsure = true;
    const known = names.filter((one) => on(one.word));
    const thing = (word: string) => KIND.test(word) || LID_WORD.test(word) || word === "hole";
    const beside = (one: { side: number }) => known.filter((other) => other.side === one.side);
    // "No dispenser or beverage" is neither. "No latex gloves" is about latex, "no dispenser napkins" about dispenser ones, "no wooden handles" about wood.
    const head = (one: (typeof known)[number]) => (thing(one.word) ? beside(one).filter((other) => thing(other.word)).at(-1) === one : FEATURE.test(one.word)) && beside(one).length > 1;
    let took = false;
    let banned = known.filter((one) => !head(one) && one.word !== "hole" && !(one.word === "exam" && beside(one).some((other) => MATERIAL.test(other.word))));
    // "No styrofoam takeout containers" is about the styrofoam. Takeout containers are still what they want.
    const only = (one: (typeof known)[number]) => beside(one).some(head) && beside(one).some((other) => MATERIAL.test(other.word) && banned.includes(other)) && !DESCRIBING.has(one.word) && !BRAND.test(one.word) && !LID_SHAPE.test(one.word) && one.word !== "hole";
    const stay = banned.filter(only);
    banned = banned.filter((one) => !stay.includes(one));
    const nouns = known.filter((one) => !banned.includes(one));
    const rest = `${left.slice(0, hit.index)} ${left.slice(end)}`.toLowerCase().split(/[^a-z0-9]+/).map(single);
    // Once something else is asked for, a thing named after a "no" is never one more thing they want. "12 oz paper, not foam, cups" is still about cups.
    const clause = /[^\n,;&+]*$/.exec(left.slice(0, hit.index))![0].toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(single);
    const elseAsked = (words: string[]) => words.some(namesOne) && (clause.some(namesOne) || !clause.some((word) => /\d/.test(word) || DESCRIBING.has(word)));
    const others = elseAsked(rest);
    let next = /^[ \t-]+([a-z][a-z'-]*)/i.exec(left.slice(end));
    // "No wooden handle" is one refusal, and the handle isn't something they want.
    if (next && FEATURE.test(single(next[1]!.toLowerCase())) && banned.length) {
      end += next[0].length;
      next = /^[ \t-]+([a-z][a-z'-]*)/i.exec(left.slice(end));
    }
    const after = next ? single(next[1]!.toLowerCase()) : "";
    const beyond = next ? `${left.slice(0, hit.index)} ${left.slice(end + next[0].length)}`.toLowerCase().split(/[^a-z0-9]+/).map(single) : [];
    if (elseAsked(beyond) && banned.length && !nouns.length && KIND.test(after) && !banned.some((one) => thing(one.word)) && ENTRIES.some((entry) => entry.faces.some((face) => face.words.has(after) && face.words.has(banned.at(-1)!.word)))) {
      nouns.push({ from: end + next![0].length - next![1]!.length, word: after, typed: next![1]!, side });
      took = true;
      end += next![0].length;
    }
    // "Napkins, no paper plates": plates aren't wanted at all, so what they're made of says nothing about the napkins.
    if (others) for (const one of nouns) if (KIND.test(one.word) && !(took && one.from === end - one.typed.length ? beyond : rest).some((word) => sameKind(word, one.word))) banned = [...banned.filter((other) => other.side !== one.side), one];
    // "No dome lids", with the lids inside the "no" or right after it.
    const lids = nouns.some((one) => LID_WORD.test(one.word)) ? 0 : (/^\s+(?:lids?|covers?|tops?)\b/i.exec(left.slice(end))?.[0].length ?? -1);
    const shape = lids >= 0 && banned.some((one) => LID_SHAPE.test(one.word));
    outs.push({ from: hit.index + /^\s*/.exec(hit[0])![0].length, to: shape ? end + lids : end, words: [...(banned.length ? banned : nouns).map((one) => one.word), ...extra].filter((word) => !/^(?:no|not|nor)$/.test(word)), shape, of: others && banned.length ? nouns.find((one) => (KIND.test(one.word) || LID_WORD.test(one.word)) && !banned.includes(one) && rest.some((word) => sameKind(word, one.word)))?.word : undefined });
    // "Omit latex gloves" is still about gloves, unless gloves were named already.
    const keep = banned.length && !others ? [...stay, ...nouns.filter((one) => thing(one.word))].filter((one) => !rest.includes(one.word)) : [];
    let from = hit.index;
    for (const one of keep) {
      blank(from, one.from);
      from = one.from + one.typed.length;
    }
    blank(from, end);
  }
  // "16 oz cups, no white 16 oz cups": the same thing said again after a "no" is what the "no" is about, not one more to find.
  for (const one of outs) {
    if (one.shape) continue;
    const again = /^[ \t-]+[^,;.!?\n]*?(?=\s*(?:$|[,;.!?\n]))/.exec(left.slice(one.to))?.[0] ?? "";
    const said = again.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(single);
    const before = left.slice(0, one.from).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(single);
    const noun = said.find(namesOne);
    // "Napkins, no 16 oz clear cups": no cups were asked for, so none are wanted.
    if (noun && said.length === 1 && !LID_WORD.test(noun) && one.words.length && before.some((word) => KIND.test(word)) && ![...before, ...left.slice(one.to + again.length).toLowerCase().split(/[^a-z0-9]+/).map(single)].some((word) => sameKind(word, noun))) {
      blank(one.to, one.to + again.length);
      one.words = [noun];
      one.to += again.length;
      continue;
    }
    if (!noun || said.length > 8 || !said.every((word) => before.some((other) => sameKind(word, other)))) continue;
    blank(one.to, one.to + again.length);
    one.of ??= noun;
    one.to += again.length;
  }
  return { text: left, outs, elsewhere, unsure: unsure || stillNo(left) };
}
/** One thing under two names. */
const SAME: [RegExp, string[]][] = [[/foam$/, ["foam", "styrofoam"]], [/^cambro$/, ["cambro", "camwear"]], [/^wood(?:en)?$/, ["wood", "wooden", "hardwood"]], [/^metal$/, ["metal", "steel", "stainless", "aluminum"]]];
const refusing = (words: string[]) => [...new Set(words.flatMap((word) => (word === "plastic" ? PLASTICS : undefined) ?? SAME.find(([test]) => test.test(word))?.[1] ?? [word]))].map((word) => (LID_WORD.test(word) ? " no lids" : ` not ${word}`)).join("");

const lower = (text: string) => text.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
const capital = (text: string) => text.replace(/^[a-z]/, (c) => c.toUpperCase());
/** A size as it's said in a heading: "12 oz", "9 × 9", "10″". */
const saySize = (size: string) => (PART.test(size) ? size : size.includes("x") ? size.replace(/x/g, " × ") : size.startsWith("#") ? size : size.replace(/^([\d.]+)in$/, "$1″").replace(/^([\d.]+)([a-z]+)$/, "$1 $2"));
const sayRange = ({ unit, lo, hi }: Range) => {
  const size = (n: number) => saySize(`${round(Math.round(n * 100) / 100)}${unit}`);
  const strict = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) > 0.01;
  if (lo && hi !== Infinity) return `from ${size(lo)} to ${size(hi)}`;
  return hi === Infinity ? (strict(lo) ? `over ${size(lo)}` : `${size(lo)} and up`) : strict(hi) ? `under ${size(hi)}` : `up to ${size(hi)}`;
};
/** Two words that stand side by side in a name on the list, when the second names the thing: "mop head", "squeeze bottle". */
const NAMED_SO = new Set(ITEMS.flatMap((one) => {
  const head = wordsIn(one.title.split(/,| for | with | and |\(/)[0]!);
  return head.length > 1 ? [`${head.at(-2)} ${head.at(-1)}`] : [];
}));
/** Where a word stands in front of a name: how big, what color, what it's made of, what it's for. */
const placeOf = (word: string) => (/^(?:small|medium|large|x{1,2}[sl]|jumbo|mini|giant|tall|short|long|wide|deep|shallow|squat|heavy|duty|heavyduty|light|full|half|flat|round|square|rectangular|oval|disposable|compostable|biodegradable|microwavable|wrapped|unwrapped|perforated|flexible|powderfree|latexfree|nonstick)$/.test(word) ? 1 : COLOR.test(word) ? 2 : MATERIAL.test(word) || /^(?:nylon|cotton|rayon|kraft|fiberglass|polypropylene|abs)$/.test(word) ? 3 : 4);
/** What they named, in their own words, put in order: "12 oz clear cups". Nothing that isn't about the item gets in. */
function nameAsked(ask: Ask): string {
  const known = (word: string) => VOCABULARY.has(word) || DESCRIBING.has(word) || KIND.test(word);
  const words = ask.words.map((word) => (known(word) ? word : (respell(word) ?? ""))).filter((word) => word && !/^(?:drink|assorted)$/.test(word));
  const at = words.lastIndexOf(words.filter((word) => KIND.test(word) || LID_WORD.test(word)).at(-1) ?? words.filter((word) => GOODS.test(word)).at(-1) ?? "");
  // "Mop heads" and "dust pans" end in their second word, and "cups paper" are paper cups.
  const to = at >= 0 && words[at + 1] && NAMED_SO.has(`${words[at]} ${words[at + 1]}`) ? at + 1 : at;
  const rest = words.filter((_, i) => i < at || i > to);
  // "Chef knives white handle": the white is the handle's. What it's called is all a heading can be sure of.
  const kindly = at < 0 ? "" : [...words.slice(at, to), plural(words[to]!)].join(" ").replace(/^shirt /, "T-shirt ");
  const units = new Set(ask.sizes.map(unitOf));
  if (kindly && (rest.some((word) => /^(?:handle|blade|grip|bristle|rim|base)$/.test(word)) || units.size > 1 || new Set(rest).size < rest.length)) return kindly;
  // English has one order for these: "deep hotel pans", "clear trash bags", "large black nitrile gloves".
  rest.sort((a, b) => placeOf(a) - placeOf(b));
  const said = [...rest, ...(at < 0 ? [] : [...words.slice(at, to), plural(words[to]!)])].filter(Boolean).map((word) => (word === "shirt" ? "T-shirt" : /^x{1,2}[sl]$/.test(word) ? word.toUpperCase() : BRAND.test(word) || ORIGIN.test(word) ? capital(word) : word.replace(/^(powder|latex|bpa)free$/, "$1-free").replace("platelunch", "plate lunch").replace(/^go$/, "to-go")));
  const sizes = [...new Set(ask.sizes.map(saySize))];
  const compartments = said.includes("compartment") ? "" : ask.numbers.join(" ");
  return [sizes.length > 1 ? `${sizes.slice(0, -1).join(", ")} and ${sizes.at(-1)}` : sizes[0], compartments, ...said].filter(Boolean).join(" ").replace(/\bcompartment\b/, () => (ask.numbers.length ? `${ask.numbers[0]}-compartment` : "compartment"));
}
const NO_HOLE = /\b(?:no|not|non|without|w\/o|minus)[- ]+(?:(?:a|the|any) )*(?:straw[- ])?(?:holes?|slots?)\b/i;
/** "12 oz cups, no foam": what a search with a "no" in it was read as, made from what was matched and never from the rest of the sentence. */
function understood(answer: Answer): string | undefined {
  if (answer.parts || !answer.found.length) return undefined;
  const ask = read(answer.core);
  const { notCodes, range } = ask;
  // "No plastic" takes in foam and poly. The heading says only what they typed.
  const not = ask.not.includes("plastic") ? ask.not.filter((word) => word === "plastic" || !PLASTICS.includes(word)) : ask.not;
  const eco = not.some((word) => ECO.test(word));
  const out = [...new Set(not.filter((word) => !ECO.test(word)).map((word) => MAKERS.find(([, mine]) => mine === word)?.[2] ?? (word === "styrofoam" ? "foam" : /^(?:wood|wooden|hardwood)$/.test(word) ? "wood" : METAL.test(word) && not.includes("metal") ? "metal" : word === "camwear" ? "cambro" : word)))].map((word) => (refusedIn(word) ? sayRefused(refusedIn(word)!) : /^x{1,2}[sl]$/.test(word) ? word.toUpperCase() : RESIN.test(word) && word.length < 5 ? word.toUpperCase() : BRAND.test(word) || ORIGIN.test(word) ? capital(word) : KIND.test(word) || LID_WORD.test(word) || FEATURE.test(word) ? plural(word) : word));
  for (const code of new Set(notCodes)) out.push(ITEMS.flatMap((one) => one.codes ?? []).find(([, mine]) => flat(mine) === code)?.[1] ?? code);
  const lids = ask.words.some((word) => LID_WORD.test(word));
  // "No hole" is what those lids are called, and in a heading it's one of the things ruled out.
  const closed = lids && NO_HOLE.test(answer.core);
  const about = closed ? { ...ask, words: ask.words.filter((word) => !/^(?:hole|slot|straw|no|not|non|without|minus)$/.test(word)) } : ask;
  if (closed) out.unshift("hole");
  if (!out.length && !range.length && !eco) return undefined;
  const name = [nameAsked(about), ...range.map(sayRange)].filter(Boolean).join(" ");
  // A word nobody here knows can't be left out of a heading without a word.
  if (!name || name.length > 60 || about.words.some((word) => !VOCABULARY.has(word) && !DESCRIBING.has(word) && !KIND.test(word) && !respell(word))) return resultsFor(answer.raw);
  // "Not black", but "no foam".
  const how = not.length && not.every((word) => COLOR.test(word) || /^(?:wrapped|unwrapped|hot|cold|flat|round|square|oval|disposable|reusable|microwavable|perforated|giant|jumbo|regular|tall|squat|generic|flexible)$/.test(word)) && !notCodes.length ? "not" : "no";
  const refused = out.length ? `${how} ${out.length > 1 ? `${out.slice(0, -1).join(", ")} or ${out.at(-1)}` : out[0]}` : "";
  return [capital(name).replace(/^Paper toilet\b/, "Toilet paper"), refused, eco && "none listed as biodegradable"].filter(Boolean).join(", ");
}

/** Only the words that name something on the list: "nitrile gloves starting Monday". */
const namesIn = (text: string) => read(text).words.filter((word) => VOCABULARY.has(word) && (KIND.test(word) || !DESCRIBING.has(word))).join(" ");

/** Every word this list and its shoppers use for what's on it. */
const OURS = new Set([...VOCABULARY.keys(), ...DESCRIBING, ...REAL, ...ITEMS.flatMap((one) => `${one.title} ${one.detail ?? ""} ${one.pack ?? ""} ${(one.codes ?? []).map(([label]) => label).join(" ")}`.toLowerCase().match(/[a-z]+/g) ?? []), ...GROUPS.flatMap((g) => g.name.toLowerCase().match(/[a-z]+/g) ?? [])]);
/** Words on the list that can turn a sentence around. They're ours only inside a name: "to-go box", "cutting board". */
const TURNS = /^(?:gives|economy|chopping|block|go|goe|goes|going|less|out|off|over|back|hold|was|stay|cut|cutting|dust|dusting|fine|strike|stripe|single|break|drop|end|kill|lost|last|old|dead|bad|wait|against|away|stop)$/;
/** Two words of a printed name with such a word in it: "old fashioned", "square end", "fine mesh". */
const PRINTED_PAIRS = new Set(
  ITEMS.flatMap((one) => {
    const words = one.title.toLowerCase().match(/[a-z]+/g) ?? [];
    return words.slice(1).flatMap((word, i) => (word !== "go" && (TURNS.test(word) || TURNS.test(words[i]!)) ? [`${words[i]} ${word}`] : []));
  }),
);
/** Words shoppers use for these items that the list itself doesn't print. */
const SHOPPERS = new Set(
  ("free powder gonna gotta owns own he she community center sixth ninth sixths ninths her his checking health inspector inspectors job jobs fast faster program programs doing comp comps compt divided divider dividers microwave safe latte lattes margarita margaritas daiquiri sippy barista bartender server halo shave shaved material materials resistant dishwashing deck fat bev bevs nap naps ok okay interchangeable compatible " +
    "matching sharp tooth halal kosher organic vegan nsf eco friendly recyclable recycled biodegradable compostable lumpia pancit empanada poke musubi miso udon pho saimin chili curry stew gravy broth congee oatmeal kimchi kimchee togo espresso cappuccino slush slushie milkshake frappe " +
    "handheld countertop tabletop mounted mount sits stands spare spares replacement replacements pastry basting dressing dressings dips salsa condiment condiments ketchup leftovers entrees sides appetizer appetizers buffet carryout").split(" "),
);
/** A question about what goes with what: "can I use this lid on", "do these take the same lid". */
const WITH_WHAT = /\b(?:use|take|takes|work|works|fit|fits|put|share)\b(?= (?:the same|this|these|that|my|with|on|for|in|[a-z]*-?\d|[a-z]+-))/gi;
/** Whole phrases that only ask or explain, though a word in them could turn a sentence: "we go thru 5 cases", "can he pass by at 3", "to keep soup hot". */
const EXPLAINS = [
  /\b(?:did not|didn['’]?t) fit\b(?=[^\n]*\b(?:need|want|looking for)\b)|\babsolutely\b|\bcan you (?:fix|repair)\b/gi,
  /(?<=\bwhat\b.{2,50}) going for\b/gi,
  /\b(?:come|comes|coming) over\b/gi,
  /\bgave (?:me|us)\b(?= [a-z]{0,4}-?[a-z]*\d)/gi,
  /\b(?:its|it's|this is|im|i'm) [a-z]+ (?=from (?:the|our|my) )/gi,
  /\b(?:go|goes|going|went|run|runs) (?:through|thru)\b(?= (?:(?:about|like|around|maybe|almost|over) )*(?:\d|a (?:lot|ton|case|dozen)|so many|lots))/gi,
  /\bpass(?:ing)? by\b(?= (?:at|to|and|after|before|around|later|today|tomorrow|this|on)\b)/gi,
  /\bto keep (?:the |our |my )?[a-z]+ (?:hot|cold|warm|cool|fresh|dry|crispy)\b/gi,
  /\b(?:said|says) (?:you|u|yall|you guys|evertrade) (?:have|has|had|sell|sells|sold|carry|carries|got|might have)\b/gi,
];
const LEFT_OVER = /\b((?:got|have|has|is there|are there) (?:any|some)\b[^,;.\n]{2,50}?) left\b(?=\s*(?:$|[?!.,]|in stock|over there))/gi;
const TURNED = /\b(?:cut[- ]resistant|(?<!\b(?:has|have|had|needs?|got|gotta) )to[- ]?go|(?:what|that|which|lids?|cups?|tops?|it|this) (?:goes|go) (?:on|with|for)|takeout|take[- ]out|(?:cutting|chopping)[- ]boards?|dust[- ]?pans?|off[- ]fold|straw[- ]?less|foldtogo)\b/gi;
const oursSoFar = new Map<string, boolean>();
const isOurs = (word: string): boolean => {
  if (oursSoFar.size > 20000) oursSoFar.clear();
  const known = oursSoFar.get(word) ?? ownWord(word);
  oursSoFar.set(word, known);
  return known;
};
const ownWord = (word: string): boolean => word === "itemcode" || TURNS.test(word) || TURNS.test(single(word)) ? word === "itemcode" : OURS.has(word) || SHOPPERS.has(word) || OURS.has(single(word)) || KIND.test(single(word)) || LID_WORD.test(single(word)) || LID_SHAPE.test(word) || BRAND.test(word) || VOCABULARY.has(single(tidy(word)));
/** Takes out printed names two words at a time, and words typed apart: "old fashioned", "cam bro". */
function pairsOut(text: string): string {
  const words = [...text.matchAll(/[a-z]+/gi)].map((hit) => ({ word: hit[0].toLowerCase(), from: hit.index, to: hit.index + hit[0].length }));
  const gone = words.filter((_, i) => {
    const named = (a?: { word: string; to: number }, b?: { word: string; from: number }) => a && b && /^[\s,-]+$/.test(text.slice(a.to, b.from)) && (PRINTED_PAIRS.has(`${a.word} ${b.word}`) || PRINTED_PAIRS.has(`${a.word} ${single(b.word)}`) || (a.word.length + b.word.length > 5 && VOCABULARY.has(single(a.word + b.word))));
    return Boolean(named(words[i - 1], words[i])) || Boolean(named(words[i], words[i + 1]));
  });
  return gone.reduceRight((all, { from, to }) => `${all.slice(0, from)}itemcode${all.slice(to)}`, text);
}
/** Letters that aren't ours: Japanese, Korean, Chinese, Thai. */
const OTHER_LETTERS = /(?![\p{Script=Latin}\p{Script=Common}])\p{L}/u;
/** "Do you have", "please", "I'd like", "thank you", and counters. */
const ASKED_IN_JAPANESE = /(?:は|が|を)?(?:ありますか|ありますでしょうか|ください|下さい|お願いします|おねがいします|お願い|欲しいです|ほしいです|買いたいです|注文したいです|注文|在庫はありますか|いくらですか|値段|価格)|ありがとう(?:ございます)?|こんにちは|おはようございます|すみません|(?<=\d ?)(?:個|箱|ケース|枚|本|袋)|있어요|있나요|주세요|얼마예요|감사합니다/gu;
/** Signs that are only friendly, or a picture of what's asked for. */
const FRIENDLY = /[👍🙏😊🙂😀😁😃😄😅🤗😍❤♥💕✅✔☑🤙👋🌺🌴🎉🎂🎈🎄🥤☕🍽🍴🥄🔪🍺🍷🍹🥃🧋🍦🍧🍜🍚🍱🥡🧻🧤📦🛒🚚📞📧©®™]\uFE0F?|[\u{1F3FB}-\u{1F3FF}]/gu;
const names = (word: string) => !/^cases?$/.test(word) && [word, single(word)].some((one) => KIND.test(one) || LID_WORD.test(one) || (VOCABULARY.has(one) && !QUIET.has(one) && !DESCRIBING.has(one) && !TURNS.test(one)));
/** Whether a word beside an item is one the shared check has never met. */
const strange = (word: string) => unsureWords(`itemcode ${word}`, (one) => one === "itemcode").length > 0;
const sold = new Map<string, boolean>();
/** A word that can only mean something on the list. "Kitchen" and "coffee" are in names here, and everywhere else too. */
function sells(word: string): boolean {
  const kind = (one: string) => KIND.test(one) || LID_WORD.test(one);
  const known = sold.get(word) ?? (kind(word) || kind(single(word)) || (strange(word) && names(respell(word) ?? word)));
  if (sold.size < 5000) sold.set(word, known);
  return known;
}
/** "16 oz clear cups" is one thing, however many words it takes. */
function asOne(text: string): string {
  return text.replace(/(?:\b(?:\d[\d./×x-]*\s*(?:oz|ounce|in|inch|mm|gal|gallon)?|[a-z]+)\b[ -]*)+/gi, (run) => {
    const words = run.split(/(?<=[ -])/);
    const inItem = (one = "") => !/^(?:bar|water)\b/i.test(one) && (/^\d/.test(one) || /^(?:oz|ounce|inch|mm|gal|gallon)\b/i.test(one) || DESCRIBING.has(one.trim().toLowerCase()) || names(one.trim().toLowerCase()));
    const out: string[] = [];
    for (let at = 0; at < words.length; at += 1) {
      let to = at;
      while (inItem(words[to])) to += 1;
      while (to > at && !names(words[to - 1]!.trim().toLowerCase())) to -= 1;
      if (to - at > 1) out.push("itemcode ");
      else out.push(words[at]!);
      if (to - at > 1) at = to - 1;
    }
    return out.join("");
  }).replace(/itemcode(?:[\s-]+itemcode)+/g, "itemcode");
}
/** Words in what's left of a search that aren't plain searching or ordering, so it may say something we can't read. */
function unsureIn(text: string): string[] {
  // Codes and sizes aren't words.
  let said = text.replace(/\bnot (?=(?:until|till|before)\b)/gi, " ").replace(DATE, " ");
  for (const pattern of [RANGE_SAID, ...RULES_OUT_NOTHING, ...EXPLAINS]) said = said.replace(pattern, " ");
  said = said.replace(LEFT_OVER, "$1");
  if (FIT.test(said) || /^\s*(?:can|could|will|would|do|does|which|what|is|are)\b|\?/i.test(said)) said = said.replace(WITH_WHAT, " ");
  const coded = pairsOut(said.replace(/([a-z])['’]s\b/gi, "$1s").replace(/^[ \t]*[-*•–]+[ \t]*/gm, ""))
    .replace(/[\w()#./-]*\d[\w()#./″"-]*/g, (all) => (/[a-z]/i.test(all) && !/^[\d./x×-]+(?:oz|in|mm|gal|lb|ct|pc|pcs|cs|pk|ply|mic|mil|ft|inch|comp|c|"|″)$/i.test(all) ? ` itemcode${all.endsWith(".") ? "." : " "} ` : all))
    .replace(TURNED, " itemcode ")
    .replace(/\b([a-z]{3,})z\b/gi, (all, word: string) => (KIND.test(word.toLowerCase()) || LID_WORD.test(word.toLowerCase()) ? `${word}s` : all))
    .replace(/[a-z]{19,}/gi, "zqx")
    .replace(/\b[a-z]{6,}\b/gi, (all) => {
      const word = all.toLowerCase();
      if (TURNS.test(word) || TURNS.test(single(word)) || guessed(word)) return all;
      // "Scrubbed from the list" isn't a scrubber.
      if (/(?:ed|ing)$/.test(word)) return !isOurs(word) && !unsureWords(`itemcode ${word}`, isOurs).length && strange(word) ? "zqx" : all;
      return respell(word) ?? all;
    })
    .replace(/\b(?:c|ke|fp|sj|pm|sp|sew|per|pem|ge|gn|js|kn)-(?=\s|$)/gi, " ");
  const plain = asOne(coded);
  // Whether a piece of what's typed names something on the list.
  const matches = (part: string) => (stripAmounts(part, KNOWN).replace(/^\W*\d+\s*(?:x|boxes|box|bags?|rolls?|bundles?|sleeves?)\b(?=\s+[a-z])/i, " ").toLowerCase().match(/[a-z]{3,}/g) ?? []).some((word) => word === "itemcode" || sells(word));
  // "Napkins なし", "napkins ⛔": a letter or a sign we don't read is a word we don't know.
  const signs = text.replace(ASKED_IN_JAPANESE, " ").replace(FRIENDLY, " ");
  if (OTHER_LETTERS.test(signs) || /\p{Extended_Pictographic}/u.test(signs)) return ["?"];
  // A lid or a straw has a hole. Nothing else here does.
  if (/\bholes?\b/i.test(said) && !/\b(?:lids?|straws?|tops?|covers?)\b/i.test(said)) return ["hole"];
  // The shared check knows more ways to say no beside one plain word than beside "16 oz clear cups" or a code.
  if (saysNo(plain.replaceAll("itemcode", "napkins"), NAMES)) return ["no"];
  // None of something is no order for it.
  if (/(?:^|[,;\n])\s*0\s+(?!\.)|\S\s+0\s*(?:$|[,;\n])/.test(text)) return ["0"];
  const cuts = cutsOf(coded, KNOWN).map((cut) => asOne(cut.text));
  // "Napkins, forks, jettison all that": it names nothing, and it's about everything before it.
  const back = cuts.length > 1 ? cuts.find((cut) => POINTS_BACK.test(cut) && !matches(cut) && unsureWords(cut, isOurs).length > 0) : undefined;
  return back ? [back] : unsureWords(plain, isOurs, cuts, matches);
}
/** A code or a name just as it's printed. A thumbs down beside it isn't. */
const isName = (text: string) => (CODES.has(flat(text)) || TITLES.has(flat(text))) && !OTHER_LETTERS.test(text) && !/\p{Extended_Pictographic}/u.test(text);
/** A piece that asks for itself, whatever is said after it. */
const ASKS_ITSELF = /\d|\b(?:need|want|get|send|give|order|bring|just|only|please|pls)\b/i;
/** Points back at something, or at all of it: "jettison all that". */
const POINTS_BACK = /\b(?:it|its|that|them|those|these|this|both|all|everything|lot|rest)\b/i;
/**
 * The pieces of a held search that read plainly on their own: "napkins only, straws can wait" is only the napkins.
 * What's ruled out stays out of all of them, and when no piece is plain there is nothing to show.
 */
function plainOnly(raw: string, typed: string, group: string): Answer | undefined {
  const { text, checked, outs, unsure, limits } = reading(typed);
  if (unsure) return undefined;
  const without = refusing(outs.flatMap((one) => one.words));
  const cuts = cutsOf(text.replace(/[.!?](?=\s|$)/g, ";"), KNOWN).filter((cut) => /[\p{L}\d]/u.test(cut.text));
  // Nobody sorts eighty lines by hand for the part that reads plainly. It goes to Evertrade as it is.
  if (cuts.length > 80) return undefined;
  const pieces = cuts.map((cut, i) => {
    const said = typed.slice(cut.from, cuts[i + 1]?.from ?? typed.length);
    const answer = remembered("piece", limited(cut.text, limits) + without, group, () => matchedBy(limited(cut.text, limits) + without, group));
    const listed = some(answer) || answer.parts !== undefined;
    return { cut: cut.text, said, answer, listed, no: unsureIn(checked.slice(cut.from, cut.to)).length > 0 || (!listed && (POINTS_BACK.test(cut.text) || unsureWords(`itemcode ${cut.text}`, isOurs).length > 0)) };
  });
  // "Napkins, forks and straws can wait": nobody can tell where that starts, so what's named just before it waits too.
  for (let i = pieces.length - 2; i >= 0; i -= 1) if (pieces[i + 1]!.no && (/(?:\band|&|\+|\bplus)\s*$/i.test(pieces[i]!.said) || !ASKS_ITSELF.test(pieces[i]!.said))) pieces[i]!.no = true;
  // The shared check knows fewer ways to say no than this page does. What this page can't read goes to it as a no.
  const given = pieces.map((piece, i) => `${piece.no ? "cancel " : ""}${piece.said.replace(/[\s,;&+]+$|\s(?:and|plus)\s*$/gi, "")} ${"#".repeat(i + 1)}`);
  const place = (piece: string) => (/#+$/.exec(piece.trim())?.[0].length ?? 0) - 1;
  // The shared check also asks about a few words at a time, to see where an order starts over.
  const lists = (part: string) => pieces[place(part)]?.listed ?? (part.match(/[a-z]{3,}/gi) ?? []).some((word) => sells(word.toLowerCase()) || wholeCode(word));
  const shown = partsToShow(given, lists, (word) => isOurs(word));
  // "Bacon and rice. Actually, just rice" gives back only its end.
  for (const part of shown) {
    const at = place(part);
    if (!pieces[at] || part === given[at]) continue;
    const said = part.replace(/\s*#+$/, "");
    pieces[at] = { ...pieces[at], cut: said, answer: matchedBy(limited(said, limits) + without, group) };
    given[at] = part;
  }
  const kept = new Set(shown);
  // Nothing that a piece left out would list comes back with another: "napkins, yeet the forks" leaves out the kit with a fork in it.
  const listedBy = (answer: Answer): Item[] => [...(answer.found.length ? answer.found : answer.near), ...(answer.parts ?? []).flatMap((part) => listedBy(part.answer)), ...(answer.chart ? [...answer.chart.sold, ...answer.chart.lids, ...answer.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat()].map(itemOf))] : [])];
  const gone = new Set(pieces.filter((_, i) => !kept.has(given[i]!)).flatMap(({ answer }) => listedBy(answer)));
  const leftOver = (answer: Answer): Answer | undefined => {
    if (answer.chart) return listedBy(answer).some((one) => gone.has(one)) ? undefined : answer;
    const stays = (one: Item) => !gone.has(one);
    const next = { ...answer, found: answer.found.filter(stays), near: answer.near.filter(stays), more: answer.more.map((part) => ({ ...part, items: part.items.filter(stays) })).filter((part) => part.items.length) };
    return some(next) ? next : undefined;
  };
  const parts = pieces.filter((_, i) => kept.has(given[i]!)).flatMap(({ cut, answer }) => answer.parts ?? [{ title: cut, answer: { ...answer, raw } }]).flatMap((part) => {
    const answer = leftOver(part.answer);
    return answer ? [{ ...part, answer }] : [];
  });
  if (!parts.length) return undefined;
  const also = pieces.filter((piece, i) => !kept.has(given[i]!) && (piece.no || piece.listed)).map((piece) => piece.cut);
  const more = also.length ? { also } : {};
  if (parts.length === 1) return { ...parts[0]!.answer, raw, left: true, ...more };
  return { raw, core: typed, found: [...new Set(parts.flatMap(({ answer }) => answer.found))], near: [], more: [], parts, left: true, order: true, ...more };
}
/** A thing the list doesn't have, named beside what it does: "hairnets and beard nets". The word nobody knows describes the thing after it. */
function oddOnes(typed: string): { text: string; also: string[] } | undefined {
  const { checked, unsure } = reading(typed);
  if (unsure) return undefined;
  const cuts = cutsOf(checked, KNOWN).filter((cut) => /[a-z\d]/i.test(cut.text));
  let text = typed;
  let waiting = false;
  const also: string[] = [];
  for (const [i, cut] of cuts.entries()) {
    const said = stripAmounts(cut.text, KNOWN).toLowerCase();
    if (!unsureIn(cut.text).length) {
      // "Napkins, nuke plates, forks": what follows could go the same way, unless it's counted.
      if (waiting && !cut.counted) return undefined;
      waiting = false;
      continue;
    }
    const words = said.split(/[^a-z\d-]+/).filter(Boolean);
    const odd = words.filter((word) => !isOurs(word));
    const noun = single(words.at(-1) ?? "");
    if (words.length > 4 || odd.length !== 1 || words.at(-2) !== odd[0] || !/^[a-z]{4,}$/.test(odd[0]!) || !(KIND.test(noun) || ENDING.test(noun) || LID_WORD.test(noun)) || (!cut.counted && i === 0)) return undefined;
    waiting = !cut.counted;
    also.push(said.trim());
    text = text.slice(0, cut.from) + " ".repeat(cut.to - cut.from) + text.slice(cut.to);
  }
  return also.length && also.length < cuts.length ? { text, also } : undefined;
}
/** Shaped like a code, and on no line of the list: "libbey 5139 pint". */
const NEVER_CODES = /^(?:po|apt|unit|rm|room|bldg|suite|ste|lot|covid|route|rt|hwy)-?\d|^\d+(?:st|nd|rd|th|ct|pcs?|pk|packs?|counts?|cases?|cs|oz|in|inch|mm|cm|ml|gal|lbs?|ft|mic|mil|ply|qt|c|comp\w*|x\d.*|am|pm|k|yr|hrs?|min|people|pax|sheets?|rolls?|dz|doz|deep|cup)$/i;
const ALL_NUMBERS = new Set(ITEMS.flatMap((one) => `${one.title} ${one.size ?? ""} ${one.pack ?? ""} ${one.detail ?? ""} ${(one.codes ?? []).flat().join(" ")}`.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+/g) ?? []));
function notOnList(typed: string): string[] {
  const out: string[] = [];
  const text = typed.replace(DATE, (all) => " ".repeat(all.length)).replace(/(?:\+?1[ .-]?)?\(?\b671\)?[ .-]?\d{3}[ .-]?\d{4}\b|\b\d{3}-\d{4}\b|\$\s?[\d.,]+|\S+@\S+/g, (all) => " ".repeat(all.length));
  for (const hit of text.matchAll(/(?<![\w./×$@-])#?((?:[a-z]{1,12}-)*[a-z]{0,12}\d[a-z\d]*(?:-[a-z\d]+)*)(?![\w/×%]|\.\d|,\d{3}\b|\s?[-–]\s?\d)/gi)) {
    const word = hit[1]!;
    const code = flat(word);
    if (code.length < 4 || (code.match(/\d/g) ?? []).length < 2 || NEVER_CODES.test(word) || /^\d+-\d+$/.test(word)) continue;
    if (CODES.has(code) || CODES.has(`c${code}`) || ENTRIES.some((entry) => entry.codes.some((one) => one.startsWith(code) || one.startsWith(`c${code}`)))) continue;
    if (/^\d+$/.test(code)) {
      const before = /([a-z#]+)[\s#:.]*$/i.exec(text.slice(0, hit.index))?.[1]?.toLowerCase() ?? "";
      const named = hit[0].startsWith("#") || BRAND.test(before) || /^(?:item|items|code|codes|model|sku|number|part|style)$/.test(before) || text.trim() === hit[0];
      const next = /^\s*(?:of\s+)?([a-z]+)/i.exec(text.slice(hit.index + hit[0].length))?.[1]?.toLowerCase() ?? "";
      if (!named && (Number(code) % 50 === 0 || Number(code) % 12 === 0 || ALL_NUMBERS.has(code) || /^20[2-3]\d$/.test(code) || /^969\d\d$/.test(code) || code.length > 6 || namesOne(single(next)) || /^(?:sq|square|sheets?|people|guests?|pieces?|pcs?|count|ct|each|total|per|marine|route|army|chalan|n|s|e|w)$/.test(next))) continue;
    }
    if (!out.includes(word)) out.push(word);
  }
  return out;
}
const HELD = "We may have read that wrong, so we haven't guessed.";
const WORDS: Words = {
  names: (text) => namesIn(text),
  kind: (word) => KIND.test(single(word)) || LID_WORD.test(single(word)),
  tells: (word) => tells(single(word)) || (LID_SHAPE.test(single(word)) && !KIND.test(single(word))),
  code: (word) => wholeCode(word) || startsCode(word),
  counted: (text) => stripAmounts(text, KNOWN).trim() !== text.trim(),
};
/** Words that share a name on the list: "cutting" and "board", "perforated" and "pan". */
const BESIDE = new Map<string, Set<string>>();
for (const entry of ENTRIES) for (const face of entry.faces) for (const word of face.words) BESIDE.set(word, new Set([...(BESIDE.get(word) ?? []), ...face.words]));
const WHOLE_CODES = new Set(ITEMS.flatMap((one) => (one.codes ?? []).flatMap(([, code]) => [code, ...code.split(/, | or |[():]/)])).map(flat).filter(Boolean));
const STARTS = new Set([...WHOLE_CODES].flatMap((code) => Array.from({ length: code.length }, (_, i) => code.slice(0, i + 1))));
const PRINTED_RANGES = new Set(ITEMS.map((one) => one.size ?? "").filter((size) => size.includes("–")));
/** Each code as it's printed, by its letters and numbers. */
const AS_PRINTED = new Map(ITEMS.flatMap((one) => (one.codes ?? []).map(([, code]) => [flat(code), code])));
const SPELLING: Spelling = {
  printed: (word) => AS_PRINTED.get(word),
  coded: (word) => (WHOLE_CODES.has(word) ? "whole" : STARTS.has(word) && /\d/.test(word) ? "start" : undefined),
  meant: (word, beside) => {
    const one = single(word);
    if (VOCABULARY.has(one) || VOCABULARY.has(word) || QUIET.has(one) || DESCRIBING.has(one) || KIND.test(one) || LID_WORD.test(one) || REAL.has(one) || EVERYDAY.has(one) || OWN_WORD.test(one) || SHOPPERS.has(word) || OURS.has(word)) return undefined;
    // Four letters are too few to change on their own. Beside "cutting", "bord" is a board.
    const kin = beside.map((near) => (VOCABULARY.has(single(near)) ? single(near) : respell(single(near)))).flatMap((near) => [...(BESIDE.get(near ?? "") ?? [])]);
    const meant = kin.filter((known) => known.length > 3 && !/\d/.test(known) && known[0] === one[0] && Math.abs(known.length - one.length) < 3).map((known) => ({ known, far: slips(one, known) })).filter(({ far }) => far <= (one.length > 4 ? 1.25 : 1)).sort((a, b) => a.far - b.far)[0]?.known;
    return meant && (one === word ? meant : plural(meant));
  },
  thing: (word) => THING.test(single(word)) || /^(?:net|goblet|cleaver|cooler|screen|flute|head)$/.test(single(word)),
  elsewhere: (word) => real(single(word)) && !names(word),
  range: (a, b, unit) => PRINTED_RANGES.has(`${a}–${b} ${/^o/i.test(unit) ? "oz" : /^g/i.test(unit) ? "gal" : unit}`),
  either: (word, thing) => {
    const words = thing.map(single);
    if (LID_WORD.test(words.at(-1)!) || !words.every((one) => VOCABULARY.has(one))) return false;
    const mine = ENTRIES.filter((entry) => entry.faces.some((face) => words.every((one) => face.words.has(one))));
    const has = mine.filter((entry) => entry.faces.some((face) => face.words.has(single(word))));
    return has.length > 0 && has.length < mine.length;
  },
  sized: (word, n) => ENTRIES.some((entry) => entry.faces.some((face) => face.words.has(single(word)) && face.numbers.has(n))),
};
const ASK_THEM = { to: "/contact", say: "How to reach them" };
/** What goes to Evertrade is always what was typed. */
const typedAs = (answer: Answer, raw: string): Answer => ({
  ...answer,
  raw,
  ...(answer.parts && { parts: answer.parts.map((part) => ({ ...part, answer: typedAs(part.answer, raw) })) }),
  ...(answer.held && { held: typedAs(answer.held, raw) }),
});
/** Everything one answer lists. The lids beside a cup are left out for "cups are out", which says nothing about them. */
const rowsOf = (answer: Answer, lids: boolean): Item[] => [
  ...(answer.found.length ? answer.found : answer.near),
  ...(answer.parts ?? []).flatMap((part) => rowsOf(part.answer, lids)),
  ...(answer.chart ? [...answer.chart.cups.flatMap((cup) => [...cup.ids, ...(lids ? cup.lids.flat() : [])].map(itemOf)), ...(lids ? [...answer.chart.sold, ...answer.chart.lids] : [])] : []),
];
/** The last look at every row, whatever put it there: none that breaks what they asked, and the ones the list can't answer for stand apart. */
function checked(answer: Answer, rules: Rule[]): Answer {
  if (!rules.length) return answer;
  const held = answer.held && checked(answer.held, rules);
  if (answer.parts) {
    const has = (title: string, rule: Rule) => rule.of.some((kind) => title.toLowerCase().split(/[^a-z]+/).some((word) => sameKind(single(word), kind)));
    const parts = answer.parts.map((part) => {
      const mine = rules.filter((rule) => !answer.parts!.some(({ title }) => has(title, rule)) || has(part.title, rule));
      return mine.length ? { title: `${part.title}, ${sayRules(mine)}`, answer: checked(part.answer, mine) } : part;
    });
    return { ...answer, held, parts, found: [...new Set(parts.flatMap((part) => part.answer.found))] };
  }
  const { chart } = answer;
  const rows = [...new Set([...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items), ...(chart ? [...chart.sold, ...chart.cups.flatMap((cup) => cup.ids.map(itemOf))] : [])])];
  const said = new Map(rows.map((one) => [one, verdict(one, rules)]));
  const stays = (one: Item) => said.get(one) === "ok";
  // "Containers with lids, not round": the ones whose shape isn't listed stand apart here too.
  const unshaped = (one: Item) => {
    const rule = said.get(one);
    return typeof rule === "object" && /^Shape/.test(rule.gap!.title);
  };
  const cups = chart?.cups.map((cup) => ({ ...cup, ids: cup.ids.filter((id) => said.get(itemOf(id)) !== "out" && !unshaped(itemOf(id))) })).filter((cup) => cup.ids.length) ?? [];
  const sold = chart?.sold.filter((one) => said.get(one) !== "out") ?? [];
  const next: Answer = { ...answer, held, rules, chart: chart && (cups.length || sold.length || chart.lids.length) ? { ...chart, cups, sold } : undefined, found: answer.found.filter(stays), near: answer.near.filter(stays), more: answer.more.map((part) => ({ ...part, items: part.items.filter(stays) })).filter((part) => part.items.length) };
  const open = [...new Set(rules)].flatMap((rule) => {
    const items = rows.filter((one) => said.get(one) === rule);
    return items.length && (!next.chart || items.every(unshaped)) ? [{ title: rule.gap!.title, items, head: rule.gap!.head }] : [];
  });
  if (next.found.length || next.chart) return { ...next, title: next.found.length ? titled(answer, rules) : undefined, more: [...next.more, ...open] };
  if (next.near.length) return { ...next, more: [...next.more, ...open] };
  if (open.length) return { ...next, near: open[0]!.items, nearTitle: open[0]!.title, more: [...open.slice(1), ...next.more], head: open[0]!.head, say: next.say ?? open[0]!.head, left: true };
  const out = answer.found.length ? answer.found : answer.near;
  return { ...next, near: [], more: [], title: undefined, head: out.length ? allAre(answer, out, rules) : (answer.head ?? CANT_TELL), left: true };
}
/** "The one pan cover listed is full size": why there's nothing left to show. */
function allAre(answer: Answer, out: Item[], rules: Rule[]): string {
  const name = nameAsked(read(answer.core)) || "item";
  const rule = rules.find((one) => one.no && out.every((row) => verdict(row, [one]) === "out"));
  if (rule) return everyIs(out.length, name, rule.are);
  return `None of the ${name} listed ${/s$/.test(name) ? "are" : "is"} listed as ${rules.map((one) => one.are).join(" and ")}. Ask Evertrade.`;
}
const everyIs = (many: number, name: string, what: string) => (many === 1 ? `The one ${name.replace(/[a-z]+$/, (last) => single(last))} listed is ${what}. Ask Evertrade.` : `${many === 2 ? "Both" : `All ${many}`} ${name} listed are ${what}. Ask Evertrade.`);
/** The heading over rows that keep to every rule. */
function titled(answer: Answer, rules: Rule[]): string {
  const name = answer.title ?? capital(nameAsked(read(answer.core)));
  return name && name.length < 60 ? `${name}, ${sayRules(rules)}` : (resultsFor(answer.raw) ?? capital(sayRules(rules)));
}
const resultsFor = (raw: string) => (raw.length < 70 && !/\n/.test(raw) ? `Results for “${raw}”` : undefined);
/** The answer with nothing in it that they turned down. */
function leaving(answer: Answer, gone: ReadonlySet<Item>): Answer | undefined {
  const stays = (one: Item) => !gone.has(one);
  const { chart } = answer;
  const cups = chart?.cups.map((cup) => ({ ...cup, ids: cup.ids.filter((id) => stays(itemOf(id))), lids: cup.lids.map((ids) => ids.filter((id) => stays(itemOf(id)))).filter((ids) => ids.length), ...(cup.ask && { ask: cup.ask.map((ids) => ids.filter((id) => stays(itemOf(id)))).filter((ids) => ids.length) }) })).filter((cup) => cup.ids.length);
  const next: Answer = {
    ...answer,
    found: answer.found.filter(stays),
    near: answer.near.filter(stays),
    more: answer.more.map((part) => ({ ...part, items: part.items.filter(stays) })).filter((part) => part.items.length),
    ...(chart && { chart: { ...chart, cups: cups!, sold: chart.sold.filter(stays), lids: chart.lids.filter(stays) } }),
    ...(answer.parts && {
      parts: answer.parts.flatMap((part) => {
        const kept = leaving(part.answer, gone);
        return kept ? [{ ...part, answer: kept }] : [];
      }),
    }),
  };
  if (next.chart && !next.chart.cups.length && !next.chart.sold.length && !next.chart.lids.length) delete next.chart;
  if (next.parts && !next.parts.length) delete next.parts;
  return some(next) ? next : undefined;
}
/** "Napkins, no fountain pens", "napkins but not scented": a no to something the list never names. */
const NOT_A_THING = /^(?:our|my|your|their|wait|option|thing|apply|allowed|wanted|welcome|ideal|favorite|favourite|choice|recommended|popular|worth|useful|helpful|interested|acceptable|cheap|need|more|anymore|longer|today|tonight|tomorrow|yet|now|again|price|cost|increase|change|charge|fee|extra|time|way|idea|sure|problem|worry|rush|hurry|thank|matter|later|really|much|many|too|enough|good|bad|great|happy|there|here|that|this|it|one|other|else|working|available|sale|order|delivery)$/;
const STRANGE_NO = /(?:\s*[,;(–—-])?\s*(?:\b(?:but|and) )?\b(?:no|not|without|w\/o|except|nothing)\s+(?:the |any |too |an? )?((?:[a-z'’-]+ ){0,3}[a-z'’-]{3,})\)?(?=\s*(?:$|[,;.!?\n]))/gi;
/** Words that tell one thing from another anywhere but here: no listing says "plain" or "regular size". */
const UNPRINTED = new Set([...DESCRIBING].filter((word) => /^(?:plain|regular|standard|thin|thick|light|weight|reusable|colored)$/.test(word) && !ENTRIES.some((entry) => entry.own.has(word))));
function strangeNo(text: string): { text: string; no: string[] } | undefined {
  if (!STRANGE_NO.test(text)) return undefined;
  STRANGE_NO.lastIndex = 0;
  const no: string[] = [];
  const rest = text.replace(STRANGE_NO, (all, typed: string, at: number) => {
    // "Napkins, Karat not our thing" and "foam is not an option" are a no to what comes before it.
    const before = text.slice(0, at).split(/[,;.!?\n]/).at(-1)!.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(single);
    if (/^\s*not\b/i.test(all) && before.length && (!before.some(namesOne) || before.some((word) => word !== "can" && aboutWhat(word)))) return all;
    const said = typed.replace(/(?: (?:please|pls|plz|thanks|thank you|thx|for (?:me|us)|at all|ones?|kinds?))+$/i, "");
    const words = said.toLowerCase().split(/[\s-]+/).map(single);
    // A slip in a word of theirs may be the one thing that matters.
    if (VOCABULARY.has(words.at(-1)!) || words.some((word) => NOT_A_THING.test(word) || (aboutWhat(word) && !UNPRINTED.has(word)) || namesOne(word) || CLAIM.test(word) || (!VOCABULARY.has(word) && respell(word)))) return all;
    no.push(said);
    return "";
  });
  return no.length && namesIn(rest) && reading(text).unsure && !reading(rest).unsure ? { text: rest, no } : undefined;
}
/** The same words pasted over and over say it once. */
const once = (text: string) => (text.length > 1000 ? text.replace(/(?<![\w])(\S[^\n]{3,60}?)(?:[\s,;.]*\1){4,}/g, "$1") : text);
/** A liner goes in a pan and isn't one, and the foil half pans go in a steam table beside the steel ones. */
function pansOnly(answer: Answer): Answer {
  if (answer.parts) return { ...answer, parts: answer.parts.map((part) => ({ ...part, answer: pansOnly(part.answer) })) };
  const ask = read(answer.core);
  if (!/\bpans?\b|\b(?:baking|cookie) (?:sheets?|trays?)\b/i.test(answer.core) || ask.codes.length || answer.chart || answer.unclear || /\b(?:liners?|parchment|paper|dust)\b/i.test(answer.core.replace(/ not \S+/g, ""))) return answer;
  const liner = (one: Item) => /^Parchment pan liner/.test(one.title);
  const swept = (items: Item[]) => items.filter((one) => !/dust pan/i.test(one.title));
  let next = { ...answer, found: swept(answer.found), near: swept(answer.near), more: answer.more.map((part) => ({ ...part, items: swept(part.items) })).filter((part) => part.items.length) };
  const close = (items: Item[]) => {
    if (!items.length) return;
    if (!next.found.length) next = { ...next, near: [...next.near, ...items], nearTitle: next.nearTitle ?? CLOSE };
    else next = { ...next, more: next.more.some(({ title }) => title === CLOSE) ? next.more.map((part) => (part.title === CLOSE ? { ...part, items: [...part.items, ...items] } : part)) : [...next.more, { title: CLOSE, items }] };
  };
  const liners = next.found.filter(liner);
  if (liners.length) {
    next = { ...next, found: next.found.filter((one) => !liner(one)) };
    close(liners);
  }
  const size = ask.sizes.includes("1/2") ? "half" : ask.words.includes("full") || ask.sizes.includes("full") ? "full" : "";
  if (size && some(next) && !next.only && /\b(?:steam(?:[- ]?table)?|hotel)(?: [a-z]+)? pans?\b/i.test(answer.core) && !ask.words.some((word) => MATERIAL.test(word) || word === "perforated" || LID_WORD.test(word))) {
    const deep = ask.words.find((word) => /^(?:deep|medium|shallow)$/.test(word));
    const shown = new Set([...next.found, ...next.near, ...next.more.flatMap((part) => part.items)]);
    close(ITEMS.filter((one) => one.title.startsWith(`Aluminum pan, ${size}`) && (!deep || one.title.includes(deep)) && !shown.has(one) && facesLeft(ENTRY.get(one.id)!, ask).length > 0));
  }
  return next;
}
/** "Pizza cutter, bench scraper and a whisk": none of them is on the list, and each is named. */
function noneOf(text: string): string | undefined {
  const names = text.split(/\s*(?:[,;\n&+]|\band\b|\bor\b)\s*/i).map((one) => stripAmounts(one.replace(LEAD, ""), KNOWN).replace(/^\W*(?:(?:hi|hello|please|pls|we|i|need|want|a|an|the|some|do you have|got|looking for|any|anything like|something like) )*/i, "").replace(/\s*\b(?:please|pls|thanks?|thank you)\W*$/i, "").trim()).filter(Boolean);
  if (names.length < 2 || names.length > 6 || names.some((one) => one.length > 30 || !(matchedBy(one).head === NOT_LISTED || (UNLISTED.test(one.toLowerCase()) && !some(matchedBy(one)))))) return undefined;
  return `We didn't find the ${names.slice(0, -1).join(", ")} or ${names.at(-1)} on ${SOURCE}. Ask Evertrade.`;
}
/* ---------- A search that reads all the way through ---------- */

const NAMED_SIZE: [RegExp, string][] = [[/^small\b/, "small"], [/^medium\b/, "medium"], [/^(?:x|extra)[- ]?large\b|^xl\b/, "xl"], [/^xxl\b/, "xxl"], [/^large\b/, "large"]];
/** The sizes it comes in by letter, from its size, its codes or the end of its name: "Bento box, small". */
const lettersOf = (one: Item) => [...(one.size ?? "").split(", ").flatMap((size) => SPOKEN[size] ?? []), ...[...(one.codes ?? []).map(([label]) => label), ...one.title.split(", ").slice(1)].flatMap((label) => NAMED_SIZE.find(([test]) => test.test(label.toLowerCase()) && !/density|weight|heat/i.test(label))?.[1] ?? [])];
function says(one: Item, trait: Trait, only: boolean): Says {
  if (trait.what !== "Size") return saysOf(one, trait, only);
  const word = trait.word!;
  const { faces } = ENTRY.get(one.id)!;
  if (LETTERED.test(word)) {
    const letters = lettersOf(one);
    if (letters.includes(word)) return new Set(letters).size > 1 ? "some" : "yes";
    // "Medium weight" is as much of a size as a fork has.
    if (faces.every((face) => face.words.has(word))) return "yes";
    return letters.length ? "no" : faces.some((face) => face.sizes.size) ? "other" : "unsaid";
  }
  const with_ = faces.filter((face) => hasSize(face, word)).length;
  // "10″, 12″" can be one code that comes both ways.
  if (with_) return with_ < faces.length || (one.size ?? "").includes(", ") ? "some" : "yes";
  return faces.some((face) => [...face.sizes].some((size) => unitOf(size) === unitOf(word) || (word.endsWith("in") && size.includes("x")))) ? "no" : lettersOf(one).length || faces.some((face) => face.sizes.size) ? "other" : "unsaid";
}
const unsaid = (): Record<Trait["what"], { title: string; head: (one: boolean) => string }> => ({
  Size: NO_SIZE,
  Color: GAPS.find(({ name }) => name === "color")!.gap,
  Material: GAPS.find(({ name }) => name === "material")!.gap,
  Origin: GAPS.find(({ name }) => name === "origin")!.gap,
  Shape: { title: "Shape not listed: ask Evertrade", head: (one) => `The list doesn't say what shape ${one ? "this is" : "these are"}. Ask Evertrade.` },
});
/** What to ask about first, when a listing leaves out two things. */
const FIRST: Trait["what"][] = ["Material", "Color", "Origin", "Shape", "Size"];
const orOf = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} or ${all.at(-1)}` : all[0]!);
/** "No plastic or red, not round, white only". */
function limitsSaid({ only, no }: Wanted): string {
  const shades = no.length > 0 && no.every(({ what }) => what === "Color");
  const plain = no.filter(({ what }) => what === "Material" || what === "Color" || what === "Size").map(({ name }) => (/^x+l$/.test(name) ? name.toUpperCase() : name));
  const not = no.filter(({ what }) => what === "Shape" || what === "Origin").map(({ name }) => name);
  return [plain.length ? `${shades ? "not" : "no"} ${orOf([...new Set(plain)])}` : "", not.length ? `not ${orOf([...new Set(not)])}` : "", ...only.map((ways) => `${orOf(ways.map(({ name }) => (/^x+l$/.test(name) ? name.toUpperCase() : name)))} only`)].filter(Boolean).join(", ");
}
/** One thing on the list, every row of it held against what it has to be and what it can't be. */
function heldTo(one: Wanted, group: string): Answer {
  const plain = oneThing(one.phrase, group);
  const close = !plain.found.length;
  const rows = close ? [...plain.near, ...plain.more.flatMap((part) => part.items)] : plain.found;
  const words = one.no.flatMap(({ word }) => (!word ? [] : (/^\d/.test(word) ? spelledSize(word) : [word])));
  const core = one.phrase + refusing(words);
  const refused = words.length ? read(core) : undefined;
  const measured = one.no.flatMap(({ word }) => (word && /^\d/.test(word) ? spelledSize(word) : []));
  const sizes = measured.length ? read(one.phrase + refusing(measured)) : undefined;
  /** What it answers to when shoppers name it, though its listing doesn't say so: a tumbler is a plastic cup. */
  const called = one.no.some(({ what }) => what === "Material" || what === "Color") ? read(one.phrase + refusing(one.no.flatMap(({ what, word }) => (what === "Size" || !word ? [] : [word])))) : undefined;
  const head = single(one.phrase.toLowerCase().split(" ").at(-1)!);
  /** Rows with the kind in their own name. A food portioner is only a spoon to some. */
  const named = rows.some((row) => ENTRY.get(row.id)!.own.has(head));
  const soft: Item[] = [];
  const ok: Item[] = [];
  const open = new Map<Trait["what"], Item[]>();
  /** What it has to be, and says it isn't. */
  const other: { row: Item; missed: string }[] = [];
  for (const row of rows) {
    const no = one.no.map((trait) => ({ trait, says: says(row, trait, false) }));
    if (no.some((each) => each.says === "yes") || (refused && no.some((each) => each.says === "some") && !facesLeft(ENTRY.get(row.id)!, refused).length) || (sizes && !facesLeft(ENTRY.get(row.id)!, sizes).length)) continue;
    // A dispenser or a spare part goes with the thing and isn't one.
    if (partOf(row) && !one.phrase.includes(partOf(row))) continue;
    if (/^Cutlery kit/.test(row.title) && named && !/kit|cutlery|silverware|utensil/.test(one.phrase)) continue;
    if (close && /^(?:Parchment|.*dust pan)/i.test(row.title) && !/dust|liner|parchment|paper/.test(one.phrase)) continue;
    if (called && !/\bwrapped\b/.test(row.title) && !facesLeft(ENTRY.get(row.id)!, called).length) {
      soft.push(row);
      continue;
    }
    const only = one.only.map((ways) => ({ ways, says: ways.map((trait) => says(row, trait, true)) }));
    const miss = only.find((each) => !each.says.some((said) => said === "yes" || said === "some" || said === "unsaid"));
    if (miss) {
      other.push({ row, missed: orOf(miss.ways.map(({ name }) => name)) });
      continue;
    }
    const gap = only.find((each) => !each.says.some((said) => said === "yes" || said === "some"))?.ways[0]!.what ?? FIRST.find((what) => no.some((each) => each.says === "unsaid" && each.trait.what === what));
    if (gap && only.length && named && !ENTRY.get(row.id)!.own.has(head) && rows.length > 6) continue;
    if (gap) open.set(gap, [...(open.get(gap) ?? []), row]);
    else ok.push(row);
  }
  if (!ok.length && !open.size && soft.length) open.set(one.no.find(({ what }) => what === "Material")?.what ?? "Color", soft);
  const groups = [...open].map(([what, items]) => ({ title: unsaid()[what].title, items, head: unsaid()[what].head(items.length === 1) }));
  const only = one.only.filter((ways) => ways.every(({ word }) => word)).map((ways) => ways.map(({ word }) => word!));
  const name = capital(nameAsked(read(one.phrase)) || one.phrase);
  const base: Answer = { ...none(read(one.phrase)), core, ...(only.length && { only }) };
  const title = `${name}, ${limitsSaid(one)}`;
  const more = groups.map(({ title, items }) => ({ title, items }));
  if (ok.length) return close ? { ...base, near: ok, nearTitle: plain.nearTitle ?? CLOSE, more, left: true } : { ...base, found: ok, more, title, left: plain.left };
  if (groups.length) return { ...base, near: groups[0]!.items, nearTitle: groups[0]!.title, more: more.slice(1), head: groups[0]!.head, left: true };
  if (other.length) {
    // None of them is metal, and each says what it is. They stand under the one thing the list can't give.
    const missed = [...new Set(other.map((each) => each.missed))].map((name) => ({ title: notListed(name), items: other.filter((each) => each.missed === name).map((each) => each.row) }));
    return { ...base, only: undefined, near: missed[0]!.items, nearTitle: missed[0]!.title, more: missed.slice(1), head: `None of the ${lower(name)} listed ${/s$/.test(name) ? "are" : "is"} listed as ${other[0]!.missed}. Ask Evertrade.`, left: true };
  }
  const why = one.no.find((trait) => rows.length && rows.every((row) => says(row, trait, false) === "yes"));
  return { ...base, head: why ? everyIs(rows.length, lower(name), why.name === "foam" ? "foam" : why.name) : `Every one of the ${lower(name)} listed is ${orOf(one.no.map((trait) => trait.name))}. Ask Evertrade.`, left: true };
}
const spelledSize = (word: string) => spelled(numbersAt(word.replace(/in$/, " in"), false)?.all ?? []);
/** One thing on the list, with nothing in its name that isn't read. */
const isThing = (group: string) => (phrase: string) => {
  const ask = read(phrase);
  if (!ask.words.length || ask.codes.length || ask.mistyped.length || ask.not.length || ask.range.length || ask.withLid || ask.words.some((word) => LID_WORD.test(word))) return false;
  mend(ask);
  if ((!SIMILAR.some(([test]) => test.test(ask.words.join(" "))) && (ask.unknown.length || ask.words.some((word) => !VOCABULARY.has(word) && !DESCRIBING.has(word)))) || !/[a-z]/.test(ask.words.at(-1)!) || phrase.split(/[ -]/).some((word) => QUIET.has(word) && !/^(?:of|with|and|for|to|go|size|the|a)$/.test(word))) return false;
  if (ask.words.every((word) => DESCRIBING.has(word)) || reading(phrase).unsure || (!/ and /.test(phrase) && thingsIn(phrase).length > 1)) return false;
  const answer = oneThing(phrase, group);
  return !answer.chart && !answer.go && !answer.say && (answer.found.length > 0 || (answer.near.length > 0 && !/ not listed/.test(answer.nearTitle ?? ""))) && !answer.left;
};
function askedFor(typed: string, raw: string, group: string): Answer | undefined {
  const things = wantedIn(typed, isThing(group), (phrase) => ITEMS.some((one) => one.title.toLowerCase().includes(phrase)));
  if (!things || things.length > 12) return undefined;
  if (things.length === 1) return { ...heldTo(things[0]!, group), raw };
  const parts = things.map((one) => ({ title: [one.phrase, limitsSaid(one)].filter(Boolean).join(", "), answer: { ...heldTo(one, group), raw } }));
  return { raw, core: typed, found: [...new Set(parts.flatMap(({ answer }) => answer.found))], near: [], more: [], parts, left: parts.some(({ answer }) => !whole(answer)), order: true };
}
/* ---------- Headings that read as English ---------- */

/** Words that stand alone after "no": "no foam", "no lids", "no Karat". Any other word tells one kind from another and needs its thing: "no steak knives". */
const NO_ALONE = /^(?:styrofoam|cardboard|carton|wrap|wrapping|latex|powder|print|printing|scent|fragrance|dye|coating|hole|holes|cotton|rayon|nylon|fiberglass|kraft|silicone|bleach|chlorine|bpa)$/;
const LINE = /^(?:regal|dominion|windsor|camwear)$/;
const orLast = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} or ${all.at(-1)}` : all[0]!);
/** "Knives, no steak or plastic" is "Knives, no steak or plastic knives". */
function readsWell(title: string): string {
  if (/^Results for/.test(title)) return title;
  const [name = "", ...rest] = title.split(", ").reduce<string[]>((all, one) => {
    // "No foam, plastic or wood" is one part of the heading, and "4 oz, 8 oz and 12 oz cups" is another.
    const before = all.at(-1);
    if (before !== undefined && ((/^no /.test(before) && !/ or /.test(before) && !/^(?:no|not|none) | only$/.test(one)) || (all.length === 1 && /^[\d#½⅓⅔¼⅙⅑]/.test(before) && !/[a-z]{4}/i.test(before)))) return [...all.slice(0, -1), `${before}, ${one}`];
    return [...all, one];
  }, []);
  // "Glasses over 14 oz", "Trash bags up to 33 gal".
  const thing = plural(/([a-z-]+)(?: (?:over|under|up to|from|\d).*)?$/i.exec(name)?.[1]?.toLowerCase() ?? "");
  const alone = new Set<string>();
  const telling = new Set<string>();
  const others: string[] = [];
  for (const part of rest) {
    if (!/^no /.test(part)) {
      others.push(part.replace(/ handle only$/, " handles only"));
      continue;
    }
    for (const said of part.slice(3).split(/, | or /)) {
      const words = said.split(" ");
      const last = words.at(-1)!.toLowerCase();
      if (/\bhandles?$/.test(said)) alone.add(said.replace(/handle$/, "handles"));
      else if (LINE.test(last)) telling.add(capital(said));
      else if (/^(?:\d+ (?:compartment|ply)|dividers$)/.test(said) || BRAND.test(last) || BRANDED.test(last) || /scotch-brite/i.test(said)) alone.add(BRAND.test(said) ? capital(said) : said);
      else if (/^\d+$/.test(said)) {
        if (/″/.test(name)) telling.add(`${said}″`);
      } else if (/^[\d#½⅓⅔¼⅙⅑]/.test(said) && !/\d[a-z-]*\d{2}/i.test(said)) telling.add(said.replace(/ size$/, " size"));
      else if (NO_ALONE.test(last) || MATERIAL.test(last) || RESIN.test(last) || FEATURE.test(last) || FEATURE.test(single(last)) || KIND.test(single(last)) || GOODS.test(single(last)) || LID_WORD.test(single(last)) || /\d|^[A-Z]{2}/.test(said)) alone.add(said.replace(/\bhole$/, "holes"));
      else telling.add(said);
    }
  }
  // "No plastic or salad forks", "no beverage napkins or dispensers".
  const stuff = [...alone].filter((one) => MATERIAL.test(one));
  const kinds = telling.size ? [...stuff, ...telling] : [];
  const nouns = [...alone].filter((one) => !telling.size || !stuff.includes(one));
  // "Vinyl gloves, no small" says it once. "Knives, no steak knives" needs its noun: "no steak" is dinner.
  const plainly = kinds.every((one) => /^[\d#½⅓⅔¼⅙⅑]/.test(one) || /^(?:x*small|medium|x*large|x{1,2}[sl]|shallow|deep|heavy|thin|thick|tall|short|long|big|mini|jumbo|giant|regular|round|square|oval|rectangular|flat|domed?|wrapped|unwrapped|serrated|disposable|reusable|folding|colou?red|blank|custom|assorted)$/i.test(one) || MATERIAL.test(one) || /^[A-Z][a-z]+$/.test(one));
  const no = [...(kinds.length ? [plainly ? orLast(kinds) : `${orLast(kinds)} ${thing}`] : []), ...nouns];
  return [name.replace(/^(\d+-compartment )?(.*?)(\d+-compartment )/i, (_, first: string | undefined, before: string, last: string) => `${first ?? ""}${last}${before.toLowerCase()}`).replace(/^togo\b/i, "To-go"), no.length ? `no ${kinds.length && nouns.length > 1 ? no.join(", no ") : orLast(no)}` : "", ...others].filter(Boolean).join(", ");
}
/** What can stand beside a thing's name in a heading: how many, how big, with what, and what it can't be. */
const JOINS = /^(?:x|with|and|or|no|not|only|w|o|without|of|for|in|to|go|the|size|cs|cases?|cartons?|ctn|dz|doz|dozens?|packs?|pks?|boxes|bx|box|rolls?|sleeves?|pcs?|pieces?|each|ea|ct|count|bundles?|bags?|oz|ounces?|gal|gallons?|inch|inches|in|mm|qt|quarts?|comp|compartments?|made|from|china|japan|taiwan|free|them|half|full|quarter|third|a|an|one|two|three|four|five|six|ten|twelve)$/;
/** The part of a list, as they typed it when that reads as the name of something, and by its plain name when it doesn't. */
function partNamed(typed: string, answer: Answer): string {
  const title = typed.replace(LEAD, "").replace(/\s+(?:by|on|before|until|till)$/i, "").replace(/^[\s:,.–—-]+|(?:\s+(?:please|pls|plz|thanks|thx))?[\s?!.,:;–—-]+$|\s+(?:please|pls|plz|thanks|thx)$/gi, "").trim();
  const ask = read(title);
  const words = title.toLowerCase().match(/[a-z]+/g) ?? [];
  const known = (word: string) => JOINS.test(word) || OURS.has(word) || VOCABULARY.has(single(word)) || KIND.test(single(word)) || LID_WORD.test(single(word)) || Boolean(respell(single(word))) || (/less$/.test(word) && OURS.has(word.slice(0, -4)));
  const lone = /^(?:and|or|with|of|for|in|to|the)\b|\b(?:and|or|with|of|for|in|to|the|a|an|no|not)$/i;
  const measured = /\d in$/i.test(title);
  const talk = TALKING.test(title);
  if (title.length < 70 && (measured || ask.codes.length || !lone.test(title)) && !talk && !SAYS_NO.test(title) && (ask.codes.length || words.length < 5 || words.every(known))) return title;
  const own = understood(answer);
  if (own && !/^Results for/.test(own)) return own;
  // "Need aprons for 6 servers": the name of the thing, and the words in front of it that are part of the name.
  const wanted = read(answer.core);
  const spaced = title.split(/\s+/);
  const tokens = spaced.map((word) => word.replace(/^[^\w#]+|[^\w″"]+$/g, ""));
  const heads = tokens.map((word) => single(word.toLowerCase())).map((word) => !wanted.not.includes(word) && (KIND.test(word) || GOODS.test(word) || LID_WORD.test(word) || NAMED.test(word)));
  // "10 boxes 12 oz foam cups": the boxes are how many.
  tokens.forEach((word, i) => {
    if (heads[i] && i > 0 && i + 1 < tokens.length && /^\d+$/.test(tokens[i - 1]!) && /^(?:boxes|bags|box|bag)$/i.test(word) && heads.indexOf(true, i + 1) > 0) heads[i] = false;
  });
  const at = heads.lastIndexOf(true, heads.indexOf(true) + 1);
  if (at >= 0) {
    const measure = (word: string) => /^[#\d]/.test(word) || /^(?:oz|ounces?|gal|gallons?|inch|in|mm|ft|ply|mil|size|half|full|deep|cs|cases?|cartons?|dz|doz|dozens?|packs?|boxes|bx|rolls?|sleeves?|pcs?|x|of|and|with|for)$/i.test(word);
    const names = (word: string) => !TALKING.test(word) && !JOINS.test(word.toLowerCase()) && (/^x*[sml]$/i.test(word) || word.toLowerCase().split("-").every((one) => one === "t" || OURS.has(one) || VOCABULARY.has(single(one)) || respell(single(one))));
    const stays = (word: string) => !wanted.not.includes(single(word.toLowerCase())) && !SAYS_NO.test(word) && (measure(word) || names(word));
    let from = at;
    while (from > 0 && stays(tokens[from - 1]!)) from -= 1;
    while (from < at && /^(?:of|and|with|for|in|size|x|by)$/i.test(tokens[from]!)) from += 1;
    let to = at + 1;
    while (to < tokens.length && stays(tokens[to]!) && !(/^\d+$/.test(tokens[to]!) && /^(?:cs|cases?|bx|boxes|dz|dozen|guests|people)$/i.test(tokens[to + 1] ?? ""))) to += 1;
    while (to > at + 1 && (/^(?:of|and|with|for|size|x|by)$/i.test(tokens[to - 1]!) || (/^in$/i.test(tokens[to - 1]!) && !/^\d/.test(tokens[to - 2]!)))) to -= 1;
    const name = spaced.slice(from, to).join(" ").replace(/^[^\w#]+|[^\w″"')]+$/g, "");
    return name.length < 61 ? capital(name) : capital(plural(tokens[at]!.toLowerCase()));
  }
  return title.length < 61 ? `“${title}”` : "Something else you typed";
}
const SAYS_NO = /\b(?:avoid|omit|exclude|excluding|skip|minus|(?<!-)less|except|besides|hold|keep|leave|instead)\b|n['’]t\b/i;
const NAMED = /^(?:paper|sleeve|parchment|deli|insert|flute|ramekin|grater|kettle|knob|bucket|cooler)$/;
const TALKING = /\b(?:i|we|our|my|he|she|they|you|u|is|are|was|do|does|can(?= (?:i|we|you|u|they|he|she|my|it)\b)|could|would|need|want|get|give|send|looking|thinking|checking|running|gonna|ones?|like|same|old(?! fashioned)|new|again|good|following|before|after|price|cost|how|what|whats|when)\b/i;
/** Every heading, read once more as a person would. */
function worded(answer: Answer): Answer {
  const parts = answer.parts && worthNaming(answer.parts).map((part) => {
    const title = readsWell(partNamed(part.title, part.answer));
    return { title, answer: worded(part.answer) };
  });
  // Words with no thing in them get no rows of their own: "heavy ones for the bar".
  const plain = parts?.filter(({ title }) => !/^“(?!\d)/.test(title));
  if (parts && plain!.length && plain!.length < parts.length) {
    const also = parts.filter(({ title }) => /^“(?!\d)/.test(title)).map(({ title }) => title.slice(1, -1));
    return worded({ ...answer, parts: plain, also: [...(answer.also ?? []), ...also], found: [...new Set(plain!.flatMap((part) => part.answer.found))], left: true });
  }
  return { ...answer, ...(answer.title && { title: readsWell(answer.title) }), ...(parts && { parts }), ...(answer.held && { held: worded(answer.held) }) };
}
/** "Our espresso machine finally came in, what's your price on 8 oz paper cups": the first half isn't a thing to look for. */
function worthNaming(parts: NonNullable<Answer["parts"]>): NonNullable<Answer["parts"]> {
  const names = (title: string) => title.toLowerCase().split(/[^a-z]+/).map(single).some((word) => KIND.test(word) || GOODS.test(word) || LID_WORD.test(word)) || read(title).codes.length > 0;
  const kept = parts.filter(({ title }, i) => names(title) || UNLISTED.test(title.toLowerCase()) || !(CLAUSE.test(title) || (i > 0 && /^(?:would|will|can|could|do|does)\b/i.test(parts[i - 1]!.title) && /^(?:crack|break|melt|leak|hold|fit|work|last|warp|bend|stain|fade|rust)\b/i.test(title))));
  if (!kept.some(({ title }) => names(title))) return parts;
  return kept;
}
const CLAUSE = /^(?:(?:and|so|but) )?(?:i|we|our|my|he|she|they|you|u|can|could|would|is|are|do|does|it|just)\b/i;
/** "Aprons 2": how many, when no apron on the list is a 2 of anything. */
const COUNTED_AFTER = /(^|[,;.\n:] ?)((?:[a-z][a-z-]* ){0,3}[a-z]+s) (\d{1,3})(?=\s*(?:$|[,;.\n]))/gi;
/** "Serrated bread knife", "steak knives with pointed tips": a word for how one looks that no listing here prints. None of these can turn a sentence around. */
const LOOKS = "stemless|chinet|solo|dixie|hefty|vollrath|oxo|winco|rubbermaid|tablecraft|pyrex|corelle|victorinox|dexter|mercer|bounty|scott|kleenex|tork|georgia[- ]pacific|kirkland|reynolds|saran|ziploc|huhtamaki|waterproof|splashproof|stainproof|stain-resistant|heatproof|leakproof|serrated|pointed|pointy|rounded|precut|pre-cut|pre cut|curved|straight|sharp|stackable|stacking|nesting|insulated|ribbed|textured|frosted|etched|vintage|antique|fancy|elegant|modern|rustic|weighted|forged|stamped|tapered|footed|handled(?= [a-z])|soft|fluffy|absorbent|quilted|unscented|scented|glossy|matte|shiny|polished|brushed|cute|colorful|decorative|ergonomic|comfortable|sleek|slim|skinny|chunky|wide-mouth|narrow|seamless|crimped|fluted|slotted|woven|braided|looped|foldable|collapsible|telescoping|adjustable|industrial|commercial-grade|restaurant-grade|kid-size|kids|childrens|bulk-pack";
const PARTS_OF = "handles?|tips?|ends?|edges?|rims?|bases?|bottoms?|sides?|blades?|grips?|teeth|stems?|necks?|legs?|feet|walls?|corners?|mouths?|spouts?";
const LOOKING = new RegExp(`[,\\s]*\\b(?:and |but )?(?:not|no|nothing|none of (?:the|that|those)) (?:too |the |so |that )?(?:flimsy|cheapo?|crappy|junky|junk|wimpy|weak|ugly|scratchy|fragile|bendy)(?: (?:ones?|kinds?|stuff|type))?\\b|[,\\s]*\\b(?:ones? )?with (?:a |an |the )?(?:(?:${LOOKS}|long|short|big|small|thick|thin|wide|flat|round|sturdy|good|nice|strong|heavy|cool-touch|cool touch) )+(?:${PARTS_OF})\\b|[,\\s]*\\bwith (?:a |the )?(?:(?:clear|see-through|small) )?windows?\\b|\\b(?:${LOOKS})(?![\\w-])|\\b(?:long|short)[- ]handled?(?= [a-z])`, "gi");
/** The search without the words nobody can check, and those words. */
function plainer(query: string): { text: string; odd: string[] } | undefined {
  if (query.length > 1000) return undefined;
  const odd: string[] = [];
  const text = query.replace(LOOKING, (all, at: number) => {
    // "No serrated" is a no, and it's read as one.
    if (/\b(?:no|not|non|nothing|without|except|is|are|was|were|be|get|got)\s+(?:the |any |a |too )?$/i.test(query.slice(0, at)) || all.toLowerCase().split(/[^a-z]+/).some((word) => word && !/^(?:ones?|with|a|an|the|handles?)$/.test(word) && ENTRIES.some((entry) => entry.own.has(word)) && namesIn(word))) return all;
    odd.push(all.trim().replace(/^[,\s]+/, "").replace(/^ones? /i, ""));
    return " ";
  });
  return odd.length ? { text: text.replace(/\s+(?=[,.;])/g, "").replace(/ {2,}/g, " ").trim(), odd: [...new Set(odd)] } : undefined;
}
const NEGATED = /\b(?:no|not|nor|never|none|neither|without|skip|except|but|than|instead|cancel|hold|leave|drop|avoid|minus|free|only|stop|less|out|off|against|hate|dislike|allergic|allergy|ban(?:ned)?|(?:do|does|did|ca|wo|is|are|was)n['’]?t)\b|w\/o|[-(]/i;
const HANDLED = /\b(?:strainers?|dishers?|scoops?|skimmers?|scrapers?|brush(?:es)?|openers?|pans?|spoons?)\b[,\s]*(?:ones? )?with (?:a |an |the )?(?:long|short|big|small|good|sturdy) handles?\b/i;
/** "Hot cups 12 oz, sleeves, lids": the sleeves aren't on the list, and they're said to be missing. */
function missingToo(answer: Answer, query: string): Answer {
  if (!shows(answer) || answer.unclear || query.length > 1000 || NEGATED.test(query)) return answer;
  const told = JSON.stringify([answer.also ?? [], (answer.parts ?? []).map(({ title }) => title), answer.say ?? ""]).toLowerCase();
  const lost = query.split(/[,;\n&+]|\band\b/i).map((one) => stripAmounts(one, KNOWN).trim().replace(/[.!?]+$/, "")).filter((one) => {
    const words = one.toLowerCase().split(/\s+/);
    const last = words.at(-1) ?? "";
    return words.length < 3 && words.every((word) => /^[a-z-]{3,}$/.test(word)) && SPELLING.elsewhere(last) && !words.some((word) => KIND.test(single(word)) || LID_WORD.test(single(word))) && !told.includes(last);
  });
  return lost.length ? { ...answer, also: [...(answer.also ?? []), ...new Set(lost)], left: true } : answer;
}
/** Each size, color, material, shape and origin they asked for, without the ones they turned down. */
function askedTraits(text: string): { trait: Trait; words: string; at: number }[] {
  const out: { trait: Trait; words: string; at: number }[] = [];
  const low = text.toLowerCase();
  /** Where the last one ended, and whether they turned it down. "No red, blue or clear" turns down all three. */
  let end = -1;
  let refused = false;
  for (let i = 0; i < low.length; i += 1) {
    if (!/[a-z\d]/.test(low[i]!) || (i && /[a-z\d″"./-]/.test(low[i - 1]!))) continue;
    const hit = traitAt(low.slice(i));
    if (!hit) continue;
    const before = low.slice(0, i);
    const joined = end >= 0 && /^(?:[\s,&/]|\b(?:or|and|nor)\b)+$/.test(low.slice(end, i));
    refused = /\b(?:no|not|non|without|nor|neither|except|but|skip|than|avoid|minus|never|none|hold|w\/o)\s+(?:the |any |a )?$/.test(before) || (joined && refused) || (!joined && /\b(?:or|and)\s+$/.test(before));
    if (!refused) out.push({ trait: hit.trait, words: text.slice(i, i + hit.length), at: i });
    i += hit.length - 1;
    end = i + 1;
  }
  return out;
}
/** "Black plastic cutlery": with no black here, the plastic comes closest, not the steel. */
function sameStuff(answer: Answer, query: string): Answer {
  if (!answer.near.length || answer.found.length || answer.parts || query.length > 200 || NEGATED.test(query.replace(/\bnot \w+\s*$/i, ""))) return answer;
  const material = askedTraits(query).filter(({ trait }) => trait.what === "Material");
  if (material.length !== 1) return answer;
  const same = answer.near.filter((one) => saysOf(one, material[0]!.trait, false) === "yes");
  return same.length ? { ...answer, near: same } : answer;
}
/** "Serving trays, square not round": no tray here says square, so the trays come closest, and it says why. */
function without(query: string, group: string): Answer | undefined {
  if (query.length > 200) return undefined;
  const asked = askedTraits(query).filter(({ trait }) => trait.what !== "Size");
  if (!asked.length || asked.length > 2) return undefined;
  let text = query;
  for (const { words, at } of [...asked].reverse()) text = `${text.slice(0, at)}${text.slice(at + words.length)}`;
  // The paper in "deli paper" is the thing, and not what it's made of.
  if (asked.some(({ words }) => /^(?:paper|glass|foil)$/i.test(words))) return undefined;
  const rest = answered(text.replace(/^[\s,]+|\b(?:only|just)\b/gi, "").replace(/(?:,\s*)? or (?=\s|$|,)/gi, " ").replace(/\s+(?=[,.;])|,\s*(?=not?\b)/g, " ").replace(/ {2,}/g, " ").trim(), group);
  if (!shows(rest) || rest.unclear || rest.parts || rest.chart || rest.held || rest.go) return undefined;
  const all = [...rest.found, ...rest.near, ...rest.more.flatMap(({ items }) => items)];
  if (!all.length || all.some((one) => asked.some(({ trait }) => saysOf(one, trait, false) !== "unsaid"))) return undefined;
  return { ...rest, title: undefined, found: [], near: all, more: [], nearTitle: notListed(asked[0]!.trait.what), say: rest.say && rest.say !== rest.head ? rest.say : `None of these say “${asked.map(({ words }) => words).join("” or “")}”.`, left: true };
}
/** "Hair nets, brown or black": one that's black is one of the two they asked for. */
function eitherOne(query: string, group: string): Answer | undefined {
  if (query.length > 200 || !/ or /i.test(query)) return undefined;
  const [one, two, ...rest] = askedTraits(query).filter(({ trait }) => trait.what !== "Size");
  if (!one || !two || rest.length || one.trait.what !== two.trait.what || !/^,? or $/i.test(query.slice(one.at + one.words.length, two.at))) return undefined;
  const tries = [one, two].map(({ words }) => answered(`${query.slice(0, one.at)}${words}${query.slice(two.at + two.words.length)}`, group));
  const right = tries.filter((answer) => answer.found.length && !answer.unclear && !answer.held && !answer.parts && !answer.chart);
  if (NEGATED.test(query.slice(0, one.at)) || !right.length || tries.some((answer) => answer.unclear)) return undefined;
  return { ...right[0]!, title: undefined, found: [...new Set(right.flatMap((answer) => answer.found))] };
}
const shows = (answer: Answer) => some(answer) || Boolean(answer.parts);
const searchText = (query: string, group: string): Answer => {
  const answer = sameStuff(missingToo(answered(query, group), query), query);
  const longer = HANDLED.test(query) ? plainer(query) : undefined;
  const instead = longer && answered(longer.text, group);
  if (instead && shows(instead) && !instead.unclear && !instead.parts) return worded(unsaidOf(instead, answer.raw, longer.odd));
  const either = !answer.found.length && !answer.parts && !answer.chart && !answer.go && !answer.unclear ? eitherOne(query, group) : undefined;
  if (either) return worded({ ...either, raw: answer.raw });
  if (shows(answer) || answer.go || query.length > 1000) {
    // "Aprons, vinyl, waterproof": the word nobody can check shouldn't cost them the vinyl.
    const loose = answer.also?.length && !answer.go ? plainer(query) : undefined;
    const tight = loose && answered(loose.text, group);
    if (tight && shows(tight) && !tight.unclear && (tight.also?.length ?? 0) < answer.also!.length) return worded(unsaidOf(tight, answer.raw, loose.odd));
    return worded(answer);
  }
  const counted = query.replace(COUNTED_AFTER, (all, before: string, name: string, many: string) => (namesIn(name) ? `${before}${many} ${name}` : all));
  const again = counted === query ? answer : answered(counted, group);
  if (shows(again)) return worded({ ...again, raw: answer.raw });
  // "Wax paper or parchment": either will do, and only one of them is here.
  if (/ or /i.test(query) && !NEGATED.test(query)) {
    const either = answered(query.replace(/ or /gi, ", "), group);
    if (shows(either) && !either.unclear) return worded({ ...either, raw: answer.raw, left: true });
  }
  const plain = plainer(query);
  const rest = plain && answered(plain.text, group);
  if (rest && / listed (?:is|are) /.test(rest.head ?? "") && !shows(rest)) return worded({ ...rest, raw: answer.raw });
  if (!rest || !shows(rest) || rest.unclear) {
    const bare = without(query, group);
    return worded(bare ? { ...bare, raw: answer.raw } : answer);
  }
  return worded(unsaidOf(rest, answer.raw, plain.odd));
};
/** "Trash bags, no regular trash bags": no trash bag says it's regular, so nobody can tell which ones that leaves. */
const REGULAR = /\b(?:no|not|without|except|skip|(?:do not|don['’]?t) (?:want|need|send))(?: (?:the|any|your|those))* (regular|normal|standard|ordinary|usual|typical|basic) ((?:[a-z-]+ ){0,2}[a-z]+)/i;
function unprinted(query: string): boolean {
  const [no, word, about = ""] = REGULAR.exec(query) ?? [];
  if (!no) return false;
  const kinds = (said: string) => (said.toLowerCase().match(/[a-z]+/g) ?? []).map(single).filter((one) => KIND.test(one) || LID_WORD.test(one));
  const wanted = kinds(query.replace(no, " "));
  const mine = /^(?:ones?|kinds?|types?)\b/i.test(about) ? wanted : kinds(about);
  if (!mine.some((one) => wanted.includes(one))) return false;
  return !ITEMS.some((one) => new RegExp(`\\b${word}\\b`, "i").test(`${one.title} ${one.detail ?? ""}`) && mine.some((kind) => one.title.toLowerCase().includes(kind)));
}
/** Whether none of these rows is what they turned down under another name: "no scoops, just dishers". */
function apartFrom(answer: Answer, off: string[], group: string): boolean {
  const mine = answer.parts ? answer.parts.flatMap((part) => rowsOf(part.answer, true)) : rowsOf(answer, true);
  return off.every((one) => {
    const gone = searchText(one, group);
    return !some(gone) || gone.unclear === true || !rowsOf(gone, true).some((row) => mine.includes(row));
  });
}
/** A line that got lost beside a no to something else is looked up on its own, and put back in its place. */
function regained(answer: Answer, query: string, group: string, left: (alone: Answer) => Answer | undefined): Answer {
  const at = (title: string) => {
    const from = query.toLowerCase().indexOf(title.toLowerCase());
    return from < 0 ? Infinity : from;
  };
  if (answer.also!.length > 12) return answer;
  // "Tongs, no forks, plus forks": forks are in a no too, so nobody can tell.
  const turned = new Set((query.toLowerCase().match(/\b(?:no|not|without|except|skip) [^,;.\n]+/g) ?? []).flatMap((no) => no.split(/[^a-z]+/).map(single)));
  const back: NonNullable<Answer["parts"]> = [];
  const also = answer.also!.filter((title) => {
    if (at(title) === Infinity || (title.toLowerCase().match(/[a-z]+/g) ?? []).map(single).some((word) => (KIND.test(word) || LID_WORD.test(word)) && turned.has(word)) || /\b(?:no|not)\b/i.test(title)) return true;
    const found = beforeLast(title, group);
    const alone = some(found) ? left(found) : undefined;
    if (!alone || !some(alone) || alone.left || alone.unclear || alone.parts || alone.held) return true;
    back.push({ title, answer: alone });
    return false;
  });
  if (!back.length) return answer;
  const parts = [...answer.parts!, ...back].sort((a, b) => at(a.title) - at(b.title) || 0);
  const next: Answer = { ...answer, parts, found: [...new Set([...answer.found, ...back.flatMap((part) => part.answer.found)])], left: also.length > 0 || parts.some((part) => Boolean(part.answer.left)) };
  if (also.length) next.also = also;
  else delete next.also;
  return next;
}
/** Words about the item itself, or about something beside it: "how many in a box", "lids for this". */
const STILL = /\b(?:how many|how much|per|(?:in|by) (?:a|an|the|each)|(?:is|are|does|do|can|will) (?:it|this|that|they|these|those)|comes? in|for (?:this|that|these|those|it|them)|fits?|goes? with|match(?:es)?|also|too|plus|as well|along with|with (?:this|that|it|these|those|them)|besides)\b/i;
const TAKES_BACK = /^(?:(?:oh|oops|sorry|wait|actually|hmm|no wait|my bad|my mistake|(?:i |we )?(?:meant|mean)|make (?:it|that))\b[\s,.!-]*)+/i;
/** Before the preview: true when their words turn down the item in the question, move on from it, or name only something else on the list. It only ever asks. */
export function turnsDown(asked: string, rows: [label: string, value: string][]): boolean {
  // "Forks, no knives, straws" wants the straws, here as in the results.
  const [, own = asked, yes, no] = /^([\s\S]*?) \((?:(I want )|(no ))[^()]*\)$/.exec(asked) ?? [];
  const list = afterNo(own, AFTER_NO);
  // "No foam actually", "sorry, i meant 6 inch deep": the talk around it isn't part of it.
  const typed = (list ? ways(list, AFTER_NO.thing)[yes ? "yes" : no ? "no" : "before"] : asked).replace(TAKES_BACK, "").replace(/[\s,]+(?:actually|sorry|instead|my bad|please|pls|thanks|thank you)[\s,.!]*$/i, (all) => (/instead/i.test(all) ? all : "")).replace(/[\s,]+(?:actually|sorry|my bad)\b[\s,]*/gi, " ");
  if (refusesIt(typed, rows)) return true;
  const [code, title] = ["Code", "Item"].map((name) => rows.find(([label]) => label === name)?.[1]);
  const mine = ITEMS.filter((one) => one.title === title && (!code || one.codes?.some(([, each]) => each === code)));
  const lines = mine.flatMap((one) => linesOf(one).filter((line) => !code || line.code === code));
  if (lines.length && printedNos(typed, namesAThing).nos.some((no) => no.sure && lines.every(no.has))) return true;
  // Only a size, and not one this comes in.
  const [, n, unit] = /^(?:the |a |in |size )*(\d+(?:\.\d+)?|\d* ?[½¼¾⅓⅔⅛⅜]|\d+ \d\/\d) ?(oz|ounces?|″|"|in(?:ch(?:es)?)?|mm|gal(?:lons?)?)(?: (?:deep|size|sized|ones?|long|wide))*[\s.!]*$/i.exec(typed.trim()) ?? [];
  if (n && unit && lines.length) {
    const said = `${Number(decimal(n.replace(/^(?=[½¼¾⅓⅔⅛⅜])/, "0")))} ${/^o/i.test(unit) ? "oz" : /^mm/i.test(unit) ? "mm" : /^g/i.test(unit) ? "gal" : "in"}`;
    if (lines.some((line) => /\d (?:oz|in|mm|gal)\b/.test(line.text)) && !lines.some((line) => new RegExp(`(?<![\\d.])${said.replace(".", "\\.")}\\b`).test(line.text))) return true;
  }
  if (STILL.test(typed) || typed.length > 400) return false;
  if (!mine.length) return false;
  // "2 boxes" is how many, not what.
  const said = typed.replace(/\b(?:\d+|an?|one|two|three|four|five|six) (?:more )?(?:cs|cases?|boxe?s?|bags?|packs?|cartons?|rolls?|sleeves?)\b(?! of\b)(?=\s*(?:please|pls|thanks|by|for|[,.;!?]|$))/gi, " ");
  if (!/[a-z\d]/i.test(said)) return false;
  const answer = search(said);
  if (answer.left || answer.unclear || answer.parts?.some((part) => part.answer.left)) return false;
  const named = answer.parts ? answer.parts.map((part) => part.answer) : [answer];
  const shown = named.flatMap((one) => [...one.found, ...rowsOf(one, true), ...one.more.flatMap((more) => more.items)]);
  // The same item in another size is something else too: "the 16 oz please" under a 12 oz cup.
  return shown.length > 0 && !named.some((one) => mine.some((row) => shown.includes(row) && (!code || codesLeft(row, one).some(([, each]) => each === code) && (!codesAsked(row, one).length || codesAsked(row, one).some(([, each]) => each === code)))));
}
const LEAST_PACKED = /,?\s*\b(?:(?:with )?(?:no|not) (?:fewer|less) than|at least|min(?:imum)?(?: of)?) (?:\d+|two|three|four|five|six|eight|ten|twelve) (?:per|to a|in a|a|each) (?:pack|sleeve|case|box|bag)\b|(?<=\b(?:no|not|without) [a-z][a-z -]+) \d+[ -]?(?:pack|pk)\s*$/i;
/** Why they don't want it isn't part of what they don't want: "no foam, our customers hate styrofoam", "not latex cuz im allergic". */
const WHY = new RegExp(
  `(\\b(?:no|not|non|without|w/o|never|(?:do not|don['’]?t) (?:want|need|send))\\b[^;.\\n]*?)(${[
    ",?\\s+(?:because|'?cause|cuz|coz|cos|bc|b/c|since|due to|on account of|as (?=(?:we|i|our|my|they|the)\\b))(?![a-z])[^,;.\\n]*",
    "\\s*[,;(–—-]+\\s*(?:our|my|the|some) (?:[a-z]+ )?(?:customers?|guests?|clients?|kids|boss|owner|staff|people|crew|diners|regulars|parents|chef|cook|manager|church|school|health dep(?:artmen)?t|mayor|law|island)\\b(?: (?:all|really|just|always|also))* (?:hates?|hated|dislikes?|(?:do|does)(?: not|n['’]?t) (?:like|allow|want)|dont like|complain(?:s|ed)?|can['’]?t (?:stand|have)|(?:is|are|got) (?:allergic|sick|tired|against)|banned|bans|said no|says no|won['’]?t (?:use|allow|take))\\b[^,;.\\n]*",
    "\\s*[,;(–—-]+\\s*(?:we|i|they)(?:['’]ve|['’]?re|['’]?m| have| are| am| all| just| already| really| finally)* (?:switched|switching|hate|dislike|don['’]?t (?:like|use|allow)|moved (?:away|off|on)|stopped|quit|gave up|got rid|allergic)\\b(?! (?:to|from) [a-z]+ (?:cups?|plates?|bags?|gloves?))[^,;.\\n]*",
  ].join("|")})`,
  "gi",
);
/** "100 per box" is one way to pack, not a thing of its own, and "foil pans full deep, lids for them" is pans with their lids. */
const JOINED: [RegExp, string][] = [
  // Two words for one thing, so a no takes both.
  [/(?<=\b(?:no|not|without|skip|on)\b[^\n]*)\bhair net(s?)\b|\bhair net(s?)\b(?=[^\n]*\b(?:no|not)\b)/gi, "hairnet$1$2"],
  [/\bnot needed (?:this time|this week|this month|right now|for now|today)\b/gi, "not needed"],
  [/(^|[.;\n]\s*)no,? thanks? (?:on|to|for) ([^,;.\n]+), ([^,;.\n]+?) (?:please|pls|plz)(?=\s*(?:$|[.;\n]))/gi, "$1$3, no $2"],
  [/\bno,? thanks? (?:on|to|for) (?=[a-z])/gi, "no "],
  // They've run out, so it's what they want.
  [/(^|[.;\n]\s*)no ([a-z][a-z ]{2,30}?) (?:left )?on the shelf, (?:i |we )?need (\d+ (?:cs|cases?|boxe?s?|packs?|dozen|dz))\b(?=\s*(?:$|[.;\n]))/gi, "$1need $3 $2"],
  [/(\b(?:no|not|without|w\/o|skip) (?:the |any |in )?paper )(?:wrappers?|wrapping)\b(?! \w*straws?\b)/gi, "$1wrapped"],
  [/(?<=[a-z]\w* )(\d[\d,]*) (?:pcs? |ct )?(?:per|to a|in a) (?:box|bx)\b/gi, "$1/box"],
  [/(\b(?:foil|alumi?num|steam table|hotel|half|full)(?: size)?(?: foil)? pans?\b[^,;.\n]*),? (?:and )?((?:lids|covers|tops)) (?:for|to fit|that fit) (?:them|those|these|it)\b/gi, "$1 with $2"],
];
/** "Cutting boards, no red cutting boards" turns down the red ones. */
const SAME_KIND = /\b([a-z]{3,} ([a-z]{3,}))\b((?:[ ,][^\n;]{0,120}?)?[ ,](?:no|not|without|except) (?:the |any |[^\n;]{1,80}? n?or )?)((?:[\w./"-]+ ){1,3})\1\b/gi;
const kindOnce = (typed: string): string => {
  const next = typed.replace(SAME_KIND, (all, kind: string, thing: string, no: string, like: string, at: number) => (like.trim().split(" ").some(namesAThing) ? all : `${kind}${no}${namesAThing(thing) && !(/\d/.test(like) && !/\b(?:no|not|n?or)\b.*\b(?:no|not|n?or)\b/i.test(no) && /^[\s.!]*$/.test(typed.slice(at + all.length))) ? like + thing : like.trim()}`));
  return next === typed ? typed : kindOnce(next);
};
const joinedUp = (typed: string) => (typed.length > 1500 ? typed : kindOnce(JOINED.reduce((all, [way, put]) => all.replace(way, put), typed)));
const withoutWhy = (typed: string) => (typed.length > 1500 ? typed : typed.replace(WHY, (all, no: string, why: string) => (/\d|\b(?:need|send|order|bring|get|just|only|instead)\b/i.test(why) ? all : no)));
/** Glasses by code. Libbey's are often three digits, which anywhere else are a count or a size. */
const GLASS_CODES = new Map(ITEMS.filter((one) => one.group === "glass").flatMap((one) => (one.codes ?? []).map(([, code]) => [flat(code), one] as const)));
/** "Libbey 232", "232 glass", "glass #232", "Libbey 232 hi-ball": the code of the one glass all of it names. "232 glasses" is how many, and "glass no 5126" turns it down. */
function glassNamed(query: string): string | undefined {
  if (query.length > 120 || /\n/.test(query) || /^\W*\d+\s+(?:libbey\s+)?(?:drinking\s+)?(?:glasses|libbeys)\b/i.test(query)) return;
  const words = tidy(query).replace(LEAD, "").replace(TAIL, "").replace(HOW_MANY, " ").replace(/\b(?:no\.|number|num|code|item|model|style)\s*#?\s*(?=\w*\d)/gi, " ").toLowerCase().split(/[\s,:#()"″]+/).map((word) => word.replace(/^[.-]+|[.?!-]+$/g, "")).filter(Boolean);
  const codes = words.filter((word) => GLASS_CODES.has(flat(word)));
  const one = GLASS_CODES.get(flat(codes[0] ?? ""));
  if (codes.length !== 1 || !one || words.length < 2) return;
  const own = new Set(`${one.title} ${one.size ?? ""}`.toLowerCase().split(/[\s,]+/));
  return words.every((word) => word === codes[0] || /^(?:libbey|libby|glass|glasses|glassware)$/.test(word) || own.has(word)) ? codes[0] : undefined;
}
/** "Libbey 232, Libbey 159": a list where every line names one glass. */
function glassesNamed(query: string, group: string): Answer | undefined {
  if (query.length > 1500 || !/libb[ey]|glass/i.test(query)) return;
  const lines = cutsOf(query, KNOWN).map((cut) => cut.text);
  const codes = lines.map((line) => glassNamed(line) ?? (GLASS_CODES.has(flat(line)) ? line : undefined));
  if (new Set(codes).size < 2 || new Set(codes).size < codes.length || !codes.every(Boolean)) return;
  const raw = query.trim();
  const answer = search(codes.join(", "), group);
  return { ...answer, raw, parts: answer.parts?.map((part, i) => ({ title: lines[i]!, answer: { ...part.answer, raw } })) };
}
/** Whatever they typed is held against what the list prints, and read once more without its last few words when that's what stood in the way. */
export const search = (query: string, group = ""): Answer => {
  const glass = glassNamed(query);
  if (glass) return { ...search(glass, group), raw: query.trim() };
  const glasses = glassesNamed(query, group);
  if (glasses) return glasses;
  const one = joinedUp(query);
  if (one !== query) {
    const next = asSaid(search(one, group), query.trim(), one.trim());
    const said = (title: string) => (/hair net/i.test(query) ? title.replace(/hairnet/g, "hair net").replace(/Hairnet/g, "Hair net") : title).replace(/(\d)\/box\b/g, "$1 per box");
    return { ...next, ...(next.title && { title: said(next.title) }), ...(next.also && { also: next.also.map(said) }), ...(next.out && { out: next.out.map(said) }), ...(next.parts && { parts: next.parts.map((part) => ({ ...part, title: said(part.title) })) }) };
  }
  const plain = withoutWhy(query);
  if (plain !== query && /[a-z]/i.test(plain)) {
    const next = asSaid(search(plain, group), query.trim(), plain.trim());
    const { typed, marked, names } = readAs(query);
    return lastLook(next, typed, namedNos(typed, typed, names), marked, typed, names) ?? { ...none(read(query)), raw: query.trim(), head: CANT_TELL, left: true };
  }
  const kind = group && onlyTurned(query, group);
  if (kind) return kind;
  const list = query.length > 1500 ? undefined : afterNo(query, AFTER_NO);
  return nosSaid((list && readList(list, query, group)) ?? readPlain(query, group));
};
function readPlain(query: string, group: string): Answer {
  const answer = foundBy(query, group);
  // A page of pasted text is read once.
  if (query.length > 1500) return answer;
  const { rest, nos } = printedNos(query, namesAThing);
  const breaks = (answer.parts ?? [{ title: "", answer }]).some((part) => (part.title ? nosFor(part.title, nos, answer) : nos).some((no) => no.sure && everyRow(part.answer).some((one) => linesOf(one).every(no.has))));
  if (!nos.length || rest === query || !/[a-z]{3}/i.test(rest) || (saidPlainly(answer) && !breaks && !nos.some((no) => no.only))) return answer;
  // "Every one of the forks listed is stainless steel" stands. Only a size or a pack is ever one of several.
  if ((/^(?:All|Both|Every one|The one|None) |doesn't say/.test(answer.head ?? "") || / not listed/.test(answer.nearTitle ?? "")) && nos.some((no) => !no.sure && !/^[\d.,]+$/.test(no.said))) return answer;
  return withoutPrinted(rest, nos, query, group) ?? answer;
}
/** The nos beside one line of an order, or all of them when they stand beside none of it. */
const nosFor = (title: string, nos: PrintedNo[], { parts = [] }: Answer): PrintedNo[] => {
  const beside = (name: string, no: PrintedNo) => no.beside !== undefined && flat(name).length > 2 && flat(no.beside).includes(flat(name).replace(/no.*$/, ""));
  return nos.filter((no) => beside(title, no) || !parts.some((part) => beside(part.title, no)));
};
/** What each kind on the rail is called in a search. */
const CALLED: Record<string, string> = { cups: "cups", lids: "lids", takeout: "containers", plates: "plates", paper: "napkins", straws: "straws", bags: "trash bags", bags2: "bags", wraps: "foil", pans: "pans", glass: "glasses", tumblers: "tumblers", flatware: "silverware", knives: "knives", tools: "tongs", gloves: "gloves", cleaning: "brushes" };
/** "No 55 gal" typed inside Trash bags: all of that kind, without them. */
function onlyTurned(query: string, group: string): Answer | undefined {
  if (query.length > 200 || !/^\W*(?:(?:but|and|please|pls|just|nothing|anything|with|that|is|are) )*(?:no|not|non|without|w\/o|except|nothing|minus|skip|(?:don['’]?t|dont|do not) (?:want|need))\b/i.test(query)) return undefined;
  const { nos, wanted } = nosIn(query);
  const printed = printedNos(query, namesAThing);
  const { typed, marked, names } = readAs(query);
  if (!(printed.nos.length && !/[a-z\d]/i.test(printed.rest)) && (wanted.size || !nos.length)) return undefined;
  const by = search(`${CALLED[group]} ${query.trim()}`, group);
  if (by.unclear || by.parts || by.choose) return undefined;
  // "No foam cups" in Cups is the foam ones. "No straws" in Cups takes nothing away.
  const things = new Set(nos.filter(({ words }) => words.some(namesAThing)).flatMap(({ words }) => rowsOf(search(words.join(" "), group), true)));
  const all = { ...none(read(by.core)), raw: query.trim(), found: ITEMS.filter((one) => one.group === group && !things.has(one)) };
  const kept = lessPrinted(checked(obeyed(all), (by.rules ?? []).map((rule) => ({ ...rule, of: [] }))), printed.nos);
  const next = kept && some(kept) ? lastLook(kept, typed, namedNos(typed, typed, names), marked, typed, names) : undefined;
  if (!next || !some(next) || (!next.noCodes?.length && !next.noSizes?.length && everyRow(next).length === GROUPS.find((one) => one.id === group)!.count && !(saidPlainly(by) && nos.some(({ words }) => words.some(namesAThing))))) return undefined;
  const said = /, ((?:no|not) .+)$/.exec(by.title ?? "")?.[1];
  const name = GROUPS.find((one) => one.id === group)!.name;
  // "No Japan": a listing that doesn't say where it's from stands apart.
  const origin = GAPS.find((one) => one.name === "origin")!.gap;
  const unsaid = /made in/.test(said ?? "") ? next.found.filter((one) => !origin.says(one) && !factsOf(one).madeIn) : [];
  if (unsaid.length && unsaid.length < next.found.length) return { ...next, title: `${name}, ${said}`, found: next.found.filter((one) => !unsaid.includes(one)), more: [...next.more, { title: origin.title, items: unsaid }] };
  return { ...next, title: said ? `${name}, ${said}` : resultsFor(query.trim()) };
}
/** Every line says what was kept out of it: "silverware forks, no Dominion". */
function nosSaid(answer: Answer): Answer {
  const words = (text: string) => text.toLowerCase().split(/[^a-z\d″.]+/);
  const says = (title: string) => /\b(?:no|not|non|without|nothing|except|minus|w\/o|free|only)\b/i.test(title);
  const kept = (one: Answer): string => {
    const { not } = read(one.core);
    const codes = (one.noCodes ?? []).flatMap((code) => ITEMS.flatMap((row) => row.codes ?? []).find(([, mine]) => flat(mine) === code)?.[1] ?? []);
    const about = not.some((word) => !namesAThing(word)) ? /, ((?:no|not) .+)$/.exec(understood({ ...one, title: undefined, found: one.found.length ? one.found : everyRow(one) }) ?? "")?.[1] : undefined;
    return about ?? (codes.length && codes.length < 4 ? `no ${orLast(codes)}` : "");
  };
  if (answer.parts) {
    // "Paper cups and hair nets are not needed, send tongs": a line that's only nos has none of them under it.
    const off = (title: string) => (/^no .+ (?:and|or) [^,;]+$/i.test(title) && new RegExp(`${title.slice(3).replace(/[^\w ]/g, ".").replace(/hair nets?/g, "hair ?nets?")} (?:are|is|r)\\b`, "i").test(answer.raw) ? title.slice(3).split(/ (?:and|or) /i) : []);
    const lines = answer.parts.filter(({ title, answer: mine }) => {
      const names = off(title);
      const gone = new Set(names.flatMap((name) => rowsOf(search(name), true)));
      return !names.length || !names.every((name) => name.split(" ").some(namesAThing)) || !everyRow(mine).some((one) => gone.has(one));
    });
    const told = answer.parts.filter((part) => !lines.includes(part)).map(({ title }) => title.slice(3));
    if (told.length && lines.length) return nosSaid({ ...answer, parts: lines, found: answer.found.filter((one) => lines.some((part) => part.answer.found.includes(one))), out: [...(answer.out ?? []), ...told] });
    const parts = answer.parts.map((part) => {
      const said = says(part.title) || (answer.choose && !answer.choose.picked) ? "" : kept(part.answer);
      const title = said ? `${part.title}, ${said}` : part.title;
      if (some(part.answer)) return { ...part, title };
      const off = /\b(?:no|not) ([^,]+)$/i.exec(title)?.[1];
      return { ...part, title, none: off && words(off).some(AFTER_NO.tells) ? `None listed that aren't ${off}.` : off ? "None listed apart from those." : "None listed." };
    });
    return { ...answer, parts };
  }
  if (answer.title) {
    const said = says(answer.title) || /^Results for/.test(answer.title) ? "" : kept(answer);
    return said ? { ...answer, title: `${answer.title}, ${said}` } : answer;
  }
  // A chart's heading is a sentence about lids, so it stands below that.
  const said = answer.chart && !answer.out && !says(heading(answer, "")) ? kept(answer).replace(/^(?:no|not) /, "") : "";
  return said ? { ...answer, out: [said] } : answer;
}
const SIZED_BY = /^(?:oz|ounces?|inch|inches|in|mm|gal|gallons?|mic|mil|ply)$/;
const AFTER_NO = {
  thing: (word: string) => namesAThing(word) && (word === "glasses" || !tells(single(word))),
  tells: (word: string) => tells(single(word)) || LETTER[word] !== undefined || SIZED_BY.test(word) || /^\d[\d./]*(?:oz|in|inch|mm|gal|mic|mil|ply)$|^\d+x\d+$/.test(word) || /^(?:dome|domed|flat|round|square|shallow|deep|perforated|biodegradable|compostable|karat|cambro)$/.test(word),
  counted: (text: string) => stripAmounts(text, KNOWN) !== text.replace(/[^\S\n]+/g, " ").trim(),
};
/** "Forks, no knives, straws": the straws are wanted, and the knives are said to be left out. A joined list is asked about. */
function readList(list: AfterNo, query: string, group: string): Answer | undefined {
  const { yes, before } = ways(list, AFTER_NO.thing);
  const next = search(list.open ? before : yes, group);
  if (!some(next) || next.unclear) return undefined;
  if (list.open) {
    // What may be turned down waits until they've said, when it's one of these: "cups, no foam, plastic".
    const sure = search(ways(list, AFTER_NO.thing).no, group);
    const all = (one: Answer) => (one.parts?.map((part) => part.answer) ?? [one]).flatMap(everyRow);
    const kept = new Set(all(sure));
    const less = all(next).some((one) => !kept.has(one));
    const as = less ? (sure.found.length || sure.chart || sure.parts ? { ...asSaid(sure, query.trim(), ways(list, AFTER_NO.thing).no.trim()), title: next.title, ...(sure.parts && { parts: sure.parts.map((part, at) => ({ ...part, title: next.parts?.length === sure.parts!.length ? next.parts[at]!.title : part.title })) }) } : { ...none(read(query)), raw: query.trim(), head: "That can be read two ways.", left: true }) : asSaid(next, query.trim(), before.trim());
    return { ...as, ...(less && { say: `Left out until you choose: ${list.open.said}.` }), choose: { said: list.open.said } };
  }
  const as = asSaid(next, query.trim(), yes.trim());
  const told = [as.title ?? "", ...(as.parts ?? []).map((part) => part.title)].some((title) => /\b(?:no|not)\b/i.test(title));
  return told ? as : { ...as, out: [...new Set([...(as.out ?? []), list.off])] };
}
/** The same search once they've said which way they meant it. */
export function choose(answer: Answer, picked: "yes" | "no", group = ""): Answer {
  const list = afterNo(withoutWhy(answer.raw), AFTER_NO);
  if (!list?.open) return answer;
  const text = ways(list, AFTER_NO.thing)[picked];
  return { ...asSaid(search(text, group), answer.raw, text), choose: { said: list.open.said, picked } };
}
/** What the question says of it: "Do you want straws, or no straws?" */
export const choiceSaid = (picked: "yes" | "no", said: string) => (picked === "yes" ? `I want ${said}` : `no ${said}`);
const namesAThing = (word: string) => KIND.test(single(word.toLowerCase())) || LID_WORD.test(single(word.toLowerCase()));
/** It says plainly what fits. */
const saidPlainly = (answer: Answer): boolean => some(answer) && !answer.left && !answer.unclear && (answer.parts ? !answer.also && answer.parts.every((part) => saidPlainly(part.answer)) : answer.found.length > 0 || answer.chart !== undefined);
const COUNTED = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** "Bread knife 10 not 12": a bread knife in 10, and then not the 12. Nothing when that reads no better. */
function withoutPrinted(rest: string, nos: PrintedNo[], query: string, group: string): Answer | undefined {
  // "98 mm lids no 1,000 per case" is about lids, not the cups they go on.
  const packs = nos.filter((no) => no.pack !== undefined);
  const lids = packs.length && /\blids?\b/i.test(rest) && !/\b(?:cups?|containers?|bowls?|pans?)\b/i.test(rest);
  const base = (lids ? justLids(`${rest}, no cups`, group) : undefined) ?? search(rest, group);
  // A word some listing has, in an order of several things, may be about any of them.
  if (!saidPlainly(base) || (base.parts && nos.some((no) => !no.sure))) return undefined;
  const said = nos.map((no) => no.said);
  // "Not the regular ones", when nothing here is called regular, is something this list can't answer.
  const rows = (base.parts?.map((part) => part.answer) ?? [base]).flatMap(everyRow);
  if (nos.some((no) => !no.sure && !rows.some((one) => linesOf(one).some(no.has)))) return undefined;
  const { typed, marked, names } = readAs(query);
  let next: Answer | undefined;
  if (base.parts) {
    const parts = base.parts.flatMap((part) => {
      const mine = nosFor(part.title, nos, base);
      const kept = lessPrinted(part.answer, mine);
      return kept ? [{ title: mine.length ? `${part.title}, no ${orLast(mine.map((no) => no.said))}` : part.title, answer: kept }] : [];
    });
    if (parts.length < base.parts.length) return undefined;
    next = { ...base, parts, found: [...new Set(parts.flatMap((part) => part.answer.found))] };
  } else next = lessPrinted(base, nos);
  const mine = next && asSaid(next, query.trim(), rest);
  // What's left was already looked over. A no that's only a word is looked over with all they typed.
  const looked = mine && (nos.every((no) => no.sure || /^[\d.,]+$/.test(no.said)) ? mine : lastLook(mine, typed, namedNos(typed, typed, names), marked, typed, names));
  if (!looked) {
    if (base.parts || !packs.length) return undefined;
    // Every one of them comes that way. That's worth saying, and what to ask.
    const rows = rowsOf(base, !base.chart || Boolean(lids));
    const name = nameAsked(read(rest)) || rest;
    const pack = packs[0]!.said;
    const have = rows.length === 1 ? `The one ${name.replace(/[a-z]+$/, (last) => single(last))} listed comes ${pack}` : `${rows.length === 2 ? "Both" : `All ${COUNTED[rows.length] ?? rows.length}`} ${name} list ${/ per case$/.test(pack) ? pack.replace(/ per case$/, "") : pack}`;
    return { ...none(read(query)), raw: query.trim(), head: `${have}. Ask about smaller packs.`, left: true };
  }
  if (!saidPlainly(looked)) return undefined;
  if (looked.parts) return looked;
  const name = rest.replace(/^(?:(?:hi|hello|hey|thanks|thank you|thx|i|we|just|only|need|want|get|send|looking for|some|please|pls|do you have|the)\b[\s,]*)+/i, "").replace(/[\s,.!?]*(?:(?:thanks|thank you|thx|please|pls)[\s,.!?]*)*$/i, "");
  const plain = !looked.title || /^Results for/.test(looked.title) ? (/\b(?:no|not)\b|\n/i.test(rest) || name.length > 44 ? undefined : capital(name)) : looked.title;
  return { ...looked, title: plain ? `${plain}, no ${orLast(said)}` : resultsFor(query.trim()) };
}
/** The answer without the rows, codes and sizes that print any of these. */
function lessPrinted(answer: Answer, nos: PrintedNo[]): Answer | undefined {
  if (!nos.length) return answer;
  const gone = new Set<Item>();
  const codes: string[] = [];
  const sizes: string[] = [];
  for (const one of everyRow(answer)) {
    const lines = linesOf(one);
    const out = lines.filter((line) => nos.some((no) => no.has(line)));
    if (out.length === lines.length) gone.add(one);
    else if ((one.codes ?? []).length > 1) codes.push(...out.map(({ code }) => flat(code!)));
    else sizes.push(...out.flatMap(({ size }) => (size ? [`${one.id}|${size}`] : [])));
  }
  const kept = gone.size ? leaving(answer, gone) : answer;
  return kept && { ...kept, ...(codes.length && { noCodes: [...new Set([...(answer.noCodes ?? []), ...codes])] }), ...(sizes.length && { noSizes: [...new Set([...(answer.noSizes ?? []), ...sizes])] }) };
}
const everyRow = ({ found, near, more, chart }: Answer): Item[] => [...new Set([...found, ...near, ...more.flatMap(({ items }) => items), ...(chart ? [...chart.sold, ...chart.lids, ...chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat(), ...(cup.ask ?? []).flat()]).map(itemOf)] : [])])];
/** What the last look reads: their own words, or the plain way they were put, with each new line marked. */
function readAs(query: string) {
  const { text, asks, lines } = settled(query, WORDS);
  const said = asks || (!/\b(?:no|not)\b/i.test(text) && text !== query) ? text : query;
  const marked = (one: string) => (lines ?? []).reduce((all, line) => {
    const at = all.toLowerCase().lastIndexOf(line.toLowerCase());
    return at > 0 ? `${all.slice(0, at).replace(/(?:[\s,&]|\band\b)+$/i, "")}; need ${all.slice(at)}` : all;
  }, one);
  const names = (word: string) => KIND.test(single(word)) || LID_WORD.test(single(word)) || (/\d{3}|[a-z]\d|\d[a-z]/.test(word) && CODES.has(word));
  return { typed: marked(said), text, asks, marked, names };
}
/** The search as typed, read one way however it's spelled, with one last look at every row it brings back. */
const foundBy = (query: string, group = ""): Answer => {
  // "16 oz cups, no fewer than six per pack": the cups, and the packs beside them.
  const rest = query.replace(LEAST_PACKED, "");
  if (rest !== query && rest.trim() && !/\b(?:no|not|without)\s*$/i.test(rest)) return { ...asSaid(search(rest, group), query.trim(), rest.trim()), left: true };
  let answer = beforeLast(query, group);
  const { off } = settled(query, WORDS);
  // A question about why there's none, or a line saying they've run out, isn't a no.
  // "No black lids, 12 oz cups with clear lids": a new line starts at the cups, and it's marked for the check.
  const { typed, text, asks, marked, names } = readAs(query);
  const nothing: Answer = { ...none(read(query)), raw: query.trim(), head: CANT_TELL, left: true };
  if (!asks && (onlyNos(typed, names, single) || unprinted(query))) return nothing;
  // Said without a "no", or with it after the thing: what's wanted first, then each no said plainly.
  const apart = (some(answer) && !(answer.chart && answer.left)) || asks || off ? undefined : sorted(query);
  const plain = apart ? `${apart.wish}, ${apart.off.map((one) => `no ${one}`).join(", ")}` : "";
  if (apart) {
    let next = plain === query ? answer : search(plain, group);
    // A line that got lost beside the no is looked up without it. The last look below still knows the no.
    // "Clear lids, no black lids": no lid says its color, and the lids for clear cups are what they mean.
    const colored = next.chart && next.left && /^[a-z]+ lids?$/i.test(apart.wish) && COLOR.test(apart.wish.split(" ")[0]!.toLowerCase()) && apart.off.every((one) => /^[a-z]+ lid$/.test(one) && COLOR.test(one.split(" ")[0]!));
    // Only when each no names something on the list. "Not anymore" and "no round" could be about the line itself.
    if ((next.also || !some(next) || colored) && apart.off.every((one) => one.split(" ").some(names))) {
      const alone = search(apart.wish, group);
      if (some(alone) && !alone.also && !alone.left && apartFrom(alone, apart.off, group)) next = alone;
    }
    if (some(next) && !next.unclear) answer = asSaid(asSaid(next, query.trim(), plain), query.trim(), apart.wish);
  }
  const nos = [...namedNos(typed, marked(text), names), ...(plain ? namedNos(plain, plain, names) : [])];
  if (answer.parts && answer.also) answer = regained(answer, query, group, (one) => (apartFrom(one, nos.map((no) => no.text.replace(/^no /, "")), group) ? lastLook(one, typed, nos, marked, typed, names) : undefined));
  return lastLook(answer, typed, nos, marked, typed, names) ?? nothing;
};
/** Nothing that prints what they turned down is shown, in any line, chart or list of codes. Nothing at all when that's every row. */
function lastLook(answer: Answer, typed: string, nos: ReturnType<typeof namedNos>, marked: (one: string) => string, whole: string, names: (word: string) => boolean, struck?: ReturnType<ReturnType<typeof struckIn>>): Answer | undefined {
  const held = answer.held && lastLook(answer.held, typed, nos, marked, whole, names);
  const next = { ...answer, held };
  if (!held) delete next.held;
  if (answer.parts) {
    const all = struckIn(answer, whole, names, nos);
    const parts = answer.parts.flatMap((part) => {
      const left = lastLook(part.answer, marked(part.title), [], marked, whole, names, all(part.answer));
      return left ? [{ ...part, answer: left }] : [];
    });
    // Whatever the check empties is still named, unless it was only a no.
    const lost = answer.parts.filter(({ title }) => !/^(?:no|not) /i.test(title) && !parts.some((part) => part.title === title)).map(({ title }) => title);
    if (lost.length) {
      next.also = [...(answer.also ?? []), ...lost];
      next.left = true;
    }
    // A line that's only a no has nothing to show under it.
    if (parts.every(({ title }) => /^(?:no|not) [^,;]+$/i.test(title))) return undefined;
    return parts.length ? { ...next, parts, found: answer.found.filter((one) => parts.some((part) => part.answer.found.includes(one))) } : undefined;
  }
  if (!some(answer)) return next;
  const { gone, codes } = lastCheck(next, typed, nos, whole, struck);
  if (codes.length) next.noCodes = [...new Set([...(answer.noCodes ?? []), ...codes.map(flat)])];
  // Lengths, packs, gauges and codes, which the check above doesn't read the way a listing prints them.
  const left = gone.size ? leaving(next, gone) : next;
  return left && lessPrinted(left, printedNos(typed, namesAThing).nos.filter((no) => no.sure));
}
const beforeLast = (query: string, group: string): Answer => {
  looksLeft = 60;
  LOOKED.clear();
  const { text, each, joined, gone, swaps, asks, instead, aside, nothing, off } = settled(query, WORDS);
  if (nothing) return { ...none(read(query)), raw: query.trim(), head: CANT_TELL, left: true };
  let answer = justThese(text, group) ?? justLids(text, group) ?? searchText(text, group);
  // "No wine glasses or shot glasses, 1 dz mugs": what's wanted, said first, is easier to read.
  const [, nos, wish] = off && !some(answer) && !answer.parts ? (/^((?:no [^,;\n]+, )+)(?!no\b)(?:(?:i |we )?(?:just|only|need|want) )?(.+)$/i.exec(text.trim()) ?? []) : [];
  if (nos && wish) {
    const turned = searchText(`${wish.replace(/[\s.!]+$/, "")}, ${nos.replace(/, $/, "")}`, group);
    if (some(turned) && !turned.unclear) answer = { ...turned, raw: answer.raw };
    else {
      const kept = searchText(wish.replace(/[\s.!]+$/, ""), group);
      if (some(kept) && !kept.unclear && !/\b(?:no|not)\b/i.test(wish)) answer = { ...inPlaceOf(kept, off!, group), raw: answer.raw, title: resultsFor(query.trim()) };
    }
  }
  // "Tumblers, no portion cups": two kinds of cup, and only the rows of the second go.
  const apart = !instead && !some(answer) && !answer.parts ? /^([^,;\n]+?),? (?:no|not) ([a-z][a-z -]+)$/i.exec(text.trim()) : null;
  if (apart && / /.test(apart[2]!) && !/wrap/i.test(apart[2]!) && [apart[1]!, apart[2]!].every((one) => one.split(" ").some((word) => KIND.test(single(word.toLowerCase()))))) {
    const [kept, off] = [searchText(apart[1]!, group), searchText(apart[2]!, group)];
    if (kept.found.length && off.found.length && !kept.parts && !kept.found.some((one) => off.found.includes(one))) answer = { ...inPlaceOf(kept, [apart[2]!], group), raw: answer.raw, title: resultsFor(query.trim()) };
  }
  // "Tongs, not the short ones": the list gives lengths, and nobody here can say which one is short.
  const vague = !some(answer) && !answer.parts ? /^([^,;\n]+?),? (?:but )?(?:no|not) (?:the |any |too )?(short|long|small|big|little|tiny|huge|tall|cheap|flimsy|thin|heavy|old)(?: (?:ones?|kinds?|types?|stuff))?[\s.!]*$/i.exec(text) : null;
  const besides = vague && searchText(vague[1]!, group);
  if (besides && some(besides) && !besides.parts && !besides.unclear) answer = unsaidOf(besides, query.trim(), [vague[2]!]);
  if (instead) answer = inPlaceOf(answer, instead, group);
  if (aside) answer = { ...answer, say: `The list doesn't say anything about “${aside}”, so we can't tell that part.`, order: true };
  if ((instead || aside) && some(answer) && !answer.parts) answer = { ...answer, title: resultsFor(query.trim()) };
  if (asks && some(answer)) answer = { ...answer, order: true, ...(!answer.parts && { title: resultsFor(query.trim()) }) };
  if (swaps && answer.parts) answer = { ...answer, parts: answer.parts.map((part) => ({ ...part, title: [...swaps].reverse().reduce((title, [put, typed]) => title.replace(put, typed), part.title) })) };
  if (text !== query) answer = asSaid(answer, query.trim(), text.trim());
  const codes = [...new Set([...(text === query ? [] : read(text).notCodes), ...(gone ?? []).map(flat)])];
  if (codes.length) answer = noCodes(answer, codes) ?? { ...none(read(query)), raw: query.trim(), head: CANT_TELL, left: true };
  if (gone && !answer.parts && some(answer) && !answer.title) answer = { ...answer, title: resultsFor(query.trim()) };
  if (joined && answer.parts) answer = { ...answer, parts: answer.parts.map((part) => ({ ...part, title: joined.reduce((title, [one, all]) => (title.endsWith(one) ? title.slice(0, -one.length) + all : title), part.title) })) };
  if (off && answer.title && !answer.parts) answer = { ...answer, title: allOff(answer.title, off, query) };
  if (each) answer = eachSays(answer, each);
  return inPlainWords(madeOfIt(answer), query);
};
/** The answer without what it takes the place of. A row that's both stays only when nothing else would be left. */
function inPlaceOf(answer: Answer, instead: string[], group: string): Answer {
  const gone = new Set(instead.flatMap((one) => {
    const off = searchText(one, group);
    return some(off) && !off.unclear ? rowsOf(off, /\b(?:lids?|covers?|tops?)\b/i.test(one)) : [];
  }));
  const strip = (one: Answer): Answer => {
    const both = new Set(one.found.length && one.found.every((row) => gone.has(row)) ? one.found : []);
    return leaving(one, new Set([...gone].filter((row) => !both.has(row)))) ?? { ...none(read(one.core)), raw: one.raw, head: CANT_TELL, left: true };
  };
  if (!answer.parts) return strip(answer);
  const parts = answer.parts.map((part) => ({ ...part, answer: strip(part.answer) }));
  return { ...answer, parts, found: [...new Set(parts.flatMap((part) => part.answer.found))] };
}
/** "No cups, just foam cups" is foam cups. "No scoops, just dishers" turns down what it asks for, so nobody can tell. */
function justThese(text: string, group: string): Answer | undefined {
  const [, no, just] = /^\s*(?:(?:hi|hello|please|pls)[ ,]+)*no ([^,;.\n]{3,40}?)[,;.]? (?:but )?(?:just|only) (?:the )?([^,;.\n]{3,40}?)(?: please| pls| thanks)?[\s.!]*$/i.exec(text) ?? [];
  if (!no || !just || /\b(?:no|not|or|and)\b/i.test(`${no} ${just}`)) return undefined;
  const [gone, kept] = [searchText(no, group), searchText(just, group)].map((answer) => (some(answer) && !answer.parts && !answer.unclear ? new Set(rowsOf(answer, true)) : undefined));
  if (!gone?.size || !kept?.size) return undefined;
  const every = [...kept].every((one) => gone.has(one));
  if (!every) return undefined;
  if (kept.size === gone.size) return { ...none(read(text)), raw: text.trim(), head: CANT_TELL, left: true };
  return { ...searchText(just, group), raw: text.trim(), title: resultsFor(text.trim()) };
}
/** "Napkins, no foam cups or paper cups" says it better than "Napkins, no foam or cups". What's turned down has a name of its own there. */
function allOff(title: string, off: string[], typed: string): string {
  const [name] = title.split(/, (?=no|not)/);
  const last = (one: string) => single(one.toLowerCase().split(/\s+/).at(-1)!);
  const named = name!.toLowerCase().split(/\s+/).map(single);
  if (!/, (?:no|not) /.test(title) || off.every((one) => named.includes(last(one)))) return title;
  const nos = typed.match(/\b(?:no|not|nor|without|except|skip|minus|(?:do |does )?n['’]?t|dont)\b|n['’]t\b/gi)?.length ?? 0;
  const said = `${name}, no ${off.length > 1 ? `${off.slice(0, -1).join(", ")} or ${off.at(-1)}` : off[0]}`;
  return nos === 1 && said.length < 90 ? said : (resultsFor(typed.trim()) ?? title);
}
/** What's typed is what's sent and what a heading quotes, not the way it was put here. */
const asSaid = (answer: Answer, typed: string, text: string): Answer => ({
  ...answer,
  raw: typed,
  ...(answer.title && { title: answer.title.replace(`“${text}”`, `“${typed}”`) }),
  ...(answer.parts && { parts: answer.parts.map((part) => ({ ...part, answer: asSaid(part.answer, typed, text) })) }),
  ...(answer.held && { held: asSaid(answer.held, typed, text) }),
});
const saysCode = (code: string, codes: string[]) => [code, ...code.split(/, | or |_/)].some((one) => codes.includes(flat(one)));
/** The answer without the codes they turned down, wherever a row has them. */
function noCodes(answer: Answer, codes: string[]): Answer | undefined {
  const refused = (code: string) => saysCode(code, codes);
  const gone = new Set(ITEMS.filter((one) => one.codes?.length && one.codes.every(([, code]) => refused(code))));
  const next = leaving(answer, gone);
  if (!next) return undefined;
  const mark = (one: Answer): Answer => ({ ...one, noCodes: codes, ...(one.parts && { parts: one.parts.map((part) => ({ ...part, answer: mark(part.answer) })) }), ...(one.held && { held: mark(one.held) }) });
  return mark(next);
}
/** "All non foam" is said over each line, so nobody has to wonder which ones it was read for. */
const eachSays = (answer: Answer, each: string[]): Answer =>
  answer.parts ? { ...answer, parts: answer.parts.map((part) => (/\b(?:no|not)\b/i.test(part.title) ? part : { ...part, title: `${part.title}, no ${orLast(each)}` })) } : answer;

/** "98 mm lids, no cups": the lids on their own, each once, with the sizes its listing gives. No cup comes back beside them. */
function justLids(typed: string, group: string): Answer | undefined {
  if (typed.length > 300 || !/\b(?:lids?|covers?)\b/i.test(typed)) return undefined;
  const NO_CUPS = /[\s,;.(–—-]*(?:\b(?:and|but) )?\b(?:no|not|without|w\/o|minus|except|skip)(?: (?:the|any|for))* ((?:(?:foam|styrofoam|paper|plastic|clear|hot|cold|portion) )*)cups?\b(?: (?:please|pls|thanks))?\)?/i;
  const no = NO_CUPS.exec(typed);
  let rest = typed.replace(NO_CUPS, "");
  const justSize = !no && /\b(?:only|just)\b/i.test(typed) && /^\s*(?:(?:only|just) )?\d{2,3} ?mm lids?(?: only)?\s*$/i.test(typed);
  if ((!no && !justSize) || /\bif (?:you )?$|\bif (?:not|no|without)\b/i.test(typed)) return undefined;
  if (/\bcups?\b(?! (?:lids?|covers?|tops?)\b)|\b(?:containers?|bowls?|pans?)\b/i.test(rest)) return undefined;
  rest = rest.replace(/\blids? only\b|\b(?:only|just) (?=[^,;]*\blids?\b)/gi, (all) => (/lids?/i.test(all) ? "lids" : "")).replace(/^[\s,;.]+/, "").trim();
  if (!/\blids?\b/i.test(rest)) return undefined;
  const answer = searchText(rest, group);
  if (answer.unclear || !shows(answer)) return undefined;
  const kinds = (no?.[1] ?? "").toLowerCase().trim().split(" ").filter(Boolean);
  const isTheirs = (cup: CupLids) => kinds.length > 0 && kinds.every((kind) => (/^(?:paper|hot)$/.test(kind) ? cup.family === "hot" : /foam/.test(kind) ? cup.family === "foam" : kind === "portion" ? cup.family === "portion" : cup.family === "clear" || (kind === "plastic" && /^(?:squat|portion)$/.test(cup.family))));
  // "No foam cups": a lid that's listed for foam goes with them.
  const fits = (row: Item) => !kinds.some((kind) => /foam/.test(kind)) || !/foam/i.test(row.title);
  const alone = (one: Answer): Answer => {
    if (one.parts) {
      const parts = one.parts.map((part) => ({ ...part, answer: alone(part.answer) }));
      return { ...one, parts, found: [...new Set(parts.flatMap((part) => part.answer.found))] };
    }
    if (!one.chart && !one.found.some(isLid) && !one.near.some(isLid)) return one;
    if (!one.chart) return { ...one, found: one.found.filter(isLid), near: one.near.filter((row) => isLid(row) || !/\b(?:cup|tumbler)\b/i.test(row.title)) };
    const cups = one.chart.cups.filter((cup) => !isTheirs(cup));
    const theirs = new Set(one.chart.cups.filter(isTheirs).flatMap((cup) => cup.lids.flat()));
    const once_ = (all: CupLids[]) => [...new Set(all.flatMap((cup) => cup.lids.flat()))].filter((id) => !theirs.has(id)).map(itemOf);
    const sure = once_(cups.filter((cup) => !cup.open));
    const open = [...new Set([...once_(cups.filter((cup) => cup.open)), ...cups.flatMap((cup) => cup.ask?.flat() ?? []).map(itemOf)])].filter((row) => !sure.includes(row) && fits(row));
    const lids = [...new Set([...sure, ...one.chart.lids])].filter(fits);
    return { ...one, chart: undefined, title: undefined, found: lids, near: lids.length ? [] : open, more: lids.length && open.length ? [{ title: "Fit not confirmed: ask Evertrade", items: open }] : [], nearTitle: lids.length ? undefined : "Fit not confirmed: ask Evertrade", left: one.left || !lids.length };
  };
  const next = alone(answer);
  return shows(next) && (next.parts || some(next)) ? { ...next, raw: typed.trim() } : undefined;
}

/** "Plastic tumblers": a tumbler whose listing never says what it's made of stands apart, the same as for "plastic only tumblers". */
function madeOfIt(answer: Answer): Answer {
  if (answer.parts) {
    const parts = answer.parts.map((part) => ({ ...part, answer: madeOfIt(part.answer) }));
    const moved = new Set(parts.flatMap((part, i) => (part.answer.found.length < answer.parts![i]!.answer.found.length ? answer.parts![i]!.answer.found : [])));
    if (!moved.size) return answer;
    const still = new Set(parts.flatMap((part) => part.answer.found));
    return { ...answer, parts, found: answer.found.filter((one) => !moved.has(one) || still.has(one)) };
  }
  if (!answer.found.length || answer.chart || answer.core.length > 200) return answer;
  const asked = askedTraits(answer.core.replace(/\b(?:paper|poly|cello|plastic)[- ]wrap(?:ped)?\b/gi, "wrapped")).filter(({ trait }) => trait.what === "Material" && !/^(?:paper|glass)$/.test(trait.word ?? ""));
  const unsaid = answer.found.filter((one) => asked.length && asked.every(({ trait }) => saysOf(one, trait, false) === "unsaid"));
  if (!unsaid.length) return answer;
  const found = answer.found.filter((one) => !unsaid.includes(one));
  const title = notListed("Material");
  if (found.length) return { ...answer, found, more: [...answer.more, { title, items: unsaid }] };
  return { ...answer, found: [], near: unsaid, nearTitle: title, more: [...(answer.near.length ? [{ title: answer.nearTitle ?? CLOSE, items: answer.near }] : []), ...answer.more], title: undefined, head: `The list doesn't say what ${unsaid.length > 1 ? "these are" : "this is"} made of. Ask Evertrade.`, left: true };
}

/** A heading made here is kept only when every word in it is one they typed or one the list prints, said once. Anything else gives way to their own words. */
function inPlainWords(answer: Answer, typed: string): Answer {
  const said = new Set((typed.toLowerCase().match(/[a-z]+/g) ?? []).flatMap((word) => [word, single(word)]));
  const PLAIN_WORD = /^(?:no|not|or|and|only|none|listed|as|with|without|under|over|up|to|from|made|in|of|for|the|size|sizes|oz|gal|mm|half|full|items?|results|compartments?|holes?|lids?|handles?|deep|go|xl|xxl|small|medium|large|foam|styrofoam|biodegradable)$/;
  const clean = (title: string) => {
    if (/^(?:Results for )?“/.test(title)) return true;
    const words = title.toLowerCase().match(/[a-z]+/g) ?? [];
    const times = (word: string, all: string[]) => all.filter((each) => single(each) === single(word)).length;
    const typedWords = typed.toLowerCase().match(/[a-z]+/g) ?? [];
    const doubled = words.some((word, i) => (i > 0 && single(word) === single(words[i - 1]!) && !/^(?:xl|to)$/.test(word)) || (MATERIAL.test(single(word)) && times(word, words) > Math.max(1, times(word, typedWords))));
    // "1 compartment not 3" never said 3 inches.
    const unit = [...title.matchAll(/\bno (\d+)″/g)].some(([, n]) => !new RegExp(`\\b${n} ?(?:″|"|”|''|in)`, "i").test(typed));
    return !doubled && !unit && words.every((word) => word.length < 2 || PLAIN_WORD.test(word) || said.has(word) || said.has(single(word)) || (PRINTED_WORDS.has(word) || (PRINTED_WORDS.has(single(word)) && (KIND.test(single(word)) || GOODS.test(single(word))))));
  };
  return {
    ...answer,
    ...(answer.title && !clean(answer.title) && { title: resultsFor(typed.trim()) }),
    ...(answer.held && { held: inPlainWords(answer.held, typed) }),
  };
}
const PRINTED_WORDS: ReadonlySet<string> = new Set(ITEMS.flatMap((one) => `${one.title} ${one.detail ?? ""}`.toLowerCase().match(/[a-z]+/g) ?? []));

/** What came back without a word nobody can check: the closest there is, and it says which word. */
const unsaidOf = (answer: Answer, raw: string, odd: string[]): Answer => ({
  ...answer,
  raw,
  title: undefined,
  say: answer.say ?? `The list doesn't say anything about “${odd.join("” or “")}”, so we can't tell that part.`,
  left: true,
  ...(!answer.parts && !answer.near.length && !answer.chart && { found: [], near: answer.found, nearTitle: undefined }),
});
/** Everything a search brings back, unless the sentence may mean something else. */
function answered(query: string, group: string): Answer {
  const typed = once(query.trim().slice(0, 6000));
  const whole = codesJoined(typed, SPELLING, WORDS);
  if (isName(typed) && whole === typed) return looked(query, group);
  const { text: said, far } = heard(whole, WORDS);
  const { text: plainly, also, slips, title } = written(said, WORDS, SPELLING);
  const through = !far && !also.length && !title && askedFor(plainly, query.trim(), group);
  if (through) return through;
  const { text, rules } = rulesIn(plainly, WORDS, SPELLING.thing);
  let turned = turnedDown(text, WORDS);
  const strange = strangeNo(turned.text);
  if (strange) turned = { ...turned, text: strange.text };
  let answer: Answer;
  if (!turned.no.length && !turned.unsure) answer = typedAs(far ? offIsland(turned.text, far, group) : looked(turned.text === typed && typed === query.trim() ? query : turned.text, group), query.trim());
  else {
    const rest = /[a-z\d]/i.test(turned.text) ? (far ? offIsland(turned.text, far, group) : looked(turned.text, group)) : undefined;
    // What only comes close to a thing they turned down goes too, unless it's just what they asked for beside it.
    const wanted = new Set(rest ? [rest, ...(rest.parts ?? []).map((part) => part.answer)].flatMap((one) => one.found) : []);
    const gone = new Set(turned.no.flatMap((one) => {
      const off = searched(one, "");
      const rows = rowsOf(off, /\b(?:lids?|covers?|tops?)\b/i.test(one));
      return off.found.length || off.chart || off.parts ? rows : rows.filter((row) => !wanted.has(row));
    }));
    const kept = rest && some(rest) && leaving(rest, gone);
    const plain = none(read(typed), { core: typed, left: true });
    if (rest?.unclear) answer = { ...rest, held: rest.held && leaving(rest.held, gone) };
    else if (turned.unsure) answer = { ...plain, head: HELD, unclear: true, held: (turned.open && kept) || undefined };
    else answer = kept || (rest && !some(rest) && rest.go ? rest : { ...plain, head: CANT_TELL });
    answer = typedAs(some(answer) ? { ...answer, out: turned.no } : answer, query.trim());
  }
  answer = checked(pansOnly(answer), rules);
  if (!some(answer) && !answer.go && !turned.no.length && !rules.length) {
    const head = noneOf(turned.text);
    if (head) answer = { ...none(read(typed)), raw: query.trim(), core: typed, head };
  }
  if (also.length && some(answer)) answer = { ...answer, also: [...(answer.also ?? []), ...also], left: true };
  if (title && answer.parts) answer = { ...answer, title };
  // One that's listed as standing on the counter isn't held in the hand.
  const answered = strange?.no.every((no) => /^hand[ -]?held$/i.test(no)) && [answer.found, answer.near].find((items) => items.length)?.every((one) => /\b(?:countertop|tabletop)\b/i.test(one.title));
  if (strange && answered && !answer.unclear) answer = { ...none(read(typed)), found: answer.found.length ? answer.found : answer.near };
  else if (strange && some(answer) && !answer.unclear) answer = { ...answer, ...(!answer.near.length && { found: [], near: answer.found }), title: undefined, say: answer.say ?? `The list doesn't say anything about “${strange.no.join("” or “")}”, so we can't tell that part.`, left: true };
  if (answer.also) answer = { ...answer, also: tidied(answer.also) };
  // "Ladles, not plastic": there are no ladles here of any kind.
  if (!some(answer) && !answer.parts && !answer.go && typed.length < 80) {
    const bare = typed.replace(/[\s,]*\b(?:no|not|none|neither|only|without)\b.*$/i, "").trim();
    const things = bare && bare !== typed ? bare.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean) : [];
    if (things.length && things.every((one) => /^[a-z -]{3,30}$/i.test(one) && !some(matchedBy(one)) && matchedBy(one).head === NOT_LISTED)) return { ...none(read(typed)), raw: query.trim(), core: typed, head: things.length > 1 ? (noneOf(bare) ?? NOT_LISTED) : NOT_LISTED };
  }
  // "U got forks, napkins" is headed "forks", not with a word they didn't type.
  return turned.text === typed ? answer : inTheirWords(answer, slips);
}
const tidied = (also: string[]) => also.map((one) => asWritten(one).replace(/^[\s.,;:!?&+–—-]+/, "").trim()).filter(Boolean);
const inTheirWords = (answer: Answer, slips: [string, string][] = []): Answer => ({
  ...answer,
  ...(answer.parts && { parts: answer.parts.map((part) => ({ ...part, title: slips.reduce((said, [typed, meant]) => said.replace(new RegExp(`\\b${meant}\\b`), typed), asWritten(part.title.replace(LEAD, "").trim() || part.title).trim()) })) }),
  ...(answer.also && { also: tidied(answer.also) }),
  ...(answer.held && { held: inTheirWords(answer.held, slips) }),
});
/** Same-day delivery is for Guam, and nothing they post says what happens past it. */
function offIsland(text: string, far: string, group: string): Answer {
  const rest = text.replace(new RegExp(`${ABOUT_SERVICE.source}|\\b(?:deliver(?:y|ies|s|ed)?|shipping|ship)\\b`, "giu"), " ").replace(/\s+/g, " ").trim();
  const rows = namesIn(rest) ? looked(rest, group) : undefined;
  const say = `The list and their pages don't say anything about ${far}.`;
  if (rows && (some(rows) || rows.unclear)) return { ...rows, say: rows.say ?? say, head: rows.unclear ? rows.head : (rows.head ?? `Ask Evertrade about ${far}`), go: ASK_THEM, left: true };
  return none(read(text), { core: text, head: `Ask Evertrade about ${far}`, say, go: ASK_THEM, left: true });
}
/** "Are the bagasse ones ok for hot soup": the list has them, and only Evertrade can say what they're good for. */
const GOOD_FOR = /^(?:hi |hello |hey |so |and )*(?:is|are|will|would|can) (?:the |these |those |your |a |an )?([^,;.?!\n]{3,60}?)(?: ones?)? (?:be )?(?:ok|okay|good|fine|safe|strong enough|sturdy enough|alright|hold up|work|ok to use|safe to use)(?: (?:for|with|in|to put|to hold)) (?:the |our |my |a )?([^,;.?!\n]{3,40})[?.! ]*$/i;
/** "Stuff to clean the grill". */
const TO_CLEAN = /^(?:(?:do you have|need|i need|we need|looking for|want|got|any|some|have) )*(?:something|anything|stuff|things?|supplies|tools?|what|products?)(?: do you have)?(?: (?:to|for|that))? (?:clean(?:s|ing)?|scrub(?:s|bing)?|scrap(?:e|es|ing)) (?:up |off |down )?(?:the |our |my |a )?([a-z ]{4,30}?)s?(?: with)?[?.! ]*$/i;
/** The napkins that go in the holder they already have. */
const REFILL = /\bnapkin (?:holder|dispenser)s? (?:refill )?napkins\b|\bnapkin (?:holder|dispenser) refills?\b|\b(?:refills?|napkins?(?: refills?)?) (?:for|to (?:refill|fill|go in|fit)) (?:the |our |my |a )?napkin (?:holder|dispenser)s?\b/i;
const HOLDERS: ReadonlySet<Item> = new Set(ITEMS.filter((one) => /^Dispenser for /.test(one.title)));
function looked(query: string, group: string): Answer {
  const asks = GOOD_FOR.exec(query.trim());
  if (asks && !/microwav|freez|oven/i.test(asks[2]!) && !asks[2]!.toLowerCase().split(/[^a-z]+/).some((word) => WORDS.kind(word))) {
    const rows = lookedUp(asks[1]!, group);
    if (some(rows) && !rows.near.length) return typedAs({ ...rows, head: `Ask Evertrade about ${asks[2]!.trim()}`, left: true }, query.trim());
  }
  const cleans = TO_CLEAN.exec(query.trim());
  if (cleans && !group) {
    const rows = lookedUp(cleans[1]!, "cleaning");
    if (some(rows) && !rows.unclear) return typedAs({ ...rows, found: rows.found.length ? rows.found : rows.near, near: [], left: undefined }, query.trim());
  }
  if (REFILL.test(query)) {
    const rows = lookedUp(query.replace(REFILL, "dispenser napkins"), group);
    if (some(rows)) return typedAs(leaving(rows, HOLDERS) ?? rows, query.trim());
  }
  return lookedUp(query, group);
}
function lookedUp(query: string, group: string): Answer {
  const typed = query.trim().slice(0, 6000);
  let answer = PAYING.test(typed) && !namesIn(typed.replace(PAYING, blank)) ? { ...service(read(typed))!, raw: query.trim() } : searched(query, group);
  // "Deliver napkins to Hyatt" asks about delivery and about napkins.
  if (answer.go && !some(answer)) {
    const rest = typed.replace(ABOUT_SERVICE, blank);
    const rows = namesIn(rest) ? searched(rest, group) : undefined;
    if (rows && some(rows) && !rows.go) answer = { ...rows, raw: answer.raw, go: answer.go, say: rows.say ?? answer.say, left: true };
  }
  const missing = isName(typed) ? [] : notOnList(typed);
  // An answer built on something else still isn't the code they typed.
  return missing.length ? { ...answer, missing, left: true } : answer;
}
const PAYING = /\b(?:do you |do u |can we |can i )?(?:accept|take|pay (?:with|by)) (?:a |an |my |our |credit |debit |company )*(?:cards?|cash|checks?|visa|mastercard|apple pay)\b/i;
const ABOUT_SERVICE = /\b(?:(?:do|can|could|will|would) (?:you|u|yall)(?: guys)? )?(?:deliver(?:y|ed|ies)?|ship(?:ping)?|accept|take)(?= )|(?<=\b(?:deliver|delivery|delivered|ship|shipping)\b[^,;.\n]*) (?:to|in) (?!(?:the |a )?(?:dump|trash|landfill|garbage|bin|dumpster)\b)(?:the |our |my )?[\p{L}'’-]+(?: [\p{Lu}][\p{L}'’-]*)*|\b(?:credit |debit )?cards?\b(?= for)|\b(?:cash|checks?|visa|mastercard|apple pay)\b(?= for)/giu;
/** No cup on the list says how its wall is made, so "double wall 12 oz cups" finds the 12 oz cups and the wall is asked about. */
const WALLS = /(?<!\b(?:no|not|non|without|nothing|never|skip|avoid)[- ](?:the |any )?)\b(?:(?:double|triple|single)[- ]?walls?(?:ed)?|rippled?(?:[- ]walls?(?:ed)?)?|insulated)\b/gi;
/** The list has hair nets and nothing for a beard. */
const BEARD = /(?<!\b(?:no|not|without|skip) )\bbeard (?:nets?|covers?|guards?|protectors?|masks?)\b/gi;
function searched(query: string, group: string): Answer {
  const walls = query.length > 6000 ? null : ((/\bcups?\b/i.test(query) ? query.match(WALLS) : null) ?? query.match(BEARD));
  if (walls) {
    const known = searched(query.replace(walls[0]!.match(BEARD) ? BEARD : WALLS, blank), group);
    if (some(known)) return { ...known, raw: query.trim(), parts: known.parts?.map((part) => ({ ...part, answer: { ...part.answer, raw: query.trim() } })), also: [...(known.also ?? []), ...new Set(walls.map((word) => word.toLowerCase()))], left: true };
  }
  const answer = matchedBy(query, group);
  if (!(some(answer) || answer.parts)) return answer;
  const raw = query.trim();
  const typed = raw.slice(0, 6000);
  if (isName(typed) || /^[\w-]+$/.test(typed) || !unsureIn(reading(typed).checked).length) return answer;
  const odd = oddOnes(typed);
  if (odd) {
    const known = matchedBy(odd.text, group);
    if (some(known) && !unsureIn(reading(odd.text).checked).length) return { ...known, raw, parts: known.parts?.map((part) => ({ ...part, answer: { ...part.answer, raw } })), also: [...(known.also ?? []), ...odd.also], left: true };
  }
  return { raw, core: typed, found: [], near: [], more: [], head: HELD, left: true, unclear: true, held: plainOnly(raw, typed, group) };
}
/** "Switch us to paper cups" asks for paper cups. */
const SWITCH = /\b(?:switch|chang)(?:e|ing)? (?:(?:us|me|everything) )?(?:over )?to (?=[a-z\d])/gi;

/** "Paper only", "just the 16 oz", "strictly nitrile". Said of one kind when it names one, and of the whole request when it doesn't. */
interface Limit {
  words: string;
  kind?: string;
}
/** "Not only paper cups, forks too" rules out nothing. */
const NOT_ONLY = /\bnot (?:only|just)\b(?= (?:the |a |any )?(?:paper|plastic|foam|clear|white|black|cups?|plates?|forks?|spoons?|knives|lids?|napkins?|straws?|gloves?|\d))/gi;
const LIMIT = /\b(?:only|just|strictly|solely|exclusively|purely|nothing but)\b/gi;
/** "We only have foam", "only if you deliver", "not only paper" limit nothing. */
const NO_LIMIT = /\b(?:ha(?:ve|s|d)|got|left|carry|carries|sells?|stock|if|when|unless|no|not|the only|only the|without|except|need not|\w+n['’]?t)\b(?! (?:clear|white|black|paper|plastic|foam|large|small|medium|one|\d))/i;
const SMALL = /^(?:please|pls|plz|thanks|thank|you|the|a|an|in|ones?|kind|type|size|color|colour|material|for|of|all|everything|it|them|each|both|we|i|us|our|use|uses|buy|take|takes|want|need|order|is|are|be|must|should|ok|okay|x)$/;
function limitsIn(typed: string): { text: string; limits: Limit[] } {
  let text = typed;
  const limits: Limit[] = [];
  const blank = (from: number, to: number) => (text = text.slice(0, from) + " ".repeat(to - from) + text.slice(to));
  for (const hit of typed.matchAll(NOT_ONLY)) blank(hit.index, hit.index + hit[0].length);
  const clauses = [...typed.matchAll(/(?:[^,;:\n.!?]|[.!?](?=\S))+/g)].map((hit) => ({ from: hit.index, to: hit.index + hit[0].length, said: hit[0] }));
  const names = (said: string) => said.toLowerCase().split(/[^a-z]+/).map(single).filter((word) => KIND.test(word) || LID_WORD.test(word) || GOODS.test(word));
  // "Napkins, dispenser only" is about the napkins.
  const napkins = /\bnapkins?\b/i.test(typed);
  for (const { from, to, said } of clauses) {
    if (said.search(LIMIT) < 0 || NO_LIMIT.test(said)) continue;
    const kinds = clauses.flatMap((other) => names(other.said));
    /** "Napkins, dinner only": a word some napkin here has. */
    const sort = (word: string) => VOCABULARY.has(single(word)) && ENTRIES.some((entry) => entry.faces.some((face) => face.words.has(single(word)) && kinds.some((kind) => kind !== single(word) && face.words.has(kind))));
    const about = (part: string): string | undefined => {
      const words = canon(part.replace(LIMIT, " ")).toLowerCase().split(/[^a-z0-9.#/]+/).filter((word) => word && !SMALL.test(word));
      const says = words.filter((word) => !/^(?:and|or)$/.test(word));
      if (!says.length || !says.every((word) => aboutWhat(word) || (!asks && sort(word)) || /^#?\d[\d./x]*(?:oz|gal|mm|in|ft|mic|mil|ply|lb|qt|ml|cm)$/.test(word))) return undefined;
      return words.join(" ").replace(/\band\b/g, "or");
    };
    const asks = /\b(?:need|want|order|buy|take)\b/i.test(said);
    const mine = names(said).filter((word) => !(napkins && word === "dispenser" && !/\bnapkin/i.test(said)));
    const all = about(said);
    if (!mine.length) {
      if (all && clauses.some((other) => other.from !== from && (names(other.said).length || other.said.split(/\s+/).some(wholeCode)))) {
        limits.push({ words: all });
        blank(from, typed[to] === ":" ? to + 1 : to);
      }
      continue;
    }
    // "Cups and plates paper only" is about both. "Paper cups only" is about every cup asked for.
    const last = [...said.matchAll(/[a-z]+/gi)].filter((hit) => names(hit[0]).length).at(-1)!;
    const tail = said.slice(last.index + last[0].length);
    const after = tail.search(LIMIT) >= 0 ? about(tail) : undefined;
    if (after && !clauses.some((other) => other.from !== from && names(other.said).length)) {
      limits.push({ words: after });
      blank(from + last.index + last[0].length, to);
      continue;
    }
    const before = /(?:[a-z0-9″".-]+\s+){1,3}$/i.exec(said.slice(0, last.index).replace(LIMIT, (word) => " ".repeat(word.length)).replace(/.*\b(?:and|plus|or)\b/i, ""))?.[0];
    const own = after ?? (before && about(before));
    if (own) limits.push({ words: own, kind: single(last[0].toLowerCase()) });
    for (const hit of said.matchAll(LIMIT)) blank(from + hit.index, from + hit.index + hit[0].length);
  }
  return { text, limits };
}
/** The limits that are about this thing. */
const limitsOn = (thing: string, limits: Limit[]) => limits.filter(({ kind }) => !kind || thing.toLowerCase().split(/[^a-z]+/).some((word) => single(word) === kind));
/** Its own words, with what it's limited to in front: "paper 12 oz cups". "Paper or bagasse only" is two ways to look. */
const limitedEach = (thing: string, limits: Limit[]): string[] => {
  const own = new Set(canon(thing).toLowerCase().split(/\s+/));
  return limitsOn(thing, limits).reduce((all, { words }) => words.split(" or ").flatMap((way) => all.map((one) => (way.split(" ").every((word) => own.has(word)) ? one : `${way} ${one}`))), [thing]);
};
const limited = (thing: string, limits: Limit[]) => limitedEach(thing, limits)[0]!;
/** What's only close has to be inside the limit too. "Bowls, bagasse only" never brings back a plastic bowl. */
const limitedTo = (answer: Answer, thing: string, limits: Limit[]): Answer => unsaidToo(keptTo(answer, thing, limits), answer.core, thing, limits);
/** Letters a glove comes in, and what its listing can leave out. */
const LETTERED = /^(?:x*small|medium|x*large|xl|xxl)$/;
const NO_SIZE: Gap = { title: "Size not listed: ask Evertrade", head: (one) => `The list doesn't say what size ${one ? "this is" : "these are"}. Ask Evertrade.`, says: (one) => ENTRY.get(one.id)!.faces.some((face) => [...face.words].some((word) => LETTERED.test(word))) || ENTRY.get(one.id)!.faces.some((face) => face.sizes.size > 0) };
const LEFT_OUT = [NO_SIZE, ...GAPS.filter(({ name }) => name === "material" || name === "color").map(({ gap }) => gap)];
/** "Nitrile gloves, large only": the ones whose listing doesn't give a size stand apart, to ask about. */
function unsaidToo(answer: Answer, core: string, thing: string, limits: Limit[]): Answer {
  const mine = limitsOn(thing, limits).map(({ words }) => words.split(" or ").map((way) => read(way)));
  if (!mine.length || !thing || answer.chart || answer.parts) return answer;
  const gapOf = (word: string) => (LETTERED.test(word) ? NO_SIZE : LEFT_OUT.slice(1).find((_, i) => (i === 0 ? MATERIAL.test(word) && !/foam$/.test(word) : COLOR.test(word))));
  /** What a listing leaves out about one way of saying it. Nothing when it says otherwise. */
  const open = (one: Item): Gap | undefined => {
    const gaps = mine.map((ways) => {
      const each = ways.map((way) => {
        // "Rubber" finds the housekeeping gloves, and their listing doesn't say rubber.
        const guessed = (word: string) => MATERIAL.test(word) && one.group !== "lids" && !saysMaterial(one);
        const words = way.words.map((word) => (!guessed(word) && ENTRY.get(one.id)!.faces.some((face) => hasWord(face, new Set(SAME.find(([test]) => test.test(word))?.[1] ?? [word]))) ? true : [gapOf(word)].find((gap) => gap && !gap.says(one))));
        const sizes = way.sizes.map((size) => (ENTRY.get(one.id)!.faces.some((face) => hasSize(face, size)) ? true : NO_SIZE.says(one) ? undefined : NO_SIZE));
        const all = [...words, ...sizes];
        return all.length && all.every(Boolean) ? (all.find((each) => each !== true) ?? true) : undefined;
      });
      return each.includes(true) ? true : each.find(Boolean);
    });
    return gaps.every(Boolean) ? (gaps.find((gap) => gap !== true) as Gap | undefined) : undefined;
  };
  const limit = new Set(mine.flat().flatMap((way) => canon(way.raw).toLowerCase().split(/\s+/)));
  const bare = thing.split(/\s+/).filter((word) => !limit.has(canon(word).toLowerCase())).join(" ");
  const plain = oneThing(bare + (/(?: not \S+)+$/.exec(core)?.[0] ?? ""), "");
  // "Flat lids, black only": rows that came close and say nothing of their color aren't a match for it.
  // A black lid for hot cups isn't a black hot cup.
  if (/\bcups?\b/i.test(thing) && !/\b(?:lids?|covers?|tops?)\b/i.test(thing)) answer = { ...answer, found: answer.found.filter((one) => !isLid(one)) };
  const vague = answer.found.filter((one) => (answer.left || (one.group !== "lids" && !saysMaterial(one))) && open(one));
  if (vague.length) answer = { ...answer, found: answer.found.filter((one) => !vague.includes(one)) };
  const shown = new Set([...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items)]);
  const left = [...new Set([...vague, ...plain.found])].filter((one) => !shown.has(one)).flatMap((one) => {
    const gap = open(one);
    return gap ? [{ one, gap }] : [];
  });
  const groups = [...new Set(left.map(({ gap }) => gap))].map((gap) => ({ title: gap.title, items: left.filter((each) => each.gap === gap).map(({ one }) => one), gap }));
  if (!groups.length) return answer;
  const more = groups.map(({ title, items }) => ({ title, items }));
  if (some(answer)) return { ...answer, more: [...answer.more, ...more] };
  return { ...none(read(thing)), raw: answer.raw, core: thing, near: more[0]!.items, nearTitle: more[0]!.title, more: more.slice(1), head: groups[0]!.gap.head(more[0]!.items.length === 1), left: true };
}
function keptTo(answer: Answer, thing: string, limits: Limit[]): Answer {
  const mine = limitsOn(thing, limits).map(({ words }) => words.split(" or ").map((way) => read(way)));
  if (!mine.length) return answer;
  const only = limitsOn(thing, limits).map(({ words }) => words.split(" or "));
  if (answer.chart) {
    // "Flat lids only": the domes go, under every cup.
    const lids = limitsOn(thing, limits).filter(({ kind }) => !kind || LID_WORD.test(kind)).map(({ words }) => words.split(" or "));
    const says = (word: string, id: number) => (/^(?:domed?|flat|sipper|strawless)$/.test(word) ? shapeOf(word, id) : !/^(?:white|black)$/.test(word) || new RegExp(`, ${word}$`, "i").test(itemOf(id).title));
    const stays = (id: number) => lids.every((ways) => ways.some((way) => way.split(" ").every((word) => says(word, id))));
    // "Cups and lids, paper only": no lid's listing says what the lid itself is made of.
    if (lids.some((ways) => ways.every((way) => way.split(" ").some((word) => MATERIAL.test(word))))) return { ...answer, only, chart: { ...answer.chart, lids: [], cups: answer.chart.cups.map((cup) => ({ ...cup, lids: [], ask: undefined, unsaid: cup.lids.length ? "material" : cup.unsaid })) } };
    return { ...answer, only, chart: { ...answer.chart, cups: answer.chart.cups.map((cup) => ({ ...cup, lids: cup.lids.map((ids) => ids.filter(stays)).filter((ids) => ids.length) })), lids: answer.chart.lids.filter((one) => stays(one.id)) } };
  }
  const fits = (one: Item) => mine.every((ways) => ways.some((way) => ENTRY.get(one.id)!.faces.some((face) => way.words.every((word) => hasWord(face, new Set(SAME.find(([test]) => test.test(word))?.[1] ?? [word]))) && way.sizes.every((size) => hasSize(face, size)))));
  // A tumbler is looked up as a plastic cup, and its own listing doesn't say what it's made of.
  if (answer.found.length && only.some((ways) => ways.length === 1 && ways[0] === "plastic")) {
    const says = answer.found.filter((one) => PLASTICS.some((word) => factsOf(one).words.has(word)));
    const open = answer.found.filter((one) => !says.includes(one));
    if (says.length && open.length) return { ...answer, only, found: says, near: [], more: [{ title: "Material not listed: ask Evertrade", items: open }] };
  }
  const near = answer.found.length ? [] : answer.near.filter(fits);
  const more = answer.found.length ? [] : answer.more.map((part) => ({ ...part, items: part.items.filter(fits) })).filter((part) => part.items.length);
  // "Paper straws only, no plastic or Karat": what's left has no brand listed, and says so.
  if (!answer.found.length && !near.length && more.length && / not listed: /.test(more[0]!.title ?? "")) return { ...answer, only, near: more[0]!.items, nearTitle: more[0]!.title, more: more.slice(1), head: answer.head };
  return answer.found.length || near.length ? { ...answer, only, near, more, ...(near.length ? {} : { nearTitle: undefined }) } : nothing(read(answer.core));
}
/** "Paper cups, if not foam cups": the second is what they'd take instead, so both are asked for. */
const SECOND = /[,.;]?\s*\b(?:otherwise|or else|failing that|if not(?=,? (?:the |a )?[a-z\d])|if (?:you |u )?(?:do not|don['’]?t|dont) have (?:it|them|that|any)|if (?:you['’]?re |you are |its |it['’]?s |they['’]?re )?(?:sold )?out(?: of (?:it|them|that))?)\b,?/gi;
/** A dash after a "no", or between two things, ends one and starts the next: "no napkins - forks only". */
const DASH = /(\b(?:no|not|without|skip)\b[^,;.\n]{2,40}?|\b[a-z]{4,}s) [-–—] (?=[a-z])/gi;
/** "Foam? Pass. Paper cups" and "foam, no thanks. Paper cups" say no after the name. */
const PASSED = /(^|[.!?;\n]\s*)([a-z][a-z' -]{1,24}?)(?:\?\s*(?:(?:hard )?pass|nope|nah|no|skip(?: it| that)?)(?: thanks| thank you)?|,\s*(?:(?:hard )?pass|no thanks|no thank you))\s*[.!;\n](?=\s*\S)/gi;
/** Plain verbs that turn something down: "scratch the plastic ones", "hold the latex", "never red". Only before a word that tells one from another. */
const TURNS_DOWN = /\b(?:veto|scratch|nix|ditch|never|lose|drop|rule out|leave off|cut out|spare (?:me|us)|hold)\s+(?:(?:the|any|all|those|that)\s+)*([a-z]+|\d[\d.]*(?:\s*(?:oz|gal|mm|inch|in)\b)?)(\s+(?:ones?|kinds?|types?|stuff)\b)?/gi;
/** "Black is out", "foam is a dealbreaker", "foam excluded", and the second half of "bagasse yes, paper no". */
const DOWN_AFTER = /\b([a-z]+)(?:(?:['’]s| is| are) (?:a deal ?breaker|out|excluded|banned|off limits|not allowed)|(?: is| are)n['’]?t allowed| excluded)(?: here| for us)?(?=\s*(?:$|[,.;!\n]))/gi;
const YES_NO = /\b([a-z]+) yes(\s*[,;]\s*(?:and |but )?)([a-z]+) no(?=\s*(?:$|[,.;!\n]))/gi;
/** "Cheaper than nitrile" names what they have, not what they want or refuse. */
const THAN = /(?<=\b(?:cheaper|better|stronger|tougher|thicker|thinner|heavier|lighter|softer|nicer|safer|bigger|larger|smaller|longer|sturdier)(?: [^,.;\n]{0,30})? )than (?:the |our |my )?[a-z]+(?=\s*(?:$|[,.;?!\n]|for\b))/gi;
/** Good manners at either end of a search. "Foam, no thanks" isn't that. */
const MANNERS = /^(?:(?:hi|hello|hey|hafa adai|please|pls|plz|thanks|thank you|thx|tnx|thnx|tks|ty)\b[\s,!.]*)+|(?<!\b(?:no|not|nah)\b[\s,]*)[\s,.!]+(?:please|pls|plz|thanks|thank you|thx|tnx|thnx|tks|ty)[\s.!]*$/gi;
/** What the tongs are for isn't on this list. */
const FOR_FOOD = /\bfor (?:raw|cooked|frozen|fried|fresh) [a-z]+/gi;
const WHEN = "(?:today|tonight|tomorrow|tmrw|the weekend|weekends?|(?:this|next) (?:week|month)|(?:in )?the (?:morning|afternoon|evening)|noon|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?|\\d{1,2}(?::\\d\\d)?\\s*(?:am|pm|a\\.m\\.|p\\.m\\.|o'?clock)|\\d{1,2}(?=\\s*(?:$|[,.;!\\n])))";
const AMOUNT = "\\d+ (?:more )?(?:cases?|cs|cartons?|packs?|pks?|boxes|box|bags?|rolls?|sleeves?|dozens?|dz)";
/** Talk around an order that names nothing to find. Blanked, so a "no" in it is never read as turning something down. */
const TALK = [
  /\b(?:can|could|will|would) (?=(?:the|my|our|you|u|it|they|we)\b[^,;.\n]{0,40}\b(?:make it|be here|get here|be ready|be delivered|arrive|come in)\b)/gi,
  /\b(?:please )?to whom(?:so)?ever it may concern\b|\bto whom it may concern\b/gi,
  /\bnothing (?:too |very |super |that |overly )?(?:expensive|pricey|costly|fancy|crazy)\b(?:,? just(?= need| want| get| some))?/gi,
  /\bno (?:prices?|pricing|quotes?|rush|hurry|worries|pressure|stress)(?: (?:is |are )?(?:needed|necessary|required|yet|at all|on (?:this|it)))?\b(?! (?:under|over|above|below|increase|hike|change|jump))(?!(?<=\b(?:prices?|pricing|quotes?)[^,;.\n]*) (?:on|for|is|are|needed|necessary|required) )/gi,
  /\b(?:it(?:['’]?s| has) )?been (?:so )?(?:great|good|nice|lovely|wonderful|a pleasure) (?:working|doing business|dealing|ordering) with (?:you|u|evertrade)(?: guys| all)?\b/gi,
  /\b(?:have|has|had|were|was) (?:been )?(?:so |really |very )?(?:great|good|perfect|excellent|awesome|amazing|a hit|working (?:great|well|out))\b/gi,
  /\bif (?:(?:it(?:['’]?s| is)|we(?:['’]?re| are)) )?not too (?:late|much trouble|busy)\b/gi,
  new RegExp(`(?<!\\?\\s*)\\b(?:but )?not (?:(?:(?:on|after|before|until|till|by|at|for|later than|earlier than) )+${WHEN}|today|tonight|tomorrow|this week|next week|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|right (?:now|away)|yet)(?![a-z])`, "gi"),
  new RegExp(`\\b(?:please )?(?:don['’]?t|do not) (?:deliver|bring|come|ship|drop off|drop|send|call)(?: (?:it|them|us|by))? (?:(?:before|after|until|till|on|at|in) )+${WHEN}(?![a-z])`, "gi"),
  /\b(?:our|my|the) (?:\w+ )?(?:cook|chef|dishwasher|manager|supplier|vendor|driver|distributor|helper|boss) (?:just |has |is )*(?:quit|left|retired|closed(?: down)?|out sick|sick|gone|away|on (?:leave|vacation))\b/gi,
  /\b(?:(?:we(?:['’]?re| are)|i(?:['’]?m| am)) )?(?:switching|changing|moving)(?: over)? from (?:our|my|the|another|a|an)(?: (?:old|other|current|previous|last|former|different|usual))? (?:supplier|vendor|distributor|store|place|company)\b/gi,
  /\blast[- ]minute(?: (?:party|event|order|wedding|thing|request|fiesta|catering))?\b|\bright (?:now|away)\b/gi,
  /(?<=\b(?:need|want|get|send|order|buy|bring|for)(?: us| me)? )enough(?= [a-z])|\b(?:to (?:cover|serve|feed|last)|for) (?:(?:about|around|like|maybe|over) )?\d[\d,]* (?:people|persons|guests?|pax|heads?|customers|plates|meals|kids|students|staff|days|weeks|months)\b/gi,
  new RegExp(`\\b(?:make it|get here|be here|be ready|be delivered|arrive|come in|get to us)(?: here)? (?:by|before|on|in time for|this|next)(?: ${WHEN})?(?![a-z])`, "gi"),
  /\bthis is (?:(?!\b(?:for|what|the|a|about|my|our)\b)[a-z'’]+ ){1,3}(?:from|at|over at) (?:the |a )?[a-z'’&]+(?: [a-z'’&]+){0,3}(?=\s*(?:$|[,.!;\n]))/gi,
  /\bhow many (?:do (?:i|we|you) get|come|are(?: there)?|is) (?:in|to|per) (?:a|each|the|one|1)?\s*(?:case|box|pack|sleeve|bag|roll)(?: of)?\b/gi,
  /\b(?:is there |are there |do (?:you|u) have |got )?(?:a |an |any )?(?:cheaper|better|nicer|stronger|sturdier) (?:options?|alternatives?|choices?)(?: (?:than|to) (?:the |our |my )?(?:foam|styrofoam|plastic|paper|bagasse|latex|vinyl|nitrile|wood)(?: ones?)?)?\b(?= for\b)/gi,
  /\b(?:(?:i|we) )?(?:tried|keep|kept|been) calling(?:,| but| and)? (?:no answer|no luck|(?:nobody|no one) (?:answers|answered|picks up|picked up))\b/gi,
  /\bwe used to order(?: about| around)? \d+ (?:cases?|cs|boxes|bxs?|packs?)(?: (?:a|per|every|each) (?:month|week|year))?(?=\s*(?:$|[.!?;\n]))/gi,
  /\bopening (?:a|our|my) (?:(?:small|new|little|second) )?(?:[a-z]+ )?(?:spot|place|shop|cafe|restaurant|bar|stand|truck|cart|bakery|kitchen)(?: (?:in|at|on|down in) [\p{L}'’-]+)?(?=\s*,)/giu,
  /^\s*(?:quote|order|new order|rfq|request)(?: (?:pls|please|request|needed))?\s*:/gi,
  /(?<=\d ?(?:oz|ounces?|inch|in|gal|gallons?|cases?|cs)) or so\b/gi,
  /^\s*good (?:am|pm|day|eve)\b(?=\s*(?:[,!.;\n]|po\b|sir|ma['’]?am|\d|can|we|i\b|need|pls|please))/gi,
  /\bnone left\b(?=[^\n]*\bneed (?:more|some)\b)/gi,
];
/** "Need the following:", "we ran out of", "can u drop 6 cs": all of them ask. */
const ASKING: [RegExp, string][] = [
  [/\b(?:need|want|order|get|like|have) the (?:following|below)(?: items?| things?| stuff)?\b\s*:?/gi, "need"],
  [/\b(?:send|bring|ship)(?: (?:it|them|us|me))? over\b/gi, "send"],
  [/\b(?:the )?health (?:inspector|department|dept)(?: (?:wants|says|said|told|needs|requires|makes|asked))(?: (?:us|me|we))?(?: (?:to )?(?:have|get|use|buy|need))?\b/gi, "need"],
  [/\b(?:my|our|the) (?:wife|husband|boss|mom|dad|manager|chef|cook|partner|auntie|uncle|sister|brother) (?:said|says|told me|told us|wants|asked)(?: (?:me|us))?(?: to)?(?: (?:get|buy|order|have))?\b(?! (?:no|not|never|don))/gi, "need"],
  [/\b(?:that |which )?(?:do not|don['’]?t|does not|doesn['’]?t) (?:need|use|take|require) (?:a |any )?straws?\b(?! hole)/gi, "strawless"],
  // "Drop 2 cs napkins from my order" takes them off it.
  [/\bdrop off(?= (?:\d|some|a few|a couple))|\bdrop(?= \d+ ?(?:cs|cases?|bxs?|boxes|packs?)?\s*(?:$|[,.;!?\n]|please|pls|tomorrow|today))/gi, "send"],
  [/\bcover up\b/gi, "jettison"],
  [/\bactually,? take out(?= [a-z\d])/gi, "leave out"],
  [/\blookin['’]?g? for\b/gi, "need"],
  [/\b(?:how much|what) (?:do|would) (?:you|u|yall|you guys) charge for\b/gi, "price of"],
  [/\b(?:do (?:you|u|yall|you guys) )(?:still )?(?:carry|stock|sell)\b/gi, "need"],
  [/\b(?:write up|draw up|put together|work up) (?:a |us a |me a )?quote for\b/gi, "quote for"],
  [/\bis there (?:a|an|any) (?:minimum order|minimum|discount|spec sheet|lead time)(?: for)?(?: buying)?\b(?= [a-z\d])/gi, "do you have"],
  [/\bwhat(?:['’]?s| is) the (?:lead time|minimum order|minimum|case price)(?: for| on)\b/gi, "do you have"],
  [/(?:\b(?:we|i)(?:['’]?re| are|['’]?m| am)? |^)(?:(?:just|almost|all|about|nearly) )*(?:ran|run|running|out)(?: (?:out|low))? (?:of|on)(?= [a-z\d])(?![^\n]*\binstead\b)/gi, "need"],
];
/** "No napkins left, need more" is out of napkins. */
const NONE_LEFT = /\b(no|zero) ((?:[a-z\d/"″-]+ ){1,5}?)left(\s*[,.;!-]*\s*(?:and |so |we |i |pls |please )*(?:need|send|want|get|order|bring)(?: us| me)? )(?:some )?more(?=\s*(?:$|[,.;!\n]|please|pls|asap|soon|today|tomorrow|by))/gi;
/** "No more napkins at the bar, send 2 cases" is out of them too, when nothing else is named after it. */
const OUT_OF = new RegExp(`\\bno more ((?:[a-z\\d/"″-]+ ){0,4}?[a-z\\d/"″-]+)((?: (?:in|at|on) (?:the|my|our) [a-z]+)?)(?=\\s*[,.;!]\\s*(?:(?:so |pls |please |we |i |can (?:you|u) )*)(?:need|send|get|bring|order)(?: us| me)? ${AMOUNT}(?: more)?(?: please| pls)?\\s*[.!?]*\\s*$)`, "gi");
/** "The napkins have been great, 2 more cs" says how many of what it already named. */
const MORE_OF_IT = new RegExp(`(?<=[a-z][^\\n]*)[,.;?!]\\s*(?:(?:(?:can|could) (?:you|u) )?(?:please )?(?:need|send|get|bring|want|give us|order)(?: us| me)?(?: over)?\\s+)?${AMOUNT}(?: more)?\\s*[.!?]*\\s*$`, "i");
/** "Proa needs napkins" says who's asking. */
const WHO_NEEDS = /^([A-Z][\w'’]*(?: (?:[A-Z][\w'’]*|of|and|&|the)){0,3}) (?:needs|wants|is out of|is looking for|would like)\b/;
const blank = (all: string) => " ".repeat(all.length);
function asked(typed: string): string {
  let text = typed.replace(WHO_NEEDS, (all, who: string) => (who.toLowerCase().split(/[^a-z]+/).some((word) => word.length > 2 && VOCABULARY.has(single(word))) ? all : "need".padEnd(all.length)));
  // "A cheaper option than bagasse" is something that isn't bagasse. Nothing here says what costs less.
  text = text.replace(/(\b(?:cheaper|better|nicer|stronger|sturdier) (?:[a-z]+ ){1,3})(?:than|to) (?:the |our |my )?(foam|styrofoam|plastic|paper|bagasse|latex|vinyl|nitrile|wood)(?: ones?)?\b/gi, (all, before: string, what: string) => `${/(?:option|alternative|choice|one|kind)s? $/i.test(before) ? "" : before}no ${what}`.padEnd(all.length));
  text = TALK.reduce((all, talk) => all.replace(talk, blank), text);
  text = ASKING.reduce((all, [ask, plain]) => all.replace(ask, (hit) => plain.padEnd(hit.length)), text);
  // "9x9-3C" is a box with three compartments.
  text = text.replace(/(\d+ ?[x×] ?\d+)-(?=[1-9]-?c(?:omp)?\b)/gi, "$1 ");
  text = text.replace(OUT_OF, (all, what: string, where: string) => `${what}${blank(where)}`.padStart(all.length));
  text = text.replace(NONE_LEFT, (all, no: string, what: string) => `${blank(no)} ${what}`.padEnd(all.length));
  // "Lids no straw", with no cups beside them, is about the opening. "Cups and lids, no straws" only leaves the straws out.
  if (/^\W*(?:\w+ ){0,3}?lids?\b[^,;\n]*$/i.test(text) && !/\b(?:cups?|containers?)\b/i.test(text)) text = text.replace(/\b(?:no|without|w\/o) straws?\b(?!\s*(?:hole|slot|needed))/gi, (all) => "no hole".padEnd(all.length));
  // "16 oz foam cups, lids for those cups".
  text = text.replace(/(\blids? (?:for|to fit|that fit) (?:both |all )?(?:of )?(?:those|these))( cups?| bowls?| containers?)\b/gi, (all, lids: string) => lids.padEnd(all.length));
  // "Scoop no 8" is a number 8 scoop. "Scoops, no 8" isn't.
  text = text.replace(/(\b(?:scoop(?:er)?|disher) )no\.? (?=\d{1,2}\b(?!\s*(?:oz|″|"|in\b)))/gi, (all, tool: string) => `${tool}${"#".padStart(all.length - tool.length)}`);
  // "No black film wrap": one thing with two names for it, so the "no" doesn't stop at the first.
  if (/\b(?:no|not|without)\b/i.test(text)) text = text.replace(/\bfilm wraps?\b/gi, (all) => "film".padEnd(all.length));
  if (/\bthermometers?\b/i.test(text)) text = text.replace(/\b(?:in|for) (?:the|our|my) (?:fridge|refrigerator)\b/gi, (all) => "refrigerator".padEnd(all.length));
  return /[a-z]{3}/i.test(text.replace(MORE_OF_IT, "")) ? text.replace(MORE_OF_IT, blank) : text;
}
const tells = (word: string) => MATERIAL.test(word) || COLOR.test(word) || BRAND.test(word) || ECO.test(word);
const spoken = (typed: string) =>
  asked(typed)
    .replace(MANNERS, (all) => (all.length < typed.trim().length ? " ".repeat(all.length) : all))
    .replace(TURNS_DOWN, (all, word: string, ones?: string) => {
      const one = single(word.toLowerCase());
      return tells(one) || /^\d.*[a-z]$/i.test(word) || LID_SHAPE.test(one) || (ones && VOCABULARY.has(one)) || one === "perforated" ? `no ${word}`.padEnd(all.length) : all;
    })
    .replace(YES_NO, (all, yes: string, gap: string, no: string) => (VOCABULARY.has(single(yes.toLowerCase())) && VOCABULARY.has(single(no.toLowerCase())) ? `${yes}    ${gap}no ${no}` : all))
    .replace(DOWN_AFTER, (all, word: string) => (tells(single(word.toLowerCase())) ? `no ${word}`.padEnd(all.length) : all))
    .replace(THAN, (all) => (tells(single(/[a-z]+$/i.exec(all)![0].toLowerCase())) ? " ".repeat(all.length) : all))
    .replace(FOR_FOOD, (all) => " ".repeat(all.length));
const said = (typed: string) => spoken(typed).replace(PASSED, (all, before: string, name: string) => `${`${before}no ${name}`.padEnd(all.length - 1)}.`).replace(SECOND, (all) => ",".padEnd(all.length)).replace(DASH, (all, before: string) => (KIND.test(single(/[a-z]+$/i.exec(before)?.[0].toLowerCase() ?? "")) || /^(?:no|not|without|skip)\b/i.test(before) ? `${before} , ` : all));
/** What's ruled out and what it's limited to. The first is read from every word they typed, "strictly" as "only". */
const reading = (typed: string) => {
  typed = said(typed);
  const { text: checked, outs, unsure, elsewhere } = ruledOut(typed.replace(/\b(?:strictly|solely|exclusively|purely|nothing but)\b/gi, (word) => "only".padEnd(word.length)).replace(NOT_ONLY, (all) => " ".repeat(all.length)));
  const { text: kept, limits } = limitsIn(typed);
  // A space for each letter in both, so what either one takes out is gone.
  const text = [...checked.split("")].map((letter, i) => (kept[i] === " " && typed[i] !== " " ? " " : letter)).join("");
  // "No more foil pans" on its own is the end of it. It doesn't ask for the other pans.
  return { text, checked, outs, unsure: unsure || /^\s*no more (?!than\b)[a-z -]+$/i.test(typed), limits, elsewhere };
};
/** Nothing they named goes missing: each thing that finds something by itself has a row in what's shown for all of them. */
function accounted(answer: Answer, things: Thing[]): boolean {
  const rows = new Set(rowsOf(answer, true));
  return things.every((thing) => {
    const { words } = read(thing.texts.at(-1)!);
    if (!words.some((word) => !DESCRIBING.has(word))) return true;
    const alone = rowsOf(oneThing(thing.texts.at(-1)!, ""), true);
    return !alone.length || alone.some((one) => rows.has(one));
  });
}
const namesOne = (word: string) => KIND.test(word) || LID_WORD.test(word);
/** `found` holds only what has all of it. */
function matchedBy(query: string, group = ""): Answer {
  const raw = query.trim();
  // Someone's allergy is never answered with rows alone.
  const own = (answer: Answer): Answer => {
    if (/\ballerg/i.test(raw) && !answer.head && !answer.say) return { ...answer, raw, say: some(answer) ? FOR_ALLERGY : CANT_TELL, left: true };
    const named = [...answer.found, ...(answer.parts ?? []).flatMap((part) => part.answer.found)];
    const plastic = WHICH_PLASTIC.exec(wanted)?.[0].toLowerCase();
    if (plastic && some(answer)) {
      // A code that ends in another plastic's letters isn't the one they asked for.
      const other = (one: Item) => (one.codes ?? []).every(([, code]) => CODED.test(code) && !code.toLowerCase().endsWith(plastic));
      const right = (all: Item[]) => all.filter((one) => !other(one));
      answer = { ...answer, found: right(answer.found), parts: answer.parts?.map((part) => (WHICH_PLASTIC.test(part.title) ? { ...part, answer: { ...part.answer, found: right(part.answer.found) } } : part)), say: answer.say ?? "The list says plastic, not which kind. Ask Evertrade.", left: true };
    }
    const say = elsewhere.length ? `The list doesn't name any ${elsewhere.join(" or ")}.` : noLatex && named.some((one) => one.group === "gloves") ? FOR_ALLERGY : undefined;
    return { ...answer, raw, title: understood(answer), ...(say && !answer.say && some(answer) && { say }) };
  };
  let elsewhere: string[] = [];
  let noLatex = false;
  let wanted = "";
  // Long pastes are matched on their first 6,000 letters. What's sent is always all of it.
  const typed = raw.slice(0, 6000);
  if (isName(typed)) return own(oneThing(typed, group));
  const ruled = reading(typed);
  const { outs, unsure, limits } = ruled;
  elsewhere = ruled.elsewhere;
  wanted = ruled.text;
  noLatex = outs.some((one) => one.words.includes("latex"));
  // The words keep their places, so what's ruled out still lines up.
  const text = ruled.text.replace(SWITCH, (all) => " ".repeat(all.length));
  // A "no" we can't read lists nothing at all. Showing what they ruled out is the worst answer there is.
  if (unsure) {
    const about = service(read(typed));
    return own(about && !some(about) ? about : { ...none(read(typed)), core: typed, head: CANT_TELL });
  }
  // Said beside one thing, it's about that thing. Said on its own, or about a person, it's about all of them.
  const sides = new Map<Out, { start: number; end: number } | null>();
  const beside = (one: Out) => {
    if (!sides.has(one)) sides.set(one, besideIt(one));
    return sides.get(one)!;
  };
  const besideIt = (one: Out) => {
    const start = Math.max(...["\n", ",", ";", "&", "+", ". ", "? ", "! "].map((mark) => text.lastIndexOf(mark, one.from - 1))) + 1;
    const end = /[\n,;&+]|[.!?](?=\s)|$/.exec(text.slice(one.to))!.index + one.to;
    const rest = text.slice(start, end);
    return !/\ballerg/i.test(typed.slice(start, end)) && (rest.split(/[^\w-]+/).some((word) => KIND.test(single(word.toLowerCase())) || LID_WORD.test(single(word.toLowerCase())) || wholeCode(word)) || /\d/.test(stripAmounts(rest, KNOWN))) ? { start, end } : null;
  };
  const every = refusing(outs.flatMap((one) => one.words));
  /** Codes they typed that nothing shown has. */
  const missing = (answer: Answer) =>
    text.split(/[\s,;&+]+/).filter((word) => {
      const code = [flat(word), `c${flat(word)}`].find((one) => /\d/.test(one) && one.length > 3 && CODES.has(one));
      return code !== undefined && ![...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items), ...(answer.chart ? [...answer.chart.sold, ...answer.chart.lids, ...answer.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat()].map(itemOf))] : [])].some((one) => ENTRY.get(one.id)!.codes.includes(code));
    });
  if (outs.length && !/[a-z0-9]/i.test(text)) return own({ ...none(read(typed)), core: typed, head: CANT_TELL });
  const apart = thingsIn(text);
  // "One of my cooks is allergic to latex" and "foam banned here" are read already. What's left of them names nothing to find.
  const about = apart.filter((thing) => {
    const [start, end] = [Math.max(...["\n", ",", ";"].map((mark) => text.lastIndexOf(mark, thing.from))) + 1, /[\n,;]|$/.exec(text.slice(thing.to))!.index + thing.to];
    return !outs.some((one) => one.from >= start && one.to <= end && !beside(one)) || (!/\ballerg/i.test(typed.slice(start, end)) && namesIn(text.slice(thing.from, thing.to)) !== "");
  });
  // "No dome lids" on its own asks for no lids. It's about the cups' lids.
  const asked = about.filter((thing) => !outs.some((one) => one.shape && one.from <= thing.from && thing.to <= one.to));
  const mine = asked.length ? asked : about.length ? about : apart;
  const things = mine.every((thing) => thing.aside) ? mine.map((thing) => ({ ...thing, aside: false })) : mine;
  const lines = /\n/.test(text);
  if (things.length < 2) {
    const texts = things[0] && things[0].texts.length > 1 ? things[0].texts : [text.replace(/\s+/g, " ").trim()];
    const flatly = text.replace(/\s+/g, " ").trim();
    const answer = limitedTo(together(texts.flatMap((one) => limitedEach(one, limits).map((way) => way + every)), group, limited(flatly, limits) + every), flatly, limits);
    const left = missing(answer);
    return own(some(answer) && left.length ? { ...answer, also: left, left: true, order: true } : answer);
  }
  const flatText = limited(text.replace(/\s+/g, " ").trim(), limits.filter(({ kind }) => !kind)) + every;
  const endOf = (one: Thing) => read(one.texts.at(-1)!).words.at(-1) ?? "";
  // One name with a comma or an "and" in it, or one question about what goes with what.
  if (!lines && things.filter((one) => one.counted).length < 2) {
    // "Foam bowls and lids 22 oz and 32 oz": the sizes are for both.
    const both = things.length === 2 && /\b(?:cups?|bowls?|containers?)$/i.test(things[0]!.texts.at(-1)!) && !/\d/.test(things[0]!.texts.at(-1)!) && /^lids? \d/i.test(things[1]!.texts[0]!) && /\blids?$/i.test(things[1]!.texts[0]!.replace(/[\s\d./-]|oz|ounces?|and|or|,|&/gi, ""));
    const answer = both || FIT.test(flatText) || !things.some((one) => one.aside) && !(things.every((one) => namesOne(endOf(one)) || read(one.texts.at(-1)!).codes.length) && !(things.some((one) => LID_WORD.test(endOf(one))) && things.every((one) => /^(?:cup|lid|cover|top)$/.test(endOf(one))))) ? oneThing(flatText, group) : undefined;
    if (answer && missing(answer).length === 0 && accounted(answer, things) && (whole(answer) || (answer.chart && FIT.test(flatText)))) return own(answer);
  }
  const parts: { title: string; answer: Answer }[] = [];
  const also: string[] = [];
  let go: Answer["go"];
  /** Why there's nothing left of a thing: "All 3 shot glasses listed are Libbey." */
  const why: string[] = [];
  /** What was ruled out of one thing in the order. */
  const outOf = (thing: Thing) =>
    outs.filter((one) => {
      if (one.of) return thing.texts.some((text) => text.toLowerCase().split(/[^a-z]+/).some((word) => sameKind(single(word), one.of!)));
      if (thing.from <= one.from && one.from < thing.to) return true;
      const near = beside(one);
      if (!near || near.start > thing.from || thing.from >= near.end) return false;
      // "3 cs cups no foam and 2 cs forks no wood": each goes with the amount before it.
      const row = things.filter((other) => near.start <= other.from && other.from < near.end);
      const before = row.filter((other) => other.from < one.from).at(-1);
      const others = outs.some((other) => other !== one && other.from < one.from && row.some((each) => each.from > other.from && each.from < one.from));
      return !before || before === thing || (before === row.at(-1) && !others && !row.every((other) => other.counted));
    });
  // What no one thing took is about all of them.
  const all = refusing(outs.filter((one) => one.shape || (!one.of && !beside(one)) || !things.some((thing) => outOf(thing).includes(one))).flatMap((one) => one.words));
  for (const thing of things) {
    if (thing.aside) {
      also.push(text.slice(thing.from, thing.to).replace(/\s+/g, " ").trim());
      continue;
    }
    const mine = outOf(thing);
    const without = all + refusing(mine.flatMap((one) => one.words));
    // A "no" with another thing between them belongs in that thing's heading.
    const close = mine.filter((one) => !things.some((other) => other !== thing && Math.min(one.from, thing.from) < other.from && other.from < Math.max(one.from, thing.from)));
    const title = typed.slice(Math.min(thing.from, ...close.map((one) => one.from)), Math.max(thing.to, ...close.map((one) => one.to))).trim().replace(/^[.,;!?]\s*/, "");
    const own = text.slice(thing.from, thing.to).replace(/\s+/g, " ");
    let answer = limitedTo(together(thing.texts.flatMap((one) => limitedEach(one, limits).map((way) => way + without)), group, limited(own, limits) + without), thing.texts.at(-1)!, limits);
    if (!some(answer)) {
      if (/ listed (?:is|are) /.test(answer.head ?? "")) why.push(answer.head!.replace(/ Ask Evertrade\.$/, ""));
      go ??= answer.go;
      const names = answer.go || answer.head === NOT_LISTED || answer.head === PARTLY ? "" : namesIn(thing.texts.at(-1)!);
      const sized = names && read(thing.texts.at(-1)!).sizes.join(" ");
      const exact = sized ? limitedTo(oneThing(limited(`${sized} ${names}`, limits) + without, group), names, limits) : answer;
      const again = some(exact) ? exact : names ? limitedTo(oneThing(limited(names, limits) + without, group), names, limits) : answer;
      if (some(again)) answer = { ...again, left: true };
    }
    if (some(answer)) parts.push({ title, answer: { ...answer, raw } });
    else also.push(stripAmounts(title, KNOWN).replace(LEAD, "").replace(/\s+/g, " ").trim() || title);
  }
  if (!parts.length && why.length === things.length) return own({ ...none(read(typed)), core: flatText, head: `${why.join(" ")} Ask Evertrade.` });
  if (!parts.length) return own(limitedTo(together([flatText], group, flatText), "", limits));
  const found = [...new Set(parts.flatMap(({ answer }) => answer.found))];
  return { raw, core: flatText, found, near: [], more: [], parts, also: also.length ? also : undefined, go, left: also.length > 0 || parts.some(({ answer }) => !whole(answer)), order: true };
}

/** The codes of an item that are left to offer. "Cutting boards, no red" never offers the red one, in the row or in the question. */
export function codesLeft(one: Item, answer: Answer | null): [string, string][] {
  const codes = one.codes ?? [];
  if (!answer || codes.length < 2) return codes;
  const refused = answer.noCodes;
  const kept = codesKept(codes, answer.rules ?? []).map(([, code]) => code).filter((code) => !refused || !saysCode(code, refused));
  let faces = facesLeft(ENTRY.get(one.id)!, read(answer.core)).filter((face) => kept.includes(face.code));
  for (const ways of answer.only ?? []) {
    const right = faces.filter((face) => ways.map((way) => read(way)).some((way) => way.words.every((word) => hasWord(face, new Set(SAME.find(([test]) => test.test(word))?.[1] ?? [word]))) && way.sizes.every((size) => hasSize(face, size))));
    if (right.length) faces = right;
  }
  const left = faces.map((face) => face.code);
  // A code they turned down is never offered back.
  const offered = codes.filter(([, code]) => (left.length ? left.includes(code) : !refused || !saysCode(code, refused)));
  return offered.length ? offered : codes;
}
/** The size printed in a row, from the codes that are left: "S, M" once large is ruled out. */
export function sizeLeft(one: Item, answer: Answer | null): string | undefined {
  const left = codesLeft(one, answer);
  // "Cleaver not 6 inch": one code, and the 9″ is left.
  const off = (answer?.noSizes ?? []).flatMap((size) => (size.startsWith(`${one.id}|`) ? [size.slice(String(one.id).length + 1)] : []));
  if (one.size && off.length) {
    const [, all = one.size, mark = ""] = /^(.*?)( oz|″)?$/.exec(one.size) ?? [];
    return `${all.split(", ").filter((size) => !off.includes(size.replace(/″$/, "")) && !off.includes(size)).join(", ").replace(/″$/, "")}${mark}`;
  }
  if (!one.size || left.length === (one.codes ?? []).length || kindOf(one) === "colors") return one.size;
  const [, sizes = one.size, unit = ""] = /^(.*?)( oz|″)?$/.exec(one.size) ?? [];
  const has = (size: string) => left.some(([label]) => (SPOKEN[size] ? new RegExp(`^${SPOKEN[size] === "xl" ? "x-?large|xl" : SPOKEN[size]}\\b`, "i").test(label) : label.startsWith(size)));
  // "Full to 1/9" without the full pans is "1/2 to 1/9".
  if (/^\S+ to \S+$/.test(sizes)) {
    const parts = [...new Set(left.map(([label]) => label.split(",")[0]!.replace(/[½⅓⅔¼⅙⅑]/g, (part) => ({ "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "⅙": "1/6", "⅑": "1/9" })[part]!)))];
    return parts.length > 2 ? `${parts[0]} to ${parts.at(-1)}` : parts.join(" and ");
  }
  const kept = sizes.split(", ").filter(has);
  return kept.length ? `${kept.join(", ").replace(unit ? new RegExp(`${unit}$`) : /$^/, "")}${unit}` : one.size;
}
/** The note in a row, without a color they ruled out. */
export function noteLeft(note: string, answer: Answer | null): string {
  const colors = answer ? read(answer.core).not.filter((word) => COLOR.test(word)) : [];
  const list = /^((?:[a-z]+, )+)([a-z]+) or ([a-z]+)(?= handle)/i.exec(note);
  if (!colors.length || !list) return note;
  const left = [...list[1]!.split(", ").filter(Boolean), list[2]!, list[3]!].filter((color) => !colors.includes(color.toLowerCase())).map((color) => color.toLowerCase());
  return left.length ? capital(`${left.length > 1 ? `${left.slice(0, -1).join(", ")} or ` : ""}${left.at(-1)}`) + note.slice(list[0].length) : note;
}

/** The codes of an item that a search asked for: "1/3 pan" is the two third-size pans. None when it asked for all of them. */
export function codesAsked(one: Item, answer: Answer): [string, string][] {
  const all = (answer.asked ?? [answer.core]).flatMap((text) => codesFor(one, text).map(([, code]) => code));
  return all.length ? codesLeft(one, answer).filter(([, code]) => all.includes(code)) : [];
}
function codesFor(one: Item, query: string): [string, string][] {
  const codes = one.codes ?? [];
  if (codes.length < 2 || !query.trim()) return [];
  const ask = read(query);
  const typed = ask.codes.length && !CODES.has(flat(ask.core)) ? ask.codes : [flat(ask.core)];
  const entry = ENTRY.get(one.id)!;
  // "C9091" is one color's whole code and the start of the other's.
  const whole = codes.filter(([, code]) => typed.includes(flat(code)));
  if (whole.length) {
    // "88164 6 deep" names one pan and measures another, so both are shown.
    const part = /[½⅓⅔¼⅙⅑]|Full/.exec(whole[0]![0])?.[0];
    const sized = ask.sizes.length ? entry.faces.filter((face) => ask.sizes.every((size) => hasSize(face, size)) && (!part || face.label.startsWith(part)) && !whole.some(([, code]) => code === face.code)).map((face): [string, string] => [face.label, face.code]) : [];
    const both = ask.sizes.length && !entry.faces.some((face) => whole.some(([, code]) => code === face.code) && ask.sizes.every((size) => hasSize(face, size))) ? [...whole, ...sized] : whole;
    return both.length < codes.length ? both : [];
  }
  const byCode = codes.filter(([, code]) => [code, ...code.split(/, | or |[()]/)].map(flat).some((mine) => typed.some((t) => mine === t || (t.length > 3 && /\d/.test(t) && mine.startsWith(t)))));
  if (byCode.length) return byCode.length < codes.length ? byCode : [];
  const { words } = mend(ask);
  let left = facesLeft(entry, ask);
  // Each word and size narrows the codes, unless none of them has it.
  const tests: ((face: Face) => boolean)[] = [...ask.sizes.map((size) => (face: Face) => hasSize(face, size)), ...words.map((any) => (face: Face) => hasWord(face, any)), ...ask.numbers.map((n) => (face: Face) => hasNumber(face, n))];
  for (const test of tests) {
    const having = left.filter(test);
    if (having.length) left = having;
  }
  return left.length < codes.length ? left.map((face) => [face.label, face.code]) : [];
}

/* ---------- The message ---------- */

/** What they typed is the question, every time. The plain one is offered under it, and goes in only if they tap it. */
const asTyped = (answer: Answer | null, one?: Item): Partial<Subject> => (answer?.raw ? { question: answer.choose?.picked ? `${answer.raw} (${choiceSaid(answer.choose.picked, answer.choose.said)})` : answer.raw, suggest: (one && twoSizes(one) && questionOf(one)) || PLAIN, typed: true } : {});
/** An item offered as the nearest one says so, beside words that ask for something else. */
const asClosest = (subject: Subject, closest: boolean): Subject => (closest ? { ...subject, rows: subject.rows.map(([label, value]) => [label === "Item" ? "Closest item listed" : label, value]) } : subject);
const isClose = (one: Item, answer: Answer | null) => Boolean(answer?.raw) && (Boolean(answer!.left) || !answer!.found.includes(one));

/** One size or color they tapped, with the question as they typed it. */
export function askForCode(one: Item, label: string, code: string, answer: Answer | null): Subject {
  return { ...asClosest(variantOf(one, label, code), isClose(one, answer)), ...asTyped(answer, one) };
}

/** The message about one result: the item they tapped, and exactly what they typed. Nothing is read out of their words. */
export function askFor(one: Item, answer: Answer | null): Subject {
  const left = codesLeft(one, answer);
  if (left.length === 1 && one.codes!.length > 1) return askForCode(one, ...left[0]!, answer);
  const about = asClosest(subjectOf({ ...one, codes: left }, answer?.noSizes ? sizeLeft(one, answer) : one.size), isClose(one, answer));
  if (!answer?.raw) return about;
  const typed = (one.codes ?? []).filter(([, code]) => [code, ...code.split(/, | or /)].some((name) => flat(name) === flat(answer.raw)));
  if (about.pick && typed.length === 1) return askForCode(one, ...typed[0]!, answer);
  if (!about.pick) return { ...about, ...asTyped(answer, one) };
  // The codes a search asked for come first.
  const wanted = codesAsked(one, answer).map(([, code]) => code);
  const of = about.pick.of.map((choice) => ({ ...choice, subject: askForCode(one, choice.label, choice.code, answer) })).sort((a, b) => Number(wanted.includes(b.code)) - Number(wanted.includes(a.code)));
  return { ...about, ...asTyped(answer, one), pick: { ...about.pick, of } };
}

/** The message about a cup or a lid in the chart. White and generic versions ask which one first. */
export function askForPair(ids: number[], answer: Answer): Subject {
  const close = Boolean(answer.chart?.closest);
  const about = asClosest(pairSubject(ids), close);
  const pick = about.pick && { ...about.pick, of: about.pick.of.map((choice) => ({ ...choice, subject: { ...asClosest(choice.subject, close), ...asTyped(answer) } })) };
  return { ...about, ...asTyped(answer), ...(pick && { pick }) };
}

/** The message about no one item: the buyer's own words, whole. */
/** A search that brings back just the rows under one line of an order, with what was turned down still in it, or nothing when no search does. */
export function sameSearch(line: string, answer: Answer, group = ""): string | undefined {
  const codes = (answer.noCodes ?? []).map((code) => ` not ${code}`).join("");
  return [...new Set([line + codes, answer.core + codes, `${line}, ${sayRules(answer.rules ?? [])}`])].find((text) => {
    const next = search(text, group);
    return !next.parts && next.found.length === answer.found.length && next.found.every((one) => answer.found.includes(one) && codesLeft(one, next).length === codesLeft(one, answer).length);
  });
}
export const askAnyway = (answer: Answer): Subject => ({ name: "", title: "Ask a question", rows: [], ...asTyped(answer), ...(answer.go && !answer.parts && { suggest: "Can you tell me more about this?" }) });

/** What stands above the rows. It counts them or says they're the nearest, and never what goes with what. */
export function heading(answer: Answer, where: string): string {
  const far = answer.parts ? answer.parts.some((part) => part.answer.left || !(part.answer.found.length || part.answer.chart)) : answer.left || !(answer.found.length || answer.chart);
  if (far) return (some(answer) || answer.parts) ? "These come closest. Your question goes as you typed it." : (answer.head ?? "");
  if (answer.parts) return answer.title ?? "Each thing you typed, with what's listed for it.";
  if (answer.chart) {
    const { cups } = answer.chart;
    if (!cups.length) return "Containers sold with their lids.";
    if (cups.some((cup) => cup.unsaid) && cups.every((cup) => !cup.lids.length)) return "The list doesn't say this about their lids. Ask Evertrade.";
    if (cups.every((cup) => !cup.lids.length && !cup.ask?.length)) return cups.some((cup) => cup.wants) ? "No lid like that is listed for these. Ask Evertrade." : `No lid is listed for ${cups.length === 1 ? "this" : "these"}. Ask Evertrade.`;
    const open = cups.filter((cup) => cup.open && cup.lids.length).length;
    // Never called a match when the list only gives the same ounces.
    return !open ? "Each cup, with the lids listed for it." : open < cups.length ? "Each cup, with its lids. Where the list doesn't confirm the fit, it says so." : cups.every((cup) => cup.mm) ? "The lid's listing gives no rim size. Ask Evertrade to be sure." : "The list doesn't confirm a lid here. Ask Evertrade before you order.";
  }
  const count = `${answer.found.length} item${answer.found.length === 1 ? "" : "s"}${where}`;
  return answer.title ? `${answer.title}: ${count}` : count;
}
