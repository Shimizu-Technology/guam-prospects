import { ruledOut } from "../../kit/guard";
import { inTheirWords } from "./ask";
import type { Product } from "./data";
import type { Found } from "./lookup";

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

const PACK = "(?:the )?(?:cans?|bottles?|syrups?|bibs?|bag in box|\\d+[ -]?(?:oz|lit(?:er|re)s?|gal(?:lon)?s?)|diet)";
const BRAND = "(?:pepsi|dr\\.? pepper|a&w|mug|mountain dew|dew|7 ?up|crush|gatorade|brisk)";
/**
 * The last look reads a "no" word by word, and in a few ways of ordering the "no" isn't about what comes next. These are
 * put so it can tell. What the "no" was about is still the search's to leave out.
 */
const clearer = (text: string) =>
  text
    // "If not, Dew" and "Dew if no Pepsi": either one will do.
    .replace(/\bif (?:there(?:['\u2019]?s| is| are)? |you (?:have|got) )?(?:not|no)\b,?/gi, "or")
    // "Mug no, Dr Pepper yes", "Dew? No, Pepsi", "the one I don't want. Pepsi please".
    .replace(/\bno, ?/gi, "; ")
    .replace(/\b(?:don['\u2019]?t|do not) (?:want|need)(?= ?[.;!?])/gi, "")
    // "No more Pepsi, need 2 cases": they've run out.
    .replace(/\bno more ([^,;.!?\n]+)(?=,? (?:please )?(?:need|send|can we get) (?:\d|a |one|two|three|four|five))/gi, "$1")
    .replace(/\b(remove [^,;.!?\n]+?) from /gi, "$1; ")
    // "Pepsi, Dew, no Dew cans" is about the Dew alone, and "no cans of Pepsi or Dew" is about the cans of both.
    .replace(new RegExp(`\\b(?:no|not|without) (?:the )?(${BRAND}) ${PACK}`, "gi"), (whole, brand: string, at: number, all: string) => ((all.slice(0, at) + all.slice(at + whole.length)).toLowerCase().includes(brand.toLowerCase()) ? "" : whole))
    .replace(new RegExp(`\\bno (${PACK}) of (${BRAND}) or (${BRAND})`, "gi"), "no $2 $1 or $3 $1")
    .replace(new RegExp(`(\\bonly \\S+ no ${PACK}) (?=${BRAND})`, "gi"), "$1; ")
    // "Pepsi no cans and Dr Pepper no bottles", "Pepsi (no cans), Dew": each is about the drink before it.
    .replace(new RegExp(`(${BRAND}) (?:no|without) ${PACK}(,| and|,? &) ([^,;.!?\\n]*?${BRAND}) (?:no|without) ${PACK}(?=[.! ]*(?:$|please|pls|thanks))`, "gi"), "$1$2 $3")
    .replace(new RegExp(`(?<=[a-z\\d][ ,]*)[(]?\\b(?:no|not|without) (?:a&w )?${PACK}[)]?(?: please)?(?=,? (?:and|&) |, |(?<=[)]) )`, "gi"), "; ")
    .replace(new RegExp(`(?<=\\b(?:no|not|without) ${PACK}(?: or ${PACK})*), `, "gi"), "; ")
    .replace(/, (?=(?:bottles|cans|syrup) only\b)/gi, "; ")
    // "No tea, just Brisk", "no Gatorade except Zero": one kind of what they turned down is what they want.
    .replace(/^ *no (?:the |any )?(?:teas?|waters?|root beers?|colas?|sodas?|punch|dew|mountain dew|gatorade|cans)[,;.]? (?:but |and )?(?=(?:just|only|except(?: for)?) )/i, "")
    .replace(/^ *except(?: for)? /i, "just ")
    .replace(/\b(?:no|without) [^,;.!?\n]{2,25}? (?:except|other than)(?: for)? /gi, "; just ")
    // An amount starts the next drink: "without Tropicana and 2 7UP". So does an "&" where one joined the drinks before it.
    .replace(/(?: ?,| and| &) (?=\d+ (?!(?:oz|ounces?|gal\w*|liters?|and|or|&)\b))/gi, "; ")
    .replace(/^([^&+]*\S ([&+]) )([\s\S]*)$/, (_, first: string, mark: string, rest: string) => first + rest.replaceAll(` ${mark} `, "; "));

/** True when the buyer turned down something this row prints. */
export const refused = (text: string, item: Product) => {
  const said = clearer(text);
  return printed(item).some((one) => ruledOut(said, one));
};

/** The last look at an answer, after the search has had its say. It only takes rows away. */
export function kept(text: string, found: Found): Found {
  const stays = ({ item }: { item: Product }) => !refused(text, item);
  const [hits, beside] = [found.hits.filter(stays), found.beside.filter(stays)];
  if (hits.length === found.hits.length && beside.length === found.beside.length) return found;
  if (hits.length === 0) return { searched: true, exact: false, hits: [], beside: [], several: false, unsure: true, why: "no", lost: [], ask: inTheirWords(text.trim(), "Do you have something that fits, and what would it cost us?") };
  return { ...found, hits, beside, exact: false, showing: undefined };
}
