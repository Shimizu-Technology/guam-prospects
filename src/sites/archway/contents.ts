import { FOODS, foodInEnglish } from "../../kit/diet";
import { fold } from "../../kit/search";
import type { Product } from "./data";
import { INGREDIENTS, MENTIONS } from "./ingredients";
import { table } from "./words";

/** The words on a label that mean a food someone names. "Lecithin" alone may be soy, so it counts. */
const MEANS = table<RegExp>({
  milk: /\b(?:milk|cream|butter|whey|caseinate|casein|dairy|yogurt)\b/,
  soy: /\b(?:soya?|lecithin)\b/,
  caramel: /\bcaramel/,
  chocolate: /\b(?:chocolate|cocoa|mocha)\b/,
  coffee: /\b(?:coffee|espresso|arabica|robusta)\b/,
  tea: /\b(?:teas?|matcha|chai)\b/,
  nut: /\b(?:nuts?|nutty|peanuts?|hazelnuts?|pistachios?|macadamias?|almonds?|coconuts?)\b|\bpb2\b/,
  flavor: /\bflavor(?:s|ings?)?\b/,
  "nutty flavor": /\bnut(?:ty)? flavor\b/,
  // Juice that's there for its color is a color, and nobody's dye.
  dye: /\bfd c\b|\b(?:caramel|\d) color\b/,
  color: /\bfd c\b|\bcolor\b|\bcarotene\b/,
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
  "vegetable oil": /\boil\b/,
  "fruit juice": /\bjuice\b/,
  juice: /\bjuice\b/,
  "juice concentrate": /\bjuice(?: from)? concentrate\b/,
  melon: /melon|honeydew/,
  "tropical fruit": /\btropical fruit|\b(?:mango|pineapple|guava|passion|banana|coconut)/,
  herb: /\b(?:herbs?|\w*mint|chamomile|lemongrass|myrtle)\b/,
  corn: /\bcorn\b/,
  sodium: /\b(?:sodium|salt)\b/,
  gum: /\bgum\b/,
  thickener: /\bgum\b|\bpectin\b/,
  additive: /\bfd c\b|\bcolor\b|\b(?:sucralose|acesulfame|benzoate|sorbate|gum|lecithin|diglycerides|esters|phosphate|propylene|carrageenan|\w+ acid)\b/,
  fructose: /\b(?:fructose|corn syrup|invert sugar|juice)\b/,
  emulsifier: /\b(?:lecithin|diglycerides|esters)\b/,
  "sugar alcohol": /\berythritol\b/,
  "natural sweetener": /\b(?:sugar|cane|corn syrup|tapioca syrup|dextrose|juice(?: from)? concentrate|stevia|monk fruit|inulin|erythritol)\b/,
  "natural flavor": /\bnatural (?:(?:and )?artificial )?flavor/,
  artificial: /\bartificial\b|\bfd c\b|\b(?:sucralose|acesulfame|benzoate|sorbate)\b/,
  // Five Torani pages print "FD&C RED #4", and Blueberry prints "#40". It may be the same one, so either leaves out both.
  "red 40": /\bred 40?\b/,
  "yellow 5": /\byellow 5\b/,
  "yellow 6": /\byellow 6\b/,
  "blue 1": /\bblue 1\b/,
});
const SAME_FOOD = table({
  dairy: "milk", lactose: "milk", cheese: "milk", butter: "milk", cream: "milk", whey: "milk", casein: "milk", creme: "milk",
  soya: "soy", soybean: "soy", lecithin: "soy", cocoa: "chocolate", espresso: "coffee", matcha: "matcha", nuts: "nut", "tree nut": "nut", "palm oil": "palm", "oat milk": "oat", "soy milk": "soy", "rice milk": "rice", "almond milk": "almond", "coconut milk": "coconut",
  spearmint: "mint", peppermint: "mint", splenda: "sucralose", "ace k": "acesulfame", sweeteners: "sweetener", sweetened: "sweetener", sweet: "sweetener", "artificial sweeteners": "artificial sweetener", "artificial flavors": "artificial flavor", "artificial flavoring": "artificial flavor",
  preservatives: "preservative", "corn syrup": "corn syrup", berries: "berry", flowers: "flower", floral: "flower", spices: "spice", citrusy: "citrus", nutty: "nutty flavor", "nut flavor": "nutty flavor", "food dye": "dye", "color dye": "dye", "artificial color": "dye", "artificial colors": "dye", "artificial coloring": "dye", "artificial dye": "dye", "synthetic dye": "dye",
  "red 4": "red 40", "red dye": "fd c red", "red food dye": "fd c red", "red food coloring": "fd c red", "red coloring": "fd c red", "yellow dye": "fd c yellow", "yellow food coloring": "fd c yellow", "blue dye": "fd c blue", "blue food coloring": "fd c blue",
  "food coloring": "color", "food color": "color", "added color": "color", colorant: "color", colour: "color", coloring: "color", colouring: "color",
  "fruit juices": "fruit juice", juices: "juice", "fruit juice concentrate": "fruit juice", "fruit concentrate": "juice concentrate", "juice from concentrate": "juice concentrate", "fruit puree": "fruit", melons: "melon", "tropical fruits": "tropical fruit", herbs: "herb", herbal: "herb",
  "seed oil": "oil", "seed oils": "oil", "vegetable oils": "vegetable oil", gums: "gum", thickeners: "thickener", stabilizer: "thickener", stabilizers: "thickener", emulsifiers: "emulsifier", "sugar alcohols": "sugar alcohol", "natural sweeteners": "natural sweetener",
  "natural flavoring": "natural flavor", "natural flavorings": "natural flavor", "artificial ingredient": "artificial", "artificial ingredients": "artificial", "artificial stuff": "artificial", chemicals: "artificial", chemical: "artificial",
});
/** Foods the kit reads in Japanese, written either way, and what they're called here. */
const JAPANESE = table<string>(
  Object.fromEntries(
    ("鶏卵 egg,卵 egg,玉子 egg,たまご egg,えっぐ egg,tamago egg,まよねーず egg,mayo egg,mayonezu egg,乳製品 dairy,牛乳 milk,gyunyu milk,乳糖 lactose,乳 milk,みるく milk,ちーず cheese,chiizu cheese,ばたー butter,bata butter,くりーむ cream,小麦粉 wheat,小麦 wheat,komugi wheat,麦 wheat," +
      "大豆 soy,daizu soy,豆乳 soy,shoyu soy,miso soy,nattsu nut,なっつ nut,木の実 nut,落花生 peanut,ぴーなっつ peanut,piinattsu peanut,あーもんど almond,かしゅーなっつ cashew,くるみ walnut,胡桃 walnut,えび shrimp,海老 shrimp,ebi shrimp,かに crab,蟹 crab,kani crab,いか squid,烏賊 squid,ika squid,たこ octopus,蛸 octopus,tako octopus," +
      "貝 shellfish,kai shellfish,甲殻 shellfish,牡蠣 oyster,かき oyster,鮭 salmon,さけ salmon,魚 fish,sakana fish,魚介 seafood,しーふーど seafood,豚肉 pork,豚 pork,ぽーく pork,buta pork,butaniku pork,牛肉 beef,牛 beef,びーふ beef,gyuniku beef,鶏肉 chicken,鶏 chicken,ちきん chicken,tori chicken,toriniku chicken,肉 meat,niku meat,べーこん bacon,はむ ham," +
      "ごま sesame,胡麻 sesame,goma sesame,ぜらちん gelatin,化学調味料 msg,うま味調味料 msg,保存料 preservative,添加物 additive,にんにく garlic,ninniku garlic,玉ねぎ onion,tamanegi onion,ねぎ onion,negi onion,きのこ mushroom,もも peach,ばなな banana,sake alcohol,arukoru alcohol")
      .split(",")
      .map((pair) => pair.split(" ") as [string, string]),
  ),
);
/** "牛乳なし", "gyunyu nashi", "walang gatas", "sin leche ni maní": the same no, said in English. */
const JAPANESE_NO = new RegExp(`(${Object.keys(JAPANESE).sort((a, b) => b.length - a.length).join("|")})(?:類|製品)?[をはが]?\\s?(?:抜き|ぬき|抜いて|なし|無し|不使用|nashi\\b|nuki\\b)`, "giu");
export const noInEnglish = (text: string): string => {
  const kana = text.replace(/[\u30a1-\u30f6]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));
  const said = JAPANESE_NO.test(kana) ? kana.replace(JAPANESE_NO, (_, food: string) => ` no ${JAPANESE[food.toLowerCase()]} `) : text;
  JAPANESE_NO.lastIndex = 0;
  return said.replace(/\bwalang?(?= \p{L})/giu, "no").replace(/(\b(?:sin|no|without)\b[^,.;!?\n]{2,40}?) (?:ni|at|y|o) (?=\p{L})/giu, "$1 or ");
};
/** What to look for, and what to call it: "leche" and "牛乳" are milk. */
export const inEnglish = (word: string): string => JAPANESE[word] ?? foodInEnglish(word);
/** One name for a food, however they said it: "dairy" is milk. */
export const foodOf = (word: string): string => SAME_FOOD[inEnglish(word)] ?? inEnglish(word);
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
  return p.warns.foods.includes(food) || (p.warns.askMilk === true && food === "milk") || (p.warns.facility !== undefined && SHARED.test(food)) || says(everything(p), food);
};
/** The same, without the facility: a choice of flavor isn't about where it's made. */
export const tastes = (p: Product, word: string): boolean => p.warns.foods.includes(foodOf(word)) || says(everything(p), foodOf(word));
/** What someone may not be able to have. Said on a page any way at all, it's treated as in the item. */
const ALLERGEN = /^(?:nut|peanut|milk|soy|egg|wheat|gluten|coconut)$/;
/** "Roasted hazelnut", when its page only describes it that way: it isn't in the name or among the ingredients. */
export const onlyDescribed = (p: Product, food: string): string | undefined => {
  if (ALLERGEN.test(foodOf(food)) || says(fold([p.name, INGREDIENTS.get(p.id), p.warns.lists].filter(Boolean).join(" , ")), foodOf(food))) return undefined;
  return pieces(MENTIONS.get(p.id) ?? "").find((piece) => says(fold(piece), foodOf(food)));
};
/** Is this very word on its page? */
export const mentions = (p: Product, word: string) => everything(p).split(" ").includes(word);
/** Is this food in these words? "Sugar free" isn't sugar, and cocoa butter isn't butter. */
const says = (text: string, food: string) => pattern(food).test(/sugar|sweetener/.test(food) ? text.replace(/\b(?:sugar free|zero sugar)\b/g, "") : food === "milk" ? text.replace(NOT_MILK, "") : text);

/** Without a list of ingredients on its page, nobody can say from here what isn't in it. */
export const printsAll = (p: Product) => INGREDIENTS.has(p.id);

/** Cut at the commas that aren't inside brackets. */
function atCommas(text: string): string[] {
  const out = [""];
  let depth = 0;
  for (const letter of text) {
    if (/[([]/.test(letter)) depth += 1;
    else if (/[)\]]/.test(letter)) depth -= 1;
    if (letter === "," && depth === 0) out.push("");
    else out[out.length - 1] += letter;
  }
  return out.map((piece) => piece.trim().replace(/^and\s+/i, "")).filter(Boolean);
}
/** "Mango Puree and Banana Puree" is two. "Fruit and Vegetable Juice" is one. */
const atAnd = (text: string) => text.replace(/\b(natural|fruit|mono-)\s+and\s+/gi, "$1\u0000").split(/\s+and\s+/i).map((one) => one.replace("\u0000", " and "));
/**
 * Every ingredient on a label, as it's printed. Brackets that say why it's there stay with it: "Fruit and vegetable juice (for color)".
 * Brackets that say what it's made of are ingredients of their own.
 */
function pieces(text: string): string[] {
  return atCommas(text).flatMap((one) => {
    const [, name = "", inside = ""] = /^([^([]+)[([](.*)[)\]]$/s.exec(one) ?? [];
    if (!inside) return atAnd(one);
    return /^(?:for|to|a|processed)\b/i.test(inside) ? [one] : [name.trim(), ...pieces(inside)];
  });
}
const lower = (text: string) => (/FD&C/i.test(text) ? text.toUpperCase().replace(/\b(RED|YELLOW|BLUE|COLOR)\b/g, (w) => w[0] + w.slice(1).toLowerCase()) : text.toLowerCase());
const listed = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));

/** What the page prints about these foods, for a sentence that starts "Our Java Chip …". Nothing when it prints nothing. */
export function printedFact(p: Product, foods: string[]): string | undefined {
  const kinds = foods.map(foodOf);
  if (p.warns.lists && kinds.some((food) => p.warns.foods.includes(food))) return `lists ${p.warns.lists}`;
  if (p.warns.facility && kinds.length > 0 && kinds.every((food) => SHARED.test(food))) return `is made in a facility that processes ${p.warns.facility}`;
  const found = [...new Set(pieces(INGREDIENTS.get(p.id) ?? "").filter((piece) => kinds.some((food) => says(fold(piece), food))).map(lower))];
  if (found.length > 0) return `lists ${listed(found.slice(0, 3))}`;
  const said = pieces(MENTIONS.get(p.id) ?? "").filter((piece) => kinds.some((food) => says(fold(piece), food)));
  return said.length > 0 ? `page mentions ${listed(said)}${p.layer === "coffee" ? ` as ${said.length > 1 ? "tasting notes" : "a tasting note"}` : ""}` : undefined;
}

/** Every word on a label, so a "no" in front of one is never read as a misspelled flavor. */
export const LABEL_WORDS = new Set([...INGREDIENTS.values()].flatMap((text) => fold(text).split(" ")).filter((w) => w.length > 2 && !/^(?:and|for|with|from|than|less|other|natural|freshness|preserve|finest|organic|pure|approved|processed|prevent|caking)$/.test(w)));

/** Every word a page says about what's in an item. */
const SAID = new Set([...INGREDIENTS.values(), ...MENTIONS.values()].flatMap((text) => fold(text).split(" ")).filter((w) => w.length > 2 && !/^(?:and|for|with|from|than|less|real|sweet|other|may|contains?|one|are|following)$/.test(w)));
const LABELS = [...INGREDIENTS.values(), ...MENTIONS.values()].map((text) => ` ${pieces(text).map(fold).join(" | ")} `);
/** Foods people leave out that no page here lists, and the kit doesn't. */
const ELSEWHERE = new Set("honey agave molasses maple palm malt".split(" "));

/** Is it a word these pages can be searched for? Only then can we say they do or don't list it. */
export const canLookUp = (word: string): boolean => {
  const food = foodOf(word);
  return food in MEANS || food in SAME_FOOD || FOODS.has(food) || (/[a-z]/.test(food) && food.split(" ").every((w) => SAID.has(w) || ELSEWHERE.has(w)));
};

/** "Red 40", "red #40", "FD&C Red No. 40", "red dye 40", "yellow 5". */
const DYE_NUMBER = /^(?:fd c )?(red|yellow|blue)(?: food)?(?: dye| colou?r(?:ing)?| lake)? ?(?:no |num |number )?(4|40|5|6|1|2|3)$/;
/** The longest thing at the start of these words that a label may list: "red 40", "cocoa butter", "stevia". How many words it takes, and what it is. */
export function onLabel(typed: string[]): { long: number; food: string } | undefined {
  for (let long = Math.min(5, typed.length); long > 0; long -= 1) {
    const words = fold(typed.slice(0, long).join(" "));
    if (!/\p{L}{3}/u.test(words)) continue;
    const dye = DYE_NUMBER.exec(words);
    if (dye) return { long, food: `${dye[1]} ${dye[2]}` };
    const english = long === 1 ? inEnglish(words) : words;
    if (english !== words) return { long, food: english };
    const one = words.replace(/ies$/, "y").replace(/s$/, "");
    if (words in MEANS || words in SAME_FOOD) return { long, food: words };
    if (one in MEANS || one in SAME_FOOD) return { long, food: one };
    if (long === 1 && FOODS.has(one)) return { long, food: one };
    if (long > 1 ? words.split(" ").every((w) => /\d/.test(w) || SAID.has(w)) && LABELS.some((text) => text.includes(` ${words} `)) : SAID.has(words) || SAID.has(one) || SAID.has(words.replace(/y$/, "ies")) || ELSEWHERE.has(words)) return { long, food: words };
  }
  return undefined;
}
