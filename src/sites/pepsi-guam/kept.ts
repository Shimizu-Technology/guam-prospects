import { ruledOut } from "../../kit/guard";
import { inTheirWords } from "./ask";
import { PRODUCTS, type Product } from "./data";
import { takenBy, type Found } from "./lookup";

/** Everything a row prints or stands for, once for each thing on it: the two Gatorade rows name several flavors. */
function printed(item: Product): string[] {
  const { pack, name, sugarFree } = item;
  const soda = item.art !== "base" && /pepsi|pepper|root beer|dew|7up|crush|soft drinks|soda|cola|lemon-lime/i.test(name);
  const kind = [
    pack ? `${item.detail} | ${pack.form}s ${pack.size} ${pack.unit}` : "",
    pack?.form === "syrup" || item.art === "base" ? "syrup | fountain | bag in box bib" : "",
    item.art === "base" ? "base" : "",
    item.art === "tank" || item.art === "ice" ? "" : "drink | beverage",
    soda ? "soda | pop | carbonated" : "",
    // The kit reads the word after "zero" as what's missing, so nothing follows it.
    sugarFree || name.endsWith("Zero") ? "diet | zero" : "",
  ];
  const each = item.id === "gatorade" || item.id === "gatorade-2025" ? item.detail.split(/, | and |plus /).filter(Boolean).map((flavor) => `Gatorade ${flavor}${flavor === "Zero" ? " | diet" : ""}`) : [name];
  return each.map((one) => [one, ...kind].filter(Boolean).join(" | "));
}

const PACK = "(?:the )?(?:cans?|bottles?|syrups?|fountain|bibs?|bag in box|\\d+[ -]?(?:oz|lit(?:er|re)s?|gal(?:lon)?s?)|diet)";
const BRAND = "(?:pepsi|dr\\.? pepper|a&w|mug|mountain dew|dew|7 ?up|crush|gatorade|brisk)";
/** "Zero cases of 7UP" is a no. "Gatorade Zero cases of 24" isn't. */
export const noneOf = (text: string) => text.replace(/(?<!\b(?:gatorade|sugar) )\bzero cases? of (?!\d+\b(?! ?up))/gi, "no ");

/**
 * The last look reads a "no" word by word, and in a few ways of ordering the "no" isn't about what comes next. These are
 * put so it can tell. What the "no" was about is still the search's to leave out.
 */
const clearer = (text: string) =>
  noneOf(text)
    // "Can we get Pepsi, no cans": the first "can" isn't one they want.
    .replace(/\bcan (?=(?:i|we|you|u)\b)|(?<=\b(?:i|we|you|u)) can\b/gi, "")
    // "No more Pepsi, send two cases": they've run out.
    .replace(/\bno more ([^,;.!?\n]+)(?=,? (?:please )?(?:need|send|can we get) (?:one|two|three|four|five|six|ten)\b)/gi, "$1")
    .replace(/\b(remove [^,;.!?\n]+?) from /gi, "$1; ")
    // "Pepsi, Dew, no Dew cans" is about the Dew alone, and "no cans of Pepsi or Dew" is about the cans of both.
    .replace(new RegExp(`\\b(?:no|not|without) (?:the )?(${BRAND}) ${PACK}`, "gi"), (whole, brand: string, at: number, all: string) => ((all.slice(0, at) + all.slice(at + whole.length)).toLowerCase().includes(brand.toLowerCase()) ? "" : whole))
    // "No Pepsi 12 oz cans" is about that size, which reads as one thing with the size first.
    .replace(new RegExp(`\\b(${BRAND}) (\\d+ ?(?:oz|ounces?|gal(?:lons?)?))\\b`, "gi"), "$2 $1")
    .replace(new RegExp(`\\bno (${PACK}) of (${BRAND}) or (${BRAND})`, "gi"), "no $2 $1 or $3 $1")
    .replace(new RegExp(`(\\bonly \\S+ no ${PACK}) (?=${BRAND})`, "gi"), "$1; ")
    // "Pepsi no cans and Dr Pepper no bottles", "Pepsi (no cans), Dew": each is about the drink before it.
    .replace(new RegExp(`(${BRAND}) (?:no|without) ${PACK}(,| and|,? &) ([^,;.!?\\n]*?${BRAND}) (?:no|without) ${PACK}(?=[.! ]*(?:$|please|pls|thanks))`, "gi"), "$1$2 $3")
    .replace(new RegExp(`(?<=[a-z\\d][ ,]*)[(]?\\b(?:no|not|without) (?:a&w )?${PACK}[)]?(?: please)?(?=,? (?:and|&) |, |(?<=[)]) )`, "gi"), "; ")
    .replace(new RegExp(`(?<=\\b(?:no|not|without) ${PACK}(?:(?: or)? ${PACK})*), `, "gi"), "; ")
    .replace(/, (?=(?:bottles|cans|syrup) only\b)/gi, "; ")
    // "Pepsi cans, Dew (no cans)": the cans they named first still stand, so the last ones are the Dew's.
    .replace(new RegExp(`(${BRAND})((?: ${PACK})?),? [(]?(?:no|not|without) (${PACK})[)]?(?=[.! ]*(?:$|please|pls|thanks))`, "i"), (whole, brand: string, pack: string, no: string, at: number, all: string) => (all.slice(0, at).toLowerCase().includes(no.toLowerCase()) ? `${brand}${pack}; no ${brand} ${no}` : whole))
    // "Diet Pepsi, no diet or regular Dr Pepper": with a diet one asked for, the "no diet" is the Dr Pepper's.
    .replace(new RegExp(`\\bno diet or (regular|zero|zero sugar) (${BRAND})`, "gi"), (whole, other: string, brand: string, at: number, all: string) => (/\bdiet\b/i.test(all.slice(0, at) + all.slice(at + whole.length)) ? `no diet ${brand} or ${other} ${brand}` : whole))
    // "No tea, just Brisk", "no Gatorade except Zero": one kind of what they turned down is what they want.
    .replace(/^ *no (?:the |any )?(?:teas?|waters?|root beers?|colas?|sodas?|punch|dew|mountain dew|gatorade|cans)[,;.]? (?:but |and )?(?=(?:just|only|except(?: for)?) )/i, "")
    .replace(/^ *except(?: for)? /i, "just ")
    .replace(/\b(?:no|without) [^,;.!?\n]{2,25}? (?:except|other than)(?: for)? /gi, "; just ")
    // An amount starts the next drink: "without Tropicana and 2 7UP". So does an "&" where one joined the drinks before it.
    .replace(/(?: ?,| and| &) (?=\d+ (?!(?:oz|ounces?|gal\w*|liters?|and|or|&)\b))/gi, "; ")
    .replace(/^([\s\S]*?\S ([&+]) )([\s\S]*)$/, (_, first: string, mark: string, rest: string) => first + rest.replaceAll(` ${mark} `, "; "));

/** True when the buyer turned down something this row prints. */
export const refused = (text: string, item: Product, typing = false) => {
  const said = clearer(text);
  return printed(item).some((one) => ruledOut(said, one, typing));
};

/** For the whole list and the Ask sheet, where nothing has read the words first: "no mug ro" is on its way to "no Mug Root Beer". */
export const turnedDown = (text: string, item: Product) => {
  if (refused(text, item)) return true;
  const half = /(?<![a-z])[a-z]{2,}$/i.exec(text.trimEnd())?.[0].toLowerCase();
  const whole = half && printed(item).join(" ").toLowerCase().split(/[^a-z]+/).find((w) => w.length > half.length && w.startsWith(half));
  return whole ? refused(text.trimEnd().slice(0, -half.length) + whole, item) : false;
};

/** The last look at an answer, after the search has had its say. It only takes rows away. */
export function kept(text: string, found: Found, typing = false): Found {
  const stays = ({ item }: { item: Product }) => !refused(text, item, typing);
  const [hits, beside] = [found.hits.filter(stays), found.beside.filter(stays)];
  if (hits.length === found.hits.length && beside.length === found.beside.length) return found;
  // Taking away one drink when the search left out another means the two read the "no" differently, so neither is shown.
  const theirs = PRODUCTS.filter((p) => found.outs && !p.last && !p.searchOnly && takenBy(p, found.outs) && !refused(text, p));
  // So does a whole drink gone that the search kept beside the one it left out: "3 cases of 7UP and Dew is out of the question, Dr Pepper too".
  const whole = (found.outs?.length ?? 0) > 0 && found.hits.some((h) => !stays(h) && !hits.some((k) => k.item.name === h.item.name));
  if (hits.length === 0 || whole || (theirs.length > 0 && found.outs?.every((thing) => theirs.some((p) => takenBy(p, [thing]))))) return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "no", lost: [], ask: inTheirWords(text.trim(), "Do you have something that fits, and what would it cost us?") };
  // What it took away is named with the rest: the whole drink, or the one way it comes.
  const shown = [...hits, ...beside].map((h) => h.item.name);
  const gone = [...found.hits, ...found.beside].filter((h) => !stays(h)).map(({ item }) => (shown.includes(item.name) && item.pack ? `${item.name} ${item.pack.form === "syrup" ? "syrup" : `${item.pack.form}s`}` : item.name));
  const names = [...new Set([...(found.without?.split(/, | and /) ?? []), ...gone])];
  return { ...found, hits, beside, exact: false, showing: undefined, without: names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] };
}
