import { FOODS } from "../../kit/diet";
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
  nut: /\b(?:nuts?|nutty|peanuts?|hazelnuts?|pistachios?|macadamias?|almonds?|coconuts?)\b|\bpb2\b/,
  flavor: /\bflavor(?:s|ings?)?\b/,
  dye: /\bfd c\b|\bcolor\b/,
  fruit: /\b(?:fruits?|juice|puree|pineapple|guava|orange|lemon|elderberr|strawberr|raspberr|blueberr|cranberr|mango|peach|banana|citrus|berry|\w*melon|honeydew|passion|bergamot)/,
  berry: /berr(?:y|ies)\b/,
  mint: /mint\b/,
  citrus: /\b(?:citrus|oranges?|lemons?|limes?|bergamot|grapefruit)\b/,
  flower: /\b(?:flowers?|floral|petals|hibiscus|jasmine|chamomile|rose)\b|flowers\b/,
  spice: /\b(?:spices?|cinnamon|cardamom|clove|black pepper)\b/,
  // A juice concentrate is there to sweeten it.
  sugar: /\b(?:sugar|cane|corn syrup|tapioca syrup|dextrose|juice(?: from)? concentrate)\b/,
  sweetener: /\b(?:sugar|cane|corn syrup|tapioca syrup|dextrose|juice(?: from)? concentrate|stevia|sucralose|acesulfame|erythritol|monk fruit|inulin)\b/,
  "artificial sweetener": /\b(?:sucralose|acesulfame)\b/,
  "passion fruit": /\bpassion/,
  "artificial flavor": /\bartificial flavor/,
  preservative: /\b(?:benzoate|sorbate)\b/,
  oil: /\boil\b/,
});
const SAME_FOOD = table({
  dairy: "milk", lactose: "milk", cheese: "milk", butter: "milk", cream: "milk", whey: "milk", casein: "milk", creme: "milk",
  soya: "soy", soybean: "soy", lecithin: "soy", cocoa: "chocolate", mocha: "chocolate", espresso: "coffee", matcha: "matcha", nuts: "nut", tree: "nut",
  spearmint: "mint", peppermint: "mint", splenda: "sucralose", "ace k": "acesulfame", sweeteners: "sweetener", sweetened: "sweetener", sweet: "sweetener", "artificial sweeteners": "artificial sweetener", "artificial flavors": "artificial flavor", "artificial flavoring": "artificial flavor",
  preservatives: "preservative", "corn syrup": "corn syrup", berries: "berry", flowers: "flower", floral: "flower", spices: "spice", citrusy: "citrus", nutty: "nut", "food coloring": "dye", "food dye": "dye", "artificial color": "dye", "artificial colors": "dye", "artificial coloring": "dye", "red dye": "fd c red",
  colorant: "dye", color: "dye", colour: "dye", coloring: "dye",
});
/** One name for a food, however they said it: "dairy" is milk. */
export const foodOf = (word: string): string => SAME_FOOD[word] ?? word;
/** Handled in the same place as peanuts, tree nuts, wheat, soy and eggs. */
const SHARED = /^(?:nut|peanut|pistachio|macadamia|hazelnut|almond|walnut|pecan|cashew|soy|egg|wheat|gluten)$/;

const pattern = (word: string) => MEANS[word] ?? new RegExp(`\\b${word.replace(/[^\p{L}\p{N} ]/gu, "").replace(/(?:ies|y)$/, "(?:y|ies)").replace(/s$/, "")}(?:s|es)?\\b`, "u");
const printed = new WeakMap<Product, string>();
const everything = (p: Product) => {
  const before = printed.get(p) ?? fold([p.name, INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists].filter(Boolean).join(" , "));
  printed.set(p, before);
  return before;
};

/** Butter, but not from milk. */
const NOT_MILK = /\b(?:peanut|cocoa) butter\b/g;
/** Does anything its page prints say this food is in it, or handled where it's made? "Sugar free" in a name isn't sugar. */
export const holds = (p: Product, word: string): boolean => {
  const food = foodOf(word);
  // A label that only says "sugar" may well mean cane sugar.
  if (/\bcane sugar$/.test(food) && /\bsugar\b/.test(fold(INGREDIENTS.get(p.id) ?? ""))) return true;
  const said = /sugar|sweetener/.test(food) ? everything(p).replace(/\b(?:sugar free|zero sugar)\b/g, "") : food === "milk" ? everything(p).replace(NOT_MILK, "") : everything(p);
  return p.warns.foods.includes(food) || (p.warns.askMilk === true && food === "milk") || (p.warns.facility !== undefined && SHARED.test(food)) || pattern(food).test(said);
};

/** Without a list of ingredients on its page, nobody can say from here what isn't in it. */
export const printsAll = (p: Product) => INGREDIENTS.has(p.id);

/** "Mango Puree and Banana Puree" is two. */
const pieces = (text: string) => text.split(/[,()[\]]|\band\b/i).map((piece) => piece.trim()).filter(Boolean);
const lower = (text: string) => (/FD&C/i.test(text) ? text.toUpperCase().replace(/\b(RED|YELLOW|BLUE|COLOR)\b/g, (w) => w[0] + w.slice(1).toLowerCase()) : text.toLowerCase());
const listed = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));

/** What the page prints about these foods, for a sentence that starts "Our Java Chip …". Nothing when it prints nothing. */
export function printedFact(p: Product, foods: string[]): string | undefined {
  const kinds = foods.map(foodOf);
  if (p.warns.lists && kinds.some((food) => p.warns.foods.includes(food))) return `lists ${p.warns.lists}`;
  if (p.warns.facility && kinds.length > 0 && kinds.every((food) => SHARED.test(food))) return `is made in a facility that processes ${p.warns.facility}`;
  const found = [...new Set(pieces(INGREDIENTS.get(p.id) ?? "").filter((piece) => kinds.some((food) => pattern(food).test(food === "milk" ? fold(piece).replace(NOT_MILK, "") : fold(piece)))).map(lower))];
  if (found.length > 0) return `lists ${listed(found.slice(0, 3))}`;
  const said = pieces(MENTIONS.get(p.id) ?? "").filter((piece) => kinds.some((food) => pattern(food).test(food === "milk" ? fold(piece).replace(NOT_MILK, "") : fold(piece))));
  return said.length > 0 ? `page mentions ${listed(said)}` : undefined;
}

/** Every word on a label, so a "no" in front of one is never read as a misspelled flavor. */
export const LABEL_WORDS = new Set([...INGREDIENTS.values()].flatMap((text) => fold(text).split(" ")).filter((w) => w.length > 2 && !/^(?:and|for|with|from|than|less|other|natural|freshness|preserve|finest|organic|pure|approved|processed|prevent|caking)$/.test(w)));

/** Every word a page says about what's in an item. */
const SAID = new Set([...INGREDIENTS.values(), ...MENTIONS.values()].flatMap((text) => fold(text).split(" ")).filter((w) => w.length > 2 && !/^(?:and|for|with|from|than|less|real|sweet)$/.test(w)));
const LABELS = [...INGREDIENTS.values(), ...MENTIONS.values()].map((text) => ` ${pieces(text).map(fold).join(" | ")} `);
/** Foods people leave out that no page here lists, and the kit doesn't. */
const ELSEWHERE = new Set("honey agave molasses maple palm malt".split(" "));

/** The longest thing at the start of these words that a label may list: "red 40", "cocoa butter", "stevia". How many words it takes, and what it is. */
export function onLabel(typed: string[]): { long: number; food: string } | undefined {
  for (let long = Math.min(5, typed.length); long > 0; long -= 1) {
    const words = fold(typed.slice(0, long).join(" "));
    if (words.length < 3) continue;
    const one = words.replace(/ies$/, "y").replace(/s$/, "");
    if (words in MEANS || words in SAME_FOOD) return { long, food: words };
    if (one in MEANS || one in SAME_FOOD) return { long, food: one };
    if (long === 1 && FOODS.has(one)) return { long, food: one };
    if (long > 1 ? words.split(" ").every((w) => /\d/.test(w) || SAID.has(w)) && LABELS.some((text) => text.includes(` ${words} `)) : SAID.has(words) || SAID.has(one) || SAID.has(words.replace(/y$/, "ies")) || ELSEWHERE.has(words)) return { long, food: words };
  }
  return undefined;
}
