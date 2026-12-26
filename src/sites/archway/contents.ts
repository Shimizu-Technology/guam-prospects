import { fold } from "../../kit/search";
import type { Product } from "./data";
import { INGREDIENTS, MENTIONS } from "./ingredients";
import { table } from "./words";

/** The words on a label that mean a food someone names. "Lecithin" alone may be soy, so it counts. */
const MEANS = table<RegExp>({
  milk: /\b(?:milk|cream|butter|whey|caseinate|casein|dairy|yogurt)\b/,
  soy: /\b(?:soya?|lecithin)\b/,
  chocolate: /\b(?:chocolate|cocoa|mocha)\b/,
  coffee: /\b(?:coffee|espresso|arabica|robusta)\b/,
  tea: /\b(?:teas?|matcha|chai)\b/,
  nut: /\b(?:nuts?|peanuts?|hazelnuts?|pistachios?|macadamias?|almonds?|coconuts?)\b|\bpb2\b/,
  flavor: /\bflavor(?:s|ings?)?\b/,
  dye: /\bfd c\b|\bcolor\b/,
  fruit: /\b(?:fruit|juice|puree|pineapple|orange|lemon|elderberr|strawberr|raspberr|blueberr|mango|peach|banana|citrus|berry)/,
});
const SAME_FOOD = table({
  dairy: "milk", lactose: "milk", cheese: "milk", butter: "milk", cream: "milk", whey: "milk", casein: "milk", creme: "milk",
  soya: "soy", soybean: "soy", lecithin: "soy", cocoa: "chocolate", mocha: "chocolate", espresso: "coffee", matcha: "matcha", nuts: "nut", tree: "nut",
  colorant: "dye", color: "dye", colour: "dye", coloring: "dye",
});
/** One name for a food, however they said it: "dairy" is milk. */
export const foodOf = (word: string): string => SAME_FOOD[word] ?? word;
/** Handled in the same place as peanuts, tree nuts, wheat, soy and eggs. */
const SHARED = /^(?:nut|peanut|pistachio|macadamia|hazelnut|almond|walnut|pecan|cashew|soy|egg|wheat|gluten)$/;

const pattern = (word: string) => MEANS[word] ?? new RegExp(`\\b${word.replace(/[^\p{L}\p{N} ]/gu, "").replace(/s$/, "")}(?:s|es|ies)?\\b`, "u");
const printed = new WeakMap<Product, string>();
const everything = (p: Product) => {
  const before = printed.get(p) ?? fold([p.name, INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists].filter(Boolean).join(" , "));
  printed.set(p, before);
  return before;
};

/** Does anything its page prints say this food is in it, or handled where it's made? For a choice of flavor, caramel color isn't caramel. */
export const holds = (p: Product, word: string, flavor = false): boolean => {
  const food = foodOf(word);
  // A label that only says "sugar" may well mean cane sugar.
  if (/\bcane sugar$/.test(food) && /\bsugar\b/.test(fold(INGREDIENTS.get(p.id) ?? ""))) return true;
  return p.warns.foods.includes(food) || (p.warns.askMilk === true && food === "milk") || (p.warns.facility !== undefined && SHARED.test(food)) || pattern(food).test(flavor ? everything(p).replaceAll("caramel color", "") : everything(p));
};

/** Coffee is coffee. For anything else without a list, nobody can say what isn't in it. */
export const printsAll = (p: Product) => INGREDIENTS.has(p.id) || p.layer === "coffee";

/** "Mango Puree and Banana Puree" is two. */
const pieces = (text: string) => text.split(/[,()[\]]|\band\b/i).map((piece) => piece.trim()).filter(Boolean);
const lower = (text: string) => (/FD&C/i.test(text) ? text.toUpperCase().replace(/\b(RED|YELLOW|BLUE|COLOR)\b/g, (w) => w[0] + w.slice(1).toLowerCase()) : text.toLowerCase());
const listed = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));

/** What the page prints about these foods, for a sentence that starts "Our Java Chip …". Nothing when it prints nothing. */
export function printedFact(p: Product, foods: string[]): string | undefined {
  const kinds = foods.map(foodOf);
  if (p.warns.lists && kinds.some((food) => p.warns.foods.includes(food))) return `lists ${p.warns.lists}`;
  if (p.warns.facility && kinds.length > 0 && kinds.every((food) => SHARED.test(food))) return `is made in a facility that processes ${p.warns.facility}`;
  const found = [...new Set(pieces(INGREDIENTS.get(p.id) ?? "").filter((piece) => kinds.some((food) => pattern(food).test(fold(piece)))).map(lower))];
  return found.length > 0 ? `lists ${listed(found.slice(0, 3))}` : undefined;
}

/** Every word on a label, so a "no" in front of one is never read as a misspelled flavor. */
export const LABEL_WORDS = new Set([...INGREDIENTS.values()].flatMap((text) => fold(text).split(" ")).filter((w) => w.length > 2 && !/^(?:and|for|with|from|than|less|other|natural|freshness|preserve|finest|organic|pure|approved|processed|prevent|caking)$/.test(w)));

/** Everything a page lists that takes more than one word to say, longest first: "no pure cane sugar". */
export const LABEL_PHRASES = [...new Set([...INGREDIENTS.values(), ...MENTIONS.values()].flatMap((text) => pieces(text).map(fold)))].filter((phrase) => phrase.includes(" ")).sort((a, b) => b.length - a.length);
