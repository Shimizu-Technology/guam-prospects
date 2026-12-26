/**
 * Reads what a buyer typed: "do you have 12 oz cans of Sprite" is Sprite, in cans, 12 oz. The same
 * reading is used on the product list, so both sides of a search speak the same words.
 */

/** Lowercase, no accents, one space between words, "12oz" and "12 fl. oz." both as "12 oz". */
export function plain(text: string): string {
  let s = text
    .replace(/½/g, " 1/2").replace(/¼/g, " 1/4")
    .normalize("NFKD").replace(/[\u0300-\u036f\u2060]/g, "")
    .toLowerCase()
    .replace(/[’‘`´']/g, "").replace(/[™®©]/g, "").replace(/\bw ?\/ ?o(?:ut)?\b/g, "without")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/(\d+) 1\/2\b/g, "$1.5").replace(/\b1\/2\b/g, "0.5").replace(/\b1\/4\b/g, "0.25")
    .replace(/\bx(\d+)\b/g, "x $1")
    // 24/12 oz, 24 x 12 oz and 24x12oz are 24 of 12 oz.
    .replace(/(\d+) ?[x×/] ?(\d+(?:\.\d+)?) ?-?(?=(?:fl|oz|ounce|ml|l\b|liter|gal))/g, "$1 pack $2 ")
    .replace(/(\d+)\/(\d+) ?-?(?=p(?:ac)?k)/g, "$2 ")
    .replace(/(\d+(?:\.\d+)?)\s*%/g, "$1 percent ")
    .replace(/protein ?\+/g, "protein").replace(/&/g, " and ").replace(/\+/g, " and ")
    .replace(/\.(?!\d)/g, " ").replace(/(?<!\d)\.(?=\d)/g, "0.")
    .replace(/[,;]| \/ |\/(?=[a-z])/g, " , ")
    .replace(/[^a-z0-9., ]+/g, " ");
  s = s.replace(/(\d)(?=[a-z])(?!up\b)/g, "$1 ").replace(/\bco 2\b|\bco2\b/g, "carbondioxide").replace(/\b(v|h) ?2 ?o\b/g, "water");
  const digits: Record<string, string> = { a: "1", an: "1", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", eight: "8", ten: "10", twelve: "12", twenty: "20", "twenty four": "24", half: "0.5", "half a": "0.5" };
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/\b(two|three|four|five) and a half\b/g, (_, n: string) => `${digits[n]}.5`);
  s = s.replace(
    /\b(half a|half|an?|one|two|three|four|five|six|eight|ten|twelve|twenty four|twenty) (?=(?:fl|oz|ounces?|gals?|gallons?|liters?|litres?|l|ml|quarts?|qts?|pints?|percent|packs?|pks?|count|ct|cases?|box(?:es)?|pallets?|cans|bottles|cartons|bags|jugs|tubs)\b)/g,
    (whole, n: string) => (/^an?$/.test(n) ? "" : `${digits[n] ?? whole.trim()} `),
  );
  s = s.replace(/\b(\d+) (?:cs|cse|css|ctns?|bxs?|cased?)\b/g, "$1 cases");
  return s
    // "can you" is a question. A can of Sprite isn't.
    .replace(/\bcan (?=(?:you|u|ya|i|we|it|they|someone|anyone)\b)/g, "").replace(/\b(i|we|you|u|they|that|who|someone) can\b/g, "$1")
    .replace(/\b(?:fl|fluid) ?(?=oz|ounce)/g, "")
    // Names typed apart or run together, before spelling is looked at.
    .replace(/\bu h t\b/g, "uht").replace(/\bwholemilk\b/g, "whole milk").replace(/\bmlk\b/g, "milk").replace(/\b(?:cok|coek|koke)\b/g, "coke").replace(/\bpower ?aide?\b/g, "powerade").replace(/\bmc ?colls?\b/g, "mccolls").replace(/\bsuper ?coff?ee?s?\b/g, "super coffee")
    .replace(/\s+/g, " ").trim();
}

/** Names of two words or more, and other ways buyers write them, as one word each. */
const PHRASES: [RegExp, string][] = [
  [/\b(?:coca ?cola|coka ?cola|cocacola|cola)\b/g, "coke"],
  [/\b(?:coke )?(?:original|regular|classic) coke\b|\bcoke (?:original|regular)(?: taste)?\b|\bcoke classic\b/g, "coke classic"],
  [/\bcoke light\b|\blight coke\b/g, "diet coke"],
  [/\bdiet sprite\b/g, "sprite zero"],
  [/\b(coke|sprite|powerade|vitaminwater|vitamin water|bodyarmor|body armou?r) 0\b/g, "$1 zero"],
  [/\bzero sugar\b|\b0 sugar\b/g, "zero"],
  [/\b(?:caffeine ?free|no caffeine(?! ?free)|decaf(?:feinated)?|without caffeine(?! ?free))\b/g, "caffeinefree"],
  [/\bun ?-?sweet(?:ened)?\b|\bnot sweet\b/g, "unsweetened"],
  [/\bminute ?maid\b|\bminute made\b|\bmm(?= (?:oj|orange|lemonade|fruit|juice|punch))/g, "minutemaid"],
  [/\bgold ?peak\b/g, "goldpeak"], [/\bfuse(?= tea| lemon| raspberry| sweet|$)/g, "fuze"],
  [/\bmell?[oy] ?yell?ow?\b/g, "melloyello"],
  [/\bparadise ?sun\b/g, "paradisesun"],
  [/\btopo ?chico\b|\btopo\b/g, "topochico"],
  [/\bcore ?power\b/g, "corepower"],
  [/\bvitamin ?water\b/g, "vitaminwater"], [/\bsmart ?water\b/g, "smartwater"], [/\bbody ?armou?r\b/g, "bodyarmor"], [/\bpower ?ade\b/g, "powerade"],
  [/\bcrystal(?: ?creamery)?\b(?! (?:light|geyser|clear))/g, "crystalcreamery"], [/\bmc ?coll?s?\b|\bmac ?colls?\b/g, "mccolls"],
  [/\bf ?reals?\b/g, "freal"],
  [/\bcookies? ?(?:and|n|in) ?cream\b/g, "cookiesncream"],
  [/\brocky ?(?:r(?:oa)?d|raod|rode|rhode|rood)s?\b/g, "rockyroad"],
  [/\b(?:peanut ?butter|pb) cups?\b|\bpeanut ?butter\b/g, "pb cup"],
  [/\bsnicker\b/g, "snickers"],
  [/\bsweetened(?! condensed)\b/g, "sweet"],
  [/\bmint choc(?:olate)? chip\b|\bchocolate mint(?: chip)?\b/g, "mint chocolate chip"],
  // "Sprite regular" and "regular Sprite" aren't the Zero one.
  [/\b(?:regular|normal|original|full sugar) (sprite|powerade|vitaminwater|bodyarmor)\b(?! zero)/g, "$1 notzero"],
  [/\b(?:full|real|regular) sugar\b/g, "regular"],
  // Water and milk in CHamoru and Tagalog.
  [/\b(?:hanom|tubig)\b/g, "water"], [/\b(?:le(?:chi|che)|gatas)\b/g, "milk"],
  [/\blemon ?(?:and )?lime\b/g, "lemonlime"], [/\b(?:fruit ?)?punch\b/g, "fruitpunch"],
  [/\broot ?beers?\b/g, "rootbeer"], [/\bginger ?ales?\b/g, "gingerale"], [/\bginger ?beers?\b/g, "gingerbeer"],
  [/\bice ?creams?\b/g, "icecream"], [/\b(?:iced?|cold|canned) coffees?\b/g, "coffee"], [/\b(?:iced?|cold) teas?\b/g, "tea"],
  [/\bcarbon ?dioxide\b/g, "carbondioxide"], [/\bcarbondioxide(?: gas)?\b/g, "carbondioxide"],
  [/\bprotein (?:shakes?|drinks?|milks?)\b/g, "protein"],
  [/\b(?:ice |nice )?cold (?=(?:drinks?|beverages?|sodas?)\b)/g, ""],
  [/\bmilk ?shakes?\b/g, "milkshake"], [/\bsoft ?drinks?\b|\bsoda ?pops?\b|\bpop\b|\bfizzy drinks?\b/g, "soda"],
  [/\bsports? ?drinks?\b/g, "sports"], [/\benergy ?drinks?\b/g, "energy"],
  [/\borange juices?\b/g, "oj juice"], [/\boj\b(?! juice)/g, "oj juice"], [/\bo j\b/g, "oj juice"],
  [/\b1 percent\b|\blow ?fat\b|\blite milk\b|\blight milk\b/g, "lowfat"], [/\b2 percent\b/g, "twopercent"], [/\b[\d.]+ percent\b/g, "percent"],
  [/\b(?:non ?fat|fat ?free|skim(?:med)?|zero fat)\b/g, "skim"], [/\breduced ?fat\b/g, "twopercent"],
  [/\bultra ?-?(?:high|pasteurized)(?: temperature)?\b|\b(?<!un)pasteurized\b|\bshelf ?-?stable\b|\blong ?-?life\b/g, "uht"],
  [/\bbags? ?(?:in|n) ?(?:a |the )?box(?:es)?\b|\bb i b\b|\bbibs\b/g, "bib"],
  [/\bpost ?mix\b/g, "syrup"], [/\b(?:versus|against|compared (?:to|with))\b/g, "vs"],
  [/\b(?:soda ?waters?|club ?sodas?|seltzers?(?: waters?)?)\b/g, "seltzer"],
  [/\bsparkling(?: mineral)?(?: waters?)?\b|\b(?:carbonated|fizzy)(?: waters?)?\b|\bmineral waters?\b/g, "sparkling"],
  [/\bhalf (?:and|n) half\b/g, "halfandhalf"],
];
/** Who and how many it's for. The number is never a size or a count, and Chuck E. Cheese isn't cheese. */
export const CROWD = /\bchuck e cheeses?\b|\bnon ?alcoholic\b|\b(?:for )?(?:a )?(?:party|group|crowd|staff|team|crew) of \d+\b|\b(?:for )?\d+ (?:people|guests|persons?|pax|students|kids|employees)\b/g;
export const phrases = (text: string) => PHRASES.reduce((s, [from, to]) => s.replace(from, to), text).replace(/\s+/g, " ").trim();

/** "cans" and "can" are one word. */
export const single = (word: string) =>
  /^(?:coke|classic|carbondioxide|barqs|mccolls|snickers|seagrams|sports|less|glass|swiss)$/.test(word) ? word : word.length > 4 && /(?<!ook|ooth|own)ies$/.test(word) ? `${word.slice(0, -3)}y` : word.length > 4 && /(?:ss|x|ch|sh)es$/.test(word) ? word.slice(0, -2) : word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;

const ML: [RegExp, number][] = [
  [/^(?:oz|ounces?)$/, 29.5735], [/^(?:gals?|gallons?|gl)$/, 3785.41], [/^(?:ml|milliliters?|millilitres?|cc)$/, 1], [/^(?:l|lt|ltr|liters?|litres?)$/, 1000],
  [/^(?:quarts?|qts?)$/, 946.353], [/^(?:pints?|pts?)$/, 473.176], [/^(?:lbs?|pounds?|g|grams?|kg|kilos?)$/, -1],
];
const mlOf = (unit: string) => ML.find(([test]) => test.test(unit))?.[1] ?? 0;
const UNIT = "oz|ounces?|gals?|gallons?|gl|ml|milliliters?|millilitres?|cc|l|lt|ltr|liters?|litres?|quarts?|qts?|pints?|pts?|lbs?|pounds?|g|grams?|kg|kilos?";
const SIZE = new RegExp(`\\b(?:(\\d+(?:\\.\\d+)?) )?(${UNIT})\\b(?! ?s\\b)`, "g");

export interface Sizes {
  /** Each size asked for, in milliliters. "4 quarts" is also 4 of a quart. Weight is -1: nothing here is sold by weight. */
  sizes: { ml: number; each?: number; times?: number }[];
  /** "24 pack", "24 cans", "case of 24" */
  counts: number[];
  /** A number with no unit: "dasani 16.9". */
  loose: number[];
  gallons: boolean;
  rest: string;
}
export function takeSizes(text: string): Sizes {
  const out: Sizes = { sizes: [], counts: [], loose: [], gallons: /\bgal(?:lon)?s?\b/.test(text), rest: "" };
  const count = (n: string) => {
    out.counts.push(Number(n));
    return " ";
  };
  out.rest = text
    .replace(/\b\d+ g protein\b/g, "protein")
    // "Case of 24" is a count. "Case of 12 oz" is a size, and so is "case of 16.9 oz".
    .replace(new RegExp(`\\b(?:cases?|box(?:es)?|flats?|packs?) of (\\d+)\\b(?!\\.\\d| ?-?(?:${UNIT})\\b)`, "g"), (_, n: string) => count(n))
    // "2 x 5 gal" is two boxes, and "x 6" after an item is how many to bring.
    .replace(/\b\d+ pack (?=[\d.]+ gal)/g, " ")
    .replace(/(?<=[a-z] )x \d+(?= ,|$)/g, " ")
    .replace(/\b(\d+) (?:to|per|in|a) (?:a |the )?(?:case|box|flat)\b/g, (_, n: string) => count(n))
    .replace(/\b(\d+) (?:packs?|pks?|ct|counts?|pcs?|pieces?)\b/g, (_, n: string) => count(n))
    .replace(/\b(\d+) dozens?\b/g, (_, n: string) => count(String(Number(n) * 12)))
    .replace(/\bdozens?\b/g, () => count("12"))
    .replace(/\b(\d+) (cases?|box(?:es)?|flats?|pallets?|orders?|units?|bags?|bibs?|tanks?|cylinders?|tubs?|cups?|jugs?)\b/g, (_, _n: string, what: string) => ` ${what} `)
    .replace(SIZE, (whole, n: string | undefined, unit: string) => {
      const each = mlOf(unit);
      // A loose "l" or "g" is a letter, not a size.
      if (n === undefined && unit.length < 2) return whole;
      const many = Number(n ?? 1);
      out.sizes.push(each < 0 ? { ml: -1 } : many >= 2 && Number.isInteger(many) && /^(?:q|p|gal)/.test(unit) ? { ml: many * each, each, times: many } : { ml: many * each });
      return " ";
    })
    .replace(/\b(\d+) (cans?|bottles?|cartons?)\b/g, (_, n: string, what: string) => {
      if (Number(n) > 1) out.counts.push(Number(n));
      return ` ${what} `;
    })
    .replace(/(?<![\w.])(\d+(?:\.\d+)?)(?![\w.])/g, (_, n: string) => {
      if (Number(n) > 1) out.loose.push(Number(n));
      return " ";
    })
    .replace(/\s+/g, " ").trim();
  return out;
}
/** 20 oz and 591 mL are one size. 20 oz and 600 mL aren't. */
export const sameSize = (a: number, b: number) => a > 0 && Math.abs(a - b) / b < 0.004;

/** Letters added, dropped, changed or swapped to turn one word into the other. */
export function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 9;
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const up = rows[i - 1] ?? [];
      let best = Math.min((up[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (up[j - 1] ?? 0) + Number(a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (rows[i - 2]?.[j - 2] ?? 0) + 1);
      row.push(best);
    }
    rows.push(row);
  }
  return rows[a.length]?.[b.length] ?? 0;
}

/** The few of those that only ask. Any other word below still counts as left over. */
export const ASKING = new Set("a an the of and or plus is are do does you u ya your i we have has got get carry sell need want can please some any case box pallet flat pack drink beverage ,".split(" "));
/** Hello, please and thank you in Tagalog and CHamoru, and the small words around them. The ways of saying no aren't here, so those still stop a guess. */
export const TAGALOG = "po opo ho buenas salamat maraming magandang umaga hapon tanghali gabi kuya ate si yuus maase kami namin kayo ba ng ang sa para mga meron mayroon kailangan pabili isang magkano";
/** Words of a question that say nothing about the product. They never pick a row. */
export const FILLER = new Set(
  ("a an the any some of for in on at to by from with and or , is are am be been was it its this that these those there here do does did you your yours u ya we our ours us i im id ive me my mine they them he she could would will should may might must " +
    "have has had got get getting carry carries carried sell sells selling sold stock stocks stocked supply supplies supplied offer offers bring brings bringing provide have need needs needed want wants wanted wanna looking look find finding search searching show see send give like love try interested ask asking tell know " +
    "actually what whats which when where who how why if so please pls thanks thank thx hi hello hey hafa adai good morning afternoon evening much many more less long often soon also just only still already now current currently again too very really about around regarding re " +
    "price prices priced pricing cost costs quote quotes rate rates cheap cheaper cheapest best good deal deals discount wholesale retail bulk available availability size sizes sized come comes kind kinds type types brand brands flavor flavors flavour flavours variety varieties option options product products item items line lines list thing things stuff something anything all every other others else " +
    "order orders ordered ordering reorder buy buying purchase purchasing deliver delivers delivered delivery deliveries ship ships shipped shipping shipment pick pickup up drop off out over into per each every " +
    "case cases box boxes flat flats pallet pallets pack packs packed package packages packaging pk refill refills restock supplier suppliers distributor distributors vendor " +
    "today tomorrow tmrw tmr tonight monday tuesday wednesday thursday friday saturday sunday week weeks weekly weekend month months monthly day days daily year next asap nlt urgent soon before after until till " +
    "restaurant restaurants store stores shop shops hotel hotels school schools cafeteria canteen kitchen bar bars cafe cafes diner truck event events party parties wedding fiesta office church mart market mom pop kids kid child children students staff customers guests team business company work home house small smaller smallest large larger largest big bigger biggest little mini single individual medium size new fresh cold chilled frozen real full empty extra non regular normal standard whatever no not yes ok okay right sure etc ie eg vs versus use used using make making made rent rental lease repair repairs repaired fix fixed fixing broken service serviced install installed installation maintenance leaking leaks leak handle handles working work works part parts replacement replace one two three four five six ten x " + TAGALOG).split(" "),
);
