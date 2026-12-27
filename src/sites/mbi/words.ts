import { unsureWords } from "../../kit/plain.ts";
import { fold } from "../../kit/search.ts";

/** Words and sizes, read the same way by the search and by the message. */
const one = (word: string): string => {
  if (word.length > 4 && word.endsWith("ies") && word !== "cookies" && word !== "toiletries") return `${word.slice(0, -3)}y`;
  if (word === "cookies") return "cookie";
  if (/(?:tomat|potat|mang)oes$/.test(word)) return word.slice(0, -2);
  if (word.length > 4 && /(?:[sxz]|ch|sh)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};
/** "Ox and Palm" and "Ox & Palm", "Mother's" and "mothers", "berries" and "berry" read the same. */
const lists = new Map<string, string[]>();
export function list(text: string): string[] {
  const known = lists.get(text);
  if (known) return known;
  if (lists.size > 4000) lists.clear();
  const words = split(text);
  lists.set(text, words);
  return words;
}
const split = (text: string): string[] => fold(text.replace(/\b(?:and|n)\b/gi, " ")).split(" ").filter(Boolean).map(one);
export const has = (text: string[], phrase: string[]) => phrase.length > 0 && ` ${text.join(" ")} `.includes(` ${phrase.join(" ")} `);

/* ---------- sizes: a number belongs to its unit, and matches whole ---------- */
/** A Map, not a plain object: anything typed is looked up here, and "constructor" is on every object. */
export const UNIT = new Map(
  Object.entries({
    oz: "oz", ounce: "oz", ounces: "oz", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", g: "g", gram: "g", grams: "g", kg: "kg", kilo: "kg", kilos: "kg",
    ml: "ml", l: "l", liter: "l", liters: "l", litre: "l", gal: "gal", gallon: "gal", gallons: "gal", ct: "ct", count: "ct", pk: "pk", pack: "pk", packs: "pk",
    piece: "piece", pieces: "piece", stick: "stick", sticks: "stick", serving: "serving", servings: "serving", inch: "inch", inches: "inch",
  }),
);
export const SIZE = new RegExp(String.raw`(?<!\d)(\d+(?:\.\d+)?)[\s-]*(?:fl\.?\s*)?(${[...UNIT.keys()].sort((a, b) => b.length - a.length).join("|")})\b\.?`, "gi");
/** "#10 can" is one can size, not ten cans. */
export const digits = (text: string) => text.replace(/#\s*(\d+)/g, " number$1 ").replace(/(\d\s*|\s)[x×]\s*(?=\d)/gi, "$1 ").replace(/\b100\s*%/g, " ").replace(/(\d)\s*%/g, "$1percent ").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(^|\s)\.(\d)/g, "$10.$2");
export const sizesIn = (text: string) => [...digits(text).matchAll(SIZE)].map((m) => `${Number(m[1])}${UNIT.get((m[2] ?? "").toLowerCase())}`);

/** Real things we don't list, so never a slip of the finger or the start of another word. */
export const OTHER = new Set<string>(
  ("almond fruit nacho anchovy cheesecake chickpea splenda bleach soda toilet dishwasher tissue paper towel napkin cup lid fork straw plate foil wrap glove bag trash onion garlic salt sugar honey oil olive ham bacon pork lamb egg rice bread bun tortilla flour yeast corn bean " +
    "pea peanut mustard mayo mayonnaise vinegar soy shoyu syrup jam jelly cracker popcorn pretzel tuna sardine spam shrimp crab lobster squid clam lettuce tomato potato carrot cabbage pepper ice bar cone fresh " +
    "spring party hot white dark royal pure original premium cookie cake donut bagel wine beer rum vodka soju sake coke pepsi sprite tofu ramen cocoa can pan candle conditioner lotion razor deodorant sanitizer " +
    "wipe diaper battery mop broom bucket sponge meatball pepperoni parmesan mozzarella bar jar tub pouch carton bottle box ginger cinnamon curry salsa pickle relish broth soup stew steamer grill knife knive spoon " +
    "chopstick tray cream-of-tartar gelatin sour yogurt margarine lard shortening water-filter cracker granola waffle pancake sausage hotdog nugget fries fry dumpling lumpia gyoza kimchi seaweed nori spice " +
    "tilapia snapper mahi marlin wahoo cod trout halibut mackerel catfish barramundi pollock swordfish grouper basa swai bangus milkfish luncheon meatloaf " +
    "romaine iceberg spinach kale cucumber zucchini eggplant okra broccoli cauliflower scallion cilantro parsley basil rosemary udon salami papaya avocado blueberry plum kiwi pita muffin gravy bouillon " +
    "straws cooler charcoal lighter glass gel air freshener").split(" "),
);

/** Letters added, dropped, changed or swapped with a neighbor. */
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

/** The kit forgives a slip of the finger, so "kethcup" reads as fine. It only asks us about a word it doesn't have as it's spelled. */
function spelledRight(word: string): boolean {
  let asked = false;
  const unsure = unsureWords(`${word} item`, (one) => {
    if (one === word) asked = true;
    return one === "item";
  });
  return !asked && unsure.length === 0;
}
/** A word the kit reads as ordinary English, spelled right. It's never a slip for a brand or a flavor. */
/** Other makers a letter or two from ours: Ferrero and Glucerna. */
const NEAR_OURS = new Set(["guerrero", "lucerne"]);
export const everyday = (word: string) => NEAR_OURS.has(word) || spelledRight(word) || spelledRight(word.replace(/e?s$/, ""));
