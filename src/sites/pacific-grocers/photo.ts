import type { Answer } from "./answer.ts";
import type { PublishedItem } from "./data.ts";

/** Words that name a flavor, a type or a scent. Ours are on this list too, and count only when they aren't on the item shown. */
const VARIETY = new Set(
  (
    "bbq barbecue barbeque jalapeno habanero hot spicy smoke smoked smoky hickory buffalo cajun teriyaki sriracha cheese cheesy chili chilli garlic onion honey maple bacon ham turkey chicken beef pork tuna " +
    "sodium salt salted fat lean lite light diet zero sugar unsweetened sweetened sweet organic halal kosher vegan " +
    "peach raspberry lemon lime grape cherry apple orange kiwi strawberry pomegranate blueberry coconut pineapple guava mango watermelon punch lemonade green black white tea ginseng palmer half " +
    "lavender ocean scent scented unscented citrus mint gel tablet tablets wipe wipes spray powder concentrate frozen mini jumbo family " +
    "gallon gallons jug jugs pouch pouches box boxed single singles"
  ).split(" "),
);
const NOT = new Set(["no", "not", "without", "non", "minus", "except", "than"]);
const wordsOf = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .match(/[a-z]+/g) ?? [];

/**
 * Whether a photo of these may stand over the words they wrote. A photo shows one flavor, one type and one size, so when
 * the line names another, or a size we don't publish, the gap stays empty and the tag answers in words.
 */
export function photoFits(answer: Answer, typed: string): boolean {
  if (answer.kind === "found" || answer.kind === "many") return true;
  if (answer.kind !== "closest") return false;
  if (answer.size || answer.but) return false;
  // Close, and nothing else in the line explains why: it's the item itself that isn't quite theirs.
  if (!answer.exact && !answer.said && answer.also.length + answer.missed.length + answer.out.length === 0) return false;
  return !namesAnother(answer.items, typed);
}

/**
 * Whether the shelf is cleared: we have no answer to show, or they turned something down. A near match left standing
 * beside the words could be taken for the answer.
 */
export const shelfIsBare = (answer: Answer, typed: string, ruled: boolean): boolean => (answer.kind === "writing" ? ruled : !photoFits(answer, typed));

/** The only lemonade here has strawberry in it. Someone who wrote just "lemonade" is shown it as the closest, not as theirs. */
export const isOnlyClose = (answer: Answer, typed: string): boolean =>
  answer.kind === "found" && answer.items.every((item) => item.id === "arizona-golden-bear") && !/straw|gold|bear|nicklaus/i.test(typed);

function namesAnother(items: readonly PublishedItem[], typed: string): boolean {
  const ours = new Set(items.flatMap((item) => wordsOf(`${item.brand} ${item.name} ${item.rest} ${item.unitShown}`)).flatMap((word) => (word === "lite" ? ["lite", "light"] : [word])));
  const words = wordsOf(typed);
  if (words.some((word, i) => VARIETY.has(word) && !ours.has(word) && !NOT.has(words[i - 1] ?? ""))) return true;
  const sizes = typed.toLowerCase().match(/\d+(?:\.\d+)?(?=\s*-?\s*(?:fl\.?\s*)?(?:oz|ounces?|lbs?|pounds?|ml|l|liters?|g|kg)\b)/g) ?? [];
  return sizes.some((size) => !items.some((item) => new RegExp(`(?:^|\\D)${size.replace(".", "\\.")}\\s*(?:fl )?oz`).test(`${item.rest} ${item.unitShown}`)));
}
