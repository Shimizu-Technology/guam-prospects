import { dietRequest, FIRST_NAMES, FOODS, foodInEnglish, putOff, saysNo, spellNo } from "../../kit/diet";
import { refusals, ruledOut, turnsAway } from "../../kit/guard";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { isCoke, PRODUCTS, type Product } from "./data";
import { ISLANDS, listed, type Island, type Side } from "./places";
import { ASKING, CROWD, FILLER, phrases, plain, sameSize, single, slips, sounded, TAGALOG, takeSizes, type Sizes } from "./words";

/**
 * Finds what a buyer means. Product, size and container decide what matches and in what order.
 * The rest of a sentence never does.
 */
export interface Found {
  kind: "all" | "items" | "close" | "place" | "service" | "none";
  /** Every word they typed was understood, and these are the rows for it. */
  items: Product[];
  /** The nearest we list. A word was left over, or something they typed isn't written down for these. */
  close: Product[];
  /** What stands over the rows, when it's a fact about all of them. */
  head?: string;
  /** A sentence above the results. It's about our list, never about what they typed. */
  say?: string;
  /** A brand we don't list but might be able to get. Asking comes before the rows. */
  sister?: string;
  /** They asked about delivery. `say` has the day and the place they gave. */
  delivery?: boolean;
  /** They asked where to find or reach the offices. */
  offices?: boolean;
  places: Island[];
  /** The rows for each thing they asked for, when it was more than one. */
  parts: Product[][];
  /** Things in the same question that have no row here, in the buyer's words. */
  missing: string[];
  /** What they ruled out. Never a row. */
  gone: Product[];
  /** The close ones that are just what they typed, beside others that aren't. */
  exact?: Product[];
  /** They named somewhere we don't supply, so a place saved earlier isn't theirs. */
  far?: boolean;
  /** They typed the cow's name. Her page answers that. */
  cow?: boolean;
  /** Whose product they named, even when no row is shown for it. */
  named?: Side;
  /** What we matched in a sentence we may have misread. It waits behind a button. */
  held?: Found;
  /** "Coke, no Sprite, Fanta and Dasani" can be read two ways. Each way is the order said plainly. */
  either?: { what: string; want: string; no: string };
}

/* ---------- The list, in the same words as a search ---------- */
type Form = "bib" | "base" | "concentrate" | "gas" | "equipment" | "can" | "bottle" | "packaged" | "brand" | "carton" | "jug" | "tub" | "cup";
interface Entry {
  p: Product;
  words: Set<string>;
  /** Its words, and what its picture or description shows. */
  shows: Set<string>;
  /** The product's own name. "coke" is all of Coca-Cola Classic's, and half of Diet Coke's. */
  core: string[];
  cats: Set<string>;
  form: Form;
  sizes: number[];
  counts: number[];
}
const CATS: [string, RegExp][] = [
  ["milk", /^milk-/],
  ["water", /^(?:quench|dasani|smartwater|topo)/],
  ["sparkling", /^topo/],
  ["stillwater", /^(?:quench|dasani|smartwater)/],
  ["coffee", /^(?:blend|super)-/],
  ["icecream", /^indulgence-/],
  ["milkshake", /^freal-(?!strawberry-banana|mango|acai)/],
  ["smoothie", /^freal-(?:strawberry-banana|mango|acai)/],
  ["shake", /^freal-(?!strawberry-banana|mango|acai)/],
  ["dairy", /^(?:milk-|crystal|mccolls)/],
  ["soda", /^(?:coke|diet-coke|cherry-coke|sprite|mello|fanta|barqs|fresca|seagrams)/],
  ["sports", /^(?:powerade|bodyarmor)/],
  ["tea", /^(?:gold-peak|fuze)/],
  ["juice", /^(?:minute-maid|mm-|paradise)/],
  ["mixer", /^seagrams/],
  ["gas", /^co2/],
  ["equipment", /^dispensers/],
];
const formOf = (p: Product): Form => {
  if (p.id === "co2") return "gas";
  if (p.id === "dispensers") return "equipment";
  if (p.group === "fountain") return p.kind === "Fountain syrup" ? "bib" : p.kind === "Tea concentrate" ? "concentrate" : "base";
  if (p.group === "packaged") return p.kind === "Cans" ? "can" : p.kind === "Bottles" ? "bottle" : "packaged";
  if (p.group === "milk") return "carton";
  if (p.group === "water") return p.id === "quench-6l" ? "jug" : "bottle";
  if (p.group === "coffee") return p.id.startsWith("blend") ? "can" : "bottle";
  if (p.group === "ice-cream") return "tub";
  return p.id.startsWith("freal") ? "cup" : "brand";
};
/**
 * What a picture or a description shows and the name doesn't: the nuts beside Rocky Road, the swirls in Banana Susana,
 * and what a cookie or a candy bar is made with. It only ever keeps an item out. What isn't here isn't known, so nothing is called free of it.
 */
const SHOWS: [RegExp, string][] = [
  [/^indulgence-banana/, "chocolate"],
  [/^indulgence-rocky/, "chocolate marshmallow nut almond walnut egg"],
  [/^indulgence-cookies|^freal-oreo/, "chocolate cookie wheat gluten flour soy egg"],
  [/^freal-snickers/, "chocolate caramel nut peanut soy egg"],
  [/^freal-pb-cup/, "chocolate nut peanut soy"],
  [/^freal-mint/, "chocolate"],
  [/^freal-cake/, "wheat gluten flour egg soy"],
  [/^(?:blend-mocha|super-mocha|super-protein)/, "chocolate"],
  [/^minute-maid-oj/, "orange"],
  [/^(?:mm-lemonade|sprite|fuze-lemon)/, "lemon"],
  [/^sprite/, "lime"],
];
/** Flavors, not brands. Leaving one out is a choice, unless they say it's an allergy. */
const FLAVOR = /^(?:chocolate|cocoa|mint|vanilla|strawberry|banana|mango|acai|berry|orange|cherry|grape|pineapple|lemon|lime|lemonlime|lemonade|raspberry|fruitpunch|peach|mocha|cappuccino|espresso|caramel|cookie|cookiesncream|cake|ginger)$/;
/** The candy, cookie and cake shakes are flavors too, by their own names. */
const SHAKE = /^(?:oreo|snickers|pb|cup|birthday|batter|chip)$/;
const AS_SAID: [RegExp, string][] = [[/fruitpunch/, "fruit punch"], [/cookiesncream/, "cookies and cream"], [/lemonlime/, "lemon lime"], [/icecream/, "ice cream"], [/stillwater/, "still water"], [/^sparkling$/, "sparkling water"], [/^milkshakes?$/, "milkshakes"], [/^shakes?$/, "shakes"], [/^smoothies?$/, "smoothies"], [/\bpb cup\b/, "PB Cup"], [/\bpb\b/, "peanut butter"], [/\boreo\b/, "Oreo"], [/\bsnickers\b/, "Snickers"], [/\bcarbondioxide\b|^gas$/, "CO2"]];
const said = (text: string) => phrases(plain(text));
const wordsIn = (text: string) => said(text).split(" ").map(single).filter((w) => w && !FILLER.has(w) && !/^(?:[\d.]+|l|ml|oz|gal)$/.test(w));
const CAT_WORDS = new Set([...CATS.map(([name]) => name), "drink", "beverage"]);
const LIST: Entry[] = PRODUCTS.map((p) => {
  const packed = takeSizes(said(`${p.name} , ${p.pack}`));
  const name = takeSizes(said(p.name)).rest;
  const words = [...wordsIn(name), ...wordsIn(p.full ?? ""), ...wordsIn(p.also ?? ""), ...(/^(?:super-protein|core-power)$/.test(p.id) ? ["protein"] : []), ...(/^(?:Sprite|Powerade|Vitaminwater|Bodyarmor)(?!.*\bZero\b)/.test(p.name) ? ["notzero"] : [])];
  return {
    p,
    words: new Set(words),
    shows: new Set([...words, ...SHOWS.flatMap(([test, seen]) => (test.test(p.id) ? seen.split(" ") : []))]),
    core: wordsIn(name).filter((w) => !CAT_WORDS.has(w) && !(w === "classic" && p.id.startsWith("coke"))),
    cats: new Set(CATS.filter(([, test]) => test.test(p.id)).map(([cat]) => cat)),
    form: formOf(p),
    sizes: packed.sizes.flatMap((s) => (s.ml > 0 ? [s.ml] : [])),
    counts: [...packed.counts, ...(/two 12-packs/.test(p.pack) ? [24] : []), ...(/^Four quart/.test(p.pack) ? [4] : [])],
  };
});
/** A gallon pack is four quarts, so it answers to both. */
for (const e of LIST) if (e.p.id.endsWith("-gallon")) e.sizes = [3785.41, 946.353];
const NAMES = new Set(LIST.flatMap((e) => [...e.words]));
const entries = (test: RegExp) => LIST.filter((e) => test.test(e.p.id));
const named = (...ids: string[]) => ids.flatMap((id) => LIST.filter((e) => e.p.id === id || e.p.id.startsWith(`${id}-`)).map((e) => e.p));

/* ---------- What isn't on it ---------- */
const SPORTS = [...named("powerade").sort((a, b) => Number(b.group === "packaged") - Number(a.group === "packaged")), ...named("bodyarmor")];
const TEAS = named("gold-peak", "fuze");
const WATERS = named("quench", "dasani", "smartwater", "topo-chico");
const COFFEES = named("blend", "super");
const JUICES = named("minute-maid-oj", "paradise-sun", "mm");
const DAIRY_BRANDS = named("crystal-creamery", "mccolls");
const SODAS = entries(/^(?:coke|diet-coke|cherry-coke|sprite|mello|fanta|barqs|fresca)/).map((e) => e.p);
/** Cans first, since another company's name is what's on a can. */
const cansFirst = (...ids: string[]) => {
  const top = named(...ids).sort((a, b) => Number(b.group === "packaged") - Number(a.group === "packaged"));
  return [...top, ...SODAS.filter((p) => !top.includes(p) && p.group === "packaged")];
};
const COFFEE_SAY = "We list Foremost Blend and Super Coffee iced coffees.";
const SODA_SAY = "We list Coca-Cola, Diet Coke, Coke Zero Sugar, Sprite, Fanta, Barq’s, Mello Yello and Fresca.";
const JUICE_SAY = "We list Minute Maid juices, and Paradise Sun, a juice and tea.";
const ICE_SAY = "We list Indulgence ice cream.";

interface Brand {
  /** Spelled right, then other spellings. */
  names: string[];
  say?: string;
  items: Product[];
}
/** Other companies' brands. Searching one gets what we do supply, never a "maybe". */
const RIVALS: Brand[] = [
  { names: ["Gatorade", "Gatorlyte", "Propel", "Prime", "Pedialyte", "Liquid IV", "Electrolit", "Pocari Sweat"], say: "We list Powerade and Bodyarmor sports drinks.", items: SPORTS },
  { names: ["Lipton", "Brisk", "Arizona", "Pure Leaf", "Snapple", "Nestea", "Ito En", "Tejava"], say: "We list Gold Peak and Fuze tea concentrates.", items: TEAS },
  { names: ["Aquafina", "Lifewtr", "Lifewater", "Evian", "Fiji", "Voss", "Crystal Geyser", "Arrowhead", "Kirkland", "Bubly", "La Croix", "Perrier", "San Pellegrino", "Pellegrino", "Poland Spring", "Deer Park"], say: "We list Quench, Dasani, Smartwater and Topo Chico Sabores.", items: WATERS },
  { names: ["Starbucks", "Frappuccino", "Dunkin", "Nescafe", "UCC", "Boss Coffee", "Folgers", "Maxwell House"], say: COFFEE_SAY, items: COFFEES },
  { names: ["Red Bull", "Rockstar", "Monster", "Celsius", "Bang", "5 Hour Energy", "Alani Nu", "Reign"], say: COFFEE_SAY, items: [...named("super"), ...named("blend")] },
  { names: ["Tropicana", "Ocean Spray", "Welchs", "Dole", "Floridas Natural", "Capri Sun", "Juicy Juice", "Motts", "Sunny D", "Sunny Delight", "Hawaiian Punch", "Hawaiian Sun", "Aloha Maid", "V8"], say: JUICE_SAY, items: JUICES },
  { names: ["Mountain Dew", "Mtn Dew", "Mt Dew"], say: SODA_SAY, items: [...named("mello-yello"), ...cansFirst("sprite-cans")] },
  { names: ["Sierra Mist", "Starry", "7up", "7 Up", "Seven Up"], say: SODA_SAY, items: cansFirst("sprite") },
  { names: ["Mug", "A&W", "AW", "Mug Root Beer"], say: "We list Barq’s for root beer.", items: named("barqs") },
  { names: ["Mirinda", "Crush", "Sunkist"], say: SODA_SAY, items: cansFirst("fanta-orange", "fanta") },
  { names: ["Canada Dry", "Schweppes"], say: "We list Seagram’s for ginger ale.", items: named("seagrams") },
  { names: ["Pepsi", "Pepsi Cola", "Pepsico", "Dr Pepper", "Doctor Pepper", "RC Cola", "Squirt", "Big Red"], say: SODA_SAY, items: cansFirst("coke-cans", "coke-fountain") },
  { names: ["Haagen Dazs", "Ben and Jerrys", "Ben Jerrys", "Dreyers", "Breyers", "Blue Bell", "Magnolia", "Blue Bunny", "Blue Seal"], say: ICE_SAY, items: named("indulgence") },
  { names: ["Darigold", "Meadow Gold", "Horizon", "Organic Valley", "Lactaid"], say: "We list Foremost milk, whole and 1% low-fat.", items: named("milk") },
];
/** Protein drinks, in the plain words of what we do list. */
RIVALS.push({ names: ["Muscle Milk", "Premier Protein", "Ensure", "Boost", "Orgain", "Slimfast", "Slim Fast"], say: "We list Core Power and Super Coffee Protein+.", items: [...named("core-power"), ...named("super-protein")] });
/** Brands we don't list and can't rule out, so asking comes first. */
const SISTERS: Brand[] = [
  { names: ["Fairlife"], items: named("core-power") },
  { names: ["Hi-C", "Simply", "Simply Orange", "Simply Lemonade"], items: JUICES },
  { names: ["AHA"], items: named("topo-chico") },
  { names: ["Peace Tea"], items: TEAS },
  { names: ["Mr Pibb", "Pibb"], items: cansFirst("coke-cans", "coke-fountain") },
];
/** Also everyday words or parts of others, so they need to stand alone or beside what kind of drink it is. */
const TOUCHY = new Set(["mug", "crush", "prime", "squirt", "starry", "horizon", "dole", "monster", "bang", "magnolia", "simply", "aha", "aw", "reign", "propel", "arizona", "brisk", "bigred", "kirkland", "ucc"]);

const ALCOHOL = /\b(?:beers?|wines?|gin|vodka|rum|whiske?y|bourbon|scotch|tequila|liquors?|spirits|soju|sake|champagne|prosecco|brandy|cognac|alcohol(?:ic)?|budweiser|bud light|heineken|coronas?|coors|miller|modelo|san miguel|asahi|sapporo|kirin|stella artois|white claw|hard seltzer|cocktails?)\b/;
/** Things a kitchen or store buys from someone else. Some share a word with a drink. */
const ELSEWHERE = /\b(?:(?:potato|tortilla|corn|(?<!mint )chocolate|banana) chips?|milk chocolate|(?:hot|baking) (?:chocolate|cocoa)|(?:pancake|maple|chocolate|simple|corn) syrup|k ?cups?|coffee (?:filters?|beans?|grounds?|machines?|makers?|tables?|mugs?|cups?|pods?)|espresso machines?|(?:paper|plastic|foam|hot|cold|solo|to go|styrofoam) cups?|filters?|towels?|scoops?|cones?|crackers?|bread|straws?|lids?|napkins?|heaters?|hoses?|pitchers?|candy|candies|cereal|extract|sauces?|makers?|spoons?|detergent|softener|trays?|holders?|signs?|shirts?|chicken|beef|pork|fish|tuna|shrimp|spam|cake mix|cookie dough|gum|sticks?|stirrers?|(?:tea|garbage|trash|plastic|paper) bags?|(?:chocolate|candy|granola|protein|energy) bars?|coconut (?:milk|water)|freezers?|ice ?cream (?:sandwich(?:es)?|cakes?|cones?|bars?|scoops?|machines?|makers?)|bowls?|dressing|soup|crates?|frothers?|eggs?|rice|noodles?|pasta|ketchup|mustard|mayo|flour|salt|pepper(?!mint)|oil|bagged ice|ice (?:cubes?|bags?|machines?|makers?)|bags? of ice|vending|soap|bleach|toilet paper|gloves|foil|vegetables?|lettuce|onions?|potato(?:es)?|fries|pizza|burgers?|buns?|gasoline|propane|butane|water ?melons?|vitamins|seeds?|snacks?|nuts?|jerky|baby formula|formula|diapers|dog food|cat food)\b/;
const INGREDIENT = /^(?:(?:white|brown|cane|raw|powdered) )?(?:sugar|cocoa|honey|fruit|ice|chips?|blender|cups?|flavou?ring|energy bars?)$/;
const DAIRY = /\b(?:(?:coffee )?creamers?|halfandhalf|coffee ?mate|buttermilk|butter|margarine|(?:cream |cottage |string |shredded |sliced )?chee?se|cheddar|mozzarella|parmesan|yogh?urts?|chobani|yoplait|dannon|sour cream|(?:heavy |light )?(?:whipp(?:ing|ed)|heavy|table) cream|whipped topping|kefir|custard|ghee|cream)\b/;
const PLANT_MILK = /\b(?:oat|almond|soya?|coconut|rice|cashew|hemp|pea|plant(?: based)?|non ?dairy|dairy ?free|vegan|silk|oatly) ?(?:milks?|beverages?|drinks?|creamers?)?\b/;
const DAIRY_SAY = "We carry two dairy brands, Crystal Creamery and McColl’s. Tap a name to ask if we bring that in.";
export const CANT_TELL = "We can’t tell from here. Ask us.";
const WHERE_TO = "Tell us where you are and we’ll answer about delivery.";
/** For words with a "no" in them that we can't sort out, whether or not they're an order. */
export const UNSORTED = "We couldn’t match a product. Ask us with the wording above.";
/** A different thing from the plain one: peach tea isn't lemon tea. */
const VARIANT = new Set(
  ("notzero peach lime lemon mango grape orange pineapple cherry raspberry watermelon coconut vanilla chocolate strawberry banana diet zero light green black sweet unsweetened caffeinefree skim twopercent percent goat evaporated condensed powder powdered dry malted glass mexican nitro spring alkaline flavored flavoured sparkling peppermint hazelnut caramel pecan coffee blue red purple pink white yellow lemonade apple guava calamansi passion cranberry kiwi melon pomegranate butter espresso cinnamon matcha ube taro pistachio " +
    "tropical cola tonic concentrate decaf half pint aluminum plastic tallboy tallboys tall slim gun tower rack cooler fridge refrigerator dispensing sweetened light life float honey ginger spicy max energy instant ground hot").split(" "),
);
/** Said of a drink, but not a drink. */
const CLOSE_WORDS: [RegExp, string][] = [
  [/\b(?:gelato|sherbet|sorbets?|popsicles?|novelties|frozen desserts?|sundaes?|butter ?pecan|cookie dough|neapolitan|spumoni)\b/, "icecream"],
  [/\b(?:cold brew|americano|macchiato|frappes?|frappe)\b/, "coffee"],
  [/\bnectars?\b/, "juice"],
  [/\b(?:hydration|electrolytes?|isotonic)\b/, "sports"],
  [/\b(?:tonic(?: water)?)\b/, "mixer"],
  [/\bseltzer\b/, "sparkling"],
  [/\bgingerbeer\b/, "mixer"],
];
const MACHINE = /\b(?:(?:soda|drinks?|beverage|fountain|juice|coke|dispens\w+) )?(?:guns?|machines?|dispensers?|dispensing|towers?|displays?|racks?|coolers?|fridges?|refrigerators?|equipment)\b|\bsoda fountains?\b/g;
/** An island's own name, its villages in both spellings, and its landmarks. */
const PLACE_WORDS: [RegExp, string[]][] = [
  [/\b(?:guam|gu|micronesia mall|barrigada(?: heights)?|tam[ua]nin?g|tamuneng|tumon|tomhom|dededo|yigo|hagatna|agana(?: heights)?|mangilao|andersen|naval base|harmon|asan|maina|piti|agat|hagat|santa rita|umatac|humatak|merizo|malesso|inarajan|inalahan|malojloj|talofofo|yona|chalan pago|ordot|mongmong|toto|maite|sinajana|tiyan|anigua|adelup|nimitz hill|latte heights)\b/, ["guam"]],
  [/\b(?:tinian|san jose tinian)\b/, ["tinian"]],
  [/\b(?:rota|songsong|sinapalo)\b/, ["rota"]],
  [/\b(?:saipan|garapan|chalan (?:laulau|kanoa|piao|kiya|(?:msgr|monsignor)(?: guerrero)?)|(?:msgr|monsignor) guerrero|susupe|san (?:antonio|vicente|roque|jose saipan)|koblerville|dandan|kagman|tanapag|capit[oa]l hill|gualo rai|oleai|navy hill|marpi|as (?:lito|perdido|matuis|teo)|finasisu|fina sisu|papago|lower base|puerto rico|achugao|sadog tasi)\b/, ["saipan"]],
  [/\b(?:palau|koror|babeldaob|belau|airai|melekeok)\b/, ["palau"]],
  [/\byap\b/, ["yap"]],
  [/\b(?:chuuk|truk|weno)(?: lagoon)?\b/, ["chuuk"]],
  [/\b(?:pohnpei|ponape|palikir)\b/, ["pohnpei"]],
  [/\b(?:kosrae|kusaie|tofol|lelu)\b/, ["kosrae"]],
  [/\bmajuro\b/, ["majuro"]],
];
/** A town name two islands share. The island beside it says which one. */
const SHARED_WORDS: [RegExp, string[], string[]][] = [
  [/\bcolonia\b/, ["yap"], ["yap", "pohnpei"]],
  [/\bkolonia\b/, ["pohnpei"], ["yap", "pohnpei"]],
  [/\bsan jose\b/, ["saipan", "tinian"], ["saipan", "tinian"]],
];
/** Beside an island these are the rest of its address: "Saipan, CNMI" is Saipan. Alone, they're every place in them. */
const REGION_WORDS: [RegExp, string[]][] = [
  [/\b(?:cnmi|(?:commonwealth of the )?northern marianas?(?: islands?)?|marianas?(?: islands?)?)\b/, ["saipan", "tinian", "rota"]],
  [/\b(?:fsm|federated states(?: of micronesia)?)\b/, ["yap", "chuuk", "pohnpei", "kosrae"]],
  [/\b(?:(?:republic of the )?marshall islands?|marshalls|rmi)\b/, ["majuro"]],
  [/\bmicronesia\b/, ISLANDS.map((i) => i.id)],
];
/** The places a line of plain words names, and the line without them. */
function takePlaces(line: string): { places: Island[]; rest: string } {
  const ids = new Set<string>();
  let rest = line;
  const take = (test: RegExp, found: string[]) => {
    if (!test.test(rest)) return;
    rest = rest.replace(new RegExp(test.source, "g"), " ").replace(/\s+/g, " ").trim();
    for (const id of found) ids.add(id);
  };
  for (const [test, found] of PLACE_WORDS) take(test, found);
  for (const [test, found, sharedBy] of SHARED_WORDS) take(test, sharedBy.some((id) => ids.has(id)) ? [] : found);
  const alone = ids.size === 0;
  for (const [test, found] of REGION_WORDS) take(test, alone ? found : []);
  return { places: ISLANDS.filter((i) => ids.has(i.id)), rest };
}
const FAR_AWAY = /\b(?:hawaii|honolulu|philippines|manila|japan|okinawa|tokyo|korea|seoul|china|taiwan|california|mainland|usa|australia|fiji islands|samoa|kiribati|nauru|kwajalein|ebeye|wake island|singapore|hong kong)\b/;
/** Chamoorita, however it's spelled, and only once nothing else was asked for. */
const COW = /\bcha?mm?o+rr?ita\b|\bcows?\b|\bmascot\b/;
const TOPICS: [RegExp, string][] = [
  [/\b(?:jobs?|hiring|careers?|employment|vacanc\w+|work for you)\b/, "Call or write to ask about jobs."],
  // "What are your office hours": the hours come first, with the offices under them.
  [/\b(?:hours|what time|open(?! (?:an?|the|my|our|up)\b)|close|closed|closing|opening)\b/, "Office hours aren’t on this site. Call to check before you come."],
  [/\b(?:address|located|location|directions|phone|telephone|fax|email|contact|where (?:are you|is your|can i find you)|your offices?)\b/, ""],
  [/\b(?:invoice|payment|pay|credit|account|statement|bill|billing|cod|sales ?(?:rep|man|person)|representative|catalog(?:ue)?|price ?list|minimums?)\b/, "Send us your question, or call."],
  [/\b(?:recall|expired?|expiration|damaged|wrong|missing|missed|complaints?|returns?|refunds?)\b/, "Call the office about that, so someone can help right away."],
];

/* ---------- Spelling ---------- */
/** Real words that sit one letter from something on the list. They're never "corrected". */
const REAL = new Set(
  ("bag bags bang bank cold gold cork cake cakes bake baker coat boat goat silk mild mile mill mall malt mint mind mine kind tea teas ten sea pea peas team tear seat cream dream crab cram clean crown grape grapes drape great green greek treat bread broad brand blend bland blond spend super supper paper upper soup soap sofa solar cane cone pane range change orange lemon melon demon candy handy sandy sand card cart cast cash wash wish dish fish fist list water waiter winter later matter wafer whale while white wheat wheel meat meal mean peach beach reach teach pearl plate slate late lady laid maid main rain grain train brain brake drake shake snake shaker spring string sprint spirit spite spice space sprouts sprout price prince print pride prime crime cherry berry merry ferry jelly belly bully jolly fresh fresco flash flesh fuse fuze ruse rush bush dust rust trust crust toast roast coast boast frost cost post past pasta paste taste waste waist latte latter letter litter butter better batter bitter battle bottle bottles cattle kettle little settle title tile file filet fillet mocha match milo bacon bagel beans blueberry blackberry cabbage carrot carrots celery cocoa coconut cookie cookies cooking cooler cooker copper corn crackers cucumber curry custard donut donuts flour gravy grill ham honey hotdog hotdogs juicy kale kimchi lamb liver lobster lollipop mango mangos mushroom olive olives pancake pancakes pepper peppers pickle pickles pie pizza popcorn popper powder power prawns pretzels pudding ramen salad salmon salsa sausage scallops sesame spinach squash squid steak sugar sushi taco tacos tofu tomato tomatoes turkey turnip vinegar waffle waffles walnuts wings yam yeast clamato chamoy tang kool boba milkfish blended blender dairy diary daily basil classic plastic elastic glass class grass brass brush crush crushed plush bliss miss mist mister sister master minute minutes minus menus music mystery history misty fountain mountain maintain captain curtain certain container containers syrup shrimp stamp stamps swamp lamp chips ships chops shops chill child chili chilli drill thrill mango tango bingo vanilla villa canola canon cannon carbon carton cotton button mutton classics snicker sneaker sneakers speaker power flower tower lower rocky rock rocks road roads read bead beads bean lead leaf loaf snack snacks " +
    "back call calls called talk speak person last late left door floor drive driver email mail message text phone number street town village island tropical snow table chair wait problem wrong missing short return refund help pay paid bill invoice black blue block clock stock sock lock luck lunch dinner breakfast birthday bounce castle card cards cost coast mess miss missed track tracks trick ride rider wide side site size sign song sing ring king wing thing plan plant plants planet pant pants point paint pain " +
    "santa manta manga mange mangy real freak fuzz fume faze poke joke woke cuke cope code core come cone cove yoke spite nickers knickers slickers stickers organic vegan halal kosher gluten peanut nuts egg eggs soy wheat keto diet mastery bars barks barns bards barbs quelch").split(" "),
);
/** Everyday words that look like the start of a name or one letter from it. They're never turned into one. */
const EVERYDAY = new Set(
  "chuck chucks chunk chunks chunky palace palay lose rode saturn alan area arrow babe babes bare bark barks barn barns barry bars based bases basis bass battery beast bend blank blind boss brick buses butler cage came canada cape care cartoon cartoons cave chassis chile classical coal coastal code cole come cone cope copies core cove crash damage dance dash data deal deer died dies dining dirt dist doctor drilling driving drunk dust electro electronic eq express fair fancy fans fantastic fantasy fault florida folders forecast forecasts forest forests frail free fresh fume fumes fun fund fuse fuss grace grade grades graph graphs grave hawaiian joke leon machinery maine manga marine matching meal ment mins mongolia mounting ocean organ oven over ozone parent parents peace percent perfect poke poland powered present presents prevent prize proper protect protest proven pure quest real reel santa scores seven sf shade shame shape shapes share shares simple sheet sheets sierra snap soma sorts spa space spade spanking spire spots sprint star sticker stickers styles stylus sunny superb surprise task tasks tops tower trail walter want wants whose woke yoke".split(" "),
);
const FORM_WORDS = "syrup concentrate base bib fountain can canned bottle bottled carton jug tub cup gallon ounce liter quart";
const RAW = [...new Set([
  ...PRODUCTS.flatMap((p) => `${plain(p.name)} ${plain(p.full ?? "")} ${plain(p.also ?? "")}`.split(" ")),
  ..."coke cola coca soda water juice milk coffee tea smoothie milkshake shake icecream cream sparkling ginger ale root beer dispenser machine sports drink protein mountain".split(" "),
  ..."powerade bodyarmor smartwater vitaminwater fountain delivery".split(" "),
  ...FORM_WORDS.split(" "),
])].filter((w) => w.length > 3 && /^[a-z]+$/.test(w));
const KNOWN = new Set([...RAW, ...RAW.map(single), ...FILLER, ...REAL, ...VARIANT, ...NAMES, ...[...PLACE_WORDS, ...SHARED_WORDS, ...REGION_WORDS].flatMap(([test]) => test.source.match(/[a-z]{4,}/g) ?? [])]);
const LONG_FLAVORS = new Set(["cappuccino", "espresso", "lemonade", "pineapple", "raspberry", "strawberry", "chocolate", "vanilla"]);
const ISLAND_NAMES = ISLANDS.map((i) => i.id).filter((id) => id.length > 4);
/** The brands and the names of one word. A slip in one of these is likelier than in any other word. */
const BRANDS = ["coke", "cocacola", "foremost", "indulgence", "quench", "freal", "mccolls", "barqs", "powerade", "fanta", "fuze", "vitaminwater", "seagrams", "oreo", "sprite", "dispensers", ...PRODUCTS.map((p) => plain(p.name)).filter((name) => /^[a-z]{4,}$/.test(name))];
/** Signs and letters the reading leaves out: "$20", "@ 5", "牛奶". */
const UNREAD = /[$€£@#=<>*]|\p{Extended_Pictographic}|(?!\p{Script=Latin})\p{L}/u;
/** "bannana susana", "desani" and "sprtie" are still those. Short words get one slip, long ones two. */
const spelt = new Map<string, string>();
function spell(word: string): string {
  const known = spelt.get(word) ?? correction(word);
  spelt.set(word, known);
  return known;
}
function correction(word: string): string {
  if (word === RIVAL || word.length < 4 || /\d/.test(word) || EVERYDAY.has(word) || KNOWN.has(word) || KNOWN.has(single(word)) || ELSEWHERE.test(word) || ALCOHOL.test(word) || DAIRY.test(word)) return word;
  let best = { word, off: 9 };
  for (const target of new Set([...BRANDS, ...RAW, ...ISLAND_NAMES])) {
    const allowed = target.length >= 7 && word.length >= 5 ? 2 : 1;
    // A dropped letter is a slip. A different one in a four-letter word is a different word, unless it's at the end.
    const off = Math.min(slips(word, target), slips(word, `${target}s`));
    // The first letter is rarely the wrong one, so only a brand's may be, and nothing else.
    if (target[0] !== word[0] && !(off === 1 && target.length > 4 && word.length > 3 && (BRANDS.includes(target) || LONG_FLAVORS.has(target)))) continue;
    if (off <= allowed && off < best.off) best = { word: target, off };
  }
  return best.word;
}
const correct = (words: string) => words.split(" ").map(spell).join(" ");
const NOT_THERE = /\b(?:dont|do not|doesnt|does not|not|never|cant|cannot|wont|isnt|arent|didnt|no longer|stop)\b(?! work)[^,]*$/;
/** "Don't ship to Rota": a "no" before a place, with nothing between them that ends it. */
const notThere = (line: string) => [...PLACE_WORDS, ...SHARED_WORDS, ...REGION_WORDS].some(([test]) => {
  const at = test.exec(line)?.index;
  return at !== undefined && NOT_THERE.test(line.slice(0, at));
});
/** The places a message names, read again as they edit it. */
export function placesIn(text: string): Island[] {
  const line = phrases(correct(plain(text.replace(COMPANY, " us "))));
  const { rest, loose } = ruleOut(line);
  // "Please do not send this to Saipan" picks no office. Neither does any other "no" that isn't about a product.
  return loose || notThere(line) ? [] : takePlaces(rest).places;
}
/** Every way of ruling something out, said one way: "don't want coke", "keep the dairy out", "Pepsi-free". */
const LEAVE_OUT: [RegExp, string][] = [
  [/\bbut (?:i|we) (?=(?:(?:really|also) )?(?:dont|do not|cant|cannot) (?:want|need|like|have|drink|use)\b)/g, "but "],
  [/\bneither (?=one\b|of\b)/g, "no "],
  [/(?<!\bme )\bneither\b/g, "no"],
  [/\b(?:as well as|along with|and also|or also|and even|or even|nor even|or maybe|and maybe|plus)\b(?=[^,]*$)/g, "or"],
  [/\b(?:cant|cannot|can not) have\b/g, "no"],
  [/\band (?:definitely|absolutely|certainly|also|especially) (?=(?:no|not)\b)/g, "and "],
  [/\bnothing but\b/g, "only"],
  [/\b(?:that|which) (?:dont|doesnt|do not|does not) (?:have|contain|include)\b|\b(?:that|which|thats) (?:isnt|arent|is not|are not|not)\b/g, "no"],
  [/\b(?:hold off on|leave off|not looking for|no thank(?:s| you) (?:to|on|for)|none with|done with)\b/g, "no"],
  [/\b(?:dont|do not|doesnt|didnt|not|never) (?:really |even )?(?:want|need|like|send|include|bring|add|order|use|drink|give)(?: me| us)?\b/g, "no"],
  [/\b(?:keep|leave|take|cut) (?:the |any |all )?([a-z0-9.,]+(?: [a-z0-9.,]+){0,6}?) (?:out|off|behind)\b(?: of (?:it|this|them)\b)?(?! (?:front|back|at|by|on)\b)/g, "no $1"],
  [/\b(?:switch|switching|chang(?:e|ing)|mov(?:e|ing)|convert(?:ing)?|go(?:ing)?) (?:over |us )?from (?:the |my |our )?(.+?) to\b/g, "no $1 just"],
  [/\b(?:replace|swap|switch) (?:out )?(?:the |my |our )?(.+?) (?:with|for)\b/g, "no $1 just"],
  [/\b(?:leave out|remove|pass on|quit|save for|less the|(?:with )?(?:the )?exceptions? of|skip|omit|avoid|exclud(?:e|ing)|excl|sans|nix|ditch|scratch|hates?|(?:aside|apart) from|get rid of|none of|sick of|tired of|stop (?:sending|ordering|buying|carrying|getting)|nothing (?:with|containing|that has)|nothing(?! (?:but|else|other|left|beats)\b))\b/g, "no"],
  // "Don't forget the Coke" and "drop the milk at our store" are asking for them.
  [/(?<!\b(?:dont|not|never) )\b(?:drop|lose|forget|cancel) (?:the |about the )(?!.*\b(?:at|to|off|by)\b)/g, "no "],
  // "All your soda but Fanta".
  [/^((?:.* )?(?:all|any|every|everything|anything)\b.*?),? (?:but|bar|save) (?!no\b|not\b|i\b|we\b|only\b|also\b|just\b)/g, "$1 no "],
  // "Hold 5 cases for me" is asking for them.
  [/\bhold (?:the )?(?!(?:\d|the|on|it|for|a|some|my|our|until)\b)(?!.*\b(?:for (?:me|us|pick ?up)|until|till)\b)/g, "no "],
];
/** "We have no more Coke", "no Sprite left" and "Coke is out, need 5 cases" are asking for it. "No more Coke" alone isn't. "No caffeine" is a name here, and a machine "not working" is a repair. */
const WANTS_MORE = /\b(?:need|order|send|until|than)\b/i;
const runningOut = (text: string) => {
  const only = text.replace(NO_FRIDGE, " ").replace(/\bnothing but\b/gi, "only").replace(/\b(?:no|without|zero) caffeine\b/gi, "caffeine free").replace(/\b(?:not|isn[’']?t|doesn[’']?t|won[’']?t) work(?:ing)?\b/gi, (all) => (/\b(?:machines?|dispensers?|fountains?|guns?|taps?|pumps?|coolers?|displays?|co2)\b/i.test(text) ? " " : all))
    // "We prefer Diet Coke" names one thing. "Prefer Coke to Sprite" names two.
    .replace(/\bprefer\b(?!.*\b(?:to|over|than)\b)|\bswitch to\b/gi, " ")
    // "Drop the Coke at our store" and "do you have enough Sprite" want it.
    .replace(/\b(?:weekly|monthly|daily|regular|a) drop (?=of\b)/gi, "delivery ")
    .replace(/\bdrop (?=(?:the|my|our) .*\b(?:at|to|off|by)\b)|\byou (?:have|got) (?:enough|plenty)\b/gi, " ");
  const more = /(?<!\b(?:have|has|had|got|is|are|were|we[’']?re|there[’']?s) )\bno more\b/i.test(text) && (!WANTS_MORE.test(text) || saysNo(text, PRODUCT_NAMES)) && !/\bleft\b/i.test(text) ? only : only.replace(/\bno more\b/gi, " ");
  const left = more.replace(/\bno\b(?=(?: \S+){0,4} left\b)/gi, " ");
  return WANTS_MORE.test(left) ? left.replace(/\b(is|are|were|was|all) out\b(?! of)/gi, "$1") : left;
};
/** Ways of saying no that the kit's last check doesn't know yet. */
const OFF = /\b(?:can|could|should|may) (?:just )?stay\b|\b(?:is|are) off (?:the|our|my) \w+|\b(?:no longer|nashi|nuki|the other (?:one|kind|brand|flavou?r|type)s?|fed up with|hard pass|had enough|(?<!you )have enough|too much|plenty|enough already|nobody|no ?one|non[- ]?(?:carbonated|sparkling|fizzy)|upsets?|stomach|hives|gross|yuck|reacts?|reaction)\b|なし|無し|ナシ|抜き|ぬき|ヌキ/i;
/** Marks that say no, and lists after a "no": "soda 🚫 Sprite", "soda -sprite", "no Fanta/Sprite" and "(no Sprite, Fanta)" leave out all of them. */
const NO_LIST = "(?:no|not|without|minus|skip|except|hold|avoid)\\b";
const orList = (s: string) => s.replace(/\s*[/,]\s*(?:(?:or|and|nor)\b\s*)?/g, " or ");
/** "Milk that doesn't need a fridge" rules nothing out. */
const NO_FRIDGE = /\b(?:doesn[’']?t|don[’']?t|not|no) (?:need(?:ing)? )?(?:for )?(?:a |the |any )?(?:fridge|refrigerat\w+)(?: (?:needed|required))?\b/gi;
const NO_AMOUNT = /\b(?:0|zero) (?:cases?|cs|box(?:es)?|tubs?|bibs?|cans?|bottles?|packs?|cartons?|jugs?)(?: of)? (?=[a-z])/gi;
const ZERO_NAMED = /\b(?:coke|cola|sprite|powerade|vitamin ?water|body ?armou?r)$/i;
/** "Coke 5, Sprite 0" wants five Cokes and no Sprite. "5 cases of Fanta, Sprite Zero" is Sprite Zero. */
const noneOf = (text: string) => {
  let none = false;
  const left = text.replace(/(^|[,;\n]) *([a-z’'][a-z’' ]*?) (0|zero)(?= *(?:[,;.\n]|$))/gi, (all, mark: string, what: string, n: string, at: number) => {
    // "2 Coke and Sprite, no zero" is about the Zero ones, not an amount.
    if (/\b(?:no|not|nor|n?or|and|but|one|any|without|n?either|nothing)$/i.test(what) || !/[1-9]/.test(text.replace(/co2/gi, "")) || (n.toLowerCase() === "zero" && ZERO_NAMED.test(what)) || (!mark && !/[,;\n]\s*[a-z][^,;\n]*\d/i.test(text.slice(at + all.length)))) return all;
    none = true;
    return `${mark} no ${what},`;
  });
  return none ? left.replace(/([a-z]) x? ?\d+(?= *(?:[,;.\n]|$))/gi, "$1") : left;
};
const spellOut = (typed: string) => {
  const text = typed
    .replace(NO_FRIDGE, "shelf stable")
    // "Sprite x0", "sprite none", "ice cream 0" beside other amounts, and "0 cases sprite".
    .replace(NO_AMOUNT, "no ")
    .replace(/(^|[,;\n]|\d(?: ?(?:cases?|cs|boxe?s?|tubs?|bibs?|cans|bottles))?|\band\b)( *)([a-z’'][a-z’'%. ]*?)[ :=-]*(?:\bx ?0|\bnone|[-:=] ?(?:0|zero) (?:cases?|cs|boxe?s?|tubs?|bibs?|cans|bottles))(?= *(?:[,;.\n]|$))/gi, "$1$2 no $3, ")
    .replace(/^.*[,;\n].*$/s, noneOf)
    // "Sprite? No. Barq's cans" and "Sprite - 0" are a no to the Sprite.
    .replace(/([a-z’'][a-z’' ]*?) ?(?:\? ?no(?=\s*(?:[.,!;\n]|$))|[-:=] ?0(?![\d.]| ?(?:sugar|cal)))[.,!;]?/gi, " no $1, ");
  return (
  (/\n|\d.* [-!][a-z]/i.test(text) ? text : text.replace(/(?<=[a-z] )[-!](?=[a-z])/gi, "no "))
    // "I don't drink Coke. Sprite?" ends the "no" at the full stop.
    .replace(new RegExp(`((?:\\b${NO_LIST}|n[’']?t\\b) [a-z][^.!?:;\\n]*)(?:[.!?:;]+ |\\n+)(?=[a-z])`, "gi"), "$1, ")
    .replace(/[🚫❌✖⛔👎]\uFE0F?/gu, " no ")
    .replace(new RegExp(`\\(${NO_LIST}[^()\\d]*\\)`, "gi"), orList)
    .replace(new RegExp(`\\b${NO_LIST} [a-z0-9.%'’ -]*(?:(?:\\s*(?<!\\d)/\\s*|\\s*/\\s*(?!\\d))[a-z0-9.%'’ -]+)+`, "gi"), orList)
  );
};
const leaveOut = (line: string) => LEAVE_OUT.reduce((s, [from, to]) => s.replace(from, to), line);

/** Stands in for another company's brand while the rest of a search is read. */
const RIVAL = "xbrandx";
/** Another company's brand in what they typed, with its place marked. */
function brandIn(text: string, loose: boolean, from: Brand[]): { brand: Brand; name: string; marked: string } | null {
  const words = text.split(" ");
  let best: { brand: Brand; name: string; marked: string; size: number } | null = null;
  for (const brand of from) {
    for (const name of brand.names) {
      const target = plain(name).replaceAll(" ", "");
      const allowed = !loose ? 0 : target.length >= 8 ? 2 : target.length >= 5 ? 1 : 0;
      for (let size = 1; size <= Math.min(words.length, 4); size += 1) {
        for (let i = 0; i + size <= words.length; i += 1) {
          const run = words.slice(i, i + size);
          const typed = run.join("");
          if (loose && (typed[0] !== target[0] || typed.length < 5 || run.some((w) => EVERYDAY.has(w) || KNOWN.has(w) || KNOWN.has(single(w))))) continue;
          if (typed !== target && !(allowed > 0 && slips(typed, target) <= allowed) && !(typed === `${target}s` && target.length > 4)) continue;
          if (/^(?:ensure|boost)$/.test(target) && !(!/^(?:to|you|u|we|i|they|will|would|please|pls|can|must|a|big|sales|quick)$/.test(words[i - 1] ?? "") && /^(?:|,|or|and|protein|shakes?|drinks?|plus|cases?|bottles?|please|[\d.]+|original|vanilla|chocolate|strawberry|for|in|instead)$/.test(words[i + size] ?? ""))) continue;
          const rest = [...words.slice(0, i), ...words.slice(i + size)].filter((w) => w !== ",").join(" ");
          if (TOUCHY.has(target) && read(phrases(rest)).unknown.some((w) => !/^(?:energy|hydration)$/.test(w))) continue;
          if (!best || typed.length > best.size) best = { brand, name, marked: [...words.slice(0, i), RIVAL, ...words.slice(i + size)].join(" "), size: typed.length };
        }
      }
    }
  }
  return best;
}

/** Every brand of another company they typed, in order, and the line with each one's place marked. */
function brandsIn(raw: string, from: Brand[]): { marked: string; found: { brand: Brand; name: string; typed: string }[] } {
  const found: { brand: Brand; name: string; typed: string }[] = [];
  let line = raw;
  const next = (typed: string, loose: boolean) => brandIn(typed, loose, from);
  for (let hit = next(raw, false) ?? next(correct(raw), false) ?? next(raw.split(" ").map((w) => (BRANDS.includes(spell(w)) ? spell(w) : w)).join(" "), true); hit; hit = next(line, false)) {
    const before = line.split(" ");
    const after = hit.marked.split(" ");
    const at = after.findIndex((w, i) => w === RIVAL && before[i] !== RIVAL);
    found.splice(after.slice(0, at).filter((w) => w === RIVAL).length, 0, { ...hit, typed: before.slice(at, at + before.length - after.length + 1).join(" ") });
    line = hit.marked;
  }
  return { marked: line, found };
}

/* ---------- Reading a search ---------- */
interface Asked extends Sizes {
  names: string[];
  cats: string[];
  forms: string[];
  unknown: string[];
  /** Someone after a case, a pack or a bottle wants packaged drinks before syrup. */
  packaged: boolean;
  small: boolean;
  big: boolean;
}
const FORMS: [RegExp, string][] = [
  [/\bbib\b/g, "bib"], [/\bsyrups?\b/g, "syrup"], [/\bconcentrates?\b/g, "concentrate"], [/\b(?:beverage |drink )?bases?\b/g, "base"], [/\bfountains?\b/g, "fountain"],
  [/\b(?:cans?|canned|cannned)\b/g, "can"], [/\bbottled?s?\b/g, "bottle"], [/\bcartons?\b/g, "carton"], [/\bjugs?\b/g, "jug"], [/\btubs?\b/g, "tub"], [/\bcups?\b/g, "cup"],
];
/** In a longer sentence, "birthday" or "black" alone isn't a product. */
const WEAK = /^(?:birthday|batter|blast|bliss|cool|mystery|black|southern|style|classic|chill|single|purified|drinking|foremost|sweet|mountain)$/;
/** A brand or a kind of drink, not only a flavor: something to look for by itself. */
const isHead = (word: string) => (NAMES.has(single(word)) && !VARIANT.has(single(word)) && !WEAK.test(single(word)) && !/^(?:chip|cookie|cake|cup|pb|protein|gallon|quart|pack|zero|road|style|punch|fruit|display|purified|ale|sugar|berry|cream|xxx)$/.test(single(word))) || CATS.some(([cat]) => cat === single(word)) || word === "carbondioxide";
const hasHead = (text: string) => text.split(" ").some(isHead);
function read(text: string): Asked {
  const sized = takeSizes(text);
  const out: Asked = {
    ...sized, names: [], cats: [], forms: [], unknown: [],
    packaged: /\b(?:cases?|packs?|packaged|ready to drink|rtd|bottled?s?|cans?|tall ?boys?)\b/.test(text) || sized.counts.length > 0,
    small: /\b(?:small|smaller|smallest|single|schools?|kids?|children|individual|mini|students?)\b/.test(text),
    big: /\b(?:large|larger|largest|big|bigger|biggest|jumbo|bulk)\b/.test(text),
  };
  let rest = ` ${sized.rest} `.replace(/\bpb cup\b/g, "pbcup").replace(/\b(\w+) (?:from|for) (?:the |a |my |our )?(?:soda )?fountain(?: machine)?\b/g, "$1 fountain");
  if (MACHINE.test(rest) && !ELSEWHERE.test(rest)) {
    // Dispensers and displays are what they publish. A fridge or a rack is a question.
    const other = /\b(?:guns?|towers?|racks?|coolers?|fridges?|refrigerators?|dispensing)\b/.exec(rest)?.[0];
    if (other) out.unknown.push(other);
    rest = rest.replace(MACHINE, " ");
    // "Iced coffee for the store fridge" is about the coffee.
    if (!/^(?:rack|cooler|fridge|refrigerator)s?$/.test(other ?? "") || !hasHead(rest)) out.cats.push("equipment");
  }
  MACHINE.lastIndex = 0;
  for (const [test, form] of FORMS) {
    rest = rest.replace(test, () => {
      if (!out.forms.includes(form)) out.forms.push(form);
      return " ";
    });
  }
  for (const word of rest.split(" ").map(single)) {
    if (!word || /^[\d.]+$/.test(word)) continue;
    if (word === "pbcup") out.names.push("pb", "cup");
    else if (word === "drink" || word === "beverage") {
      if (rest.split(" ").every((w) => !w || /^(?:drink|beverage)s?$/.test(w) || FILLER.has(w))) out.cats.push("drink");
    } else if (word === "carbondioxide" || word === "gas") out.cats.push("gas");
    else if (CATS.some(([cat]) => cat === word)) out.cats.push(word);
    else if (NAMES.has(word)) out.names.push(word);
    else if (!FILLER.has(word) && word !== RIVAL && word.length > 1) out.unknown.push(word);
  }
  // Bottled water is water. "Milk" next to "shake" is a shake.
  if (out.cats.includes("smoothie") || out.cats.includes("milkshake") || out.cats.includes("shake")) out.cats = out.cats.filter((c) => c !== "milk");
  // "5 gallons of whole milk" is five one-gallon packs. "5 gal" alone is a 5 gal box.
  if (!out.cats.includes("milk") && !out.names.some((w) => /^(?:whole|lowfat|uht)$/.test(w))) out.sizes = out.sizes.map((s) => (s.each && sameSize(s.each, 3785.41) ? { ml: s.ml } : s));
  out.names = [...new Set(out.names)];
  out.cats = [...new Set(out.cats)];
  // "5 Sprite" is how many. Only "gal", "bib" or "syrup" makes it five gallons. "Quench 6" is still the 6 L.
  if (out.names.length + out.cats.length > 0 && !out.gallons && !out.forms.some((f) => POUR.includes(f))) out.loose = out.loose.filter((n) => n > 9 || n % 1 !== 0 || (new RegExp(`[a-z] ${n}$`).test(text) && LIST.some((e) => e.sizes.some((s) => sameSize(s, n * 1000)) && [...out.names, ...out.cats].every((w) => e.words.has(w) || e.cats.has(w)))));
  if (out.names.includes("latte") || out.names.includes("cappuccino") || out.names.includes("mocha") || out.names.includes("espresso")) out.cats = out.cats.filter((c) => c !== "coffee");
  return out;
}
const nothing = (a: Asked) => a.names.length + a.cats.length + a.forms.length + a.sizes.length + a.counts.length + a.loose.length === 0;

/* ---------- Matching ---------- */
type Fit = "yes" | "unknown" | "no";
const POUR = ["bib", "syrup", "fountain", "base", "concentrate"];
function formFit({ form, p }: Entry, asked: string): Fit {
  if (asked === "fountain") return p.group === "fountain" ? "yes" : form === "brand" ? "unknown" : "no";
  if (form === asked || (asked === "syrup" && form === "bib")) return "yes";
  if (form === "brand") return "unknown";
  if (POUR.includes(asked)) return (form === "base" || form === "concentrate") && asked !== "base" && asked !== "concentrate" ? "unknown" : "no";
  return form === "packaged" && asked !== "jug" && asked !== "tub" ? "unknown" : "no";
}
function sizeFit({ p, sizes, form }: Entry, { ml, each }: Asked["sizes"][number]): Fit {
  if (ml < 0) return form === "gas" ? "unknown" : "no";
  if (sizes.some((s) => sameSize(s, ml) || (each !== undefined && form === "carton" && sameSize(s, each)))) return "yes";
  if (form === "equipment") return "no";
  // Syrup doesn't come in ounces, so a base with no size on record isn't "20 oz" either.
  if ((form === "base" || form === "concentrate") && ml < 3000) return "no";
  if ((form === "packaged" || form === "cup" || form === "brand") && ml > 3000) return "no";
  return p.unsized || sizes.length === 0 ? "unknown" : "no";
}
/** "No quarts" leaves the gallon pack, though it's four of them. */
/** "No 24 oz Sprite", when no Sprite comes in 24 oz, is about the Sprite. */
const anySize = (a: Asked): Asked => (a.sizes.length > 0 && a.names.some((w) => !VARIANT.has(w)) && !LIST.some((e) => a.names.every((w) => e.shows.has(w)) && a.sizes.every((s) => ownSize(e, s))) ? { ...a, sizes: [], loose: [] } : a);
const ownSize = (e: Entry, s: Asked["sizes"][number]) => (e.p.id.endsWith("-gallon") ? sameSize(3785.41, s.each ?? s.ml) : sizeFit(e, s) === "yes");
/** "2.5 gal bags" is the size. */
const unpacked = (what: string) => what.replace(/(?<=\b(?:oz|ounces?|gals?|gallons?|ml|l|liters?|quarts?)) (?:bags?|box(?:es)?|packs?|sizes?|containers?|ones?)\b/g, "");
const countFit = ({ counts, form }: Entry, n: number): Fit => (counts.includes(n) ? "yes" : counts.length === 0 && !["equipment", "gas", "bib", "base", "concentrate"].includes(form) ? "unknown" : "no");
/** "dasani 16.9": a bare number is any size or count it could be. */
const looseFit = (e: Entry, n: number): Fit => (e.counts.includes(n) || e.sizes.some((s) => [1, 29.5735, 1000, 3785.41].some((unit) => sameSize(s, n * unit))) ? "yes" : (e.p.unsized ?? false) ? "unknown" : "no");
const worst = (fits: Fit[]): Fit => (fits.includes("no") ? "no" : fits.includes("unknown") ? "unknown" : "yes");
const inCat = (e: Entry, cat: string) => (cat === "drink" ? !["icecream", "gas", "equipment"].some((c) => e.cats.has(c)) && e.form !== "brand" : e.cats.has(cat));
/** Every word of its own name was typed: "coke" is Coca-Cola Classic before it's Cherry Coke. */
const full = (e: Entry, a: Asked) => e.core.length > 0 && e.core.every((w) => a.names.includes(w));

function sizeOff(e: Entry, a: Asked): number {
  const want = a.sizes.find((s) => s.ml > 0)?.ml;
  if (want) return e.sizes.length > 0 ? Math.min(...e.sizes.map((s) => Math.abs(Math.log(s / want)))) : 99;
  if (a.small) return Math.min(...e.sizes, 1e6);
  if (a.big) return -Math.max(...e.sizes, 0);
  return 0;
}
/** Name first, then container, then size. Ties keep the order of the list. */
function rank(list: Entry[], a: Asked): Entry[] {
  const formRank = (e: Entry) => a.forms.reduce((sum, f) => sum + { yes: 0, unknown: 1, no: 2 }[formFit(e, f)], 0);
  const pour = (e: Entry) => Number(e.p.group === "fountain" && !a.gallons && !a.forms.some((f) => POUR.includes(f)) && (a.packaged || a.sizes.length > 0));
  // Bottles before the 6 L jug, for someone who typed bottles or a case.
  const jug = (e: Entry) => Number(e.p.older ?? false) + Number(e.form === "jug" && a.packaged && !a.forms.includes("jug") && a.sizes.length === 0);
  // "Do you have Quench 350": that one first.
  const bare = (e: Entry) => Number(!a.loose.some((n) => looseFit(e, n) === "yes"));
  const key = (e: Entry) => [Number(!full(e, a)), formRank(e), bare(e), pour(e), jug(e), sizeOff(e, a), Number(/^milk-.*gallon/.test(e.p.id) && a.sizes.some((s) => sameSize(s.ml, 946.353)))];
  return list
    .map((e, i) => ({ e, k: [...key(e), i] }))
    .sort((x, y) => x.k.map((v, i) => v - (y.k[i] ?? 0)).find((d) => Math.abs(d) > 1e-6) ?? 0)
    .map(({ e }) => e);
}

interface Hits {
  items: Product[];
  ask: Product[];
  /** What isn't written down for the first of those to ask about. */
  askFor?: "form" | "size" | "count";
  close: Product[];
}
function match(a: Asked, sentence: boolean): Hits {
  const hits: Hits = { items: [], ask: [], close: [] };
  if (nothing(a)) return hits;
  if (a.unknown.length > 0 && a.cats.length + a.forms.length + a.sizes.length === 0 && a.names.length > 0 && a.names.every((w) => WEAK.test(w))) return hits;
  const variants = a.unknown.filter((w) => VARIANT.has(w));
  const strange = sentence && a.names.length > 0 ? variants : a.unknown;
  const right = LIST.filter((e) => a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c)));
  const byName = a.names.length + a.cats.length > 0;
  const judged = right.map((e) => ({ e, form: worst(a.forms.map((f) => formFit(e, f))), size: worst([...a.sizes.map((s) => sizeFit(e, s)), ...(sentence ? [] : a.loose.map((n) => looseFit(e, n)))]), count: worst(a.counts.map((n) => countFit(e, n))) }));
  if (strange.length === 0) {
    hits.items = rank(judged.filter((j) => worst([j.form, j.size, j.count]) === "yes").map((j) => j.e), a).map((e) => e.p);
    let unsure = judged.filter((j) => {
      if (worst([j.form, j.size, j.count]) !== "unknown") return false;
      if (byName) return a.names.length > 0 || j.e.p.group !== "more" || !a.forms.some((f) => POUR.includes(f));
      // With only "BIB" typed, the bases and teas are worth asking about. A whole brand list isn't.
      return a.forms.some((f) => f === "bib" || f === "syrup") && (j.e.form === "base" || j.e.form === "concentrate") && j.size !== "no";
    });
    if (unsure.some((j) => full(j.e, a))) unsure = unsure.filter((j) => full(j.e, a));
    else if (hits.items.some((p) => LIST.some((e) => e.p === p && full(e, a))) && a.names.length > 0) unsure = [];
    hits.ask = rank(unsure.map((j) => j.e), a).map((e) => e.p);
    const first = judged.find((j) => j.e.p === hits.ask[0]);
    if (first) hits.askFor = first.form === "unknown" ? "form" : first.size === "unknown" ? "size" : "count";
  }
  // Only the count is missing, or it's syrup we know and packing we don't: those are the answer, and we ask.
  const askedRight = hits.ask.some((p) => LIST.some((e) => e.p === p && full(e, a))) || judged.some((j) => (full(j.e, a) || !judged.some((k) => full(k.e, a))) && j.count === "unknown" && j.form === "yes" && j.size === "yes" && (a.forms.length > 0 || a.names.length > 0) && hits.ask.includes(j.e.p)) || (a.names.length === 0 && hits.askFor === "form" && a.forms.some((f) => POUR.includes(f)));
  if (hits.items.length > 0 || askedRight) return hits;
  // Nothing is all of it. The nearest shares the most of its name, then its kind.
  if (!byName) {
    // "3-gallon tub": only the container is known, and that's still worth showing.
    if (hits.ask.length === 0 && a.forms.length > 0) hits.close = rank(LIST.filter((e) => a.forms.every((f) => formFit(e, f) === "yes")), a).map((e) => e.p);
    return hits;
  }
  const score = (e: Entry) => a.names.reduce((n, w) => n + (e.words.has(w) ? (VARIANT.has(w) ? 2 : 3) : 0), 0) + a.cats.reduce((n, c) => n + (inCat(e, c) ? 3 : (c === "milkshake" || c === "shake") && e.cats.has("smoothie") ? 1.5 : 0), 0);
  const best = Math.max(...LIST.map(score));
  const near = best > 0 ? LIST.filter((e) => score(e) === best && !hits.ask.includes(e.p)) : [];
  hits.close = rank(near, a).map((e) => e.p);
  // "coke bottle": Coca-Cola Classic is nearer than a cherry one we'd have to ask about.
  return hits;
}

/** In a whole sentence, a word nothing here knows is likely about the buyer, not the product. */
const isSentence = (typed: string) => {
  const words = typed.trim().split(/\s+/);
  if (words.length < 3) return false;
  return /\?\s*$/.test(typed) || /^(?:(?:hi|hello|hey|hafa adai|please|good \w+)[,.! ]+)?(?:do|does|did|can|could|would|will|is|are|was|what|whats|what’s|what's|which|how|where|when|who|why|i|we|i’m|i'm|im|my|our|you|please|there|send|tell)\b/i.test(typed.trim());
};
/** "Water for typhoon supplies": what comes after "for" is what they'll use it for, unless that's a drink too. Sizes and containers still count. */
const MEASURE = /^(?:[\d.]+|oz|ounces?|gal|gallons?|ml|l|liters?|quarts?|pints?|packs?|cases?|box(?:es)?|cans?|bottles?|cartons?|jugs?|tubs?|bib|syrup|of|percent|caffeinefree|lowfat|skim|unsweetened)$/;
const dropUse = (query: string) =>
  query.split(/( , | and | plus )/).map((part) => {
    const [, before = "", use = ""] = /^(.*?) for (.*)$/.exec(part) ?? [];
    return (hasHead(before) || /\b(?:syrup|bib|fountain)\b/.test(before)) && !hasHead(use) ? `${before} ${use.split(" ").filter((w, i, all) => MEASURE.test(w) && (!/^[\d.]+$/.test(w) || MEASURE.test(all[i + 1] ?? ""))).join(" ")}`.trim() : part;
  }).join("");
const CONTEXT = /\b(?:for|at|by|before|to|in) (?:(?:my|our|the|a|an|this|that|next) (?!coffee\b(?! shop)|(?:soda )?fountain\b|case\b|box\b|pack\b|flat\b|pallet\b|gallon\b|can\b|bottle\b)[a-z]+(?: [a-z]+)?|(?:a |the |my |our )?(?:coffee shop|gas station|food truck|mini ?mart|corner store|small business)|(?:a |the |my |our )?(?:soda |drinks? )?(?:fountain|machine|gun) ?(?:machine)?|[a-z]+day)(?= |$)/g;

/** "by Friday, Jan 15", "12/31" and "the 5th" say when, never a size or a count. */
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const NOT_AMOUNT = "(?!\\s*-?\\s*(?:x|fl|oz|ounces?|gal|gallons?|ml|l|liters?|quarts?|pints?|cases?|box|boxes|cans?|bottles?|packs?|pk|ct|pallets?)\\b)(?![\\d.])";
const DATES = new RegExp(`\\b${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d\\d)?${NOT_AMOUNT}|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? 20\\d\\d)?|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?!1/[248]\\b|3/[48]\\b)(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\\d|3[01])(?:[/-](?:20)?\\d\\d)?${NOT_AMOUNT}|\\b20[2-4]\\d-\\d\\d-\\d\\d\\b`, "gi");

/** "5-6 cases" is how many, not the 5 gallon syrup. */
const RANGE = /\b\d+ ?(?:-|–|to|or) ?\d+ (?=(?:cases?|cs|box(?:es)?|packs?|bottles?|cans?|tubs?|pallets?)\b)/gi;
/** "Deliver to the commissary": where it goes, once we know what it is. */
const SENT = /^(.*?) , ?(?:please )?(?:deliver(?:y|ed)?|ship(?:ped)?|send|sent) to\b.*$|^(.*?) (?:deliver(?:y|ed)?|ship(?:ped)?|sent) to\b.*$/;

/** "not", then what it rules out: "no Tyson", "but not the diet one", "anything but cherry". */
const NOT = /^(?:no|not|nor|never|without|except|excluding|besides|minus|anything but|everything but|all but|instead of|rather than|other than)$/;
const JOINS = /^(?:or|nor|and)$/;
/** Said after a size: "gallon packs", "2.5 gal bags". */
const PACK_WORD = /^(?:packs?|bags?|box(?:es)?|sizes?|containers?)$/;
const UNITS = /^(?:oz|ounces?|gals?|gallons?|ml|l|liters?|quarts?)$/;
/** "No rush" rules nothing out. */
const NO_MATTER = /^(?:rush|hurry|problem|worries|later|idea|matter|big|biggie|longer|more|minimum|issue)$/;
const LEAD_IN = /^(?:the|any|anything|ones|one|with|all|a|an|for|from|by|in|of|more|your|my|our|that|those|this|these|either|also|even)$/;
/** Said after what they rule out, before the next thing: "no strawberry please, or cookies", "the mocha one and the espresso one". */
const TRAIL = /^(?:please|pls|plz|thanks|thank|you|flavou?r(?:s|ed)?|kinds?|types?|versions?|variet(?:y|ies)|brands?|ones?|stuff|either|though|tho|at|all|for|me|us|this|time|week|today|now)$/;
/** Where a "no" surely ends, and something they want begins. */
const RESUMES = /^(?:only|just|but|instead|need|want|wants|send|give|get|add|bring|order|please|have|give|like|love|prefer|we|i|is|are|can|could|do|does)$/;
/** What they ruled out never picks a row, and never is one. */
function ruleOut(line: string): { rest: string; gone: Product[]; ruled: boolean; kinds: string[]; unread: string[]; refused: Set<number>; flavors: string[]; loose: boolean } {
  const words = leaveOut(line).split(" ");
  const rest: string[] = [];
  const gone = new Set<Product>();
  const kinds = new Set<string>();
  /** What they ruled out that isn't on our list, or that we can't read. */
  const unread: string[] = [];
  /** Which of the marked brands, by their order in the line. */
  const refused = new Set<number>();
  /** The flavors or kinds of thing they left out, when that's all it was. */
  const flavors = new Set<string>();
  let other = false;
  let noChocolate = false;
  /** A "no" that isn't about a product might be about the place. */
  let loose = false;
  const isName = (w = "") => w === RIVAL || read(w).names.length + read(w).cats.length > 0;
  const isForm = (w = "") => read(w).forms.length > 0;
  /** Where a name that starts here ends: "Quench 6 L" with its size, when nothing but a list goes on after it. */
  const runEnd = (start: number, afterOr = false): number => {
    let end = start;
    while (isName(words[end]) || (words[end] === "cup" && words[end - 1] === "pb")) end += 1;
    // "20 oz or 600 mL" and "cans or bottles" are lists too.
    if (end === start) {
      while (/^[\d.]+$/.test(words[end] ?? "") || isForm(words[end]) || (end > start && UNITS.test(words[end] ?? "")) || /^(?:gallons?|quarts?)$/.test(words[end] ?? "") || (end > start && PACK_WORD.test(words[end] ?? ""))) end += 1;
      // "No 1% or 250 mL cartons of whole milk": after an "or", the size and the name are one thing.
      const sized = words.slice(start, end).some((w) => UNITS.test(w) || isForm(w));
      if (afterOr && sized) {
        const named = words[end] === "of" ? end + 1 : end;
        if (isName(words[named])) return runEnd(named);
      }
      return end > start && (/^(?:,|or|nor|and)?$/.test(words[end] ?? "") || TRAIL.test(words[end] ?? "")) ? end : start;
    }
    let size = end;
    while (/^[\d.]+$/.test(words[size] ?? "") && UNITS.test(words[size + 1] ?? "")) size += 2;
    while (/^(?:quarts?|gallons?)$/.test(words[size] ?? "") || PACK_WORD.test(words[size] ?? "") || isForm(words[size])) size += 1;
    return /^(?:,|or|nor|and)?$/.test(words[size] ?? "") || TRAIL.test(words[size] ?? "") ? size : end;
  };
  const nameEnd = (at: number, afterOr = /^n?or$/.test(words[at - 1] ?? "")) => {
    let start = at;
    while (LEAD_IN.test(words[start] ?? "")) start += 1;
    const end = runEnd(start, afterOr);
    return end > start ? end : 0;
  };
  let ruled = false;
  /** They ask for that version of something else: the "zero" in "Coke Zero, and Sprite not zero". */
  const wantedElsewhere = (names: string[], from: number) =>
    [rest.join(" "), ...words.slice(from).join(" ").split(LISTED).filter((part) => !part.split(" ").some((w) => NOT.test(w)))].some((part) => read(part).names.some((w) => names.includes(w)));
  for (let i = 0; i < words.length; ) {
    const size = NOT.test(`${words[i]} ${words[i + 1] ?? ""}`) ? 2 : NOT.test(words[i] ?? "") ? 1 : 0;
    // "No more coke", "do you not have Sprite" and "we never got our Sprite" are asking for it.
    const asking = size > 0 && ((words[i] === "never" && !nameEnd(i + 1)) || (words[i + 1] === "more" && (i > 0 || WANTS_MORE.test(line))) || words.slice(i, i + 5).includes("left") || (words[i] === "not" && /^work/.test(words[i + 1] ?? "")) || (words[i] === "not" && words[i - 1] === "you" && /^(?:have|carry|sell)$/.test(words[i + 1] ?? "")));
    if (size === 0 || asking) {
      rest.push(words[i] ?? "");
      i += 1;
      continue;
    }
    ruled = true;
    const exceptions = /^(?:except|excluding|besides|minus|without|anything|everything|all|rather|other)$/.test(words[i] ?? "");
    if (/^(?:but|and|,)$/.test(rest.at(-1) ?? "")) rest.pop();
    i += size;
    // The "no" carries through "or", "and" and a list: "no A, B or C". A comma alone carries it to another of the
    // same kind, as in "soda, no Coke, Sprite". "Fanta, no orange, milk" still wants the milk.
    const head = read(rest.join(" "));
    const wants = head.names.length + head.cats.length > 0;
    const within = (what: string) => {
      const a = read(what);
      return LIST.some((e) => [...head.names, ...a.names].every((w) => e.words.has(w)) && [...head.cats, ...a.cats].every((c) => inCat(e, c) || (/shake/.test(c) && e.cats.has("smoothie")) || (c === "drink" && e.form === "brand")));
    };
    let first = "";
    const isList = (at: number) => {
      for (let end = at; words[end] === ","; ) {
        end = nameEnd(end + 1);
        if (!end) return false;
        if (JOINS.test(words[end] ?? "") || (words[end] === "," && JOINS.test(words[end + 1] ?? ""))) return true;
      }
      return false;
    };
    let listed = false;
    /** How many words join the next thing to the "no". */
    const join = (): number => {
      let past = i;
      while (TRAIL.test(words[past] ?? "")) past += 1;
      const one = words.slice(i, past).some((w) => /^ones?$/.test(w));
      const polite = words.slice(i, past).some((w) => /^(?:please|pls|plz|thanks|thank)$/.test(w));
      if (past > i && (JOINS.test(words[past] ?? "") || words[past] === ",")) i = past;
      const joined = /^(?:,|and)$/.test(words[i] ?? "") ? nameEnd(i + (/^n?or$|^and$/.test(words[i + 1] ?? "") ? 2 : 1)) : 0;
      // "Whole milk not 1% and Sprite not zero": the Sprite has its own "not", so this one ends before it.
      if (joined && wants && NOT.test(words[joined] ?? "")) return 0;
      // "Sprite not zero and Coke Zero": the "not" was only about which Sprite.
      if (joined && wants && words[i] === "and" && head.names.some((w) => !VARIANT.has(w)) && first.split(" ").every((w) => VARIANT.has(w)) && read(words.slice(i + 1, joined).join(" ")).names.some((w) => !VARIANT.has(w) && !FLAVOR.test(w) && !SHAKE.test(w) && NAMES.has(w)) && !within(words.slice(i + 1, joined).join(" "))) return 0;
      if (JOINS.test(words[i] ?? "")) return nameEnd(i + 1) ? 1 : 0;
      if (words[i] !== ",") return 0;
      if (/^n?or$/.test(words[i + 1] ?? "") || (listed && words[i + 1] === "and")) return nameEnd(i + 2) ? 2 : 0;
      const end = nameEnd(i + 1);
      if (!end) return 0;
      listed ||= isList(i);
      const what = words.slice(i + 1, end).join(" ");
      // "No Sprite, 5 cans" wants the cans. "No 20 oz, 600 mL" is a list.
      const sizeOnly = (text: string) => read(text).names.length + read(text).cats.length === 0 && !text.includes(RIVAL);
      // "Sprite, no Zero, cans": more to leave out, or how they want it? "No Zero, 5 cans" is how many.
      if (!listed && !one && wants && sizeOnly(what) && !sizeOnly(first) && within(first) && !/^\d+(?: (?!oz|ounces?|gals?|gallons?|ml|l|liters?|quarts?)|$)/.test(what)) {
        unread.push(what);
        return 0;
      }
      if (!listed && sizeOnly(what) && !sizeOnly(first)) {
        // "Water except Dasani, 20 oz" can be read both ways.
        if (exceptions && wants) unread.push(what);
        return 0;
      }
      // "Ice cream, no strawberry please, vanilla": more to leave out, or what they'd like? Nobody can tell.
      if (!listed && polite && wants && within(what)) unread.push(what);
      // "Drinks except Quench, chocolate ice cream": an exception, or an order for ice cream?
      if (exceptions && !listed && wants && !within(what) && !what.includes(RIVAL) && !/\d/.test(words[i + 1] ?? "")) unread.push(what);
      return what.includes(RIVAL) || listed || (wants && (!within(first) || within(what))) ? 1 : 0;
    };
    do {
      i += first ? join() : 0;
      const afterOr = /^n?or$/.test(words[i - 1] ?? "");
      while (LEAD_IN.test(words[i] ?? "")) i += 1;
      const from = i;
      i = runEnd(i, afterOr);
      // "No fountain syrup" is all of it. "No Sprite cans, only syrup" is the cans.
      if (i === from || /\b(?:only|just|instead)\b/.test(line)) while (isForm(words[i])) i += 1;
      if (i === from) while (/^[\d.]+$/.test(words[i] ?? "")) i += 1;
      // "No bottled water" is the water, in bottles.
      if (i > from && words.slice(from, i).every((w) => isForm(w)) && isName(words[i])) i = runEnd(i);
      if (i === from || (/^[\d.]+$/.test(words[i - 1] ?? "") && !isName(words[from]) && !/^(?:,|or|nor|and)$/.test(words[i] ?? ","))) i += 1;
      const what = words.slice(from, i).join(" ");
      first ||= what || "?";
      for (let at = from; at < i; at += 1) if (words[at] === RIVAL) refused.add(words.slice(0, at).filter((w) => w === RIVAL).length);
      const a = anySize(read(unpacked(what)));
      if (what.includes(RIVAL) || a.unknown.length > 0 || a.names.length + a.cats.length === 0 || !a.names.every((w) => FLAVOR.test(w) || SHAKE.test(w)) || a.forms.length + a.sizes.length > 0) other = true;
      // "No chocolate ice cream" is about the chocolate.
      else flavors.add(a.names.length > 0 ? what.split(" ").filter((w) => FLAVOR.test(single(w)) || SHAKE.test(single(w)) || w === "chocolate").join(" ") : what);
      if (nothing(a) || a.unknown.length > 0) {
        loose ||= !what.includes(RIVAL) && !NO_MATTER.test(words[from] ?? "") && !ELSEWHERE.test(what) && !DIET_WORD.test(words[from] ?? "") && !dietRequest(`no ${what}`);
        if (!what.includes(RIVAL) && takePlaces(what).places.length === 0 && saysNo(`no ${words.slice(from, i + 1).join(" ")}`)) unread.push(what);
        continue;
      }
      if (a.names.length > 0) for (const cat of a.cats) kinds.add(cat);
      noChocolate ||= a.names.length > 0 && a.names.every((w) => /^(?:chocolate|cocoa)$/.test(w));
      // "Coke Zero, and Sprite not zero" is about the Sprite. In "Coke and Sprite but no zero" it's about both.
      const about = first === what && a.cats.length === 0 && a.names.length > 0 && a.names.every((w) => VARIANT.has(w)) && wantedElsewhere(a.names, i) ? read(rest.join(" ").split(LISTED).at(-1) ?? "").names.filter((w) => !VARIANT.has(w) && !RANGE_NAME.test(w)) : [];
      const all = (a: Asked) => LIST.filter((e) => a.names.every((w) => e.shows.has(w)) && a.cats.every((c) => inCat(e, c)) && a.forms.every((f) => formFit(e, f) === "yes" || (POUR.includes(f) && e.p.group === "fountain" && e.form !== "gas")) && a.sizes.every((s) => ownSize(e, s)) && a.loose.every((n) => looseFit(e, n) === "yes"));
      const out = (a: Asked) => {
        const found = all(a);
        const own = found.filter((e) => about.every((w) => e.words.has(w)));
        return own.length > 0 ? own : found;
      };
      // "No Fanta Sprite Barq's" is three things, not one with all three names.
      // A size nothing comes in leaves nothing out: "Sprite, no 24 oz".
      if (a.sizes.length > 0 && a.names.length + a.cats.length + a.forms.length === 0 && out(a).length === 0) continue;
      const each = out(a).length > 0 ? out(a) : what.split(" ").map(read).filter((w) => !nothing(w)).flatMap(out);
      if (each.length === 0) unread.push(what);
      for (const e of each) gone.add(e.p);
      // Vitaminwater is out with the water.
      if (a.cats.includes("water") && a.names.length === 0) for (const e of LIST) if (e.words.has("vitaminwater") && a.forms.every((f) => formFit(e, f) !== "no")) gone.add(e.p);
      // Nobody can say what's in the Mystery one.
      if (each.length > 0 && a.names.some((w) => FLAVOR.test(w) || SHAKE.test(w))) for (const p of named("freal-mystery")) gone.add(p);
    } while (join());
    // "No Coke for the kids or Sprite": it may carry this far or not, so nothing is guessed.
    if (gone.size > 0 || refused.size > 0) {
      let linked = false;
      for (let at = i; at < words.length && !RESUMES.test(words[at] ?? "") && !NOT.test(words[at] ?? "") && !/^\d/.test(words[at] ?? ""); at += 1) {
        if (words[at] === "," && !JOINS.test(words[at + 1] ?? "")) break;
        if (/^n?or$/.test(words[at] ?? "")) linked = true;
        if (linked && isName(words[at])) unread.push(words[at] ?? "");
      }
    }
  }
  // Chocolate is in the mocha too, whatever kind of thing they left it out of. Unless they ask for that by name.
  const still = read(rest.join(" ")).names;
  if (noChocolate && !still.some((w) => /^(?:chocolate|mocha|cocoa)$/.test(w))) for (const e of LIST) if (e.shows.has("chocolate")) gone.add(e.p);
  return { rest: rest.join(" ").replace(/^(?:, |and )+/, "").trim(), gone: [...gone], ruled, kinds: [...kinds], unread, refused, flavors: other ? [] : [...flavors], loose };
}

/** A word nothing here used to find the rows: "for my party", "x2", "by Friday". Then the rows are only the closest. */
function leftOver(query: string, sentence: boolean): boolean {
  const a = read(query);
  if (a.unknown.length > 0 || (sentence && a.loose.length > 0)) return true;
  return a.rest.split(" ").map(single).some((w) => w && !ASKING.has(w) && (FILLER.has(w) || w.length === 1 || /\d/.test(w)));
}

interface Answer extends Hits {
  say?: string;
  sister?: string;
}
const rowsOf = ({ items, close, ask }: Hits) => [...items, ...close, ...ask];
export const WE_SUPPLY = "We supply milk, ice cream, iced coffee, water and Coca-Cola drinks.";
/** "We don't list eggs.": a food or supply that's clearly someone else's. */
export const NOT_LISTED = /^We don’t list [^.]*\.$/;
const PLAIN_ONES = /^(?:(?:chicken wings|hamburger buns?|paper (?:towels?|plates?|bags?|napkins?)|laundry (?:detergent|soap)|(?:hand|dish) soap|tea towels|dragon ?fruit|french fries|vanilla extract|snow ?cones?|vending machines?|(?:oat|almond|soya?|coconut) (?:milk )?(?:coffee )?creamers?|beans?|tofu|kimchi|lamb|ham|bacon|sausages?|turkey|steaks?|meats?|seafood|salmon|lobsters?|crabs?|squid|octopus|poultry|wings|hot ?dogs?|apples?|tomato(?:es)?|carrots?|cabbages?|celery|cucumbers?|garlic|mushrooms?|spinach|kale|corn|peas|avocados?|papayas?|tortillas?|waffles?|pancakes?|donuts?|doughnuts?|bagels?|muffins?|pies?|pastr(?:y|ies)|oatmeal|oats|honey|jam|jelly|vinegar|soy sauce|spices?|salsa|salads?|ramen|dumplings|sushi|popcorn|pretzels?|peanuts|almonds|cashews|pickles?|olives?|tobacco|cigarettes?|batter(?:y|ies)|light ?bulbs?|mops?|brooms?|trash cans?|plates?|forks?|knives|utensils|cutlery|chopsticks|toothpicks?|wipes|sponges?|shampoo|toothpaste|tissues?|masks?|medicines?|aspirin|pens?|tires?|chairs?|tables?|furniture|clothes|uniforms?|toys?|paper|cleaning supplies|cleaner|laundry|dish ?soap|hand sanitizer|sanitizer|(?:oat|almond|soya?|coconut|rice|cashew|hemp|pea) ?milks?)|(?:(?:white|brown|cane|raw|powdered) )?(?:sugar|cocoa|fruits?|ice|cups?|blenders?|flavou?ring))$/;
/** The foods and supplies in a search that found nothing, in the buyer's words. */
function notListed(query: string): string | undefined {
  const found = new Set<string>();
  // "For the freezer" is where it goes.
  const words = query.replace(/ for (?:the|my|our|a|an) .*$/, "").replace(/\bbags? of (?=ice\b)/g, "").split(" ");
  for (let i = 0; i < words.length; ) {
    const size = [3, 2, 1].find((n) => {
      const run = words.slice(i, i + n).join(" ");
      return i + n <= words.length && (PLAIN_ONES.test(run) || ELSEWHERE.exec(run)?.[0] === run || (n === 1 && run.length > 2 && !FILLER.has(run) && !KNOWN_OURS.test(run) && (FOODS.has(run) || FOODS.has(single(run)) || foodInEnglish(run) !== run)));
    });
    if (size) found.add(words.slice(i, i + size).join(" "));
    i += size ?? 1;
  }
  const things = [...found].map((thing) => (/(?:egg|burger|bun|straw|lid|napkin|filter|glove|cone|cracker|noodle|towel|cup|spoon|fork|plate|bowl|chip|bag|bean|sausage|apple|carrot|onion|vegetable|tortilla|donut|bagel|muffin|machine|maker|pod|freezer|scoop|tray|blender|bar|heater|dispenser|sign|shirt|pitcher|cracker|crate|snow ?cone|creamer)$/.test(thing) ? `${thing}s` : thing).replace("icecream", "ice cream").replace(/sandwich$/, "sandwiches").replace(/^vending$/, "vending machines"));
  return things.length > 0 && things.length < 4 ? `We don’t list ${things.join(", ").replace(/, ([^,]*)$/, " or $1")}.` : undefined;
}
/** Words the shared food reader knows that could be ours. */
const KNOWN_OURS = /^(?:milk|dairy|cream|coffee|chocolate|vanilla|strawberr\w*|bananas?|mangos?|mangoes|berr\w*|orange|cherry|lemon|lime|grape|pineapple|mint|cookies?|cake|sugar|caffeine|gluten|lactose|soda|juice|tea|water)$/;
const PRODUCT_NAMES = PRODUCTS.flatMap((p) => (p.full ? [p.name, p.full] : [p.name]));
/** Foods in our own names, for the shared reader of allergies, diets and foods to leave out. */
const OUR_FOODS = new Set("coffee banana strawberry mango acai berry cookie cake oreo snicker".split(" "));

/** "Milk for cereal" is milk. "Milk crates" is something else, and so are "filters for water". */
function withoutElsewhere(query: string): string {
  const all = new RegExp(ELSEWHERE.source, "g");
  let rest = query.replace(new RegExp(`(?:${ELSEWHERE.source}) for .*$`, "g"), " ");
  for (const { 0: found, index } of query.matchAll(all)) {
    const before = query.slice(0, index).trim().split(" ").at(-1) ?? "";
    rest = rest.replace(isHead(before) ? `${before} ${found}` : found, " ");
  }
  return rest.replace(/\s+/g, " ").trim();
}

/** What one thing they asked for finds. */
function one(query: string, sentence: boolean, brand: Brand | undefined, hint = query): Answer {
  const none: Answer = { items: [], ask: [], close: [] };
  if (brand && query.includes(RIVAL)) {
    const a = read(query);
    // "pepsi or coke": one of those is ours.
    const ours = a.names.length > 0 && !a.names.every((w) => VARIANT.has(w)) ? match(a, true).items : [];
    // "diet pepsi" is closest to Diet Coke, and "pepsi syrup" to Coca-Cola syrup.
    const pool = LIST.filter((e) => brand.items.includes(e.p) || (brand.say === SODA_SAY && SODAS.includes(e.p)));
    const wanted = pool.filter((e) => a.names.length + a.forms.length + a.sizes.length > 0 && a.names.every((w) => e.words.has(w)) && a.forms.every((f) => formFit(e, f) === "yes") && a.sizes.every((s) => sizeFit(e, s) === "yes")).map((e) => e.p);
    const near = wanted.length > 0 ? [...rank(LIST.filter((e) => wanted.includes(e.p) && brand.items.includes(e.p)), a).map((e) => e.p), ...wanted.filter((p) => !brand.items.includes(p))] : [];
    return { ...none, close: [...new Set([...ours, ...near, ...brand.items])], say: brand.say };
  }
  if (/\benergy\b/.test(query) && read(query.replace(/\benergy\b/g, " ")).names.length === 0) return { ...none, close: [...named("super"), ...named("blend")], say: COFFEE_SAY };

  let a = read(query);
  a.small ||= read(hint).small;
  // "Coke, no caffeine": only what prints it, never the plain one above it.
  if (a.names.includes("caffeinefree")) {
    const prints = LIST.filter((e) => e.words.has("caffeinefree") && a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c))).map((e) => e.p);
    if (prints.length === 0) return { ...none, say: CANT_TELL };
  }
  let whole = match(a, sentence);
  const drink = ALCOHOL.exec(query)?.[0];
  if (drink && whole.items.length === 0) return { ...none, say: `We don’t list ${/beer|bud|heineken|corona|coors|miller|modelo|miguel|asahi|sapporo|kirin|artois/.test(drink) ? "beer" : /wine|champagne|prosecco/.test(drink) ? "wine" : "alcohol"}.` };
  const brandish = a.names.some((w) => !VARIANT.has(w) && !["chip", "cookie", "cake", "milk"].includes(w));
  if ((whole.items.length === 0 || (!brandish && a.cats.length === 0)) && ELSEWHERE.test(query) && !(a.cats.includes("icecream") && whole.items.length > 0)) {
    const rest = withoutElsewhere(query);
    if (!hasHead(rest)) return { ...none, say: notListed(query) ?? WE_SUPPLY };
    a = read(rest);
    const near = match(a, true);
    whole = { ...none, close: rowsOf(near) };
  }
  if (INGREDIENT.test(query)) return { ...none, say: notListed(query) ?? WE_SUPPLY };

  if (whole.items.length === 0) {
    const plant = PLANT_MILK.test(query) && /milk|dairy|oat|almond|silk|soy/.test(query) && !hasHead(query.replace(/\bmilk\b|\bcoffee (?=creamer)/g, "")) && !/\b(?:chocolate|strawberry)\b/.test(query);
    if (plant) return none;
    // Dairy we don't list by item. The two dairy brands are who to ask about.
    if (DAIRY.test(query.replace(/\bpb cup\b|\bcookiesncream\b|\bbutter ?pecan\b/g, ""))) {
      const brands = /mccolls/.test(query) ? DAIRY_BRANDS.slice(1) : /crystal/.test(query) ? DAIRY_BRANDS.slice(0, 1) : DAIRY_BRANDS;
      return { ...none, close: brands, say: DAIRY_SAY };
    }
    if (/\b(?:crystalcreamery|mccolls)\b/.test(query)) return { ...none, close: DAIRY_BRANDS.filter((p) => query.includes(p.id === "mccolls" ? "mccolls" : "crystal")) };
    for (const [test, cat] of CLOSE_WORDS) if (test.test(query)) return { ...none, close: rowsOf(match({ ...read(query.replace(test, " ")), unknown: [], cats: [cat] }, true)) };
    if (/^(?:skim|twopercent|percent)$/.test(query)) return { ...none, close: [...named("milk-lowfat"), ...named("milk-whole")] };
    // The low-fat milk is nearer to skim than the whole milk is.
    if (a.cats.includes("milk") && a.unknown.some((w) => w === "skim" || w === "twopercent")) whole.close.sort((x, y) => Number(!x.id.startsWith("milk-lowfat")) - Number(!y.id.startsWith("milk-lowfat")));
  }
  // "Caffeine free Coke" isn't Caffeine Free Diet Coke: they named a version, and every row here is another one.
  const other = (p: Product) => LIST.some((e) => e.p === p && e.core.some((w) => VARIANT.has(w) && w !== "sweet" && !a.names.includes(w)));
  if (whole.items.length > 0 && a.names.some((w) => VARIANT.has(w)) && a.names.some((w) => !VARIANT.has(w)) && whole.items.every(other)) return { ...none, close: rowsOf(whole) };
  return whole.items.length > 0 ? whole : { ...whole, say: unlisted(query, a, whole) };
}

const CAT_NAMES = new Map([["icecream", "ice cream"], ["coffee", "iced coffee"], ["sports", "sports drink"], ["juice", "juice"], ["milk", "milk"], ["water", "water"], ["stillwater", "still water"], ["tea", "tea"], ["soda", "soda"]]);
/** "We don't list a 1 L Coke bottle." Only when every row for it has another size printed. */
function unlisted(query: string, a: Asked, whole: Hits): string | undefined {
  const [size] = a.sizes;
  const found = new RegExp(SIZE_WORDS).exec(query);
  if (!size || a.sizes.length > 1 || size.ml < 0 || !found || a.names.length + a.cats.length === 0) return undefined;
  const right = LIST.filter((e) => a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c)));
  const own = right.some((e) => full(e, a)) ? right.filter((e) => full(e, a)) : right;
  // Read from their own words again: a row that has that size means we do list it. "40 liters a week" is how much they use.
  const [typed] = takeSizes(found[0]).sizes;
  if (!typed || typed.ml > 19000 || own.length === 0 || [size, typed].some((s) => own.some((e) => sizeFit(e, s) !== "no"))) return undefined;
  const [first] = whole.close.length > 0 ? whole.close : own.map((e) => e.p);
  const name = a.names.length === 0 ? CAT_NAMES.get(a.cats[0] ?? "") : first?.name.replace("Coca-Cola Classic", "Coke").replace(/,? \d.*$|, .*$/, "").replace(/^Whole/, "whole");
  const unit = UNIT_NAMES.find(([test]) => test.test(found[2] ?? ""))?.[1];
  if (!name || !unit) return undefined;
  const amount = found[1] === "0.5" && unit !== "L" ? `half ${unit === "gal" ? "gallon" : unit}` : /^0\.[27]5$/.test(found[1] ?? "") && unit === "gal" ? `${found[1] === "0.25" ? "quarter" : "three-quarter"} gallon` : `${found[1] ?? 1} ${unit}`;
  const form = /\b(bottle|can|jug|carton|tub)s?\b/.exec(query)?.[1];
  if (!form) return `We don’t list ${name} in ${amount.replace(/^(?=half|quarter|three)/, "a ")}. Ask about that size.`;
  return `We don’t list ${/^(?:8|11|18)/.test(amount) ? "an" : "a"} ${amount} ${name} ${form}. Ask about that size.`;
}
const SIZE_WORDS = /\b(\d+(?:\.\d+)?) (oz|ounces?|gals?|gallons?|ml|l|liters?|litres?|quarts?|qts?|pints?|pts?)\b/;
const UNIT_NAMES: [RegExp, string][] = [[/^o/, "oz"], [/^g/, "gal"], [/^m/, "mL"], [/^l/, "L"], [/^q/, "quart"], [/^p/, "pint"]];

/** Something in here can be looked for by itself: "whole milk" can, "50 cases" can't. */
const isThing = (part: string) => part.includes(RIVAL) || read(part).names.length + read(part).cats.length > 0 || read(part).forms.some((f) => POUR.includes(f)) || [DAIRY, ELSEWHERE, ALCOHOL, ...CLOSE_WORDS.map(([test]) => test)].some((test) => test.test(part));

/** "Quench 1.5 L and coke zero syrup" is two things, and so is "whole milk coke cans". */
const LISTED = /\s+(?:,|and|or|plus)\s+/;
function split(query: string): string[] {
  const runs: string[][] = [[]];
  let good = false;
  for (const word of query.split(" ")) {
    const run = runs.at(-1) ?? [];
    const finds = (words: string[]) => match(read(words.join(" ")), true).items.length > 0;
    if (good && run.at(-1) !== "sparkling" && isHead(word) && !finds([...run, word]) && finds([word])) {
      runs.push([word]);
      continue;
    }
    run.push(word);
    good = run.some(isHead) && (finds(run) || good);
    if (runs.length > 1 && finds(run)) good = true;
  }
  return runs.map((run) => run.join(" "));
}

/** Each part's rows. Parts share what's said once: "vanilla and chocolate ice cream", "fanta orange and strawberry", "coke and sprite cans". */
function eachPart(parts: string[], brand: Brand | undefined): Answer[] {
  const last = read(parts.at(-1) ?? "");
  const lead = read(parts[0] ?? "").names.filter((w) => !VARIANT.has(w) && w !== "mocha" && w !== "latte");
  return parts.map((part, i) => {
    const a = read(part);
    if (!part.includes(RIVAL) && a.unknown.length === 0) {
      const flavor = a.names.length > 0 && a.cats.length === 0 && a.names.every((w) => VARIANT.has(w));
      const tries: Asked[] = [];
      if (flavor && i < parts.length - 1) tries.push({ ...a, cats: last.cats, forms: last.forms });
      if (flavor && i > 0) tries.push({ ...a, names: [...lead, ...a.names] });
      if (a.forms.length === 0 && i < parts.length - 1 && !a.cats.includes("gas") && !a.cats.includes("equipment")) tries.push({ ...a, forms: last.forms });
      for (const shared of tries) {
        const hits = match(shared, true);
        if (hits.items.length > 0) return hits;
      }
    }
    return one(part, true, brand);
  });
}

/** What nothing here prints in those words, so no item is ever the answer: "sugar free" isn't what "Zero Sugar" says. */
const SUGAR_HEALTH = /\bketo\b|\blow[ -]?(?:carb|cal|sugar)|\bless sugar\b|\badded\b/i;
const SUGAR = /\bsugar[ -]?free\b|\bsugarless\b|\b(?:no|without|less|low|zero)(?: any| added)+ sugar\b|\b(?:no|without|less|low)[ -]sugar\b|\bdiabet\w*|\bketo\b|\blow[ -]?(?:carb|cal)\w*/i;
const DIET_WORD = /^(?:allerg\w*|celiac|coeliac|halal|haram|kosher|vegan|vegetarian|gluten|gf|lactose|dairy|free|intoleran\w*|meatless|plant|based|contain|contains|sugar|sugarless|diabetics?|diabetes|keto|low|less|carb|cal|calorie|safe)$/;
/** Their words say it's for someone's health, so no row is offered at all. */
const ALLERGY = /\b(?:allerg\w*|anaphyla\w*|epi ?pen|intoleran\w*|sensitiv\w*|celiac|coeliac|react(?:s|ion|ions)?|diabet\w*|hives|rash\w*)\b/i;
/** No name or pack here says how many calories, whatever else it says. */
const CALORIES = /\b(?:no|zero|0|low|lower|lowest|without|less|fewer|fewest)[ -]?(?:cal(?:orie)?s?)\b|\bcalorie[- ]?free\b/i;
/** "No sugar" can be answered by name: some of these say Zero. "Low sugar", "no added sugar" and "for a diabetic" can't. */
const NO_SUGAR = /\bsugar[ -]?free\b|\bsugarless\b|\b(?:no|without|zero)(?: any)? sugar\b(?! added)|\bsin azucar\b/i;
export const ZERO_SAY = "These say Zero or Zero Sugar in the name.";
/** What a name is of, when it's a whole range: "Indulgence, nut free" names no tub. */
const RANGE_NAME = /^(?:foremost|indulgence|freal|flavor)$/;
const NO_DAIRY = /^(?:dairy|milk|lactose|cream|casein|whey|cheese|butter|vegan)$/;
/** Items whose name, picture or description goes against the need, or might: a peanut butter shake for a nut allergy, any milk drink without dairy. */
function against(p: Product, foods: string[], shows: Set<string> | undefined): boolean {
  if (foods.some((food) => NO_DAIRY.test(food)) && (["milk", "ice-cream", "coffee", "dairy"].includes(p.group) || p.id === "core-power")) return true;
  if (foods.some((food) => /nut|almond|pecan|cashew|pistachio/.test(food)) && shows?.has("nut")) return true;
  if (foods.some((food) => /^(?:gluten|gf|wheat|flour|celiac)$/.test(food)) && shows?.has("wheat")) return true;
  return foods.some((food) => shows?.has(food));
}
/** What says Zero in its own name, for "Coke, no sugar". Diet Coke doesn't, so it isn't here. */
const saysZero = (query: string) => saying("zero", query);
function saying(word: "zero" | "caffeinefree", query: string): Product[] {
  const parts = query.split(LISTED);
  const said = parts.filter((part) => !nothing(read(part)));
  const rows = (said.length > 0 ? said : parts).flatMap((part) => {
    const a = read(part);
    const names = a.names.filter((w) => !RANGE_NAME.test(w) && w !== "sugar");
    return rank(LIST.filter((e) => (word === "zero" ? /\bzero\b/i.test(e.p.name) : e.words.has(word)) && names.every((w) => e.words.has(w)) && a.cats.every((c) => c === "drink" || inCat(e, c)) && a.forms.every((f) => formFit(e, f) !== "no") && a.sizes.every((s) => sizeFit(e, s) !== "no")), a).map((e) => e.p);
  });
  return [...new Set(rows)];
}

const REGULAR = /\b(?:regular|normal|original|ordinary|sugary|(?:full|real|regular)[- ]sugar|non[- ]?diet)(?: fountain| canned| bottled)? (?:sodas?|soft ?drinks?|pop|colas?|drinks?|syrups?)\b|\b(?:sodas?|soft ?drinks?|pop),? (?:with (?:real |full |the |regular )?sugar|(?:the )?regular|non[- ]?diet)\b/i;
const FLAVORS = /\b(?:rocky road|cookies? (?:and|n|&) cream|mint choc(?:olate)? chip|(?:pb|peanut butter) cups?|strawberry banana|birthday cake(?: batter)?|chocolate|vanilla|strawberry|banana|mint|oreo|snickers|mango|acai|mocha|cappuccino|espresso|orange|grape|pineapple|classic)\b/gi;
/** "Skip the chocolate ice cream, we want vanilla and strawberry" is still about ice cream. */
function sameKind(typed: string): string {
  const kinds = new Set([...typed.matchAll(/\b(?:ice ?creams?|(?:iced )?coffees?|(?:milk ?)?shakes?|smoothies?|fantas?|blends?)\b/gi)].map((m) => m[0].toLowerCase()));
  const [kind] = kinds;
  if (!kind || kinds.size > 1) return typed;
  const clauses = typed.split(/([,.;:\n]+|\s[-–—]+\s|\bbut\b|\s(?=(?:we|i)(?:[’']d)? (?:want|need|like)\b))/i);
  const wordsOf = (clause: string) => leaveOut(plain(clause.replace(/\b(?:instead of|rather than)\b/gi, "no"))).split(" ");
  const no = (clause: string) => wordsOf(clause).some((w) => NOT.test(w));
  // The kind goes with what they left out: "no oreo shakes". In "shakes except mint, mango" the mango may be left out too.
  const said = (clause: string) => {
    const words = wordsOf(clause);
    const at = words.findIndex((w) => NOT.test(w));
    return at >= 0 && words.slice(at).join(" ").includes(plain(kind));
  };
  if (!clauses.some(said)) return typed;
  // Rocky Road is no Fanta.
  const made = (flavor: string) => {
    const a = read(phrases(plain(`${flavor} ${kind}`)));
    return LIST.some((e) => a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c)));
  };
  return clauses.map((clause) => {
    if (no(clause)) return clause;
    const a = read(phrases(plain(clause.replace(FLAVORS, " "))));
    return a.names.length + a.cats.length + a.forms.length > 0 ? clause : clause.replace(FLAVORS, (flavor) => (made(flavor) ? `${flavor} ${kind}` : flavor));
  }).join("");
}
/** "Coke and diet", "2 coke 2 diet" and "one coke, one diet" are Coca-Cola Classic and Diet Coke. */
function cokeAndDiet(typed: string): string {
  if (!/\b(?:coke|coca[ -]?cola|cok|koke)\b/i.test(typed.replace(/\bdiet (?:coke|coca[ -]?cola)\b/gi, " "))) return typed;
  const pack = "(?:cases?|cs|box(?:es)?|cans?|bottles?|bibs?|packs?|syrups?|tubs?)";
  const both = typed.replace(new RegExp(`(^|[,;&+\\n(]\\s*|\\b(?:and|or|plus|n|with|w/)\\s+|[a-z)]\\s+(?=\\(?\\d+|one|two|three))((?:(?:\\(?\\d+\\)?|an?|one|two|three|four|five|six|some|the)\\s*(?:x\\s*)?)?(?:${pack}\\s+(?:of\\s+)?)?)diet(?=\\s*(?:$|[,;.!?&+\\n)]|(?:and|or|plus|please|pls|for|by|to|only|${pack}|\\d+(?:\\.\\d+)? ?(?:gal|oz)?)\\b))`, "gi"), (all, before: string, amount: string, at: number) => (/\b(?:no|not|without|except|minus|skip)\b(?:[^.;\n(]|\.(?=\d))*$/i.test(typed.slice(0, at)) ? all : `${/[a-z)]\s+$/i.test(before) && !/\b(?:and|or|plus|n|with)\s+$/i.test(before) ? `${before.trimEnd()}, ` : before}${amount}diet coke`));
  return both === typed ? typed : both.replace(/(?<!\b(?:diet|cherry|classic|regular|zero|free|no|not|or) )\b(?:coke|coca[ -]?cola|cok|koke)\b(?! (?:zero|classic|regular|0|diet|products?)\b)/i, "classic coke");
}
/** "Coke and Sprite, cans only" and "both regular only": said once, for everything before it. Something with its own container keeps it. */
const KIND_SAID = "cans?|bottles?|syrups?|fountain|bibs?|bag[- ]in[- ]box|cartons?|diet|zero(?: sugar)?|regular|original|normal|non[- ]?diet|full[- ]sugar";
const SHARED = new RegExp(`^(.*?[a-z0-9)])[\\s,;:.]*(?:[-–—]\\s*)?(?:(?:but|and) )?(?:(?:(?:both|all|each|either)(?: of them)? )(?:in )?(?:the )?(${KIND_SAID})(?: ones?| versions?)?(?: only)?|(?:in )?(?:the )?(${KIND_SAID})(?: ones?| versions?)? only|(?:only|just|strictly) (?:in )?(?:the )?(${KIND_SAID})(?: ones?| versions?)?|(?<=,\\s*)(?:in )?(cans|bottles|syrups?|bibs))(?:,? (?:please|pls|thanks|thank you))*[\\s.!]*$`, "is");
function shared(typed: string): { text: string; only: string[] } {
  const same = { text: typed, only: [] };
  const said = SHARED.exec(typed);
  const kind = (said?.[2] ?? said?.[3] ?? said?.[4] ?? said?.[5] ?? "").toLowerCase();
  if (!said || !kind || (said[5] && (SAYS_NO.test(typed) || /\b(?:other than|any(?:thing)?|every(?:thing)?|all)\b/i.test(typed)))) return same;
  const parts = (said[1] ?? "").split(/(\s*[,;\n&+]\s*(?:(?:and|or) )?|\s+(?:and|or|plus)\s+)/i);
  let used = false;
  const only: string[] = [];
  const flavor = /diet|zero|regular|original|normal|sugar/.test(kind);
  const next = parts.map((part, i) => {
    if (i % 2 === 1 || /\b(?:no|not|without|except)\b/i.test(part)) return part;
    const a = read(correct(phrases(plain(part))));
    if (a.names.length + a.cats.length === 0) return part;
    if (flavor) {
      if (/\b(?:diet|zero)\b/i.test(part)) return part;
      used = true;
      return part.replace(new RegExp(`\\b(${ZEROS}|sodas?|soft ?drinks?)\\b`, "i"), /diet|zero/.test(kind) && !/non/.test(kind) ? (/diet/.test(kind) ? "diet $1" : "$1 zero") : "regular $1");
    }
    if (a.forms.length > 0) {
      used = true;
      only.push(...a.forms);
      return part;
    }
    const form = read(phrases(plain(kind))).forms[0] ?? "";
    only.push(form);
    // Milk doesn't come in cans, so that part stays as it is.
    if (!LIST.some((e) => a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c)) && formFit(e, form) !== "no")) return part;
    used = true;
    return `${part} ${kind}`;
  });
  return used ? { text: next.join(""), only } : same;
}
const ZEROS = "coke|coca[ -]?cola|cherry coke|sprite|powerade|vitamin ?water|body ?armou?r";
/** "Zero coke" and "coke zro" are Coke Zero. "Zero Coke, just Sprite" leaves the Coke out. */
const zeroFirst = (typed: string) =>
  typed.replace(/\b0(?= sugar\b)/gi, "zero").replace(/\b(?:zro|zeo|zer0|zeero|zerro|zeroo)\b/gi, "zero").replace(new RegExp(`^((?:.*\\b(?:of|need|want|have|some|get|cases?|bibs?|boxes|\\d+) )?)zero (${ZEROS})\\b(?!.*(?:,|\\b(?:but|just|only|instead|left)\\b))`, "i"), "$1$2 zero");

/** The two companies' legal names. The "Coca-Cola" and the "Guam" in them are neither a drink nor a place to deliver to. */
const COMPANY = /\b(?:coca[ -]?cola beverage(?: co(?:mpany|rp)?\b\.?)?|foremost foods?\b)(?:,? inc\b\.?)?(?: ?\((?:guam|micronesia)\)| (?:guam|micronesia)(?= ?(?:[,.;]|$)))?(?:,? inc\b\.?)?/gi;
const withoutCompany = (typed: string) => {
  const rest = typed.replace(COMPANY, " us ");
  return rest !== typed && !nothing(read(correct(phrases(plain(rest))))) ? rest : typed;
};
const PACKED = "cans?|bottles?|cartons?|jugs?|tubs?|cups?|syrups?|fountain(?: syrups?)?|bibs?|bag[- ]in[- ]box";
const CONTAINER_NOT = new RegExp(`\\b(${PACKED})(?:,)? (?:and |but )?not (?:in |the |in the )?(${PACKED})\\b(?! (?:of|or|and|nor)\\b)`, "gi");
const SAYS_NO = /\b(?:no|not|nor|neither|never|without|except|besides|minus|skip|hold|avoid|instead|rather|remove|cancel|stop|only|but|free|dont|wont|cant|doesnt)\b|n[’']t\b/i;
const LAST_WORDS = /(?<=[a-z0-9)%”"’'?.])(?<!\b(?:do|is|are|it|open|deliver|delivery|order|ordering|sent|send|ship|come|buy|buying|for|until|by|before|from|as of|here))(?:,? (?:for now|(?:for|in|on|with) (?:the|my|our) order|(?:for |on )?this (?:week|time(?: around)?|order|round|one time)|(?:for )?today|(?:for )?right now))+[\s.!]*$/i;
const THIS_TIME = /(?<=[a-z0-9)%”"’'])(?<!\b(?:not|do|is|are|it|open|deliver|delivery|order|ordering|sent|send|ship|come|buy|buying|for|until|by|before|from|as of|here))(?:,? (?:for now|(?:for|in|on|with) (?:the|my|our) order|this week|(?:for |on )?this (?:time(?: around)?|order|round|one time)|(?:for )?today|(?:for )?right now))+(?=\s*(?:[,.;:!?)\n]|(?:please|pls|plz|thanks|thank you|ty)\b|$))()/gi;
const LONE_CONTAINER = new RegExp(`^\\s*(no (?:${PACKED}))(?: please| pls| today| this time)?[,;.:] *(?:(?:just|only|we need|i need|need|send) )?([^\\n]{2,140})$`, "i");
const NOT_CONTAINER = new RegExp(`(?<=^|[,;.] ?)not (?:in |the )?(${PACKED})(?:,? (?:but |just |only )?| )(${PACKED})\\b`, "gi");
/** Names of two or three words, looked at as one: "paradise sunn", "krystal creamery". The words by themselves are too short, or real words. */
const PAIRED = ["minute maid", "crystal creamery", "paradise sun", "gold peak", "mello yello", "topo chico", "core power", "super coffee", "rocky road", "banana susana", "root beer", "fruit punch", "ginger ale", "mountain blast", "birthday cake", "cherry coke", "diet coke", "vitamin water", "smart water", "body armor", "coca cola", "chocolate chill", "vanilla bliss", "fuze tea", "ice cream", "acai berry", "cookies n cream", "mint chocolate chip"].map((name) => ({ name, run: name.replaceAll(" ", ""), parts: name.split(" ") }));
const slippedWord = (w: string) => w.length > 1 && !KNOWN.has(w) && !KNOWN.has(single(w)) && !EVERYDAY.has(w) && !FILLER.has(w) && !UNITS.test(w);
function paired(typed: string): string {
  // Each word with what stands around it: "sunn," is "sunn" and a comma.
  const words = [...typed.matchAll(/([^a-z]*)([a-z’']*)([^a-z]*)/gi)].filter((m) => m[0]);
  const bare = words.map((m) => (m[2] ?? "").toLowerCase().replace(/[’']/g, ""));
  const out = words.map((m) => m[0]);
  for (let i = 0; i < words.length; i += 1) {
    for (const size of [3, 2, 1]) {
      const run = bare.slice(i, i + size);
      const typedRun = run.join("");
      if (run.length < size || !run.some(slippedWord) || typedRun.length < 6 || words.slice(i, i + size - 1).some((m) => /[^\s’'-]/.test(m[3] ?? "")) || words.slice(i + 1, i + size).some((m) => /[^\s’'-]/.test(m[1] ?? ""))) continue;
      const hit = PAIRED.find((p) => (size === 1 ? typedRun !== p.run : p.parts.length === size) && (run[0]?.[0] === p.run[0] || run.at(-1)?.[0] === p.parts.at(-1)?.[0]) && slips(typedRun, p.run) <= (p.run.length > 9 ? 2 : 1) && (size === 1 || run.every((w, at) => slips(w, p.parts[at] ?? "") <= 2)));
      if (!hit) continue;
      out[i] = `${words[i]?.[1] ?? ""}${hit.name}${words[i + size - 1]?.[3] ?? ""}`;
      for (let at = i + 1; at < i + size; at += 1) out[at] = "";
      i += size - 1;
      break;
    }
  }
  return out.join("");
}
const A_UNIT = "(?:fl\\.? ?oz|oz|ounces?|gals?|gallons?|ml|mls|millilit(?:er|re)s?|l|lit(?:er|re)s?)";
const A_SIZE = `(?:\\d+(?:\\.\\d+)? ?-?${A_UNIT}|(?:gallon packs?|gallons?|quarts?))`;
const TWO_SIZES = new RegExp(`(?<![\\d.])\\b(\\d+(?:\\.\\d+)?(?= ?(?:,|and|&|\\+|or|/|plus))|${A_SIZE})((?:\\s*(?:,|and|&|\\+|or|/|plus)\\s*(?:the |some |\\d+ (?:cases?|cs|boxes|bibs?|pallets?)(?: of)? )?${A_SIZE})+)\\b`, "gi");
/** "8 12 and 16 oz" and "350 600 mL" are sizes with a space between them, when each is bigger than the last. "12 20 oz" may be twelve of them. */
const spaced = (typed: string) => typed
  .replace(new RegExp(`(?<![\\d./] ?)\\b(\\d+(?:\\.\\d+)?) (\\d+(?:\\.\\d+)?),? (and|or|&) (\\d+(?:\\.\\d+)?)(?= ?-?(${A_UNIT})\\b)`, "gi"), (all, a: string, b: string, join: string, c: string, unit: string) => (Number(a) < Number(b) && Number(b) < Number(c) ? `${a} ${unit}, ${b} ${unit} ${join} ${c}` : all))
  .replace(/(?<![\d./] ?)\b(\d{3}) (\d{3})(?= ?(?:ml|mls|millilit(?:er|re)s?)\b)/gi, "$1 ml, $2")
  // A pack count in brackets at the end is about the whole order, as it is without them.
  .replace(/ *\(\s*((?:no|not|without) \d+[ -]?packs?)\s*\)(?=[\s.!?]*$)/i, ", $1");
/** "Quench 600 ml and 350 ml" is two sizes of Quench, so each size gets the name. */
function eachSize(typed: string): string {
  return typed.replace(TWO_SIZES, (all, first: string, more: string, at: number) => {
    // "24/12 oz" is 24 of them.
    if (/^(?:4|6|8|12|15|18|20|24|30|32|35|36|48)\/\d+(?:\.\d+)? ?-?[a-z. ]+$/i.test(all)) return all;
    const before = typed.slice(0, at);
    const after = typed.slice(at + all.length);
    const clause = before.split(/[,.;:!?\n]|\b(?:and|plus)\b/i).at(-1) ?? "";
    if (/\b(?:no|not|without|except|skip|minus|nor|or|case of|pack of|\d+ ?x|hold|n[’']t want)\b/i.test(clause)) return all;
    const names = (text: string) => {
      const a = read(correct(phrases(plain(text))));
      return a.unknown.length === 0 && a.names.length + a.cats.length > 0;
    };
    const words = clause.trim().split(/\s+/).filter(Boolean);
    let from = words.length;
    while (from > 0 && /^[a-z’'%0-9]+$/i.test(words[from - 1] ?? "") && !ASKING.has((words[from - 1] ?? "").toLowerCase()) && !FILLER.has((words[from - 1] ?? "").toLowerCase()) && names(words.slice(from - 1).join(" "))) from -= 1;
    const own = words.slice(from).join(" ");
    const sizes = [/[a-z]/i.test(first) ? first : `${first}${/[a-z. ]+$/i.exec(more)?.[0] ?? ""}`, ...more.split(/\s*(?:,|\band\b|&|\+|\bor\b|\/|\bplus\b)\s*/i).map((part) => part.replace(/^(?:the|some|\d+ (?:cases?|cs|boxes|bibs?|pallets?)(?: of)?) /i, "")).filter(Boolean)];
    if (own) {
      const kind = /^ (cans?|bottles?|syrups?|bibs?|cartons?|jugs?|bags?)\b/i.exec(after)?.[1];
      if (!kind && names(after.split(/[,.;:!?\n]|\b(?:and|plus)\b/i)[0] ?? "")) return all;
      return sizes.map((size, i) => (i === 0 ? size : `${own} ${size}`)).join(kind ? ` ${kind}, ` : ", ");
    }
    const said = /^ (?:of )?((?:[a-z’'%]+ ?){1,4})/i.exec(after)?.[1]?.trim().split(" ") ?? [];
    let to = 0;
    while (to < said.length && names(said.slice(0, to + 1).join(" "))) to += 1;
    const name = said.slice(0, to).join(" ");
    return name ? sizes.map((size, i) => (i === sizes.length - 1 ? size : `${size} ${name}`)).join(", ") : all;
  });
}
/** How often they order is never an item: "15 cases a week", "every Friday", "2x per month". */
const CADENCE = /(?:,? *\b(?:(?:maybe|about|around|roughly|like) )?(?:once|twice|\d+ ?(?:x|times)))? *\b(?:a|per|each|every)(?: (?:other|single|second|couple(?: of)?|few|two|2|three|3))? (?:weeks?|months?|days?|years?|quarters?|weekends?|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b|\b(?:bi-?weekly|fortnightly)\b/gi;
/** "Skip the fountain, just cans and bottles" says one thing twice. */
const ONLY_PACKED = /^\s*(?:no|not|skip|forget|leave out|don[’']?t (?:want|need)|without) (?:the |any )?(?:fountain(?: (?:syrups?|drinks?|stuff))?|syrups?|bibs?)[,;.]* *(?:(?:just|only|but|we (?:want|need)|i (?:want|need)|send|give us) )*(?:the )?((?:cans?|bottles?)(?: ?(?:,|and|or|&|\+) ?(?:cans?|bottles?))?)(?: only)?[\s.!]*$/i;
const PIECES = new Set([...NAMES, ...CAT_WORDS, ...VARIANT, ...FORM_WORDS.split(" "), "coca", "cola", "coke", "ice", "zero", "sugar", "fat", "low", "whole", "tea"]);
/** "cokezero", "dietcoke" and "vanillaicecream" are the words of one item, run together. */
const apiece = (word: string): string => {
  const w = word.toLowerCase();
  if (KNOWN.has(w) || EVERYDAY.has(w) || KNOWN.has(single(w)) || spell(w) !== w && BRANDS.includes(spell(w))) return word;
  const cut = (rest: string, depth: number): string[] | undefined => {
    if (PIECES.has(rest) || PIECES.has(single(rest))) return [rest];
    for (let i = rest.length - 3; depth > 0 && i > 2; i -= 1) {
      const more = PIECES.has(rest.slice(0, i)) ? cut(rest.slice(i), depth - 1) : undefined;
      if (more) return [rest.slice(0, i), ...more];
    }
    return undefined;
  };
  const words = cut(w, 3)?.join(" ");
  if (!words || words === w) return word;
  const a = read(phrases(words));
  return a.unknown.length === 0 && a.names.length > 0 && match(a, true).items.length > 0 ? words : word;
};
/** Two letters the wrong way round in a word of ours: "fountian", "imlk", "ezro". Never a word that's real as it stands. */
const UNSWAP = new Map([...new Set([...RAW, ...PIECES, ..."packaged drinks drink equipment display displays classic free caffeine still southern cans bottles syrups dispensers style and".split(" ")])].filter((w) => w.length > 3 || w === "low" || w === "fat" || w === "cup").flatMap((w) => [...w.slice(1)].flatMap((c, i): [string, string][] => {
  const typed = `${w.slice(0, i)}${c}${w[i] ?? ""}${w.slice(i + 2)}`;
  return typed === w || KNOWN.has(typed) || KNOWN.has(single(typed)) || EVERYDAY.has(typed) || /^(?:sprit|expires|grater|latter|bowl|untied|trail|casual|sued|cats|form|slat|diary|calm|perp|cusp|act|claps|plea|owl|aft|amid|feral|gota|minuet|lief)$/.test(typed) ? [] : [[typed, w]];
})));

const REFUSES = "no|not|without|except|skip|minus|leave out|hold the|(?:don[’']?t|do not) (?:want|need|send|like)";
/** Something of ours, with no word in it that says no or that we can't read. */
const cleanly = (text: string) => {
  const a = read(correct(phrases(plain(text))));
  return a.unknown.length === 0 && a.names.length + a.cats.length > 0 && !/\b(?:no|not|nor|neither|either|also|never|without|except|besides|minus|skip|hold|avoid|rather|remove|cancel|stop|free|sugar|dont|wont|cant|same|too|as well)\b|n[’']t\b/i.test(text) ? a : undefined;
};
const having = (a: Asked, by: "words" | "shows" = "words") => LIST.filter((e) => a.names.every((w) => e[by].has(w)) && a.cats.every((c) => inCat(e, c)) && a.forms.every((f) => formFit(e, f) !== "no") && a.sizes.every((s) => ownSize(e, s)));
/** "Ice cream, no chocolate. Strawberry please.": the no ends with its sentence. "Milk, no 1%, whole" leaves nothing else it could mean. */
const nextWish = (typed: string) => {
  const [, kind = "", no = "", list = "", mark = "", wish = ""] = new RegExp(`^([^,.;:!?\\n]+?),? *(?:but )?\\b(${REFUSES}) ([^.;:!?\\n]*?)(?<!\\b(?:oz|lbs?|cs|ct|no|st|dr|fl|gal|qt|pt|pk|ex|excl?|approx))([.;!?\\n]|,(?! *(?:or|nor|and)\\b)) *(?:(?:but|just|only) )?([^,.;:!?\\n]+?)(?:,? (?:please|pls|plz|thanks|thank you))*[\\s.!]*$`, "i").exec(typed) ?? [];
  if (!kind || !wish || /^\s*[-–:]/.test(list) || /^(?:or|nor|and|also)\b/i.test(wish) || /,/.test(list) && mark === ",") return typed;
  const [head, out, want] = [cleanly(kind), read(correct(phrases(plain(list.replace(/,? (?:or|nor|and) /gi, " "))))), cleanly(wish)];
  if (!head || !want || out.unknown.length > 0) return typed;
  const pieces = list.split(/\s*(?:,|\b(?:or|nor|and)\b)\s*/i).filter(Boolean).map((piece) => read(correct(phrases(plain(piece)))));
  const all = having(head);
  const gone = new Set(pieces.flatMap((piece) => all.filter((e) => having(piece, "shows").includes(e))));
  const wished = wish.split(/\s*(?:,|\band\b|&|\+)\s*/i).filter(Boolean);
  const rows = wished.map((piece) => {
    const a = cleanly(piece);
    return a ? having(a).filter((e) => all.includes(e) && !gone.has(e)) : [];
  });
  if (gone.size === 0 || rows.some((row) => row.length === 0)) return typed;
  const rest = all.filter((e) => !gone.has(e) && !rows.flat().includes(e));
  if (mark === "," && rest.length > 0) return typed;
  // The kind goes with the flavor: "strawberry ice cream".
  const own = want.cats.length === 0 && want.names.every((w) => VARIANT.has(w) || FLAVOR.test(w) || SHAKE.test(w) || /^(?:whole|lowfat)$/.test(w));
  return `${wished.map((piece) => (own ? `${piece} ${kind.trim()}` : piece)).join(", ")}, ${no} ${list.trim()}`;
};
/** "Coke 5 / Sprite 0 / Fanta 2": between items with an amount, a slash is a comma. "24/12 oz" is a pack. */
const slashed = (typed: string) => {
  for (const mark of [/ +\/ +/, / *\/ */]) {
    const parts = typed.split(mark);
    if (parts.length > 1 && parts.every((part) => {
      const a = read(correct(phrases(plain(part))));
      return /\d/.test(part) && a.names.length + a.cats.length > 0;
    })) return parts.join(", ");
  }
  return typed;
};
/** "No diet or sugar free" refuses both. The "sugar free" is never a wish there, so it's said the way the names say it. */
const sugarToo = (typed: string) => typed.replace(/\b(?:no|not|nor|without|except|skip|minus|avoid|hold the|leave out|(?:don[’']?t|do not) (?:want|need|send|like))\b(?:[^.;:!?\n]|\.(?=\d))*/gi, (said) => {
  const clause = said.replace(/\b(?:zero|0) sugar\b/gi, "zero");
  if (!/\bsugar[ -]?(?:free|less)\b/i.test(clause) || /\b(?:just|only|but|instead|send|need|want(?!.*\bsugar[ -]?free\b)|please send)\b.*\bsugar[ -]?(?:free|less)\b/i.test(clause.replace(/^(?:don[’']?t|do not) (?:want|need|send|like)/i, ""))) return clause;
  // "No Fanta, sugar free Coke": what comes after a comma with a name of its own is a wish.
  return clause.replace(/(,\s*|\s+)((?:(?:n?or|and|&|\/)\s+)?)(?:(?:the|any) )?sugar[ -]?(?:free|less)\b(?: (?:ones?|kinds?|stuff|versions?|drinks?|sodas?))?(?=\s*(?:,|\b(?:n?or|and|please|pls|plz|thanks|thank|tnx|thx|ty|hi|for|on|in|this|today|now|at|either|with)\b|&|\/|$))/gi, (all, gap: string, join: string) => (gap.includes(",") && !join && !/\b(?:or|nor)\b/i.test(clause) ? all : `${gap}${join}diet or zero`));
});
/** "Do not substitute Coke with Pepsi" wants the Coke. "Don't sub Coke Zero for Coke" wants the Coke too: what's subbed in comes first there. */
const unswapped = (typed: string) => typed
  .replace(/\b(?:please |pls )?(?:do not|don[’']?t|dont|never|not to|no) (substitut\w*|sub(?:bing)?|swap(?:ping)?|switch(?:ing)?|replac\w*|exchang\w*) (?:out )?(?:(?:the|my|our|any) )?([a-z0-9][^,.;!?\n]*?) (with|for|by|to) (?:(?:the|my|our|any) )?([^,.;!?\n]+?)(?=\s*(?:[,.;!?\n]|(?:please|pls|thanks|thank you)\b|$))/gi, (all, how: string, one: string, join: string, two: string) => {
    // "Do not substitute rice with Sprite": rice isn't ours, and the Sprite is still a no.
    if (!cleanly(one)) return cleanly(two) ? `no ${two}` : all;
    // "Don't replace Coke with Pepsi": Pepsi isn't on the list anyway.
    const other = read(correct(phrases(plain(two))));
    if (other.names.includes(RIVAL) || other.names.length + other.cats.length === 0) return one;
    return /^sub/i.test(how) && join.toLowerCase() === "for" ? `${two}, no ${one}` : `${one}, no ${two}`;
  })
  .replace(/\b(?:(?:do not|don[’']?t|dont|never|no) (?:substitut\w*|subs?|swaps?|replac\w*|alternativ\w*)|no (?:other )?(?:options?|brands?)) (?:such as|like|with|for|using|including|eg) (?=[a-z])/gi, "no ");
/** "Quench and Dasani, both 20 oz": the size or the container goes with each of them. */
const eachOf = (typed: string) => {
  const [, lead = "", kind = "", rest = ""] = /^(.+?)[\s,;:–-]+(?:both|all|everything|each)(?: of (?:them|it|those))?(?: (?:in|as))?(?: (?:the|a))? ((?:\d[\d.]* ?(?:fl ?)?(?:oz|ounces?|ml|l|lit(?:er|re)s?|gal(?:lon)?s?)|cans?|bottles?|gallons?|quarts?|syrups?|bibs?)(?: (?:cans?|bottles?|bibs?|packs?|size))?)((?:,? (?:please|pls|plz|thanks|thank you))*)[\s.!]*$/is.exec(typed) ?? [];
  if (!lead || SAYS_NO.test(typed)) return typed;
  const parts = lead.split(/\s*(?:,|\band\b|&|\+)\s*/i).filter(Boolean);
  return parts.length > 1 && parts.every((part) => cleanly(part)) ? parts.map((part) => `${part} ${kind}`).join(", ") + rest : typed;
};
/** "Need Coke Zero. Sprite and Coke can wait", "Sprite, Fanta are not wanted": a no after two names is about both. "Sprite, Fanta not needed" may want the Sprite, so that one stays as typed. */
const noAfter = (typed: string) => {
  const [, lead = "", names = "", out = ""] = /^((?:[^\n]*[.;!?\n]\s*)?)([^.;!?\n]+?),? (?:(?:are|r|were) (?:(?:both|all) )?(?:not (?:wanted|needed)|no longer (?:wanted|needed)|off the list|a no[- ]go|a no|a pass|(out))|can (?:both |all )?wait)[\s.!]*$/i.exec(typed) ?? [];
  const parts = names.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
  if (parts.length < 2 || (out && !lead) || /\b(?:need|want|send|get|order|just|only|give|add|bring|please|pls|we|i|no|not)\b/i.test(names) || !parts.every((part) => cleanly(part))) return typed;
  return `${lead}no ${parts.join(" or ")}`;
};
/** Plain "Coke" beside a Diet Coke they'd like is the classic one, and a Diet Coke has its name, so it isn't said again. */
const leftOut = (want: string, parts: string[]) => {
  const out = /\b(?:diet coke|coke (?:zero|light|lite))\b/i.test(want) && !/\bcoke\b/i.test(want.replace(/\bdiet coke\b|\bcoke (?:zero|light|lite)\b/gi, "")) ? parts.filter((part) => !/^(?:coke|coca[ -]?cola)s?(?: classic)?$/i.test(part)) : parts;
  // "No milk, just ice cream" is read as a swap, not as a question about dairy.
  if (out.length === 1 && /^milk$/i.test(out[0] ?? "") && /\bice ?cream|\btubs?\b/i.test(want)) return `no milk just ${want}`;
  return out.length > 0 ? `${want}, no ${out.join(" or ")}` : want;
};
/** One in place of the other: "Diet Coke instead of Coke" is the Diet Coke, and "Sprite instead of Sprite Zero" leaves the Zero out. */
const instead = (want: string, other: string) => (` ${plain(want)} `.includes(` ${plain(other)} `) ? want : leftOut(want, [other]));
const HOW_MANY = /^(?:(?:the|my|our|some|any|all|those|these|an?|one|two|three|four|five|six|ten|few|couple|\d+|cases?|cs|bx|boxes|box|of|x) )+/i;
const traded = (typed: string) => {
  const text = typed.replace(/^\s*(?:(?:hi|hello|hey|please|pls|can|could|would|will|you|u|we|i|need|want|like|to|let[’']?s|lets|would|wanna|gonna|are|am|going|[iw]e?[’'](?:d|m|re|ll))[, ]+)*/i, "").replace(/(?:,? (?:please|pls|plz|thanks|thank you|today|(?:this|next) (?:time|week|month|order|delivery)|on (?:my|our|the) (?:next )?(?:order|delivery)))*[\s.!?]*$/i, "");
  const tests: [RegExp, number, number][] = [
    [/^(?:swap|switch|exchange|trade|chang)(?:e|ing|ping)? (?:out )?(?!from\b|to\b)([^,.;!?\n]+?) (?:out )?(?:for|with|to) ([^.;!?\n]+)$/i, 1, 2],
    [/^(?:swap(?:ping)?|switch(?:ing)?|chang(?:e|ing)|mov(?:e|ing)|go(?:ing)?) from ([^,.;!?\n]+?) to ([^.;!?\n]+)$/i, 1, 2],
    [/^(?:switch(?:ing)?|chang(?:e|ing)|mov(?:e|ing)) to ([^,.;!?\n]+?) from ([^.;!?\n]+)$/i, 2, 1],
    [/^replac(?:e|ing) ([^,.;!?\n]+?) (?:with|by|for) ([^.;!?\n]+)$/i, 1, 2],
    [/^(?:send |give |get |bring |order |do )?(?:us |me )?([^.;!?\n]+?),? (?:instead of|in place of|rather than) ([^,.;!?\n]+)$/i, 2, 1],
    [/^(?:instead of|in place of|rather than) ([^,.;!?\n]+?)(?:, ?| (?=(?:send|give|get|bring|order|do) ))(?:(?:send|give|get|bring|order|do) (?:us |me )?)?([^.;!?\n]+)$/i, 1, 2],
  ];
  for (const [test, from, to] of tests) {
    const said = test.exec(text);
    if (!said) continue;
    const out = (said[from] ?? "").replace(HOW_MANY, "");
    const want = (said[to] ?? "").replace(/^(?:(?:the|some|our|just) )+/i, "");
    const wants = want.split(/\s*(?:,|&|\+|\band\b)\s*/i).filter(Boolean);
    if (ALLERGY.test(typed) || wants.length === 0 || !wants.every((part) => cleanly(part))) return typed;
    if (cleanly(out)) return instead(want, out);
    // "Swap the Pepsi for Coke": there's no Pepsi here to leave out.
    return turnedDown(out, true) === "out" ? want : typed;
  }
  return typed;
};
/** "5 cs Barq's 5 cs Coke 0 Sprite": a 0 among the other amounts is a no to what follows it. "Coke 0" alone is Coke Zero. */
const zeroOf = (typed: string) => {
  if (!/^\s*\d/.test(typed) || !/\b[1-9]\d* ?(?:x |cs |cases? |bx |box(?:es)? )?(?:of )?[a-z]/i.test(typed)) return typed;
  const outs: string[] = [];
  const rest = typed.replace(/(^|[\s,;&+]|\band\b)\s*\b0 (?:x |cs |cases? |bx |box(?:es)? |bibs? )?(?:of )?([a-z][^\d,;.\n&+]*?)(?=\s*(?:$|[\d,;.\n&+]|\band\b|\b(?:please|pls|thanks)\b))/gi, (all, _lead: string, item: string) => {
    if (!cleanly(item.trim()) || /^sugar\b/i.test(item)) return all;
    outs.push(item.trim());
    return " ";
  }).replace(/\s+/g, " ").replace(/^[\s,;&+]+|(?:[\s,;&+]|\band)+$/gi, "").replace(/,(?: ?,)+/g, ",").replace(/([a-z]) (?=[1-9]\d* )/gi, "$1, ");
  return outs.length > 0 && /[a-z]/i.test(rest) ? leftOut(rest, outs) : typed;
};
/** Buyers call Powerade by its color: Mountain Blast is the blue one, Fruit Punch the red one. No other name here is known by a color. */
const byColor = (typed: string) => {
  const named = read(correct(phrases(plain(typed)))).names.filter((w) => !FLAVOR.test(w) && !WEAK.test(w) && !VARIANT.has(w) && !/^(?:sugar|zero|fruit|punch)$/.test(w));
  if (named.some((w) => w !== "powerade")) return typed.replace(/\b(blue|red) (powerades?)\b/gi, (_, color: string, name: string) => `${name} ${/blue/i.test(color) ? "mountain blast" : "fruit punch"}`).replace(/\b(powerades?),? (blue|red)\b(?! (?:bull|dye|bell|raspberry|razz))/gi, (_, name: string, color: string) => `${name} ${/blue/i.test(color) ? "mountain blast" : "fruit punch"}`);
  return typed.replace(/\b(?:the )?(blue|red)(?: (?:ones?|kinds?|flavou?rs?|colou?r))?\b(?! (?:bull|dye|food|bell|raspberry|razz|40|label|cap))/gi, (_, color: string) => (/blue/i.test(color) ? "mountain blast" : "fruit punch"));
};
/** What they'd like, then what they've had enough of. As typed when either half isn't plainly ours. */
const wishAfter = (typed: string, names: string, rest: string) => {
  const parts = names.replace(/^(?:(?:sorry|actually|hi|hello|ok|the|both|any|more|your|that)[, ]+)+/i, "").split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
  const want = rest.replace(/[\s,.!]*\b(?:please|pls|plz|thanks|thank you|instead)\b/gi, "").replace(/,? \b(?:is|are|[’']s|would be|will be|works?|sounds?) ?(?:fine|ok(?:ay)?|good|great|perfect)?(?: (?:tho|though|for us|with us))?(?=[\s.!?]*$)/i, "").replace(/^(?:(?:just|only|so|but|and|please|can you|could you|we|i|we[’']d|i[’']d|we[’']ll|i[’']ll|us|like|need|want|send|give|get|bring|add|order|do|take|have|me|the|some) )+/i, "").replace(/[\s.!?]+$/, "").trim();
  const wants = want.split(/\s*(?:,|&|\+|\band\b)\s*/i).filter(Boolean);
  const ours = parts.filter((part) => cleanly(part));
  if (ALLERGY.test(typed) || parts.length === 0 || wants.length === 0 || /\b(?:no|not)\b/i.test(names) || !wants.every((part) => cleanly(part))) return typed;
  // "2% milk isn't what I want": there's no 2% here, so only the wish counts.
  if (ours.length < parts.length) return ours.length === 0 && parts.every((part) => /^\d+%|\b(?:skim|goat|almond|oat|soy)\b/i.test(part)) ? want : typed;
  // "Loaded with Coke, need Cherry Coke": the one they'd like has the other's name in it.
  return leftOut(want, parts.filter((part) => !wants.some((wish) => plain(wish) !== plain(part) && ` ${plain(wish)} `.includes(` ${plain(part)} `))));
};
/** "Coke is the one I don't want. Sprite please", "Coke & Sprite didn't sell, Dasani please": what they'd like first, then the no. */
/** "We have plenty of Coke, Sprite and Fanta" goes on with the list. After a comma, a wish says so. */
const goesOn = (typed: string, rest: string) => /,\s*$/.test(typed.slice(0, typed.length - rest.length)) && !/^(?:(?:so|but|and) )?(?:just|only|need|want|send|give|get|bring|add|order|take|other|please|pls|we|i|can|could|do)\b|\b(?:please|pls|instead|only|now)[\s.!]*$/i.test(rest);
const HAD_START = /^\s*(?:(?:sorry|actually|hi|hey|hello|ok|so|yeah|no),? +)*(?:(?:we|i)(?:[’']?re|[’']?m| are| am)?\s+)?(?:(?:still|really|already|just|kind of|kinda|all) )*(?:not (?:(?:really|exactly|much of|a big|big|a huge) )*(?:a )?fans? of|no thanks (?:on|to|for)|(?:all )?(?:good|set|covered) (?:on|for|with)|(?:fully |well )?(?:loaded|stocked|overstocked)(?: up)? (?:with|on)|(?:got |been |was |were )?burned (?:on|by|with)|(?:had|have|got) (?:enough|plenty|too much|too many)(?: of)?|(?:sick|tired|out of love|fed up)(?: (?:of|with|for))|over|done with|(?:taking |need )?a break from) +(.+)$/i;
const HAD_ENOUGH = /^\s*(?:(?:sorry|actually|hi|hey|hello|ok|so|yeah|no),? +)*(?:(?:we|i)(?:[’']?re|[’']?m| are| am)?\s+)?(?:(?:still|really|already|just|kind of|kinda|all) )*(?:not (?:(?:really|exactly|much of|a big|big|a huge) )*(?:a )?fans? of|no thanks (?:on|to|for)|(?:all )?(?:good|set|covered) (?:on|for|with)|(?:fully |well )?(?:loaded|stocked|overstocked)(?: up)? (?:with|on)|(?:got |been |was |were )?burned (?:on|by|with)|(?:had|have|got) (?:enough|plenty|too much|too many)(?: of)?|(?:sick|tired|out of love|fed up)(?: (?:of|with|for))|over|done with|(?:taking |need )?a break from) +([^.;!?\n,]+?)(?: (?:last (?:time|week|month|year|order)|before|already|right now|now|here|already|for now))?(?:[.,;!]+ *(?:(?:so|but|and) )?| +(?:so|but) | +(?=(?:just|only|need|want|send|give|get|bring|add|we|i|can|could|please|pls) +(?!(?:please|pls|thanks|thank|now)\b)[a-z\d]))([^\n]+)$/i;
const noFirst = (typed: string) => {
  // "Good on Fanta Sprite only", with nothing between the two.
  const run = HAD_ENOUGH.test(typed) ? null : HAD_START.exec(typed);
  if (run && !/[,.;!?](?=.*[a-z])/i.test(run[1] ?? "")) {
    const words = (run[1] ?? "").replace(/[\s.!]*$/, "").replace(/ (?:only|instead|please|pls)$/i, "").split(" ");
    const known = (part: string) => { const a = cleanly(part); return a !== undefined && having(a).length > 0 && !/^(?:zero|sugar)\b|\b(?:diet|cherry)$|\b(?:and|n?or|n|but|so|already|both|too|all|also|now)\b|[&+/]/i.test(part); };
    const at = words.findIndex((_, i) => i > 0 && known(words.slice(0, i).join(" ")) && known(words.slice(i).join(" ")));
    if (at > 0) return instead(words.slice(at).join(" "), words.slice(0, at).join(" "));
  }
  // "Just the Sprite, we're good on Coke": the same, the other way round.
  const [, first = "", after = ""] = /^([^.;!?\n]+?)[,.;]? (?:and |but |cause |because |since |as )?((?:we|i)(?:[’']?re|[’']?m| are| am) .+)$/i.exec(typed) ?? [];
  const [, enough = ""] = HAD_START.exec(after) ?? [];
  if (first && enough && !/[,;]/.test(enough) && cleanly(enough.replace(/[\s.!]+$/, ""))) return wishAfter(typed, enough.replace(/[\s.!]+$/, ""), first);
  const [, had = "", then = ""] = HAD_ENOUGH.exec(typed) ?? [];
  const [, names = "", rest = ""] = /^([^.;!?\n]+?),? (?:(?:is|are|was|were) (?:the (?:ones?|kinds?)|something|what|not what) (?:that )?(?:i|we) (?:(?:do not|don[’']?t|did not|didn[’']?t) )?(?:want|need|like|ordered|asked for)|(?:that )?(?:i|we) (?:do not|don[’']?t|no longer) (?:need|want)(?: anymore| any more)?|(?:is|are)(?: not|n[’']?t) what (?:i|we) (?:want|need|ordered|asked for)|(?:(?:is|are) )?(?:off the list|a no[- ]go|a pass|not wanted|no longer (?:wanted|needed)|not selling)|(?:did not|didn[’']?t|does not|doesn[’']?t|do not|don[’']?t) sell(?: well| here)?)[,.;!]+ *([^\n]+)$/i.exec(typed) ?? [];
  if (had && then) return goesOn(typed, then) ? typed : wishAfter(typed, had, then);
  if (!names || !rest || (/\b(?:is|are|was|were) (?:the|something|what) /i.test(typed) && !/\b(?:not|no)\b|n[’']?t\b/i.test(typed.slice(0, typed.length - rest.length)))) return typed;
  return wishAfter(typed, names, rest);
};
/** "Coke + Sprite - Fanta" and "Coke (skip), Sprite": the one after the minus, or in front of the skip, is out. */
const crossed = (typed: string) => {
  const [, kept = "", minus = ""] = /^([^\n–—-]+ ?\+ ?[^\n–—-]+?) +[–—-] ?((?:\d+% ?)?[^\d\s][^\n+–—-]*?)[\s.!]*$/.exec(typed) ?? [];
  if (kept && cleanly(minus) && kept.split("+").every((part) => cleanly(part))) return `${kept.split("+").map((part) => part.trim()).join(", ")}, no ${minus}`;
  const parts = typed.split(/\s*[,\n]\s*/).filter(Boolean);
  const skip = parts.map((part) => /^(.+?) *\((?:please )?(?:skip|cancel|remove|leave out|not (?:this|that)(?: one)?|no)(?: (?:it|this|that))?(?: please)?\)[\s.]*$/i.exec(part)?.[1]);
  if (parts.length < 2 || !skip.some(Boolean) || skip.every(Boolean) || !parts.every((part, i) => cleanly(skip[i] ?? part))) return typed;
  return `${parts.filter((_, i) => !skip[i]).join(", ")}, no ${skip.filter(Boolean).join(" or ")}`;
};
/** "Sprite and Coke Zero, scratch the Coke Zero", "Sprite and Fanta, just the second one": what's struck off a short list. */
const struck = (typed: string) => {
  const pieces = (text: string) => text.split(/\s*(?:,|\/|&|\+|\b(?:or|and)\b)\s*/i).map((part) => part.trim()).filter(Boolean);
  const [, both = "", which = ""] = /^([^.;!?\n]+?),? (?:just|only) (?:the )?(first|former|1st|second|2nd|latter|last)(?: (?:one|item))?[\s.!]*$/i.exec(typed) ?? [];
  const two = pieces(both);
  if (two.length === 2 && two.every((part) => cleanly(part))) {
    const [want = "", other = ""] = /^(?:f|1)/i.test(which) ? two : [two[1], two[0]];
    // "Sprite Zero and Sprite, just the first one": a no on Sprite would take the Zero with it.
    return want.toLowerCase().includes(other.toLowerCase()) ? want : leftOut(want, [other]);
  }
  // "Fresca or Diet Coke but not Coke": the Coke they don't want is the regular one.
  const [, some = ""] = /^([^.;!?\n]+?),? (?:but )?(?:not|no) (?:the )?(?:coke|coca[ -]?cola)[\s.!]*$/i.exec(typed) ?? [];
  if (/\bdiet coke\b|\bcoke zero\b/i.test(some) && !/\b(?:coke|coca[ -]?cola|not?)\b/i.test(some.replace(/\bdiet coke\b|\bcoke zero\b/gi, "")) && pieces(some).every((part) => cleanly(part))) return some;
  const [, list = "", out = ""] = /^([^.;!?\n]+?)[,.;]* (?:(?:but|actually|and|wait|oh) )*(?:no|scratch|drop|cancel|remove|minus|take off|leave out|forget|skip|nix|lose) (?:the |that )?([^,.;!?\n]+?)[\s.!]*$/i.exec(typed) ?? [];
  const [all, one] = [pieces(list), out.toLowerCase()];
  const kept = all.filter((part) => part.toLowerCase() !== one);
  return out && kept.length > 0 && kept.length < all.length && all.every((part) => cleanly(part)) ? leftOut(kept.join(", "), [out]) : typed;
};
/** "No diet" leaves out all the zero sugar ones too. "No Diet Coke" is only that one, and "Coke Zero, no diet" wants the Zero. */
const noDiets = (typed: string) => {
  const DIET = /\b(no|not|without|except|minus|skip|nothing) ((?:any |the )?)diets?(?: (?:sodas?|drinks?|ones?|stuff|kinds?|versions?|cans?))?\b(?! *(?:coke|cola|pepsi|dr\b|sprite|7))/gi;
  const rest = typed.replace(DIET, " ");
  return rest === typed || /\b(?:zero|diet|light|lite|sugar)\b/i.test(rest) ? typed : typed.replace(DIET, "$1 $2diet or zero");
};
/** "No Sprite left, send 4 cases of Fanta": what they'd like is named after the count, and it isn't what ran out. */
const soldOut = (typed: string, out: string, want: string) => {
  const what = want.replace(/^\d+ (?:(?:more|another|x|cases?|cs|cans?|bottles?|bags?|box(?:es)?|packs?|trays?|lbs?|pcs|pieces|dozen|cartons?|tubs?|bibs?|of)\b[\s,.!]*)*/i, "");
  const more = !what || /^(?:again|asap|please|pls|thanks?|by|for|today|tomorrow|this|that|next|soon|now|on|it|them|those|and|before|to|gal(?:lons?)?)\b/i.test(what);
  return more || !cleanly(out) || what.toLowerCase().includes(out.toLowerCase()) ? typed : `send ${want}, no ${out}`;
};
/** "Coke yes Sprite no Fanta yes": each yes or no is about the item in front of it. */
const yesNo = (typed: string) => {
  const said = [...typed.matchAll(/([^,.;:\n]+?)[ :-]+(yes|no)\b[\s,.;]*/gi)];
  if (said.length < 2 || said.map(([all]) => all).join("") !== typed || !said.every(([, item = ""]) => cleanly(item))) return typed;
  const of = (word: string) => said.filter(([, , mark = ""]) => mark.toLowerCase() === word).map(([, item = ""]) => item.trim());
  return of("yes").length > 0 && of("no").length > 0 ? `${of("yes").join(", ")}, no ${of("no").join(" or ")}` : typed;
};
/** The last words of a no: "tnx", ", hi", "please thanks", "this week". They change nothing, so they go before anything is read. One "please" stays, since "no more Dasani, Quench please" needs it. */
const closing = (typed: string) => {
  if (!SAYS_NO.test(typed.replace(/\b(?:only|but)\b/gi, " "))) return typed;
  let text = typed;
  let asks = false;
  for (let i = 0; i < 3; i += 1) {
    const kind = text.replace(/(?:[\s,;.!–-]+(?:please|pls|plz|thanks|thank you|thx|tnx|tks|thnx|ty|hi|hello))+[\s.!]*$/i, (tail) => {
      asks ||= /\bpl/i.test(tail);
      return "";
    });
    const next = kind.replace(LAST_WORDS, "");
    if (next === text) break;
    text = next;
  }
  // "Coke Zero, cans? no" is a "no thanks", whatever comes after it.
  if (/[?!] *no[\s.!]*$/i.test(text)) return text.replace(/[\s.!]*$/, " thanks");
  return text === typed || !text.trim() ? typed : `${text}${asks && /\bno more\b|\bfans? of\b|\bno thanks (?:on|to)\b/i.test(text) ? " please" : ""}`;
};
/* ---------- The same thing, said another way ---------- */
const A_MEASURE = "(?:gals?|gallons?|oz|ounces?|pints?|quarts?|qts?|l|lit(?:er|re)s?)\\b";
const NEW_HERE = new RegExp(`^(?:${FIRST_NAMES})$`, "i");
/** "1/2 gallon" and "½ gallon" are half a gallon, "c02" is CO2, and what a search opens with is no item: "looking for the", "its Mika from Lotte,". */
const A_CONTAINER = "bags?(?![- ]in)|cans?|bottles?|jugs?|tubs?|cartons?|boxes|bags?[- ]in[- ]box";
/** A no the kit knows in more words: "or any other Fanta", "out of space for Sprite", "my other guy brings the Sprite", "(x Sprite)". */
const carriedOn = (typed: string) => (/\bn?or any|\b(?:space|room) for\b|\b(?:my|our) other \w+ |\(x [a-z]/i.test(typed) ? spellNo(typed.toLowerCase()) : typed);
/** "No caffeinated Coke" is "Coke, no caffeine", "no bags" is the bag-in-box, and "Quench, no 600 mL Quench or 350 mL Quench" says Quench once. */
const plainNo = (typed: string) => typed
  .replace(/^\s*(?:(?:do you (?:have|carry|sell)|is there|are there|got) )?any ([a-z][^,.;:!?\n]{1,40}?),? (?:that|which) (?:are not|is not|aren[’']?t|isn[’']?t) caffeinated[\s?.!]*$/i, "$1 no caffeine")
  .replace(/,? (?:that|which) (?:are not|is not|aren[’']?t|isn[’']?t) caffeinated\b|(?<=[a-z]),? (?:not|non)[- ]caffeinated\b/gi, " no caffeine")
  .replace(/^(\s*(?:(?:hi|hello|please|pls)[, ]+)*)(?:no|non)[- ]caffeinated ([a-z][^,.;:!?\n]{1,40}?)(?=,? (?:please|pls|thanks)\b|[\s.!?]*$)/i, "$1$2 no caffeine")
  .replace(/^(\s*(?:(?:hi|hello|please|pls)[, ]+)*)(?:no|non)[- ](?:carbonated|sparkling|fizzy) ((?:drinking )?waters?|drinks?)(?=,? (?:please|pls|thanks)\b|[\s.!?]*$)/i, "$1$2, not carbonated")
  .replace(/\b(no|without|not)( in)?( an?| any| the)? bags?\b(?![- ]in\b)/gi, "$1$2 bag in box")
  .replace(/\b(?:one|1) (?:and|&) (?:a half|1\/2|½)[ -]?(?=(?:l|lit(?:er|re)s?|gal|gallons?|oz|ounces?)\b)/gi, "1.5 ")
  .replace(/\b([a-z][a-z’'-]*(?: (?:cream|coffee))?)\b(.*?\b(?:no|not|without|except)\b) ([^,.;:!?\n]{1,30}?) \1( (?:or|and)) ([^,.;:!?\n]{1,30}?) \1(?=\s*(?:[,.;!?\n]|$))/gi, "$1$2 $3$4 $5");
const sameWords = (typed: string) => plainNo(carriedOn(typed))
  // "Need sum Coke n Sprite 4 da weekend", "you have no Sprite?" and "Coke please, don't be late": they want them.
  .replace(/\b(need|want|get|send|gimme) sum (?=[a-z\d])/gi, "$1 some ").replace(/ 4 (?:da|the|dis|this) (?=weekend\b|party\b|fiesta\b)/gi, " for the ")
  .replace(/^(\s*(?:(?:hi|hello|hey|so)[, ]+)*)(?:you|u|y[’']?all)(?: guys)? (?:have|got|carry|sell) no (?=[^,.;!?\n]{2,50}\?)/i, "$1do you have ")
  .replace(/[\s,.;–—-]+(?:and |but )?(?:please |pls )?(?:don[’']?t|do not) be late\b/gi, "")
  .replace(/(?:,? (?:fresh|cold))?[\s,;–—-]+never frozen\b/gi, "")
  // "Sprite, no beer": what we don't list anyway changes nothing.
  .replace(/^.*\b(?:chicken|fries|lettuce|beers?|burgers?|hot ?dogs?|straws|napkins?)\b.*$/is, (all) => {
    const [, want = ""] = /^(.*[a-z\d%)]),? +(?:and |but )?(?:no|skip(?: the)?|hold the) (?:chicken|fries|lettuce|beers?|burgers?|hot ?dogs?|straws|napkins?)[\s.!]*$/is.exec(all.replace(SIGN_OFF, "")) ?? [];
    return !want || HEALTH.test(all) || SAYS_NO.test(want) || /\bbeer\b/i.test(want) ? all : want;
  })
  .replace(/\b(?:biggest|largest) (?:(?:bottles?|jugs?|sizes?|containers?)(?: of)? )?(?=(?:drinking |purified )?water\b|quench\b)|(?<=\b(?:biggest|largest) (?:water|quench)) (?:bottles?|jugs?|sizes?)\b/gi, "")
  // Only the syrups come in 2.5 gal, so "2 1/2 gallon milk" is two half gallons.
  .replace(/(?<![\d./])(\d+) (?:½|1\/2)[ -]?(?=gal[a-z]*\b(?=.*\bmilk\b))|(?<=\bmilk\b.*)(?<![\d./])(\d+) (?:½|1\/2)[ -]?(?=gal)/gi, (_all, a?: string, b?: string) => `${a ?? b} half `)
  // None of these is a no to an item: "not a huge order", "no subs", "don't want to run out of Coke".
  .replace(/\b(?:it[’']?s |its |this is )?(?:not|isn[’']?t) (?:a |an )?(?:very |that |super |really )?(?:huge|big|large|major) (?:order|one|deal)\b[\s,.;:–—-]*(?:but |just |only )*/gi, "")
  .replace(/[\s,.;(–—-]*\b(?:no|without|do not|don[’']?t|dont|please don[’']?t) (?:any )?(?:subs?|substitut(?:es?|ions?|ing))\b(?: (?:please|pls))?\)?(?=\s*(?:[,.;!?\n]|$)|( (?:for|to|at|on|today|tomorrow|this|next) [^,.;!?\n]*))/gi, (all, tail?: string) => (tail && tail.trim().split(/ (?:for|with) |^(?:for|to|at|on) /i).some((part) => { const said = part.trim().replace(/^(?:the|my|our|a|an) /i, "").split(" "); return [1, 2, 3].some((n) => cleanly(said.slice(0, n).join(" "))); }) ? all : " "))
  // "Coke diet coke sprite" is three of them.
  .replace(/(?<!\b(?:cherry|diet|free|vanilla) )\bcoke (?=(?:diet coke|coke zero|cherry coke|caffeine free)\b)/gi, "coke, ")
  .replace(/^(\s*(?:(?:hi|hello|hey|please|pls)[\s,.!]+)*)(?:(?:we|i) )?(?:do not|don[’']?t|dont|can[’']?t|cannot|cant|can not) (?:want to |wanna |afford to )?(?:run|be) out of (?=[a-z\d])/i, "$1need ")
  .replace(/^(\s*(?:(?:hi|hello|hey|please|pls)[\s,.!]+)*)(?:we|i) (?:do not|don[’']?t|dont) have (?!(?:any |much |enough )?(?:[a-z]+ )?(?:room|space|money|budget|time|cash)\b)(?:any |much |enough )?([^,.;:!?\n]{2,50}?) left\b(?! (?:to|in the walk))/i, "$1need $2")
  // "Water, do not show Dasani" says what they don't want.
  .replace(/(?<!\b(?:you|u|site|page|website|it|that|they|we|i|list|why|if|does|did) )(?:(?:please|pls|just|but|and) )*\b(?:do not|don[’']?t|dont) (?:show|list|give|bring up|display)(?: (?:me|us))?(?: (?:the|any|your))? (?!(?:everything|all|it|that|this|them|more|anything|prices?|me|us|up)\b)(?=[a-z\d])/gi, "no ")
  .replace(/^(\s*(?:please |pls )?|.*[,.;] *(?:please |pls |but |and )?)hide (?:(?:the|any|all) )*(?=[a-z])/gi, "$1no ")
  .replace(new RegExp(`(?<![\\d./])([1-9]) ?(?:½|1/2)[ -]?(?=${A_MEASURE})`, "gi"), "$1.5 ")
  .replace(new RegExp(`(?<![\\d./])(?:½|1/2)[ -]?(?=${A_MEASURE})|\\bhalf-(?=${A_MEASURE})`, "gi"), "half ")
  .replace(new RegExp(`(?<![\\d./])(?:¼|1/4)[ -]?(?=${A_MEASURE})|\\b(?:a )?quarter (?:of a )?(?=gal)`, "gi"), "0.25 ")
  .replace(new RegExp(`(?<![\\d./])(?:¾|3/4)[ -]?(?=${A_MEASURE})`, "gi"), "0.75 ")
  .replace(/(?<!\b(?:for|by|over|not) )\bthis weekend\b/gi, "for the weekend")
  .replace(/(?<=[a-z)] )w\/? (?=[a-z])/gi, "with ").replace(/\bwith (?:(?:premium|a|the) )*(?:chocolate|choc) swirl\b/gi, "with chocolate swirls")
  .replace(/\b(yes|no),? (?:please|pls)(?=\s*[,;.]|$)/gi, "$1")
  .replace(/\b(?:there[’']?s |theres )?no need for (?:the |any |more )?(?=[a-z\d])(?!now\b|that\b|it\b|this\b|a (?:quote|call|reply)\b)/gi, "no ")
  .replace(/\b(instead of|switch from|in place of) (?:(?:my|our|the|your) )?(?:usual|normal) (?=[a-z\d])/gi, "$1 ")
  .replace(/^(.*\bmilk\b[^\n]*?\b(?:no|not|without|skip|except)) (?:the |any )?(?:little|small|tiny|mini)(?: (?:ones?|cartons?|size|sizes|boxes))\b/i, "$1 250 mL")
  .replace(/[,.;]+ *(?:the |a |an |home )?(?:delivery|invoice|receipt|quote|straws?|cups?|ice) (?:is |are )?not (?:needed|required|necessary|wanted)(?=\s*(?:[,.;!?]|$|(?:please|pls|thanks|tnx|thx|today|this|for now|in the|on this)\b))/gi, "")
  // "Milk that keeps on a boat" is why they want it.
  .replace(/ (?:that|which)(?: (?:will|can))? (?:keeps?|lasts?|stays? good|(?:won[’']?t|doesn[’']?t|don[’']?t) (?:spoil|go bad))(?: (?!and\b|no\b|not\b|but\b)[a-z]+){0,5}(?=\s*(?:[,.;!?]|$))/gi, "")
  .replace(/\bc0 ?2\b/gi, "co2")
  .replace(/\bagua\b(?! fresca)/gi, "water")
  .replace(/\b(12|16|20|24|32)(?:0z|z)\b/gi, "$1 oz").replace(/\b20 z\b/gi, "20 oz")
  .replace(/^.*\b(?:teas?|gold ?peak|fuze)\b.*$/is, (all) => all.replace(/,? *\b(?:(?:but|that|which|and|just|thats|it) )*(?:(?:that|it)[’']?s |is |are )?(?<!\b(?:do|does|did|if|why) )not (?:too |so |very |that |the )?sweet(?:ened)?(?: (?:ones?|kinds?|teas?))?\b/gi, " unsweetened"))
  .replace(/^(\s*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day))[\s,.!]+)*)(?:its?[’']?s?|this is|i[’']?m|i am|my name is) ([\p{L}’'.-]+)(?: \p{Lu}[\p{L}’'.-]*)? (?:from|at|with|of|over at|here at) (?:the )?([^,.;:\n!?\d]{2,40}?)(?:\s*[,.;:!\n]+\s*|\s+(?=\d|(?:i|we|need|can|could|please|pls|looking)\b))(?=\S)/iu, (all, hello: string, name: string, where: string) => {
    if (!/^\p{Lu}/u.test(name) && !NEW_HERE.test(name) || /^(?:done|good|out|set|fed)$/i.test(name)) return all;
    const { places } = takePlaces(phrases(plain(where)));
    return places.length > 0 ? `${hello}${places.map((p) => p.name).join(" and ")}: ` : hello;
  })
  .replace(/\blotte\b(?: (?:hotel|duty free))?/gi, "hotel")
  .replace(/^(\s*(?:(?:hi|hello|hey|hafa adai|please|good (?:morning|afternoon|evening|day))[\s,.!]+)*)(?:(?:i|we)(?:[’']?m|[’']?re| am| are)? )?(?:(?:still|also|just|currently|really|only) )*(?:looking|searching|hunting|asking) for (?:(?:the|some|any|an?|your|more) )*(?=\S)/i, "$1need ")
  // The party is why they're buying. The cake is a flavor.
  .replace(/\b(?:birthday|bday|b-day) (?:part(?:y|ies)|celebrations?|events?|dinner|bash|luncheon)\b/gi, "party")
  .replace(/\b(for (?:(?:my|our|the|a|an|his|her|their|kids?|son[’']?s|daughter[’']?s|\d+(?:st|nd|rd|th)|first|[a-z]+[’']s) )*)(?:birthday|bday|b-day)\b(?! ?(?:cake|batter|shake))/gi, "$1party")
  // "Soda water for cocktails" asks for no alcohol.
  .replace(/\b(?:for|to make|to mix)(?: (?:our|my|the|some|making|a|mixing|use in))* (?:cocktails?|mixed drinks|mocktails?)(?: (?:bar|hour|night|menu|party|parties|service))?\b/gi, " ")
  .replace(/\bcocktail (?=(?:party|hour|night|bar|menu|reception|event)\b)/gi, "")
  // "Coke cans this week" is Coke cans.
  .replace(/^.*$/s, (all) => (/\b(?:another|other|last|next|later|tomorrow|until|now|not)\b/i.test(all) ? all : all.replace(/[^\S\n]+/g, " ").replace(/(?<=\b(?:week|today|time)),? (?:thanks|thank you|tnx|thx|ty)[\s.!]*$/i, "").replace(LAST_WORDS, "")));

/** "Milk not today, 2 cs juice", "2 cs juice, milk is a no this week": a no on the milk, said the way we already read one. "Not today, tomorrow" is about the day. */
const NOT_NOW = /(^|[,;!?\n]\s*|\.\s+|\b(?:and|but) )((?:[^,;.!?\n]|\.(?=\d)){2,60}?)(?:(?: is| are|[’']?s)? not (?:today|tonight|this (?:time|week|month|order|round))|(?: is| are|[’']?s) a (?:hard |big )?no (?:for )?(?:today|tonight|this (?:time|week|month|order|round)))(?=\s*(?:[,;.!\n]|$))(?!\s*[,;.!\n]+\s*(?:but |maybe |just |rather )?(?:tomorrow|tmrw?|tmr|tonight|next|on|by|for|after|later|(?:mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:day)?)\b)/gi;
const notNow = (typed: string) => typed.replace(NOT_NOW, (all, before: string, what: string) => (what.replace(HOW_MANY, "").split(/\s*(?:&|\+|\/|\band\b|\bor\b)\s*/i).every((part) => cleanly(part)) ? `${before}${what} not needed` : all));

/** "Powerade or Dasani in 20oz": the size is for both. */
function inOneSize(said: string): Found | undefined {
  const [, lead = "", a = "", b = "", size = "", rest = ""] = /^(\s*(?:(?:need|want|get|send|the|some|any|do you have|you have|have|got|please|pls|we|i|can i get|can we get) )*)([^,.;:!?\n]{2,40}?) or ([^,.;:!?\n]{2,40}?),? (?:in )?(?:a |the )?(\d+(?:\.\d+)? ?(?:fl )?(?:oz|ounces?|ml|l|liters?|litres?|gal|gallons?)(?: (?:cans?|bottles?|cartons?|jugs?))?)((?: (?:please|pls|size|sizes))?[\s.!?]*)$/i.exec(said) ?? [];
  if (!size || /\d/.test(b) || /\d(?!%)/.test(a.replace(HOW_MANY, "")) || SAYS_NO.test(said) || !cleanly(a.replace(HOW_MANY, "")) || !cleanly(b.replace(HOW_MANY, ""))) return undefined;
  const f = searchProducts(`${lead}${a} ${size} or ${b} ${size}${rest}`);
  const none = [a, b].map((name) => /^We don’t list (.+) (in .+ Ask about that size\.)$/.exec(searchProducts(`${name.replace(HOW_MANY, "")} ${size}`).say ?? ""));
  return none.every(Boolean) ? { ...f, say: `We don’t list ${none[0]?.[1]} or ${none[1]?.[1]} ${none[0]?.[2]}` } : f;
}
/** "Tnx", "this week", "on this order": nothing in it is an item. */
const SIGN_OFF = /(?:[\s,]+(?:please|pls|plz|thanks|thank you|tnx|thx|ty|hi|hello|today|tomorrow|this (?:week|time|month|order)|(?:on|in|for) (?:this|the) (?:order|time|week)|for now))+[\s.!?]*$/i;
/** What they'd like, then what's out, once both halves are plainly ours. The one they want may be the one they had: "last week 2 cs Coke, this week 3 cs Coke". */
const told = (typed: string, out: string, wish: string) => {
  const want = wish.replace(SIGN_OFF, "");
  const bare = (text: string) => plain(text.replace(HOW_MANY, ""));
  const wants = want.split(/\s*(?:,|&|\+|\band\b)\s*/i).map((part) => bare(part.replace(/^(?:(?:just|only|need|want|send|we|i|us|me|please|pls) )+|[\s.!?]+$|,? (?:please|pls|thanks|thank you|tnx|thx|ty|hi|only|instead|now|today|this (?:week|time|month)|(?:on|in) (?:this|the) order|for now)[\s.!]*$/gi, "")));
  const outs = out.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).map((part) => part.replace(HOW_MANY, "").trim()).filter(Boolean);
  const left = outs.filter((part) => !wants.includes(bare(part)));
  if (outs.length === 0 || !outs.every((part) => cleanly(part))) return typed;
  return left.length > 0 ? wishAfter(typed, left.join(", "), want) : (wants.every((part) => cleanly(part)) ? want.replace(/^(?:just|only) /i, "") : typed);
};
/** Both of them: "besides Coke we also need Sprite", "Fanta if no Sprite". */
const bothOf = (typed: string, one: string, two: string) => {
  const parts = [one, two].map((part) => part.replace(/^(?:(?:please|pls|then|just|only|we|i|need|want|send|give|get|us|me|some|the|also|you|can|could) )+/i, "").replace(/(?:,? (?:please|pls|thanks|thank you|instead|too|as well|also|then|is (?:ok|fine|good)|works))*[\s.!?]*$/i, "").trim());
  return !ALLERGY.test(typed) && parts.every((part) => part && part.split(/\s*(?:,|&|\+|\band\b)\s*/i).every((piece) => cleanly(piece))) ? parts.join(", ") : typed;
};
const SAID_SO: [RegExp, (typed: string, one: string, two: string) => string][] = (() => {
  const hi = "^\\s*(?:(?:hi|hello|hey|ok|okay|so|please|pls|and|but|actually|sorry|yes|yeah)[, ]+)*";
  const list = "([^.;:!?\\n]{2,90}?)";
  const thing = "([^,.;:!?\\n]{2,50}?)";
  const rest = "([^\\n]{2,160}?)[\\s.!?]*$";
  const when = "(?:time|week|month|order|delivery|year|round|shipment|weekend)";
  const wish = "(?:(?:(?:we|i)(?:[’'](?:d|ll|m|re))? )?(?:(?:just|only|really|also) )*(?:need|want|like|take|do|get|order|send|have|give|bring|add)(?: us| me)? )";
  const buyers = "(?:(?:the|our|my|your|some|most) )?(?:customers?|guests?|people|folks|kids?|children|students?|staff|everyone|everybody|they|he|she|boss|wife|husband|clients?|regulars|patients|crew|team|family|members|locals|tourists)";
  const swap = (typed: string, out: string, want: string) => told(typed, out, want);
  const tests: [string, (typed: string, one: string, two: string) => string][] = [
    [`${hi}(?:cancel|drop|skip|remove|scratch|nix|forget|leave out|stop|take off) (?:the |my |our |any )?${list}[,.;!]* +(?:(?:and|but|just|only|please|pls) )*(?:keep|leave|continue|hold on to) (?:the |my |our )?${rest}`, (typed, out, want) => told(typed, out, want.replace(/ (?:coming|on|in|the same|as is|going|please|pls)$/i, ""))],
    [`${hi}${thing},? (?:(?:is|are|[’']s) )?(?:not|no longer) (?:needed|wanted|required|necessary)(?: any ?more| now| today| right now| this ${when})?\\s*[,.;!]+ *${rest}`, swap],
    [`${hi}last ${when},? (?:(?:we|i) )?(?:(?:had|got|ordered|took|bought|did|was) )?${list}[\\s,.;–—-]+(?:(?:so|but|and) )?(?:for )?(?:this (?:${when}|one)|now|today),? (?:(?:it )?(?:should be|needs to be|has to be|is|make it|we[’']?ll do) )?${wish}?${rest}`, swap],
    [`${hi}(?:(?:we|i) )?(?:(?:had|got|ordered|took|bought) )?${list} last ${when}[\\s,.;–—-]+(?:(?:so|but|and) )*(?:for )?(?:this ${when}|now|today),? ${wish}?${rest}`, swap],
    [`${hi}(?:(?:we|i) )?(?:(?:had|got|ordered|took|bought) )?${list} last ${when}[\\s,.;–—-]+(?:(?:so|but|and) )*${wish}?([^\\n]{2,160}?) (?:this ${when}|now|today)(?:,? (?:please|pls|thanks))?[\\s.!?]*$`, swap],
    // "5 cs Sprite. Quench 6L later": the 6 L is its size, so there's no amount on it.
    [`${hi}([^.;:!?\\n]*\\d+ ?(?:x|cs|cases?|box(?:es)?|packs?)\\b[^.;:!?\\n]*?)[\\s,.;–—-]+((?:the )?(?:1% ?(?:low[ -]?fat )?milk|(?:blend )?(?:mocha|espresso|cappuccino)(?: iced)?(?: coffees?)?)|(?=[a-z])[^,.;:!?\\n\\d]{2,30}\\d+(?:\\.\\d+)? ?(?:ml|l|liters?|oz|gal|gallons?)(?: [a-z]+)?),? (?:later(?: on)?|next (?:week|month|time|order))[\\s.!?]*$`, (typed, want, out) => told(typed, out, want)],
    [`${hi}(?:(?:we|i) )?(?:(?:just|only) )?(?:got|received|was sent|were sent|(?:you|u)(?: guys)? (?:sent|gave|delivered|brought)(?: (?:us|me))?) (?:the |some )?${list}[\\s,.;–—-]+(?:(?:but|and) )?(?:(?:we|i) )?(?:(?:really|actually) )?(?:wanted|ordered|needed|asked for|meant) (?:the )?${rest}`, swap],
    [`${hi}(?:a )?yes (?:to|on|for) (?:the )?${list}[\\s,.;–—-]+(?:(?:but|and) )?(?:a )?no (?:to|on|for) (?:the )?${rest}`, (typed, want, out) => told(typed, out, want)],
    [`${hi}(?:a )?no (?:to|on|for) (?:the )?${list}[\\s,.;–—-]+(?:(?:but|and) )?(?:a )?yes (?:to|on|for) (?:the )?${rest}`, swap],
    [`${hi}(?:it[’']?s )?(?:no (?:problem|worries|biggie|big deal)|(?:that[’']?s |it[’']?s )?(?:ok(?:ay)?|fine|all good)) if (?:(?:you|u|they)(?:[’']?re| are) |it[’']?s )?(?:all )?(?:out of|sold out of|out on) (?:the )?${thing}(?:\\s*[,.;–—-]+\\s*| (?=(?:so|then|just|send)\\b))${rest}`, swap],
    [`${hi}(?:do not|don[’']?t|never) (?:include|put|add|send|mix|bring|pack) (?:any |the )?${thing} (?:with|in|on|to) (?:my|our|the|this) ${rest}`, swap],
    [`${hi}${buyers}(?: (?:here|really|just|even))* (?:(?:do|does|did)(?:n[’']?t| not) (?:(?:really|even) )?(?:like|want|drink|buy|eat|love|enjoy|care for|touch|order|go for)|hates?|dislikes?|(?:is |are |[’']s |[’']re )?(?:tired|sick) of) ${thing}(?: here| any ?more| at all| much)*[,.;!]* +(?:(?:so|but|and|please|pls|can you|could you) )*(?=(?:just|only|send|need|want|bring|get|give|we|i|order|add)\\b)${rest}`, swap],
    [`${hi}(?:(?:we|i) )?(?:(?:do|does|did)(?:n[’']?t| not)|never) (?:(?:really|even) )?(?:sell|use|move|go through|need|get through) (?:much|many|a lot of|enough|any)(?: of)? (?:the |our )?${thing}(?: (?:here|any ?more|at all))*[,.;!]* +(?:so|instead)[, ]+(?:(?:please|pls|can you|could you|let[’']?s|just) )*(?:make (?:it|that)|switch to|change (?:it|that) to|do|try|send|give us|get us|bring|we[’']?ll take|we need|need) (?:us )?${rest}`, swap],
    [`${hi}(?:nobody|no ?one|no body|none of (?:the|our|my) [a-z]+)(?: (?:here|really|ever|even))* (?:buys?|drinks?|likes?|wants?|eats?|orders?|touch(?:es)?|asks? for) ${thing}(?: here| any ?more| at all)*[,.;!]* +(?:(?:so|but|and|please|pls|can you|could you) )*(?=(?:just|only|send|need|want|bring|get|give|we|i|order|add)\\b)${rest}`, swap],
    [`${hi}no[t]? (?:the |any )?${list}[,.;]+ *([^,.;:!?\\n]{2,60}?) instead[\\s.!?]*$`, swap],
    [`${hi}(?:the |your )?${thing} (?:is|are|[’']s) (?:(?:way|just|a bit|a little) )?(?:too|so) [a-z]+(?: for (?:us|me|them|the kids|our [a-z]+))?[,.;!]+ *(?:so |but )?([^\\n]{2,120}?) instead[\\s.!?]*$`, swap],
    [`${hi}(?:besides|aside from|other than|in addition to|on top of|along with|together with|apart from|as well as) (?:the )?${list},? (?:(?:we|i) )?(?=[^\\n]*\\b(?:also|too|as well)\\b)(?:[’']d )?(?:(?:also|still) )?(?:need|want|get|like|take|send|bring|order)(?: us| me)? ${rest}`, bothOf],
    [`${hi}${thing}(?: please)?,? if (?:(?:you|u|ya|y[’']?all) (?:guys )?(?:have|got|carry|sell)(?: (?:it|them|any|some|that|those))?|(?:(?:it|that)[’']?s |(?:they|those)[’']?re )?(?:in stock|available)|possible)[,.;]* +(?:(?:and|but) )?(?:if not|or else|otherwise|or|else)(?: then)?,? ${rest}`, bothOf],
    [`${hi}${thing},? (?:or )?if (?:(?:there[’']?s |theres |there is |(?:you|u) (?:have|got) |(?:you|u) )?no (?:more )?|(?:you|u)(?:[’']?re| are) (?:all )?out of |out of |(?:you|u) (?:don[’']?t|do not) (?:have|carry|sell) (?:any )?)${thing}(?: left)?[\\s.!?]*$`, (typed, two, one) => bothOf(typed, one, two)],
    [`${hi}if (?:(?:there[’']?s |theres |there is |(?:you|u) (?:have|got) |(?:you|u) )?no (?:more )?|(?:you|u)(?:[’']?re| are) (?:all )?out of |out of |(?:you|u) (?:don[’']?t|do not) (?:have|carry|sell) (?:any )?)${thing}(?: left)?(?:,|,? then| (?=(?:send|just|get|give|i|we)\\b)) *${rest}`, bothOf],
    [`${hi}(?:besides|aside from|other than|apart from|except(?: for)?) ${list},? (?:what|which|do|is)(?: [a-z]+)? (?:else )?(?:(?:products?|items?|things?|drinks?|else) )?(?:(?:do|can|would|could) )?(?:you|u|i|we|there)(?: (?:guys|have|carry|sell|got|get|order|supply|anything|else))*[\\s.!?]*$`, (typed, out) => except(typed, out)],
    [`${hi}what(?: else)? (?:do|can) (?:you|u|i|we) (?:guys )?(?:have|carry|sell|got|get|order|supply)(?: that[’']?s| that is)? (?:besides|aside from|other than|apart from|except(?: for)?|not) ${list}[\\s.!?]*$`, (typed, out) => except(typed, out)],
    [`${hi}(?:(?:i|we|need|want|get|give|send|me|us|do|you|have|got|like|can|some) )*(?:something|anything)(?: else)? (?:besides|aside from|other than|apart from|except(?: for)?|but(?: not)?|that[’']?s not|not) ${list}[\\s.!?]*$`, (typed, out) => except(typed, out)],
  ];
  return tests.map(([test, how]) => [new RegExp(test, "i"), how]);
})();
const except = (typed: string, out: string) => (out.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean).every((part) => cleanly(part)) ? `everything except ${out}` : typed);
/** "Other waters than Quench", "any other soda but Sprite": the rest of the kind. */
const otherThan = (typed: string) => typed.replace(/\b(?:(?:any|some|an?|the|what|which) )?(?:other|another|different) ((?:(?:kinds?|types?|brands?|flavou?rs?|sorts?|sizes?)(?: of)? )?)([^,.;:!?\n]{2,40}?),? (?:(?:do you have|you have|is there|are there) )?(?:than|besides|except(?: for)?|but(?: not)?|apart from|aside from|instead of|that (?:is|are) not|that[’']?s not|not|then) (?:the |your |any )?([^,.;:!?\n]+?)(?=,? (?:please|pls|thanks|for|this|today|tomorrow|to|if|and \d|with|do you|you have)\b|\s*(?:[,.;:!?\n]|$))/gi, (all, _of: string, kind: string, out: string) => {
  const a = cleanly(kind);
  const outs = out.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
  if (!a || a.forms.length > 0 && a.names.length + a.cats.length === 0 || !outs.every((part) => cleanly(part) ?? /^(?:foremost|coke|coca[ -]?cola)$/i.test(part))) return all;
  return `${kind}, no ${outs.join(" or ")}`;
});
/** A no ends at "plus", and at the end of its sentence: "milk, not low fat, plus vanilla ice cream and Coke Zero" is an order for all three. */
const AFTER_NO = /^(.*[a-z\d%)’'][^.;:!?\n]*?\b(?:no|not|without|minus|except|but no|nothing with|don[’']?t want|do not want) (?!only\b|just\b|sure\b|more than\b|problem\b)[^.;:!?\n]{2,60}?)(?:[\s,.;]+(?:and )?(?:plus|also)(?: (?:we|i)(?: (?:also|still))? (?:need|want|like|get|take))?|[.;]) +(?=[a-z\d])([^\n]+)$/is;
const noEnds = (typed: string) => {
  const [, before = "", after = ""] = AFTER_NO.exec(typed) ?? [];
  const wants = after.replace(/[\s.!?]+$/, "");
  const wished = before.split(/,? *\b(?:no|not|but|without|minus|except|nothing|don[’']?t|do)\b/i)[0] ?? "";
  if (!before || !cleanly(trim(wished.replace(HOW_MANY, ""))) || ALLERGY.test(typed) || SAYS_NO.test(wants)) return typed;
  return trim(wants).split(/\s*(?:,|&|\+|\b(?:and|plus)\b)\s*/i).filter(Boolean).every((part) => cleanly(part.replace(HOW_MANY, ""))) ? `${before}. need ${wants}` : typed;
};
/** "Anything but chocolate ice cream" is about ice cream. The rest of the list isn't what they asked for. */
const restOfKind = (typed: string) => typed.replace(/^\s*(?:(?:we|i|you|do|have|got|need|want|like|take|get|give|send|me|us|can|please|pls|i[’']?ll|we[’']?ll) )*(?:any|every)(?:thing|one)?(?: (?:else|you have|you(?:[’']ve)? got))? (?:but|except(?: for)?|besides|other than|apart from|minus) (?:the |your |a |any )?([^.;:!?\n]{2,60}?)(?=,? (?:please|pls|thanks|thank you|tnx|thx|ty|hi|hello|this|today|tomorrow|for|in the|on)\b|[\s.!?]*$)/i, (all, out: string) => {
  const kind = /\b(?:ice ?creams?|(?:milk)?shakes?|smoothies|sodas?|soft drinks?|teas?|coffees?|juices?|waters?|sports drinks?)$/i.exec(out)?.[0];
  const words = out.slice(0, out.length - (kind?.length ?? 0)).replace(/[\s,-]+$/, "").replace(/^flavou?red? /i, "");
  const parts = words.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
  return kind && parts.length > 0 && parts.every((part) => /^(?:diet|zero|sweet(?:ened)?|unsweet(?:ened)?|mint(?: chocolate)? chip)$/i.test(part) || part.split(" ").every((w) => FLAVOR.test(w))) ? `${kind}, no ${parts.join(" or ")}` : all;
});
/** What they want, then why the other one isn't: "Coke, we have plenty of diet", "gallon packs, the low fat didn't move". */
const TRAILS = [
  /^(.*[a-z\d%)]) *[,.;]+ +(?:but |and |as )?(?:(?:we|i) )?(?:(?:still|already) )?(?:have|got) (?:plenty|enough|lots|loads|tons|too (?:much|many)) (?:of )?(?:the )?([^,.;:!?\n]{2,40}?)(?: (?:left|here|already|still|right now|on hand|in stock))*[\s.!?]*$/i,
  /^(.*[a-z\d%)]) *[,.;]+ +(?:but |and |as )?(?:the |our )?([^,.;:!?\n]{2,40}?) (?:(?:did|does|do|is|was|are)(?:n[’']?t| not)|never) (?:(?:really|even) )?(?:move|sell|moving|selling|moves|sells)(?: (?:well|much|fast|here|at all|last (?:time|week|month)))*[\s.!?]*$/i,
  /^(.*[a-z\d%)]) *[,.;]+ +(?:but |and )?(?:the )?([^,.;:!?\n]{2,40}?) (?:is|are|[’']s) (?:fine|ok(?:ay)?|good) to (?:leave|skip|drop)(?: (?:off|out|it|this time))*[\s.!?]*$/i,
  /^(.*[a-z\d%)])(?: *[,.;]+| but) +(?:but |and )?(?:the )?([^,.;:!?\n]{2,40}?)(?: order)? (?:(?:you|we|u) can (?:leave (?:out|off)|skip|drop)|can (?:wait|be left out|be skipped)|(?:(?:is|are) )?not (?:included|needed|necessary|required))(?: (?:this time|for now|till later|until later))*[\s.!?]*$/i,
];
const trailingNo = (said: string) => {
  const typed = said.replace(SIGN_OFF, "");
  for (const test of TRAILS) {
    const [, want = "", out = ""] = test.exec(typed) ?? [];
    // "Coke, Sprite didn't sell" may be about both. A new sentence, "but" or "the" before it, or an amount on what they want, tells the two apart.
    const joint = typed.slice(want.length);
    if (test !== TRAILS[0] && !/^ *[.;]|^ *,? *(?:but|and|the|our)\b/i.test(joint) && !(/\d ?(?:x|cs|cases?|box(?:es)?|packs?)\b/i.test(want) && !want.includes(",")) && !/^ *,? *(?:(?!and\b|or\b|&)\S+ ){1,4}not (?:included|needed|necessary|required)\b/i.test(joint)) continue;
    if (want && !ALLERGY.test(typed) && !SAYS_NO.test(want) && out.split(/\s*(?:&|\/|\band\b|\bor\b)\s*/i).every((part) => cleanly(part) ?? /^(?:(?:diets?|low[ -]?fat|zeros?)(?: ones?)?|(?:red|blue|cherry)(?: ones?)?)$/i.test(part))) return `${want}, no ${out.replace(/ (?:and|&) /gi, " or ").replace(/ ones?$/i, "")}`;
  }
  return said;
};
/** "Swap Coke in for the Sprite", "substitute Sprite with Coke", "2 cs Sprite, scratch the Sprite, get Coke instead": what they'd like, and the one that goes. With an item before or after it. */
const SWAP_IN: [RegExp, number, number][] = (() => {
  const piece = "((?:[^,.;:!?\\n]|\\.(?=\\d)){2,50}?)";
  const end = "(?=\\s*(?:[,.;!?\\n]|$)|,? (?:please|pls|plz|thanks|thank you|instead|plus|and (?:\\d|also|we|i|send|add))\\b)";
  const swap = "(?:swap|sub|substitute|switch|trade)";
  const tests: [string, number, number][] = [
    [`\\b${swap} in ${piece} for (?:the |our |my |any )?${piece}${end}`, 1, 2],
    [`\\b${swap} ${piece} in for (?:the |our |my |any )?${piece}${end}`, 1, 2],
    [`\\b(?:sub|substitute) (?:the |our |my |any )?${piece} (?:with|by) ${piece}${end}`, 2, 1],
    [`\\b(?:sub|substitute) ${piece} for (?:the |our |my |any )?${piece}${end}`, 1, 2],
    [`(?<=^\\s*(?:(?:please|pls|hi|hello|hey|we|i|want|need)[, ]+)*)not (?:the )?${piece} but ${piece}${end}`, 2, 1],
    [`(?<=[a-z\\d%)] *[,.;]+ *(?:(?:actually|and|but|please|pls) )*)(?:scratch|cancel|drop|skip|forget|remove|nix) (?:the |that )?${piece}[,.;]+ *(?:(?:and|just|please|pls) )*(?:(?:get|send|give|bring|do|make it|need|want|add) )?(?:us |me )?${piece} instead\\b`, 2, 1],
    [`(?<=^\\s*(?:(?:hi|hello|hey|we|i)[, ]+)*)(?:(?:already|still) (?:have|got)|(?:(?:are|am|we[’']?re|i[’']?m) )?(?:returning|sending back)) (?:the |some |our )?${piece}[,.;]+ *(?:(?:and|but|just|only|we|i|are|am|we[’']?re|i[’']?m) )*(?:looking for|need|want|send|get) (?:some |the )?${piece}${end}`, 2, 1],
  ];
  return tests.map(([test, to, from]) => [new RegExp(test, "i"), to, from]);
})();
const swapIn = (typed: string) => {
  if (ALLERGY.test(typed)) return typed;
  for (const [test, to, from] of SWAP_IN) {
    const said = test.exec(typed);
    const before = typed.slice(0, said?.index ?? 0);
    // "Don't swap Coke in for Sprite": the Sprite stays.
    const kept = /(?:\b(?:not|never)|n[’']?t)(?: please)?\s*$/i.test(before);
    if (!said || (!kept && /\b(?:not|never|no|without|cannot)\b|n[’']?t\b/i.test(before))) continue;
    const pieces = (text: string) => text.split(/\s*(?:[,;!?\n]|\.(?!\d)|&|\+|\b(?:and|plus)\b)\s*/i).map((part) => part.replace(/^(?:(?:hi|hello|hey|please|pls|plz|can|could|you|u|we|i|need|want|to|like|would|also|then|just|send|get|give|add|us|me|the|some|instead)\b[, ]*)+|(?:[, ]+(?:please|pls|plz|thanks|thank you|instead|can|could|you|we|i|would|like|want|need|to))+$/gi, "").trim()).filter(Boolean);
    const bare = (part: string) => plain(part.replace(HOW_MANY, ""));
    const outs = pieces((said[from] ?? "").replace(/\bn?or\b/gi, ",")).map((part) => part.replace(HOW_MANY, ""));
    const wish = pieces(said[to] ?? "");
    if (outs.length === 0 || wish.length === 0 || !wish.every((part) => cleanly(part))) continue;
    if (kept) return leftOut([...pieces(before.replace(/\b(?:(?:do|does|will|can) ?)?(?:not|never)(?: please)?\s*$|\b\w+n[’']?t(?: please)?\s*$/i, "")), ...pieces(typed.slice(said.index + said[0].length)), ...outs].join(", "), wish.map((part) => part.replace(HOW_MANY, "")));
    const gone = outs.filter((part) => cleanly(part));
    if (!outs.every((part) => gone.includes(part) || turnedDown(part, true) === "out")) continue;
    const others = [...pieces(before), ...pieces(typed.slice(said.index + said[0].length))].filter((part) => !outs.some((out) => bare(out) === bare(part)));
    return leftOut([...others, ...wish].join(", "), gone);
  }
  return typed;
};
/** "No ice cream, just rocky road": the second is one kind of the first, so that's all they'd like. Two names for one item is a question for a person. */
const JUST_ONE = /^\s*(?:(?:hi|hello|hey|please|pls)[, ]+)*(?:no|not) (?:the |any )?([^,.;:!?\n]{2,40}?)[,.;]? (?:but )?(?:just|only) (?:the |some )?([^,.;:!?\n]{2,40}?)[\s.!]*$/i;
function justOne(said: string): Found | undefined {
  const [, all = "", one = ""] = JUST_ONE.exec(said.replace(SIGN_OFF, "")) ?? [];
  const [first, second] = [cleanly(all), cleanly(one)];
  // "No f’real, just milkshakes": every shake we list is one, so that's for a person too.
  if (!first || !second || (first.names.length > 0 && second.names.length === 0) || ALLERGY.test(said)) return undefined;
  const [kind, own] = [searchProducts(all).items, searchProducts(one)];
  return own.items.length > 0 && own.items.length < kind.length && own.close.length === 0 && own.items.every((p) => kind.includes(p)) ? { ...own, head: undefined, say: undefined } : undefined;
}
const reworded = (typed: string) => {
  const traded = swapIn(typed);
  if (traded !== typed) return traded;
  const text = trailingNo(noEnds(restOfKind(otherThan(typed)))).replace(/(?<=[a-z\d] )(?:exclud(?:e|es|ing)|excl\.?) (?=[a-z])/gi, "except ").replace(/^\s*exclude (?=[a-z])/i, "no ");
  for (const [test, how] of SAID_SO) {
    const said = test.exec(text);
    const next = said && how(text, said[1] ?? "", said[2] ?? "");
    if (next && next !== text) return next;
  }
  return text;
};

/* ---------- Marks: "Coke ❌ Sprite ✅" ---------- */
const NO_MARK = "❌✖✗✘👎🚫⛔🙅";
const YES_MARK = "✅✔✓☑👍👌🆗";
const MARKS = new RegExp(`[${NO_MARK}${YES_MARK}]`, "u");
/** A box that's ticked or empty, or an x in brackets. It could be a yes or a no. */
const BOXES = /\[ *(?:x|✓|✔|✅|❌|check|\*)? *\]|\( *(?:x|check(?:ed)?|✓|✔|✅|❌) *\)|[☐☒]/iu;
/** Each mark with its own item, said in words. Undefined when we can't tell which item a mark is on. */
function marked(typed: string): string | undefined {
  if (BOXES.test(typed)) return undefined;
  if (!MARKS.test(typed)) return typed;
  // "Soda 🚫 Sprite": one sign between two things says no to what comes after it.
  const [, before, after] = /^([^🚫⛔]*[a-z\d)] ?),? *(?:🚫|⛔)\uFE0F? *([a-z\d][^🚫⛔]*)$/iu.exec(typed.trim()) ?? [];
  if (before && after && !MARKS.test(before) && !MARKS.test(after)) return `${before.trim()}, no ${after}`;
  const text = typed.replace(/\uFE0F|\u200D|♂|♀|[\u{1F3FB}-\u{1F3FF}]/gu, "").trim();
  if (!new RegExp(`[${NO_MARK}]`, "u").test(text)) return text.replace(new RegExp(MARKS, "gu"), " , ").replace(/^[\s,]+|[\s,]+$/g, "").replace(/\s+/g, " ").replace(/(?: ,)+/g, ",");
  const run = new RegExp(`[${NO_MARK}${YES_MARK}](?:\\s*[${NO_MARK}${YES_MARK}])*`, "gu");
  const marks = [...text.matchAll(run)];
  const starts = marks[0]?.index === 0;
  const last = marks.at(-1);
  // A mark at each end: is the first one about what follows it, or the last about what's before it?
  if (starts && last && last.index + last[0].length === text.length) return undefined;
  const wants: string[] = [];
  const outs: string[] = [];
  const clean = (piece: string) => piece.replace(/^[\s,;.:|/–—-]+|[\s,;.:|/–—-]+$/g, "");
  const words = text.split(run).map(clean);
  for (const [i, mark] of marks.entries()) {
    const no = new RegExp(`[${NO_MARK}]`, "u").test(mark[0]);
    if (no && new RegExp(`[${YES_MARK}]`, "u").test(mark[0])) return undefined;
    // With the mark in front, a line's own item ends at the comma.
    const pieces = (words[starts ? i + 1 : i] ?? "").split(/\s*[,;\n]\s*/).filter(Boolean);
    const own = starts ? pieces[0] : pieces.at(-1);
    const others = starts ? pieces.slice(1) : pieces.slice(0, -1);
    if (!own || (others.length > 0 && no && !others.every((part) => /^(?:(?:please|pls|and|but) )*(?:just|only|need|we need|send|want)\b/i.test(part)) && !/\n/.test(words[starts ? i + 1 : i] ?? ""))) return undefined;
    (no ? outs : wants).push(own.replace(/^(?:no|not|yes)\b[\s:]*|[\s:]*\b(?:no|yes)$/gi, ""));
    wants.push(...others);
  }
  const rest = starts ? words[0] : words.at(-1);
  if (rest) wants.push(...rest.split(/\s*[,;\n]\s*/).filter(Boolean));
  const polite = wants.map((part) => part.replace(/(?:^|,? )(?:please|pls|thanks|thank you)$/i, "")).filter(Boolean);
  if (![...outs, ...polite].every((part) => part.split(/\s*(?:&|\+|\/|\band\b|\bor\b)\s*/i).every((piece) => cleanly(piece)))) return undefined;
  return polite.length > 0 ? leftOut(polite.join(", "), outs.flatMap((part) => part.split(/\s*(?:&|\+|\/|\band\b|\bor\b)\s*/i)).map((part) => part.replace(HOW_MANY, ""))) : undefined;
}

/** Water we don't carry, by the kind of water it is. */
const OTHER_WATER = /\b(distilled|deioni[sz]ed|demineralized|hydrogen)(?: (?:drinking )?waters?)?\b/i;
/** "Do you still make milk in Guam": nothing on this site says where anything is made, so no list stands as a yes. */
const WHERE_MADE = /\b(?:do|does|did) (?:you|u|y[’']?all|they|foremost|coke|coca[ -]?cola)(?: guys| foods)?(?: (?:still|ever|even|also|really))* (?:make|produce|manufacture|bottle|process|brew)\b|^\s*(?:is|are|was|were) (?!there\b|we\b|you\b|i\b)[^.;!\n]*\b(?:made|produced|manufactured|bottled|processed|canned|local|from (?:guam|here|cows? (?:on|in|from)))\b(?! (?:with|of|from)\b)|\bwhere\b[^.;!\n]*\b(?:made|produced|manufactured|bottled|processed|comes? from)\b|\bwhere(?:[’']?s| is| are| do| does) (?:the|your|this|that|these) [^.;!\n]*\bfrom\b|\b(?:locally|guam|island)[ -](?:made|produced|manufactured|bottled|processed)\b|\blocal(?:ly)? (?:fresh )?(?:milk|dairy|ice ?cream|water|coffee|juice)\b(?! (?:shops?|stores?|stands?|trucks?|parlou?rs?|places?|bars?|business))|\b(?:milk|dairy|ice ?cream|water|coffee|juice|coke|sodas?|drinks?) (?:that[’']?s |that is |is |are )?made (?:in|on|here|locally)\b/i;
/** That's the whole question, not a line in an order. */
const asksWhereMade = (typed: string) => WHERE_MADE.test(typed) && !SAYS_NO.test(typed.replace(/\b(?:only|but|free)\b/gi, " ")) && !typed.match(AMOUNTS) && typed.split(/[.;!?\n]+/).every((part) => WHERE_MADE.test(part) || !hasHead(phrases(correct(plain(part)))));
const containerOf = (word: string) => (/^(?:syrup|fountain|bib|bag)/i.test(word) ? "syrup" : word.toLowerCase().replace(/s$/, ""));
/** "Why no Sprite Zero cans?" asks about them. "No sugar Coke and regular Sprite" is Coke Zero and Sprite. "5 Coke at 3 Sprite" is Tagalog for "and". */
const asked = (heard: string) => {
  const typed = reworded(paired(sounded(closing(heard).replace(/[a-z]{3,}/gi, (word) => UNSWAP.get(word.toLowerCase()) ?? word))));
  return eachSize((/\b(?:po|namin|kailangan|kayo|pabili|meron|mayroon|gusto)\b/i.test(typed) ? typed.replace(/ at (?=\d)/gi, ", ") : typed)
    .replace(/^.*\bpowerades?\b.*$/is, byColor)
    .replace(/^.*\b(?:swap|switch|replac|exchang|trad|chang|mov|go|instead|in place|rather).*$/is, traded)
    .replace(/^\s*\d.*\b0 .*$/is, zeroOf)
    // "Something sweet for kids" and "frozen treats" are the ice cream. "Something sweet to drink" isn't.
    .replace(/\b(?:frozen|cold) (?:treats?|sweets?|desserts?|snacks?|goodies)\b|\b(?:something|anything) sweet\b(?! (?:to drink|(?:iced )?teas?|drinks?))|\bsweet treats?\b/gi, "frozen dessert")
    .replace(/^.*\b(?:sub|swap|switch|replac|exchang|alternativ|options?|brands?).*$/is, unswapped)
    .replace(/^.*\b(?:both|all|everything|each)\b.*$/is, eachOf)
    .replace(/^.*\b(?:wanted|needed|list|go|no|pass|out|wait)[\s.!]*$/is, noAfter)
    // A day isn't an item: "2 cases, not on Sunday". Neither is the trip an empty tank makes.
    .replace(/[,.;]? *\b(?:but |and |just )?(?:not?|never|except|skip) (?:deliver(?:y|ies|ed)? )?(?:(?:on|for|over|during|this|next|the|any) )*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)|week ?(?:ends?|days?)|holidays?)(?: deliver(?:y|ies))?(?=[\s.!]*(?:$|[,.;!?\n]|please\b|pls\b|thanks\b))/gi, "")
    .replace(/\b(tanks?|cylinders?) (?:swaps?|exchanges?|refills?|change[- ]?outs?)\b/gi, "$1")
    .replace(/^\s*(?:(?:can|could|may) (?:i|we|you) (?:please )?(?:get|have|order|send|see|do)|(?:i|we) (?:want|need|would like)|(?:i|we)[’']d like|send(?: us| me)?|give (?:us|me)|get (?:us|me)) (?=(?:everything|anything|all) (?:but|except|besides|other than|minus)\b)/i, "")
    .replace(/^.*(?:first|former|1st|second|2nd|latter|last|scratch|drop|cancel|remove|minus|take off|leave out|forget|skip|nix|lose|\bno|\bnot) .*$|^.*(?:first|former|1st|second|2nd|latter|last)[\s.!]*$/is, struck)
    .replace(/^[^\n]+$/, noFirst)
    .replace(/^.*\bdiets?\b.*$/is, noDiets)
    // "Cancel Fanta keep Sprite" is Sprite.
    .replace(/^\s*(?:please |pls )?(?:cancel|drop|remove|scratch) (?:the )?([^,.;!?\n]+?),? (?:and |but )?(?:just |only )?(keep|leave) (?:the )?([^,.;!?\n]+?)[\s.!]*$/i, (all, out: string, _keep: string, want: string) => (cleanly(out) && cleanly(want) ? leftOut(want, [out]) : all))
    // "No Sprite left, send 4 Fanta" wants the Fanta. "No Sprite left, send 4 cases" is still the Sprite.
    .replace(/^\s*(?:(?:hi|hey|hello|we|have|got|there[’']?s) )*no (?:more )?([^,.;!?\n]+?) left[,.;!]? (?:(?:so|and|we|i|please|pls|can you|can we) )*(?:need|send|get|want|order|bring) (?:us |me )?(\d+ [^\n]+)$/is, soldOut)
    .replace(/\b(?:can|could|will|would) (?:you|u) (?:please |pls )?drop (?=\d+ .*\b(?:today|tomorrow|tonight|asap|\w+day|next week|this week)[\s.!?]*$)(?!.*\b(?:from|off|out|instead|only|add|and)\b)/gi, "send ")
    // "2 cs tacos -Snickers shake": a minus stuck to one last item. Two of them are a list.
    .replace(/^((?:(?! -[a-z]).)*[a-z\d%]) -([a-z][^,;.\n]*)$/i, (all, before: string, item: string) => (cleanly(item.replace(/[\s!?]+$/, "")) && !/ -[a-z]/i.test(item) ? `${before}, no ${item}` : all))
    .replace(/^.*(?: [–—-]|\().*$/s, crossed)
    .replace(/\br (?=(?:u|you|ya|yall)\b)/gi, "are ").replace(/\bare (?:u|you|ya|yall) (?:guys )?(?:carrying|selling|stocking) /gi, "do you have ")
    .replace(CADENCE, " ")
    // "Renewing our order: 10 whole milk": what stands before the colon is no item.
    .replace(/^[^:\n\d]{0,60}\b(?:orders?|list|needs?|following|follows|delivery|restock)\s*:\s*(?=\S)/i, (lead) => {
      const a = read(correct(phrases(plain(lead))));
      return a.names.length + a.cats.length > 0 || SAYS_NO.test(lead) ? lead : "need ";
    })
    .replace(/^.*\bno\b.*$/is, (all) => (/\byes\b/i.test(all) ? yesNo(all) : all))
    // Nothing here says fat free, so the other half of that no is what counts.
    .replace(/\b(no|not|without|except) fat[- ]?free,? (?:n?or|and) (?=(?:diet|zero|skim)\b)/gi, "$1 ")
    .replace(/\bwhether(?: or not)?\b/gi, "if")
    // "We have no more Sprite, need 2 cases": they ran out, and want two.
    .replace(/^\s*(?:(?:we|i)(?:[’']ve)? )?(?:have|got|there(?:[’']s|s| is| are)) no more ([^,.;!?\n]+?)[,.;!]? (?:(?:so|and|we|i|please|pls|can you|can we) )*(?:need|send|get|want|order|bring) (?:us |me )?((?:\d+|two|three|four|five|six|ten) (?:more )?(?:cases?|cs|boxes|box|bags?|packs?))(?: more)?[\s.!]*(?=(?:(?:please|pls|asap|today|tomorrow|thanks)[\s.!]*|(?:by|for|on|before) (?:the )?(?:\w+day|weekend|tomorrow|tonight|next week)[\s.!]*)*$)/i, "need $2 $1 ")
    .replace(/^\s*(?:(?:we|i)(?:[’']ve)? )?(?:have |got |there(?:[’']s|s| is) )?no (?:more )?([^,.;!?\n]+?) (?:in|at|on|behind) (?:the|our|my) (?:cooler|fridge|bar|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller)[,.;!]? (?:(?:so|and|we|i|please|pls|can you|can we) )*(?:need|send|get|want|order|bring) (?:us |me )?(\d+ (?:more )?(?:cases?|cs|boxes|box|bags?|packs?))(?: more)?[\s.!]*$/i, "need $2 $1")
    .replace(/\b(?:(?:we|i) )?(?:don[’']?t|do not) have enough (?=[a-z0-9])(?!(?:room|space|money|time|staff|people|storage)\b)/gi, "need ")
    // "Sprite n Fanta", "coke sprite royal", "CO2 almost out".
    .replace(/(?<=[a-z0-9%.])(?<!\bcookies?) [’']?n[’']? (?=[a-z0-9])/gi, " and ")
    .replace(/\bi?e cream(?=s?\b)/gi, "ice cream").replace(/\bcoca[- ]?coal\b/gi, "coca cola").replace(/\bcookies? [’'] cream\b/gi, "cookies and cream")
    .replace(/(?<=\b(?:cokes?|sprites?|fantas?)) (?=royal\b)/gi, ", ")
    .replace(/(?<=[a-z0-9]) (?:is |are |[’']s )?(?:almost|nearly|just about|totally|completely|all) out\b(?! of)/gi, " running low")
    .replace(/\b(?:packaged|canned (?:and|or|&) bottled) (?:drinks?|sodas?|soft drinks?|beverages?)\b/gi, "cans and bottles")
    .replace(ONLY_PACKED, "$1")
    .replace(/[a-z]{7,}/gi, apiece)
    .replace(/^.*[,.!?].*$/s, nextWish)
    .replace(/\b(coke|coca[ -]?cola) lite\b|\blite coke\b/gi, "diet coke")
    .replace(/\b(?:non|not|un)[ -]?(?:sparkling|carbonated|fizzy) (?=waters?\b)|\bflat (?=waters?\b)/gi, "still ")
    .replace(/\b(waters?),? (?:not|non)[ -](?:sparkling|carbonated|fizzy)\b/gi, "still $1")
    .replace(/^.*\/.*$/s, slashed)
    .replace(/^.*(?:free|sugar).*$/is, sugarToo)
    // "Change 5 Coke to 3 Coke and 2 Sprite" and "make it 3 Sprite instead of 5" are new amounts.
    .replace(/\b(?:(?:please|pls) )?(?:change|update|switch|make) (?:(?:the|my|our) )?\d+ (?:cases? (?:of )?|cs (?:of )?)?([a-z][a-z’' ]*?) (?:to|into) (?=\d+ (?:cases? (?:of )?|cs (?:of )?)?\1\b)/gi, "")
    .replace(/(\b\d+ (?:cases? (?:of )?|cs (?:of )?)?[a-z][a-z’' ]*?),? (?:instead of|rather than|not) (?:the )?\d+\b(?=\s*(?:[,.;!?\n]|$|(?:please|pls|thanks|this|today|now)\b))/gi, "$1")
    // "Hold the milk until Friday", and nothing else.
    .replace(/^\s*hold (?:off on )?(?!(?:(?:the|our|my|that|this) )*(?:orders?|delivery|on|it|them|that|line)\b)(?:the |our |my )?([a-z][^\d,.;\n]*?) (?:until|till|til) [^,.;\n]{2,30}[\s.!]*$/i, (all, what: string) => (/\bfor (?:me|us)\b/i.test(what) || /\b(?:and|but|then|just|send|need)\b/i.test(all) ? all : `no ${what}`))
    // "No Sprite this time" is "no Sprite". The last words of a no, wherever they stand, change nothing.
    .replace(/^.*$/s, (all) => (SAYS_NO.test(all) && !/\bno more\b.*\bon (?:the|my|our|this) order\b/i.test(all) ? all.replace(THIS_TIME, "$1") : all))
    // "No more Dasani, Quench please" needs its please to say what they'd like.
    .replace(/^(.*[^\s,;.–-])[\s,;.–-]+(?:please|pls|plz|thanks|thank you|thx|tnx|tks|thnx|ty|hi|hello)[\s.!]*$/is, (all, said: string) => (SAYS_NO.test(said) && !/[?] *no$/i.test(said) && (!/\bno more\b/i.test(said) || /\b(?:only|just|instead|from now on)\b/i.test(said)) ? said : all))
    .replace(/^\s*(?:why|how come)(?: (?:is|are) there| do (?:you|u) have| have you(?: got)?)? no (?=[^,.;]*$)/i, "do you have ")
    .replace(new RegExp(`\\b(?:no|zero)[ -]sugar (coke|coca[ -]?cola|sprite|powerade)\\b(?= *(?:,|and\\b|plus\\b|&))`, "gi"), "$1 zero")
    // "Regular Sprite, not sugar free" and "non-diet Coke" are the plain ones.
    .replace(/\b(?:not|no) (?:the )?sugar[- ]?free\b(?=(?: ones?| kind)?[\s.!]*$)/gi, "not zero")
    .replace(new RegExp(`\\bnon[- ]?diet (${ZEROS})\\b`, "gi"), "regular $1")
    .replace(/^\s*(?:no|not|(?:(?:i|we) )?(?:don[’']?t|do not) (?:want|need|like)) (?:the )?diet coke,? (?:just|only|but) (?:the )?regular(?: ones?| coke)?(?=(?: please| pls)?[\s.!]*$)/i, "regular coke")
    .replace(/\b(?:versions?|kinds?|types?|ones) (?:of|for) (?:either|both|any|all|them)(?: of them)?\b/gi, " ")
    .replace(/\bpost[- ]mix\b/gi, "postmix")
    .replace(/\bchoco?\b/gi, "chocolate")
    // Short for a flavor, after a no: "ice cream no van", "fanta no org or straw".
    .replace(/^.*\b(?:ice ?creams?|shakes?|smoothies?|fantas?|coffees?|blends?|f['’]?reals?|indulgence)\b.*$/is, (all) => all.replace(/(?<=\b(?:no|not|or|nor|without|except|and|minus) )(straw|van|org|pine|cap|esp|moch|ban)\b(?=\s*(?:[,.;!?\n]|$|(?:or|nor|and|please|pls|thanks|flavou?r)\b))/gi, (short: string) => ({ straw: "strawberry", van: "vanilla", org: "orange", pine: "pineapple", cap: "cappuccino", esp: "espresso", moch: "mocha", ban: "banana" })[short.toLowerCase()] ?? short))
    .replace(/\b(no|not) diet,? (?:(?:please|just|only|but)[, ]+)*(?:the )?regular(?: ones?| kinds?)?(?=(?:,? (?:please|pls|thanks|thank you|only))*[\s.!]*$)/gi, "$1 diet or zero")
    .replace(/^((?:(?:need|want|looking for|get|i|we|some|hi|hello|the|our) )*)supplies(?= for (?:our|my|a|an|the)\b)/i, "$1drinks")
    .replace(/\bcaff?(?:ie|ei|e|i)n(?:e(?!a))?\b/gi, "caffeine")
    .replace(/\b(?:un|non|de)[- ]?caff?(?:ei|ie)nated\b/gi, "caffeine free")
    .replace(/\b(nothing|none|not|no) (?:that[’']?s |thats |that is |that are )?caff?(?:ei|ie)nated\b/gi, "no caffeine")
    .replace(/(?:,? (?:and )?)\b(?:all|both|everything|each|only|just)(?: of (?:them|it|those))?,? (?:the )?(?:zero[- ]?sugar|sugar[- ]?free|zero)(?=(?: ones?| kinds?| versions?)?(?: please| pls)?[\s.!]*$)/gi, ", no sugar")
    // A mom and pop store isn't about soda.
    .replace(/\bmom(?:ma)?(?:[’']?s)?[\s-]*(?:and|&|\+|[’']?n[’']?)[\s-]*pop(?:[’']?s)?\b(?:[- ]*(?:owned|run|style|type))?(?:[- ]+(?:shops?|stores?|marts?|places?|markets?|business(?:es)?|restaurants?|diners?|grocer(?:y|ies)(?: stores?)?))?/gi, "store")
    .replace(/\b(?:small|little|tiny|big|large|busy) (?=(?:(?:family|local|corner|neighborhood|village|beach|coffee|convenience|grocery|sari-sari) )*(?:stores?|shops?|restaurants?|caf[eé]s?|baker(?:y|ies)|business|markets?|schools?|church|diners?|offices?|hotels?|bars?|trucks?|kitchens?)\b)/gi, "")
    .replace(/\by[’']?all\b/gi, "you")
    .replace(/\b(?:execpt|excpet|exept|expect|exempt|excep|ecxept|accept|xe?cept|xept|xecpt|exc\.?)(?= (?!it\b|that\b|orders?\b|cards?\b|checks?\b|credit\b|delivery\b|cash\b))/gi, (word, at: number, all: string) => (/^(?:exp|exem|acc)/i.test(word) && !/\b(?:any|anything|all|every|everything|each|both)\b/i.test(all.slice(0, at)) ? word : "except"))
    .replace(/\b(you|u) (?:guys|folks|all)\b/gi, "$1")
    .replace(/\bbar(?:ks?|cs?|cks)(?= root ?beer\b)/gi, "barqs")
    .replace(/\brocky rode?s?\b/gi, "rocky road")
    .replace(/\bin (?:place|lieu) of\b/gi, "instead of")
    .replace(OTHER_DAY, " ")
    .replace(/\bnon[ -]fat\b/gi, "nonfat")
    .replace(/\b(?:no|zero)[ -]fat milk\b|\bmilk,? (?:with )?(?:no|zero|0) fat\b/gi, "nonfat milk")
    .replace(/^\s*(?:just an? )?quick (?:one|question|q)\b[\s:,.–—-]*(?=\S)/i, "")
    // Our own printed names have a comma in them: "Foremost whole milk, quart".
    .replace(/\b((?:whole|low[- ]?fat) milk|purified water|blend iced coffee), (?=(?:gallon pack|quart|250 ?ml|6 ?l|1\.5 ?l|600 ?ml|20 ?oz|350 ?ml|classic|cappuccino|mocha|espresso)\b)/gi, "$1 ")
    // Asides that hold a "not" and say no to nothing on the list.
    .replace(/[,;(]? *\b(?:just )?not the (?:cheap|cheaper|cheapest|generic|off[- ]?brand|knock[- ]?off|expensive|fancy|fake|imitation) (?:one|kind|stuff|brand|version|type)s?\b\)?/gi, " ")
    .replace(/\bif (?:it[’']?s |that[’']?s |its |we[’']?re )?not too late\b,?/gi, " ")
    .replace(/[,;.]? *\b(?:(?:please|pls|kindly|just) )*(?:advise|let (?:me|us) know|lmk|tell (?:me|us)|call (?:me|us)|text (?:me|us)) if (?:anything|any(?:thing)?(?: of (?:it|them|these|this))?|something|it|they|one|some|either|any items?)(?:[’']?s| is| are)? ?(?:not |n[’']?t |un)(?:available|in stock|in)\b/gi, " ")
    .replace(/[,;.]? *\b(?:the )?same (?:again|as before)\b(?=(?:,? (?:please|pls|thanks))?[\s.!]*$)/gi, " ")
    .replace(/\b(?:(?:it[’']?s )?an? )?(?:hard|firm|big|definite|absolute|solid) no (?:on|to|for) (?:the )?/gi, "no ")
    .replace(/(^|[.,;!\n] *)([a-z0-9’'%. -]{2,40})\? *(?:(?:hard|just|i[’']?ll|we[’']?ll) )*(?:pass|not (?:today|this (?:time|week|month))|no(?: thanks| thank you)?|nah|nope|skip(?: it)?)\b[.,;! ]+(?:(?:how|what) about |(?:and|but|just|maybe) )*(?=[a-z0-9])/gi, (all, before: string, what: string) => {
      const a = read(correct(phrases(plain(what))));
      return a.unknown.length === 0 && a.names.length + a.cats.length > 0 ? `${before}no ${what.replace(/^\s*(?:the|any|and|some) /i, "").trim()}, ` : all;
    })
    .replace(/(?:(?:there[’']?s |theres )?no need|(?:(?:you|u) )?(?:don[’']?t|do not) (?:have|need)) to (?:call|rush|hurry|reply|respond|text|email|deliver|come|explain|wait|(?:individually )?(?:wrap|label|repack|price|stack|unload|invoice))(?: (?:back|us|me|it|them|today|here|over|in))*(?=\s*(?:[,.;:!?\n]|$))/gi, " ")
    .replace(/\bexcluding\b/gi, "except")
    .replace(/\b((?:(?:don[’']?t|do not) )?(?:need|want)) *: */gi, "$1 ")
    // "No need to send Dasani" is "no Dasani". "No need to call" isn't about an item.
    .replace(/\b(?:(?:there[’']?s |theres )?no need|(?:(?:you|u) )?(?:don[’']?t|do not) (?:have|need)) (?:to (?:send|bring|add|include|deliver|order|ship|pack|supply|put)|for)(?: us| me)?(?: (?:in|any|the|more|some))* (?=(?!to\b|it\b|them\b|a\b|an\b|by\b|until\b|before\b|on\b|at\b)[a-z0-9][^\n]*(?:[,.;!] *[a-z0-9]|\b(?:just|only|but|instead)\b))/gi, "no ")
    // "No cans, Coke and Sprite" wants both, in something else. A container is no brand, so the no ends at the comma.
    .replace(LONE_CONTAINER, (all, no: string, wanted: string) => (/\b(?:no|not|or|nor|without|except)\b/i.test(wanted) || (wanted.match(new RegExp(`\\b(?:${PACKED})\\b`, "gi")) ?? []).some((box) => containerOf(box) === containerOf(no.slice(3).trim())) || !hasHead(correct(phrases(plain(wanted.split(/,|\band\b|&|\+/i)[0] ?? "")))) ? all : `${wanted.replace(/[\s.!]+$/, "")}, ${no}`))
    // "Excluding:" with the list on the lines under it is one list, up to the next amount or request.
    .replace(/\b((?:excluding|excludes?|except(?: for)?|exclude|minus|without|but not|not|no|omit|skip|leave out|avoid)) *(?::|[-–—](?= )) *([^\n]+(?:\n(?! *(?:[-*•] *)?(?:\d+ ?(?:x\b|cases?|cs\b|box|pallets?|flats?|packs?\b)|(?:we |i |also |please |pls |and )?(?:need|want|send|get|add|order|can|do|thanks?|please)\b|\n))[^\n]+)*)/gi, (all, no: string, list: string) => {
      if (/^(?:just|only|we|i|it|need|send|want|thanks?|please|that|this|but)\b/i.test(list)) return all;
      const [, first = "", rest = ""] = /^(.*?)((?:[.;!?](?=\s|$)|,(?= *(?:but |and )?(?:just|only|need|send|want|please|also|\d+ ?(?:x\b|cases?|cs\b|box|pallets?|flats?|packs?\b)))).*)?$/s.exec(list.replace(/\n+ *(?:[-*•] *)?/g, ", ")) ?? [];
      return `${no} ${first.replace(/ *, *(?:and |or )?(?=\S)/gi, " or ")}${rest}`;
    })
    // Shipping terms, as an importer writes them.
    .replace(/\b(?:f\.?o\.?b|c\.?i\.?f|c&f|cfr|ex[- ]?works|exw)\b\.?:?(?= )/gi, "to")
    // "A quote, not an order" and "not ordering yet" say no to nothing on the list.
    .replace(/[,;-]? *\b(?:not|isn[’']?t) (?:(?:an? |the )?(?:actual |real |firm )?order(?: yet| now)?|ordering(?: (?:anything|yet|now|today|just))*|buying(?: (?:yet|now|today))+|(?:in )?an? (?:big )?(?:rush|hurry))\b(?=\s*(?:[,.;:!?)\n–—-]|$|(?:but|just|please|pls|thanks|only a|at this)\b(?! (?:the )?[a-z0-9]+$)))/gi, ", ")
    .replace(/([([]\s*)[-–—−]\s*(?=[a-z])|([,;]\s*)[-−](?=[a-z])/gi, (_, open?: string, mark?: string) => `${open ?? mark ?? ""}no `)
    .replace(/^(.*)$/s, (all) => (/\b(?:coke|cola|cok)\b/i.test(all) ? all.replace(/\bdt\b/gi, "diet") : all))
    // "Cans not bottles coke" is about the container, and the Coke is still wanted.
    .replace(CONTAINER_NOT, (all, first: string, second: string) => (containerOf(first) === containerOf(second) ? all : first))
    .replace(NOT_CONTAINER, (all, first: string, second: string) => (containerOf(first) === containerOf(second) ? all : second)));
};
/** One item they have or don't want, then what they'd like: "we still have Coke but need Sprite", "stop the Coke order, keep the Sprite", "10 Sprite, 0 Coke". */
const TURNED = (() => {
  const out = "(?:the |some |any |my |our |a few |a little |\\d+ (?:cases?|cs|boxes) (?:of )?)?(?<out>[a-z0-9%.’'& +-]{2,45}?)";
  const want = "(?<want>[^\\n]{2,140}?)";
  const when = "(?: (?:already|left|now|here|in stock|on hand|right now|at the moment|last (?:time|week|month|order)|this (?:time|week)))*";
  const then = "(?:\\s*[,.;!–—-]+ *(?:(?:so|but|and|now) )?|\\s+(?:so|but|and|now) |\\s+(?=(?:need|want|just|only|send|keep|add)\\b))(?:please |pls )?";
  const wish = "(?:(?:(?:we|i)(?:[’']d)? )?(?:(?:only|just|really) )?(?:need|want|like|send|get|order|take)(?: us| me)? |(?:just|only) |(?=.* only[ .!]*$))";
  return [
    `^(?:(?:we|i)(?:[’']ve)? )?(?:(?:still|already|have|has|got) )*(?:enough|plenty(?: of)?|lots of|a lot of|too much|too many|extra) ${out}${when}${then}${wish}${want}$`,
    `^(?:we|i)(?:[’']ve)? (?:(?:still|already) )?(?:have|got) ${out}${when},? but ${wish}${want}$`,
    `^(?<want>[^\\n,]{2,140}?)(?:,| -| –| —|;|\\.) *${out} (?:is |are )?(?:not|no longer) (?:needed|wanted|necessary|required)$`,
    `^(?<want>[^\\n]*[1-9][^\\n]*?)(?:\\s*[,;]\\s*(?:and )?| and )0 (?:cases? |cs |boxes )?(?:of )?${out}$`,
    `^0 (?:cases? |cs |boxes )?(?:of )?${out}(?:,| and)? +(?<want>[1-9][^\\n]*?)$`,
    `^(?<want>[^\\n,]{2,140}?):? yes[,;.]? (?:but |and )?${out}:? no$`,
    `^${out}(?: is| are|[’']s)(?: not|n[’']?t) what (?:i|we) (?:want|need|asked for|ordered)[,.;]+ *(?:i|we) (?:want|need|asked for|ordered) ${want}$`,
    `^(?:please |pls )?(?:stop|cancel|remove|take|hold) ${out} (?:orders?|deliver(?:y|ies)|(?:off|from) (?:(?:my|our|the) )?(?:(?:standing|weekly|usual) )?(?:orders?|list))${then}(?:keep|add|send|continue|double|leave|just) (?:the |my |our )?${want}$`,
    `^(?:please |pls )?(?:stop|quit) (?:sending|ordering|delivering)(?: us| me)? ${out},? (?:and |just )?(?:send|order|deliver|bring|add)(?: us| me)? ${want}(?: instead)?$`,
    `^(?<want>[^\\n]{2,140}?),? wala(?:ng)? ${out}$`,
    // "No more Dasani please send Quench 600ml", with or without a hello, a comma or a thank-you.
    `^(?<more>(?:[^\\n]{0,80}?[,.;!:–—-] *)?(?:(?:please|pls|hi|hello|hey|ok|okay|so|and|but|thanks) )*)(?:(?:we|i) (?:want|need) |(?:we|i)[’']d like )?no more ${out}(?:[\\s,.;!–—-]+(?:(?:please|pls|plz|thanks|thank you|thx|now|today|and|so|but|then)\\b[ ,.;!]*)*)(?:(?:(?:we|i)(?:[’']d)? |can you |could you )?(?:need|want|like|take|send|bring|give|get|add|order|deliver|ship|do|try)(?: us| me)? |(?:just|only) |(?<=[,.;!–—-] *(?:please |pls )?)(?=.* (?:please|pls|instead|only)[ .!]*$))(?:the |some )?${want}$`,
    `^(?:(?:we|i)(?:[’']ve)? )?(?:(?:still|already) )?(?:have|got) ${out}${when}(?:[,;.!–—-] *(?:(?:so|but|and|now) )?| (?:so|but|and|now) | )(?:please |pls )?(?:(?:(?:we|i) )?(?:(?:only|just|really) )?(?:need|want)|send|bring)(?: us| me)? ${want}$`,
  ].map((test) => new RegExp(test, "i"));
})();
function turned(typed: string): string {
  const text = typed.trim().replace(/[\s.!]+$/, "").replace(/(?<=\S.*)\bayaw (?:ko|namin|naming|kong?)(?: na)?(?: (?:ng|ang|sa))? /gi, "no ");
  for (const test of TURNED) {
    const { out: left = "", want: after = "", more } = test.exec(text)?.groups ?? {};
    // "No more Coke or Sprite" is both of them. "We have no more Coke" is asking for it.
    const lists = more !== undefined || /^(?:we|i|have|got|still|already)\b/i.test(text);
    if (more !== undefined && /\b(?:have|has|had|got|are|is|out|there|ran|down)\b|\bleft\b/i.test(`${more} ${left}`)) continue;
    const [out, want] = [lists ? left.replace(/,? (?:and|&|\+|nor|or) (?:no more )?/gi, " or ") : left, after];
    if (!out || !want || (lists ? /\b(?:no|not|sugar|cal\w*|carbs?|fat)\b/i : /\b(?:and|or|nor|no|not|sugar|cal\w*|carbs?|fat)\b/i).test(out) || /\b(?:it|them|those|no|not|without|except|return)\b/i.test(want)) continue;
    // Having the machine is why they need the syrup.
    if (/\b(?:machines?|fountains?|dispensers?|coolers?|fridges?|refrigerators?|guns?|taps?)\b/i.test(out) && more === undefined && !nothing(read(correct(phrases(plain(want)))))) return want;
    const [a, b] = [out, want].map((part) => read(correct(phrases(plain(part)))));
    // "No more milk gallon packs, quarts only" is still about milk.
    if (more !== undefined && a && b && b.names.length + b.cats.length === 0 && b.sizes.length + b.forms.length > 0 && a.sizes.length + a.forms.length > 0) {
      const kind = [...a.cats, ...a.names.filter((w) => !VARIANT.has(w))][0];
      if (kind) return `${more}${kind} ${want.replace(/ (?:only|instead)$/i, "")}, no ${out.replace(new RegExp(`\\b${kind}\\b ?`, "i"), "")}`;
    }
    // Both have to be things of ours, and different ones: "we have Coke but need more Coke" wants it.
    if (!a || !b || a.unknown.length > 0 || a.names.length + a.cats.length === 0 || b.names.length + b.cats.length === 0) continue;
    if ([...a.names, ...a.cats, ...a.forms].every((w) => [...b.names, ...b.cats, ...b.forms].includes(w))) {
      // "No more Sprite, send Sprite Zero" wants the other one.
      if (more !== undefined && b.names.some((w) => VARIANT.has(w) && !a.names.includes(w))) return `${more}${want.replace(/ instead$/i, "")}`;
      continue;
    }
    return `${more ?? ""}${want.replace(/ (?:only|instead)$/i, "")}, no ${out}`;
  }
  return text === typed.trim().replace(/[\s.!]+$/, "") ? typed : text;
}
/** Groceries we don't sell, typed in a row with things we do: "coke sprite milk eggs bread". */
const GROCERY = /^(?:(?:potato|tortilla|corn|banana) chips?|peanut butter|cream cheese|sour cream|whipped cream|toilet paper|paper towels?|paper plates?|eggs?|breads?|butter|cheese|rice|flour|cereals?|yogh?urts?|bacon|ham|sausages?|chicken|beef|pork|fish|tuna|spam|vegetables?|veggies|noodles|pasta|oil|tofu|potato(?:es)?|onions?|ketchup|mayo|honey|jam|jelly|salt|oatmeal|napkins?|meats?|chips)$/;
/** Puts a comma around each of those, so our items are found and the rest is named. "Milk crates" and "butter pecan" stay whole. */
function apart(typed: string): string {
  const words = typed.split(/\s+/).filter(Boolean);
  if (typed.includes("\n") || words.length < 2) return typed;
  const bare = (w = "") => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9%]+$/g, "");
  const runs: { text: string; kind: "food" | "ours" | "join" | "word" }[] = [];
  for (let i = 0; i < words.length; ) {
    const [one = "", two = ""] = [words[i], words[i + 1]];
    const pair = /[a-z]$/i.test(one) && GROCERY.test(`${bare(one)} ${bare(two)}`);
    const food = pair || GROCERY.test(bare(one));
    // "Rocky Road" is ours, and so is the "Orange" after a Fanta. An orange by itself isn't.
    const name = !food && /[a-z]$/i.test(one) && isHead(phrases(correct(plain(`${one} ${two}`))));
    const kind = food ? "food" : name || (runs.at(-1)?.kind === "ours" && NAMES.has(single(bare(one)))) ? "ours" : /^(?:and|or|plus|n|&|x?\d+|cases?|cs|of|the|some|need|want|get|order|for)$/i.test(bare(one)) || !bare(one) ? "join" : isHead(phrases(correct(plain(one)))) ? "ours" : "word";
    runs.push({ text: pair || name ? `${one} ${two}` : one, kind });
    i += pair || name ? 2 : 1;
  }
  if (!runs.some(({ kind }) => kind === "ours")) return typed;
  const stops = (i: number) => /[^a-z0-9%]$/i.test(runs[i]?.text ?? ".");
  const alone = runs.map(({ kind }, i) => kind === "food" && (stops(i - 1) || runs[i - 1]?.kind !== "word") && (stops(i) || runs[i + 1]?.kind !== "word"));
  const touching = (i: number) => !stops(i) && /food|ours/.test(runs[i]?.kind ?? "") && /food|ours/.test(runs[i + 1]?.kind ?? "") && (alone[i] || alone[i + 1]);
  return runs.map(({ text }, i) => `${text}${touching(i) ? "," : ""}`).join(" ");
}

/** A hello or a "please" in front changes nothing. "Hi-C" is a drink. */
const HELLO = /^\s*(?:(?:hi(?![- ]?c\b)|hello|hey|h[aå]fa adai|buenas|good (?:morning|afternoon|evening|day)|please|pls|plz|thanks|thank you|thx|tnx|tks|thnx)(?: (?:there|po|sir|maam|ma[’']am|guys|team|all(?=\s*[,.!])))?[\s,.!]+)+(?=[^\s])/i;
/** A question about what's in something: calories, sugar, caffeine, salt, a label. Nothing here says, whatever the item. Dairy and allergens have their own rule and list nothing. */
const LABEL = "calories?|kcals?|sugars?|caffein\\w*|caffiene|sodium|salt|carbs?|carbohydrates?|protein|fat|cholesterol|fib(?:er|re)|vitamins?|preservatives?|additives|aspartame|sweeteners?|corn syrup|msg|dyes?|food colou?ring";
const NAMED_FOR = /\b(?:zero|no|less|low(?:er)?|reduced|without|free of|non)[- ](?:(?:added|any) )?(?:sugars?|fat|caffein\w*)\b|\b(?:sugar|caffeine|fat|dairy)[- ]?free\b|\bvitamin ?waters?\b|\bprotein ?(?:\+|shakes?|drinks?|coffees?)/gi;
const WHATS_IN = [
  new RegExp(`\\b(?:how (?:much|many|high|low)|(?:amount|grams?|mgs?|g|levels?|content) of|is there|are there|any|does (?!any)[^.;\\n]{0,40}?\\b(?:have|contain|got|include)|do (?:the|your|these|those) [^.;\\n]{0,40}?\\b(?:have|contain|include)|is it|contains?)\\b[^.,;\\n]{0,24}?\\b(?:${LABEL})\\b(?! ?free)(?!.*\\bcases?\\b)`, "i"),
  new RegExp(`\\b(?:${LABEL}) (?:content|amounts?|levels?|info\\w*|counts?|in|per)\\b`, "i"),
  /\b(?:calories?|kcals?|nutrition(?:al|als)?|nutritional|ingredients?|sodium|carbs?|carbohydrates?|macros)\b/i,
  /\bwhat(?:[’']?s| is| are)? (?:in|inside|goes in(?:to)?)\b(?! (?:stock|your|the (?:box|case|pack|warehouse|store)|a (?:box|case|pack)|it for|season))|\bwhat (?:is|are|[’']s) .{2,40} made (?:of|with|from)\b/i,
];
const asksWhatsIn = (typed: string) => WHATS_IN.some((test) => test.test(typed.replace(NAMED_FOR, " item ")));
/** The words of such a question, without the item. */
const LABEL_WORDS = new RegExp(`\\b(?:how (?:much|many|high|low)|what(?:[’']?s| is| are)?|is there|are there|does|do the|tell me|can i (?:get|see)|(?:amount|grams?|mgs?|levels?|content)(?= of)|${LABEL}|nutrition(?:al)?|ingredients?|macros|facts?|info(?:rmation)?|labels?|list|content|amounts?|levels?|counts?|made (?:of|with|from)|have|has|contains?|include|any|inside|in|per|of|on|for)\\b`, "gi");
const LOW_IN = new RegExp(`\\b(?:low(?:er|est)?|less|reduced|light|lite|high(?:er|est)?|no|zero)(?: in)?[ -](?:${LABEL})\\b`, "i");
/** "How many calories in Coke": we can't tell comes first, and the item stands under it to ask about. */
function whatsIn(typed: string, f: Found): Found {
  // "Low carb milk" wants a kind we can't vouch for. It's no question about ours, and nothing is offered as it.
  if (f.kind !== "place" && LOW_IN.test(typed.replace(NAMED_FOR, " "))) return /\bprotein\b/i.test(typed) ? f : { ...f, kind: "none", items: [], close: [], held: undefined, head: undefined, sister: undefined, cow: undefined, offices: undefined, missing: [], say: CANT_TELL, named: sideOf(f) };
  if (!asksWhatsIn(typed) || f.kind === "place") return f;
  // "Protein+" and "zero sugar" are part of a name, so those words stay.
  const kept: string[] = [];
  const rest = typed.replace(NAMED_FOR, (all) => (/^(?:no|less|low|without)/i.test(all) ? " " : `${kept.push(all)}#`)).replace(LABEL_WORDS, " ").replace(/(\d+)#/g, (_, at: string) => kept[Number(at) - 1] ?? at).replace(/[?!]/g, " ").replace(/\s+/g, " ").trim();
  const named = /[a-z]/i.test(rest) && !ask(typed).ruled && !ask(typed).strict ? answerTo(rest, []) : f;
  const found = firstOf(named) ? named : f;
  const rows = f.say === CANT_TELL && found === f ? f.close : [...found.items, ...found.close];
  return { ...f, kind: rows.length > 0 ? "close" : "none", items: [], close: rows, parts: found.parts, held: undefined, head: undefined, sister: undefined, cow: undefined, offices: undefined, say: CANT_TELL, named: rows.length > 0 ? undefined : (f.named ?? found.named) };
}
/** "No milk, just ice cream", "cancel the Sprite and send Fanta", "hold the Dasani until January, need Quench": what to leave out, then what they'd like. */
const SWAPS = (() => {
  const out = "(?:the |any |our |my |some |more )*(?<out>[a-z0-9%.’'& ,/+-]{2,60}?)";
  const ask = "(?:(?:please|pls|now|then|and|but|so) )*(?:(?:(?:we|i)(?:[’']d|[’']ll)? )?(?:(?:just|only) )?(?:just|only|send|give|get|add|bring|order|need|want|like|take|do)(?: (?:us|me))?(?: (?:just|only|the|some|more))*) ";
  const want = "(?<want>[^\\n.;!?]{2,120}?)";
  return [
    `^no ${out}[,;.]* ${ask}${want}$`,
    `^(?:(?:please|pls|can you|could you|we|i|we[’']re|i[’']m|we are|i am) )*(?:cancel|drop|skip|remove|scratch|leave out|forget|not interested in|(?:don[’']?t|do not) (?:want|need|send)) ${out}[,;.]* (?:(?:and|but) )?${ask}${want}$`,
    `^(?:(?:please|pls|can you|could you) )*hold (?:off (?:on )?)?${out} (?:until|till|til) (?:[^,;.\\n]{2,30}(?:[,;.]+| and| but| then)|(?:(?:next|this|the|end of|after|early|late|mid) )*(?:weeks?|months?|years?|further notice|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|${MONTH}(?: \\d{1,2}(?:st|nd|rd|th)?)?)) (?:${ask})?${want}$`,
  ].map((test) => new RegExp(test, "i"));
})();
/** What they left out, by name: "milk", "Sprite". */
const nameOf = (piece: string) => {
  const a = read(correct(phrases(plain(piece))));
  if (a.names.length === 0) return CAT_NAMES.get(a.cats[0] ?? "") ?? AS_SAID.reduce((s, [from, to]) => s.replace(from, to), a.cats[0] ?? piece);
  const own = LIST.find((e) => full(e, a) && a.names.every((w) => e.words.has(w)));
  return own ? own.p.name.replace(/^Whole/, "whole").replace("Coca-Cola Classic", "Coke").replace(/,? \d.*$|, .*$/, "") : piece.replace(/\b[a-z]/g, (c) => c.toUpperCase());
};
/** "Everything except the ice cream" is the whole list without it. Not "anything but milk": the coffees have milk in them. */
function allBut(typed: string): Found | undefined {
  const [, out = ""] = /^\s*(?:everything|anything|all|(?:(?:every|any|all)(?: (?:the|your|of your))?|(?:your|the) (?:whole|entire|full)) (?:products?|items?|things?|stuff|list|line|range|menu|catalog(?:ue)?)|(?:your|the) (?:whole|entire|full) (?:list|line|range|menu))(?: (?:you|u) (?:have|got|carry|sell|supply))? (?:but|except|besides|other than|apart from|minus|without)(?: for)? ([^.;!?\n]+?)(?:,? (?:please|pls|thanks|thank you))*[\s.!?]*$/i.exec(typed) ?? [];
  const pieces = out.replace(/\b(?:the|your|any) /gi, "").split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
  const outs = pieces.map(cleanly);
  if (pieces.length === 0 || ALLERGY.test(typed) || /\bco(?:ke|ca[ -]?cola) (?:products?|items?|stuff|drinks?|brands?|line)\b/i.test(out) || !outs.every((a) => a && !a.cats.some((c) => c === "milk" || c === "dairy") && !(a.cats.length === 0 && a.names.every((w) => FLAVOR.test(w) || SHAKE.test(w) || VARIANT.has(w))))) return undefined;
  const gone = PRODUCTS.filter((p) => outs.some((a) => a && having(a, "shows").some((e) => e.p === p)));
  const items = PRODUCTS.filter((p) => !gone.includes(p));
  return gone.length === 0 || items.length === 0 ? undefined : { kind: "items", items, close: [], places: [], parts: [], missing: [], gone, head: `We left out ${listed(pieces.map(nameOf))}.` };
}
/** "Coke cans only. Sprite next month": the Sprite is for later, so it isn't listed now. */
function later(typed: string): Found | undefined {
  const late = putOff(typed);
  if (late.length === 0 || SAYS_NO.test(typed.replace(/\b(?:only|but)\b/gi, " ")) || ALLERGY.test(typed)) return undefined;
  const parts = typed.split(/\s*(?:[.;!?|\n]+(?!\d)|,|\b(?:and|but|then)\b|&)\s*/i).map((part) => part.trim()).filter(Boolean);
  const isLate = (part: string) => late.includes(part.toLowerCase());
  const out = parts.filter(isLate).map((part) => part.replace(/,? \b(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))\b.*$/i, "").replace(/^(?:the|maybe) /i, "").trim());
  const want = parts.filter((part) => !isLate(part)).map((part) => part.replace(/\b(?:just|only|(?:for|right) now|now|today|this (?:week|month|time|order))\b/gi, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  const outs = out.map(cleanly);
  if (out.length === 0 || want.length === 0 || !outs.every(Boolean)) return undefined;
  const gone = new Set(outs.flatMap((a) => (a ? having(a, "shows").map((e) => e.p) : [])));
  const f = searchProducts(want.join(", "));
  const keep = (rows: Product[]) => rows.filter((p) => !gone.has(p));
  if (gone.size === 0 || f.held || f.sister || f.head || !firstOf({ ...f, items: keep(f.items), close: keep(f.close) })) return undefined;
  return { ...f, items: keep(f.items), close: keep(f.close), parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...f.gone, ...gone])], head: `We left out ${listed(out.map(nameOf))}.` };
}
function swapped(typed: string): Found | undefined {
  for (const test of SWAPS) {
    const { out, want } = test.exec(typed.trim().replace(/[\s.!]+$/, ""))?.groups ?? {};
    if (!out || !want || ALLERGY.test(typed)) continue;
    const pieces = out.split(/\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)\s*/i).filter(Boolean);
    const wants = want.replace(/\b(?:instead|now|today|please|pls|asap)\b/gi, " ").split(/\s*(?:,|\/|&|\+|\b(?:and|plus)\b)\s*/i).map((part) => part.trim()).filter(Boolean);
    const outs = pieces.map(cleanly);
    // A date ends what's on hold, so "hold the vanilla until June, chocolate and mint tubs" can't be read another way.
    const held = test === SWAPS[2];
    if (pieces.length === 0 || wants.length === 0 || !outs.every((a) => a && (held || !a.names.some((w) => FLAVOR.test(w) || SHAKE.test(w)) && !(a.names.length > 0 && a.cats.length === 0 && a.names.every((w) => VARIANT.has(w))))) || !wants.every(cleanly)) continue;
    const gone = new Set(outs.flatMap((a) => (a ? having(a, "shows").map((e) => e.p) : [])));
    // "No milk, just coffee": the coffees have milk in them, so that one isn't ours to read.
    const milky = outs.some((a) => a && a.names.length === 0 && a.cats.some((c) => c === "milk" || c === "dairy"));
    const f = searchProducts(held ? want : wants.join(", "));
    const keep = (rows: Product[]) => rows.filter((p) => !gone.has(p));
    if (gone.size === 0 || !firstOf(f) || f.held || f.gone.length > 0 || f.sister || f.head || f.missing.length > 0) continue;
    if (wants.some((part) => keep(having(cleanly(part) ?? read(part)).map((e) => e.p)).length === 0)) continue;
    if (milky && [...f.items, ...f.close].some((p) => against(p, ["milk"], undefined) && p.group !== "ice-cream")) continue;
    return { ...f, items: keep(f.items), close: keep(f.close), parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...gone], head: `We left out ${listed(pieces.map(nameOf))}.` };
  }
  return undefined;
}
/** Words that make it about someone's health or what's in it, not about which item to send. */
const HEALTH = /\b(?:allerg\w*|anaphyla\w*|epi ?pen|intoleran\w*|sensitiv\w*|celiac|coeliac|diabet\w*|hives|rash\w*|react\w*|doctor|stomach|sick|pregnan\w*|caffein\w*(?![ -]free)|caffiene|hormones?|nuts?|dairy|gluten|lactose|vegan|halal|kosher|calories?|carbs?|ingredients?|preservatives?|sweeteners?|dyes?)\b|(?<!\bzero )\bsugar\b(?![ -]?free)/i;
/* ---------- A no about something that isn't on the list: "milk, skip the skim", "orange juice no pulp" ---------- */
const FAT = /^(?:skim(?:med)?|non ?fat|fat ?free|reduced(?: fat)?|half fat|[23](?:\.\d+)? ?(?:%|percent)|two percent)(?: milk)?(?![a-z\d])/i;
const NO_ROW_FLAVOR = /\b(?:apples?|guavas?|peach(?:es)?|lychees?|passion ?fruits?|watermelons?|kiwis?|pears?|pomegranates?|cranberr(?:y|ies)|blueberr(?:y|ies)|blackberr(?:y|ies)|papayas?|melons?|honeydew|calamansi|tamarind|hibiscus|ube|matcha|taro|pandan|butterscotch|cinnamon|pumpkin|licorice|bubble ?gum|cotton candy|neapolitan|sherbet|sorbet|praline|toffee|fudge|maple|honey|cucumbers?|tomato(?:es)?|grapefruits?|tangerines?|plums?|apricots?|dragon ?fruit|caramel|flavou?r(?:ed|ings?|s)?|unflavou?red)\b/i;
const EXTRA = /^(?:pulp|ice|pink|straws?|lids?|foam|cups?|napkins?|whip(?:ped)?(?: cream)?|toppings?|sprinkles|plastic|glass|styrofoam|paper|alumin(?:i)?um|labels?|logos?|stickers?|pallets?|wrap|shrink ?wrap|crates?|dents?|dented|expired|organic|carbonat(?:ed|ion)|bubbles?|bubbly|fizz|fizzy|spicy|chunks?|chunky|bits|seeds?|tint|blue|red|green|purple|yellow)\b/i;
/** After a no, these aren't things: "Sprite no thanks", "Sprite no good", "Sprite no bueno". */
const NOT_A_THING = /\b(?:thank\w*|thx|gracias|salamat|bueno|mas|dice|way|good|bien|longer|need\w*|go|ones?|more|deal|luck|idea|clue|rush|hurry|worr\w+|problems?|sales?|room|space|stock|answers?|repl\w+|show|fun|joke|kidding|doubt|matter|fuss|hassle|excuses?|complaints?|interest\w*|use|point|chance|reason|wonder|comment|sir\w*|ma[’']?am|bro|dude|hope|demand|market|buyers?|takers?|customers?|funds?|money|budget|orders?|deliver\w*|invoices?|quotes?|prices?|charges?|fees?|calls?|it|this|that|those|these|them|em|dis|dat|dem|any(?:thing|more)?|all|everything|yet|now|again|ever|today|tomorrow|tonight|week\w*|month\w*|years?|time|\w+day|\w+ing|\w+n[’']?t)\b/i;
/** The names here say nothing about a flavor, so a no to one can't be answered from them. */
const NO_FLAVOR_SAID = /^(?:paradise-sun|freal-mystery|bodyarmor|bodyarmor-zero-sugar|topo-chico-sabores|vitaminwater-zero-sugar|vitaminwater-fountain|powerade-zero-sugar|core-power|crystal-creamery|mccolls|dispensers)$/;
const A_NO = /(?:[,;:(]|\s[–—-])?\s*\b(anything but|every ?thing but|(?:but )?(?:no|not|without|w ?\/ ?o(?:ut)?|except(?: for)?|minus|sans)|(?:but |and )?(?:skip|hold|leave out|leave off)|(?:(?:please|we|i|but|and) )*(?:don[’']?t|do not) (?:want|need|send|bring|include|add))(?=\s) +((?:the|any|your|that|a) )?([^,.;:!?()\n]+)\)?/gi;
/** Where a no ends without a comma: "no pulp please", "no 2% 3 cs whole", "no ice for Friday". */
const NO_ENDS = /\s*(?:\b(?:please|pls|plz|thanks|thank you|thx|but|just|only|instead|send|need|want|give|get|bring|we|i|you|for|to|by|on|at|today|tomorrow|tonight|this|next|then|with|keep|no|not|without|skip|except|hold)\b|\b\d+(?![\d.]* ?(?:%|percent|up\b|hour))).*$/is;
/** What one thing after a no is: not on the list, one of ours, about someone's health, or nothing we can place. */
const turnedDown = (piece: string, plainNot: boolean): "out" | "listed" | "ours" | "health" | "unsure" => {
  const words = plain(piece).split(" ");
  // "Not the red one" picks between two of ours.
  if (/\b(?:blue|red|green|purple|yellow)(?: ones?)$/i.test(piece)) return "unsure";
  if (/^(?:the )?(?:zeros?|diets?)$/i.test(piece)) return "listed";
  if (!/^whip(?:ped)? cream$/i.test(piece) && (HEALTH.test(piece) || /\b(?:zero|diet|light|lite|decaf)\b/i.test(piece) || words.some((w) => FOODS.has(single(w)) && !/^(?:milk|chocolate|pineapple)$/.test(single(w))))) return "health";
  const a = read(correct(phrases(plain(piece))));
  // "No cherry Sprite" names one of ours, so it's only left out beside that name.
  if (a.names.some((w) => !FLAVOR.test(w) && !WEAK.test(w) && !VARIANT.has(w)) && !brandIn(plain(piece), false, RIVALS)) return a.unknown.length > 0 || having(a).length === 0 ? "ours" : "listed";
  if (FAT.test(piece) || NO_ROW_FLAVOR.test(piece) || EXTRA.test(piece) || brandIn(plain(piece), false, [...RIVALS, ...SISTERS])) return "out";
  if (a.names.length + a.cats.length + a.forms.length + a.sizes.length > 0 && having(a).length > 0 && a.unknown.length === 0) return "listed";
  if (a.names.length > 0 && a.unknown.length === 0) return "out";
  return !plainNot && a.unknown.length > 0 && words.length < 4 && !NOT_A_THING.test(piece) && !words.some((w) => EVERYDAY.has(w) || OURS.has(w)) ? "out" : "unsure";
};
/** What the same search shows without the no, less any row that says the refused word. Allergies, diets, sugar and caffeine never come here. */
function withoutNo(heard: string, asIs: Found): Found | undefined {
  if (ALLERGY.test(heard)) return undefined;
  // "No Pepsi, Mountain Dew or Mug" turns down all three.
  let mixed = false;
  const typed = heard.replace(/\b(no|not|without|w ?\/ ?o(?:ut)?|except|skip|hold|anything but|need|want|send) ([^.;:!?()\n]+?,? n?or [^,.;:!?()\n]+)/gi, (all, no: string, list: string) => {
    const kinds = list.split(/,|\bn?or\b/i).map((piece) => piece.trim()).filter(Boolean).map((piece) => (/^\d/.test(piece) && read(plain(piece)).sizes.length > 0 ? "listed" : piece.replace(NO_ENDS, "") && turnedDown(piece.replace(NO_ENDS, ""), true)));
    if (!list.includes(",") || !kinds.every(Boolean) || !kinds.includes("out")) return all;
    // "No ice, Coke or Sprite" may want the Coke and the Sprite, or none of them.
    if (kinds.some((kind) => kind !== "out") && !/^[^,]*,\s*n?or\b[^,]*$/i.test(list)) mixed = true;
    return `${no} ${list.replace(/,(?: n?or\b)?/gi, " or")}`;
  })
    // "No fat free, or strawberry" is one no.
    .replace(/,\s*(?=n?or\b)/gi, " ");
  if (mixed) return undefined;
  const outs: string[] = [];
  let stop = false;
  let everything = false;
  const rest = typed.replace(A_NO, (all: string, no: string, _the: string | undefined, said: string, at: number) => {
    let what = said.replace(NO_ENDS, "").trim();
    let after = said.slice(what.length);
    // "No fat free or 5 gal bags" isn't over at the 5. "No skim and 2 cs Sprite" is.
    if (/\b(?:n?or|and)$|[&+/]$/i.test(what)) {
      const then = cleanly(after.trim());
      if (/\bn?or$|\/$/i.test(what) || !then || then.sizes.length > 0 || then.names.length + then.cats.length === 0) { stop = true; return all; }
      after = `, ${after.trim()}`;
    }
    // "No pulp orange juice" is orange juice, and "no 2% whole please" is whole milk.
    const [own] = (/^(?:pulp|ice|straws?|foam)\b(?! ?(?:cream|coffee|tea|cold))/i.exec(what) ?? FAT.exec(what)) ?? [];
    const next = own ? what.slice(own.length) : "";
    if (own && next.trim() && !/^\s*(?:,|\/|&|\+|\b(?:n?or|and)\b)/i.test(next)) { what = own; after = `${next}${after}`; }
    const pieces = what.split(/\s*(?:\/|&|\+|\b(?:n?or|and)\b)\s*/i).map((piece) => piece.replace(/^(?:the|any|no|not) /i, "").trim()).filter(Boolean);
    const plainNot = /\bnot$|\b(?:want|need|send|bring|include|add)$/i.test(no);
    // "Sprite is not cold" is about the Sprite.
    if (/\bnot$/i.test(no) && /\b(?:is|are|was|were|am|do|does|did|can|could|will|would|should|have|has|had|you|we|i|they|he|she|it|if|or|why|(?:it|that|he|she|there|what|this)[’']s|[a-z]+[’'](?:re|m|ve|ll|d))$/i.test(typed.slice(0, at).trim())) return all;
    const kinds = pieces.map((piece) => turnedDown(piece, plainNot));
    if (kinds.every((kind) => kind === "listed")) return all;
    // "No skim and Sprite" might want the Sprite.
    const mine = pieces.filter((_, i) => kinds[i] === "listed");
    if (kinds.some((kind) => kind !== "out" && kind !== "listed") || (mine.length > 0 && !/\bn?or\b/i.test(what))) { stop = true; return all; }
    outs.push(...pieces.filter((_, i) => kinds[i] === "out"));
    everything ||= /^(?:any|every)/i.test(no);
    return `${mine.length > 0 ? `, no ${mine.join(" or ")}` : ""}${/^\s*(?:\d|just\b|only\b|send\b|need\b)/i.test(after) ? "," : ""} ${after.replace(/^\s*(?:but|instead)\b/i, "")}`;
  }).replace(/^[\s,.;:–—-]+|[\s,;:–—(-]+$/g, "").replace(/\s+/g, " ");
  if (stop || outs.length === 0) return undefined;
  // "Ice cream, no salt" is about what's in it. "No chocolate milk" is only a flavor.
  if (asIs.say === CANT_TELL && !outs.every((piece) => FAT.test(piece) || NO_ROW_FLAVOR.test(piece) || EXTRA.test(piece) || brandIn(plain(piece), false, [...RIVALS, ...SISTERS]) || read(correct(phrases(plain(piece)))).names.some((w) => FLAVOR.test(w)))) return undefined;
  const bare = rest.replace(/\b(?:please|pls|plz|thanks|thank you|thx)\b/gi, "").replace(/[\s,.!]+/g, " ").trim();
  const all = (everything && !bare) || /^(?:everything|the whole list|all of it)$/i.test(bare);
  const f = all ? { ...searchProducts(""), kind: "items" as const } : /[a-z]/i.test(rest) ? searchProducts(rest) : undefined;
  if (!f || f.held || f.say === CANT_TELL || !firstOf(f)) return undefined;
  // There's whole and 1% here, so no row is skim or 2%.
  const words = outs.filter((piece) => !FAT.test(piece)).map((piece) => plain(piece).split(" ").map(single).filter((w) => w.length > 1 && !/^(?:milk|juice|soda|tea|water|coffee|drink|flavou?r|and|the)$/.test(w))).filter((w) => w.length > 0);
  const says = (e: Entry) => words.some((all) => all.every((w) => plain(`${e.p.name} ${e.p.full ?? ""} ${e.p.also ?? ""} ${e.p.flavors ?? ""}`).split(" ").map(single).includes(w)))
    || (outs.some((piece) => /^flavou?r/i.test(piece)) && e.p.id === "topo-chico-sabores") || (outs.some((piece) => /^(?:bubbl|fizz|carbonat)/i.test(piece)) && inCat(e, "sparkling"));
  const rows = [...f.items, ...f.close];
  const gone = LIST.filter((e) => rows.includes(e.p) && says(e)).map((e) => e.p);
  const keep = (list: Product[]) => list.filter((p) => !gone.includes(p));
  const left = { ...f, items: keep(f.items), close: keep(f.close), parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...f.gone, ...gone])], head: gone.length > 0 ? `We left out ${listed(outs)}.` : f.head };
  if (!firstOf(left)) return undefined;
  // A fat level, a brand or a flavor can be read off the names. Pulp, ice and pink can't.
  const saidInNames = (piece: string) => FAT.test(piece) ? keep(rows).some((p) => p.group === "milk") : Boolean(brandIn(plain(piece), false, [...RIVALS, ...SISTERS])) || (NO_ROW_FLAVOR.test(piece) || read(correct(phrases(plain(piece)))).names.some((w) => FLAVOR.test(w))) && !keep(rows).some((p) => NO_FLAVOR_SAID.test(p.id));
  if (left.items.length === 0 || outs.every(saidInNames)) return { ...left, kind: left.items.length > 0 ? "items" : "close" };
  return { ...left, kind: "close", items: [], close: [...left.items, ...left.close], head: undefined };
}
/** "Root beer, not Barq's": one brand of it is on the list, so that's what they're told. It doesn't say there's nothing else. */
const ONLY_ONE: [RegExp, string, string][] = [
  [/\broot ?beers?\b/i, "barqs", "We list Barq’s for root beer. Ask us about others."],
  [/\bginger ?ales?\b/i, "seagrams", "We list Seagram’s for ginger ale. Ask us about others."],
];
function onlyOne(typed: string): Found | undefined {
  for (const [kind, id, say] of ONLY_ONE) {
    const brand = id === "barqs" ? "barq[’']?s?" : "seagram[’']?s?";
    if (!new RegExp(`^(?:(?:do you have|any|some|other|need|we|i|want|got|\\d+|cases?|cs|of) )*${kind.source},? (?:(?:that|which)(?:[’']?s| is| isn[’']?t)? )?(?:but |just |only )?(?:not?|without|except|besides|other than|apart from|anything but|rather than|instead of|skip|isn[’']?t)(?: the| any)? ${brand}(?: ${kind.source})?(?: (?:please|pls|thanks))?[\\s.!?]*$|^(?:not?|anything but|skip) ${brand},? (?:some |any |other |another |a different )*${kind.source}[\\s.!?]*$`, "i").test(typed)) continue;
    const gone = PRODUCTS.filter((p) => p.id.startsWith(id));
    return { kind: "none", items: [], close: [], places: [], parts: [], missing: [], gone, say, named: "coke" };
  }
  return undefined;
}
/** The words for a pack, and whether a row comes in it. */
const PACKS: [string, RegExp, (e: Entry) => Fit][] = [
  ["cans", /^(?:cans?|canned)$/i, (e) => formFit(e, "can")],
  ["bottles", /^(?:bottles?|bottled)$/i, (e) => formFit(e, "bottle")],
  ["bag-in-box", /^(?:bibs?|bag[ -]in[ -]box(?:es)?|bags? in (?:a )?box|syrups?|fountains?|fountain syrups?)$/i, (e) => (e.p.group === "fountain" ? "yes" : "no")],
  ["2 liter bottles", /^(?:2|two)[ -]?(?:l|ltrs?|lit(?:er|re)s?)(?: bottles?)?$/i, (e) => (e.sizes.some((s) => sameSize(s, 2000)) ? "yes" : e.form === "packaged" ? "unknown" : "no")],
  ["gallons", /^(?:gallons?|gals?)$/i, (e) => (/\bgal(?:lons?)?\b/i.test(`${e.p.name} ${e.p.pack}`) ? "yes" : e.form === "packaged" ? "unknown" : "no")],
  ["cartons", /^cartons?$/i, (e) => (/\bcartons?\b/i.test(e.p.pack) ? "yes" : e.form === "packaged" ? "unknown" : "no")],
  ["jugs", /^jugs?$/i, (e) => formFit(e, "jug")],
  ["tubs", /^tubs?$/i, (e) => formFit(e, "tub")],
  ["quarts", /^(?:quarts?|qts?)$/i, (e) => (/\bquart\b/i.test(`${e.p.name} ${e.p.pack}`) ? "yes" : e.form === "packaged" ? "unknown" : "no")],
];
const PACK = "(?:cans?|canned|bottles?|bottled|bibs?|bag[ -]in[ -]box(?:es)?|bags? in (?:a )?box|fountain syrups?|syrups?|fountains?|(?:2|two)[ -]?(?:l|ltrs?|lit(?:er|re)s?)(?: bottles?)?|gallons?|gals?|quarts?|qts?|cartons?|jugs?|tubs?)";
const NO_PACK = new RegExp(`,? *(?:[(–—-] *)?\\b(?:(?:but|and|just) )?(?:not?|without|w/o|except|instead of|rather than|skip|minus|(?:we |i )?(?:don[’']?t|do not) (?:want|need))(?: (?:in|the|any|from|a))* ((?:(?:small|little|big|large|plastic) )?${PACK}(?:(?: or |/|, or | and |, )${PACK})*)\\)?(?=\\s*(?:$|[.,;!?)]|(?:please|pls|plz|thanks|thank you)\\b))`, "gi");
/** "Diet Coke bottles, not cans": a no on a pack holds for every row, the close ones too. With none in the pack they'd like, that's said. */
function noPack(heard: string, found: Found): Found {
  const typed = closing(heard).replace(/ please$/i, "");
  // In a list, "Fanta (not cans) and Blend Mocha" is only about the Fanta.
  const list = typed.replace(NO_PACK, (all) => all.replace(/,|&|\+/g, " ").replace(/\band\b/gi, "or")).split(/\s*(?:[,;&+\n]|\band\b)\s*/i).filter((part) => part.trim());
  // "No cans, Diet Coke bottles" is one item with its no in front.
  const inFront = list.length === 2 && list.some((part) => part.search(NO_PACK) >= 0 && !part.replace(NO_PACK, "").trim());
  if (list.length > 1 && !inFront) {
    const others = list.filter((part) => part.search(NO_PACK) < 0).flatMap((part) => { const a = cleanly(part); return a ? having(a).map((e) => e.p) : []; });
    const gone = list.filter((part) => part.search(NO_PACK) >= 0).flatMap((part) => {
      const alone = noPack(part.trim(), found);
      return alone === found ? [] : alone.gone;
    }).filter((p) => !others.includes(p));
    const keep = (rows: Product[]) => rows.filter((p) => !gone.includes(p));
    if (![...found.items, ...found.close].some((p) => gone.includes(p))) return found;
    const [items, close] = [keep(found.items), keep(found.close)];
    return { ...found, items, close, parts: found.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...found.gone, ...gone])], kind: items.length > 0 ? "items" : close.length > 0 ? "close" : "none", say: items.length + close.length > 0 ? found.say : UNSORTED };
  }
  const outs: string[] = [];
  const rest = typed.replace(NO_PACK, (_, list: string) => { outs.push(...list.split(/\s*(?:,|\/|\bor\b|\band\b)\s*/i).filter(Boolean)); return " "; }).replace(/\b(?:please|pls|plz|thanks|thank you)\b/gi, " ").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,.!?]+$/g, "");
  if (outs.length === 0 || !rest || ALLERGY.test(typed)) return found;
  const sized = outs.some((word) => /^(?:small|little|big|large|plastic) /i.test(word));
  const kindsOf = (words: string[]) => PACKS.filter(([, test]) => words.some((word) => test.test(word)));
  const asks = [...rest.matchAll(new RegExp(`(?<![\\d.] ?)\\b${PACK}\\b`, "gi"))].map(([word]) => word);
  const wanted = kindsOf(asks);
  const no = kindsOf(outs.map((word) => word.replace(/^(?:small|little|big|large|plastic) /i, ""))).filter((pack) => !wanted.includes(pack));
  // "Water, no small bottles" may still want a big one.
  if (no.length === 0 || (sized && wanted.length === 0)) return found;
  const refusedToo = (p: Product) => LIST.some((e) => e.p === p && no.some(([, , fit]) => fit(e) === "yes")) && !(p.id.endsWith("-gallon") && wanted.some(([pack]) => pack === "gallons"));
  const keep = (rows: Product[]) => rows.filter((p) => !refusedToo(p));
  const named = asks.reduce((s, word) => s.replace(word, " "), rest).replace(/\b(?:in|as|the|a)\b(?=\s*(?:,|$|\s))/gi, " ").replace(HOW_MANY, "").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
  const one = cleanly(named);
  const strip = (f: Found): Found => {
    const items = keep(f.items);
    const close = keep(f.close);
    return items.length + close.length === f.items.length + f.close.length ? f : { ...f, items, close, parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...f.gone, ...f.items.filter(refusedToo), ...f.close.filter(refusedToo)])], kind: items.length > 0 ? "items" : close.length > 0 ? "close" : "none", head: items.length > 0 ? f.head : undefined, say: items.length + close.length > 0 ? f.say : UNSORTED, held: undefined };
  };
  if (!one || /[,&+]|\band\b|\bor\b/i.test(named) || HEALTH.test(typed)) return strip(found);
  const base = searchProducts(named);
  if (base.held || !firstOf(base)) return strip(found);
  const all = [...base.items, ...base.close];
  const fits = (p: Product) => { const e = LIST.find((entry) => entry.p === p); return e && wanted.length > 0 ? (wanted.some(([, , fit]) => fit(e) === "yes") ? "yes" : wanted.some(([, , fit]) => fit(e) === "unknown") ? "unknown" : "no") : "yes"; };
  const rows = keep(all);
  const right = rows.filter((p) => fits(p) === "yes");
  const gone = all.filter(refusedToo);
  if (right.length > 0) {
    const lead = (list: Product[]) => [...list.filter((p) => right.includes(p)), ...list.filter((p) => !right.includes(p))];
    const cut = strip(found);
    const f = lead(cut.items).every((p, i) => p === cut.items[i]) && lead(cut.close).every((p, i) => p === cut.close[i]) ? cut : { ...cut, items: lead(cut.items), close: lead(cut.close) };
    return right.some((p) => f.items.includes(p) || (base.items.length === 0 && f.close.includes(p))) ? f : { ...base, ...(base.items.some((p) => right.includes(p)) ? { kind: "items" as const, items: right, close: [] } : { kind: "close" as const, items: [], close: right }), parts: [], gone, head: undefined };
  }
  // Coke Zero has a row that doesn't say its pack, so whether it comes in bottles is a question.
  const own = rows.filter((p) => plain(p.name) === plain(nameOf(named)) || base.items.length === 1);
  const open = own.some((p) => fits(p) === "unknown");
  const [want] = wanted;
  const name = nameOf(named).replace(/^(?:Root Beer|Ginger Ale)s?$/, (kind) => kind.toLowerCase()).replace(/^Barqs$/, "Barq’s");
  const say = open || !want ? undefined : `We don’t list ${name} in ${want[0]}.`;
  const close = [...rows.filter((p) => p.group === "fountain"), ...rows.filter((p) => p.group !== "fountain")];
  return { ...base, kind: close.length > 0 ? "close" : "none", items: [], close, parts: [], gone, head: undefined, say: say ?? (close.length > 0 ? undefined : UNSORTED), named: close.length > 0 ? undefined : sideOf(base) };
}
const answers = new Map<string, Found>();
/** Whatever goes wrong in here, the page stays up with their words in the box, and the usual Ask. */
export function searchProducts(typed: string): Found {
  const f = lastCheck(typed, reading(typed));
  try {
    const after = afterNo(typed);
    if (after) return onlyPack(typed, after);
    const between = noBetween(typed);
    if (between) return onlyPack(typed, between);
    return onlyPack(typed, f.kind === "items" ? f : (byClauses(typed, f) ?? notOnly(typed, f)));
  } catch {
    return f;
  }
}
/** "Coke, no Sprite, Fanta": one item after the no is one they'd like. A list, a flavor or a pack there can be read two ways, so they're asked. */
const NO_THEN = /^(.*[a-z\d)%])[,.;]? +(?:but )?(?:no|not|without|skip) (?:the |any )?([^,.;:!?\n]+?), *([^.;:!?\n]+)$/i;
function afterNo(typed: string): Found | undefined {
  const PLAIN_WISH = new RegExp(`${NEW_WISH.source}|(?<![a-z])\\d|\\b(?:all|both|each|every|my|our|we|i|they|it|because|due|since)\\b`, "i");
  const said = tidy(typed).replace(SIGN_OFF, "").trim();
  const [, before = "", no = "", after = ""] = NO_THEN.exec(said) ?? [];
  if (!before || /^(?:n?or|and)\b/i.test(after) || SAYS_NO.test(before) || SAYS_NO.test(after) || PLAIN_WISH.test(after) || PLAIN_WISH.test(no.replace(new RegExp(`\\d+(?:\\.\\d+)? ?-?(?:${A_UNIT}|%)`, "gi"), "")) || HEALTH.test(no) || companies(said) !== said) return undefined;
  const pieces = after.split(/\s*,?\s*\b(?:and|or)\b\s*|\s*[,&+]\s*/i).filter(Boolean);
  const names = (piece: string) => { const a = cleanly(piece); return a !== undefined && (a.names.some((w) => !FLAVOR.test(w)) || /\b(?:coffee|ice ?cream|(?:milk)?shakes?|smoothies?|tea|soda|juice|milk)\b/i.test(piece) || (a.cats.length > 0 && a.forms.length === 0)) && !VARIANT.has(piece.toLowerCase()) && !new RegExp(`^${PACK}$`, "i").test(piece); };
  const trait = (piece: string) => names(piece) || cleanly(piece) !== undefined || FLAVOR.test(piece) || VARIANT.has(piece.toLowerCase()) || new RegExp(`^${PACK}$`, "i").test(piece);
  if (pieces.length === 0 || !pieces.every(trait) || !(cleanly(no) ?? FLAVOR.test(no) ? true : trait(no)) || !firstOf(searchProducts(before))) return undefined;
  const [one = ""] = pieces;
  if (pieces.length === 1 && names(one)) {
    const [kind, own] = [searchProducts(`${before}, no ${no}`), searchProducts(one)];
    // "Soda, no Coke, Sprite": the Sprite is one of those sodas already.
    const f = own.items.length > 0 && own.items.every((p) => kind.items.includes(p)) ? kind : searchProducts(`${before}, ${one}, no ${no}`);
    return firstOf(f) && !f.held && f.say !== CANT_TELL ? { ...f, head: f.head ?? `We left out ${nameOf(no)}.` } : undefined;
  }
  const refused = `${before}, no ${[no, ...pieces].join(", no ")}`;
  const f = searchProducts(refused);
  if (f.held) return undefined;
  const what = listed(pieces);
  return { ...f, either: { what, want: `${before}, ${after}, no ${no}`, no: refused } };
}
/** Where one line of an order stops and the next starts. */
const A_BREAK = /\s*(\n+|[;¦]|,(?!\d)|\.(?=\s|$)|(?<!\bw)\/(?!\d)|(?<=\s)[-–—](?=\s))\s*/;
const NO_LINE = /^(?:(?:but|and|also) )*(?:no(?: more)?|not|without|skip) (?:the |any |our )?(.+)$/i;
const LAST_AMOUNT = /[ ,]*\b(?:x ?)?\d+ ?(?:x|cs|cases?|boxe?s?|bxs?|packs?|pcs?|ea|each)?$/i;
/** "Coke 5 cs / no Sprite / root beer 2 cs": the no is about its own line, and the lines around it are what they'd like. With only commas and no amounts, a list after the no can be read two ways, so they're asked. */
function noBetween(typed: string): Found | undefined {
  if (HEALTH.test(typed) || ALLERGY.test(typed)) return undefined;
  const said = byColor(tidy(typed)).replace(SIGN_OFF, "").trim();
  if (companies(said) !== said) return undefined;
  const cuts = said.replace(/(?<=[a-z\d)])(?<!\b(?:but|and|also|with|please|is|are|there|have|has)) +(?=no [a-z\d])/gi, ", ").replace(/\s+\/\s*|\s*\/\s+/g, " ¦ ").split(A_BREAK);
  const wishes: string[] = [];
  const nos: string[] = [];
  const asked: string[] = [];
  const open: string[] = [];
  const size = new RegExp(`^(?:${PACK}|\\d+(?:\\.\\d+)? ?-?(?:${A_UNIT}|%)(?: ${PACK})?)$`, "i");
  const listOf = (text: string) => text.split(/\s*\b(?:and|n?or)\b\s*|\s*[&+]\s*/i).map((part) => part.trim()).filter(Boolean);
  const isName = (part: string) => {
    const a = cleanly(part);
    return /^(?:iced )?coffees?$/i.test(part) || a !== undefined && !VARIANT.has(part.toLowerCase()) && !size.test(part) && (a.names.some((w) => !FLAVOR.test(w)) || a.cats.length > 0 || /\b(?:coffee|ice ?cream|(?:milk)?shakes?|smoothies?|tea|soda|juice|milk)\b/i.test(part));
  };
  const apartFrom = (a: string, b: string) => {
    const [one, other, both] = [a, b, `${a} ${b}`].map((text) => searchProducts(text).items);
    return one !== undefined && other !== undefined && one.length > 0 && other.length > 0 && !one.some((p) => other.includes(p)) && both?.length !== 1;
  };
  // What came since the last no, and whether it's plainly wanted.
  let run: string[] = [];
  let plainWish = true;
  let counted = false;
  let lines: string[] = [];
  const openLines: string[] = [];
  let later = false;
  // "Milk / no low fat / whole": the whole is one kind of what they named first, so it may be one more no.
  let first = "";
  const oneKind = (part: string) => {
    const [all, own] = [searchProducts(first).items, searchProducts(part).items];
    return own.length > 0 && own.every((p) => all.includes(p));
  };
  const settle = () => {
    if (run.length > 0 && !counted && (first ? run.every(oneKind) || (!plainWish && run.length > 1) : !plainWish && run.length > 1)) {
      open.push(...run);
      openLines.push(...lines);
    }
    lines = [];
    counted = false;
    run = [];
  };
  for (let i = 0; i < cuts.length; i += 2) {
    const line = (cuts[i] ?? "").trim();
    if (!line) continue;
    const [before = "", after = ""] = [cuts[i - 1], cuts[i + 1]];
    const [, no = ""] = NO_LINE.exec(line) ?? [];
    if (no) {
      const said = listOf(no);
      // "No one drinks Bodyarmor" isn't a no to an item named "one drinks".
      if (/^(?:one|body)\b/i.test(no) || NEW_WISH.test(no) || !said.every((part) => cleanly(part) ?? (FLAVOR.test(part.toLowerCase()) || VARIANT.has(part.toLowerCase()) || size.test(part)))) return undefined;
      settle();
      // "Coke no Sprite root beer" names two things after the no, and doesn't say which way the second one goes.
      const words = said.length === 1 ? no.split(" ") : [];
      const two = words.slice(1).map((_, at) => [words.slice(0, at + 1).join(" "), words.slice(at + 1).join(" ")] as const).find(([a, b]) => isName(a) && isName(b) && apartFrom(a, b));
      if (two) {
        nos.push(two[0]);
        open.push(two[1]);
        openLines.push(two[1]);
        wishes.push(two[1]);
        later = true;
        continue;
      }
      nos.push(no);
      const about = wishes.at(-1);
      if (about) asked.push(`${about}, no ${no}`);
      // A new line ends the no. So does the mark that set it apart from the line before, unless that's a comma.
      const apart = /[\n;.–—-]/.test(after) || (/[/¦]/.test(after) && before === after);
      if (wishes.length === 0 && !/[\n;]/.test(after)) return undefined;
      // "Soda, no Fanta/Sprite" is a no to both, and so is "no skim, or low fat".
      if ((after === "/" && before !== "/") || /^(?:n?or|and)\b/i.test((cuts[i + 2] ?? "").trim())) return undefined;
      first = /[\n;.]/.test(after) ? "" : (wishes.at(-1) ?? "");
      plainWish = apart || said.every((part) => size.test(part));
      continue;
    }
    const wish = line.replace(ASKS_FOR, "");
    const named = listOf(wish.replace(LAST_AMOUNT, "").replace(HOW_MANY, ""));
    if (named.length === 0 || SAYS_NO.test(wish) || !named.every((part) => isName(part.replace(HOW_MANY, "").replace(LAST_AMOUNT, "")))) return undefined;
    // An amount is an order, and so is what follows it.
    if (wish !== line || LAST_AMOUNT.test(wish) || /^\d/.test(wish)) counted = counted || run.length === 0;
    if (nos.length > 0) {
      run.push(...named);
      lines.push(wish);
      later = true;
    }
    wishes.push(wish);
  }
  settle();
  if (nos.length === 0 || wishes.length === 0 || !later) return undefined;
  const last = nos.map((no) => `no ${no}`).join(", ");
  if (open.length > 0) {
    const refused = `${wishes.filter((wish) => !openLines.includes(wish)).join(", ")}, ${[...nos, ...open].map((no) => `no ${no}`).join(", ")}`;
    const f = searchProducts(refused);
    return f.held ? undefined : { ...f, either: { what: listed(open), want: `${wishes.join(", ")}, ${last}`, no: refused } };
  }
  const text = meant(last);
  const all = searchProducts(wishes.join(", "));
  // "Ice cream, no chocolate" leaves out Rocky Road, too.
  const out = new Set(asked.flatMap((line) => searchProducts(line).gone));
  const left = (rows: Product[]) => rows.filter((p) => !out.has(p));
  const f = lastCheck(last, { ...all, items: left(all.items), close: left(all.close), exact: all.exact && left(all.exact), parts: all.parts.map(left).filter((part) => part.length > 0), gone: [...new Set([...all.gone, ...out])] });
  if (!firstOf(f) || f.held || f.say === CANT_TELL) return undefined;
  const rows = [...f.items, ...f.close];
  if (!wishes.every((wish) => { const own = searchProducts(wish); return [...own.items, ...own.close].some((p) => rows.includes(p)); })) return undefined;
  return { ...f, places: placesIn(typed), gone: [...new Set([...f.gone, ...PRODUCTS.filter((p) => !rows.includes(p) && hides(text, p))])], head: `We left out ${listed(nos.map(nameOf)).replace(/(\d) ?ml\b/gi, "$1 mL")}.` };
}
/** "8 pack only", "in cans only": a row whose record says another size or container isn't even close. One with no record may still be it. */
const ONLY_PACK = new RegExp(`\\b(?:only|just)(?: (?:in|the|as))* (${PACK}|\\d+(?:\\.\\d+)?[ -]?(?:packs?|pk|${A_UNIT}))\\b(?! (?:of|no|to|size))|\\b(${PACK}|\\d+(?:\\.\\d+)?[ -]?(?:packs?|pk|${A_UNIT})) only\\b`, "i");
function onlyPack(typed: string, f: Found): Found {
  const said = tidy(typed);
  const m = ONLY_PACK.exec(said);
  const want = m?.[1] ?? m?.[2];
  // One line of an order, or one of two items, may have its own "only".
  if (!want || !firstOf(f) || f.parts.length > 1) return f;
  const [, count] = /^(\d+)[ -]?(?:packs?|pk)$/i.exec(want) ?? [];
  const pack = PACKS.find(([, test]) => test.test(want));
  const [size] = count ? [] : read(correct(phrases(plain(want)))).sizes;
  const fits = (p: Product): Fit => {
    const e = LIST.find((entry) => entry.p === p);
    if (!e) return "unknown";
    if (count) return new RegExp(`\\b${count}[ -]?packs?\\b`, "i").test(p.pack) || (count === "4" && p.id.endsWith("-gallon")) ? "yes" : p.pack || p.group === "fountain" ? "no" : "unknown";
    if (pack) return pack[2](e);
    return size ? (ownSize(e, size) ? "yes" : e.sizes.length > 0 ? "no" : "unknown") : "unknown";
  };
  const keep = (rows: Product[], sure = false) => rows.filter((p) => fits(p) === "yes" || (!sure && fits(p) === "unknown"));
  const sure = f.items.some((p) => fits(p) === "yes");
  const [items, close] = [keep(f.items, sure), [...keep(f.close)]];
  if (items.length + close.length === f.items.length + f.close.length) return f;
  const gone = [...f.items, ...f.close].filter((p) => fits(p) === "no");
  const left = items.length + close.length > 0;
  const name = said.replace(ONLY_PACK, " ").replace(/\b(?:in|the|as)\b|[,.;!?]/gi, " ").replace(HOW_MANY, "").trim();
  const none = pack && cleanly(name) ? `We don’t list ${nameOf(name)} in ${pack[0]}.` : UNSORTED;
  return { ...f, items, close, exact: f.exact && keep(f.exact), parts: f.parts.map((part) => keep(part)).filter((part) => part.length > 0), gone: [...new Set([...f.gone, ...gone])], kind: items.length > 0 ? "items" : left ? "close" : "none", ...(left ? {} : { head: undefined, say: f.say ?? none, named: sideOf(f) }) };
}
/** What stays out of the whole list, too, until they clear it. */
export function refusedIn(typed: string): Set<Product> {
  const text = meant(typed);
  const f = searchProducts(typed);
  const shown = new Set([...f.items, ...f.close]);
  return new Set([...f.gone, ...PRODUCTS.filter((p) => hides(text, p))].filter((p) => !shown.has(p)));
}
/** Nothing left to show, and all they said about one company was a no: it's for either. "Dasani in cans, not bottles" is still about the Dasani. */
function notOnly(typed: string, f: Found): Found {
  const side = f.named ?? sideOf(f);
  if (firstOf(f) || f.held || f.say === CANT_TELL || (f.say && f.say !== UNSORTED && f.say !== MISREAD) || !side || side === "both" || f.gone.length === 0 || f.gone.length > 40 || !f.gone.every((p) => sideOfItem(p) === side)) return f;
  return namedSide([...refusals(meant(typed)).wanted].join(" ")) ? f : { ...f, named: "both" };
}
/** Short spellings and other words for our own things, put one way before anything is read: "lf", "1%" and "low-fat" are one name. */
const SHORT: [RegExp, string][] = [
  [/\bwh?l[et]?\b(?=\.? ?(?:milk|qts?|quarts?|gal))|\bwhle?\b/gi, "whole"],
  [/\b(?:low[- ]?fat|l\/f|lf|1 ?% ?low[- ]?fat|1 ?%(?= ?(?:milk|qts?|quarts?|gal|250|[,.;)\n]|$)))(?![a-z])/gi, "low fat"],
  [/\blow fat (?=(?:2 ?50 ?ml|8\.5 ?(?:fl )?oz|qts?|quarts?)\b(?! (?:whole )?milk))/gi, "low fat milk "],
  [/(?<=\d ?)onz(?:as?)?\b/gi, "oz"],
  [/\bh[2₂][o0]\b/gi, "water"],
  [/\b[kc]uanto(?: i| e| ang)?\b/gi, "how much is"],
  [/\bbark[’']?s\b/gi, "barq's"],
  [/\brootbeers?\b/gi, "root beer"],
  [/\bdt\.? (?=cokes?\b)/gi, "diet "],
  [/\b(?:(?:that|which) )?(?:(?:is|are) not|isn[’']?t|aren[’']?t|ain[’']?t) (?:(?:that|so|very|too|really) )*sweet\b/gi, "not too sweet"],
  // "Sprite (Quench 6L x)": an x by itself at the end of the brackets is a no.
  [/,? *\(([^()\d][^()]*?) x\)/gi, ", no $1"],
  // Why they don't want it isn't part of the order: "no diet, our customers hate it", "no Fanta because of the dye".
  [/(?<=\b(?:no|not|without|skip|cut|drop) [^.;!?\n]{2,60}?)[,.;]? *\b(?:because|cuz|coz|bc|due to|on account of)\b(?! .*\b(?:need|send|want|get|order|allerg\w*)\b)[^,.;!?\n]*/gi, ""],
  [/(?<=\b(?:no|not|without|skip|cut|drop) [^.;!?\n]{2,60}?)[,.;(]+ *(?:(?:because|since|as|cuz) )?(?:(?:(?:our|my|the) )?(?:customers?|kids?|guests?|people|boss|crew|staff|chef|wife|husband|they|we|i|nobody|no one|everyone)(?: here)? (?:really |just |all )?(?:hates?|dislikes?|(?:don[’']?t|doesn[’']?t|won[’']?t|never|can[’']?t stand) ?(?:like|drink|drinks|buy|buys|want|touch|eat|order)?|drinks?|buys?|likes?|wants?|touches) (?:it|them|that|those)|(?:it|that|they|those) (?:just )?(?:didn[’']?t|doesn[’']?t|don[’']?t|never|won[’']?t|isn[’']?t|aren[’']?t) (?:sell|sells|selling|move|moves|moving)(?: (?:well|here|at all))?)\)?(?=[\s.!?,;]*(?:$|[,.;!?\n]))/gi, ""],
  // "Sprite x, Coke 2 cs", "no need Sprite, Coke lang", "Coke ≠ diet", "is there no more Sprite?"
  [/(?<=^|[,;\n] *)((?!\d)[a-z][a-z’' ]*[a-z]) x(?= *[,;\n])/gi, "no $1"],
  [/ (?:lang|lng|na lang)(?=[\s.!]*(?:$|[,;\n]))/gi, " only"],
  [/ *≠ */g, ", no "],
  [/^\s*(?:is|are) there no more (?=[^,.;!\n]*\?*\s*$)/i, "do you have "],
  // Half a name after a no is still that name.
  [/(?<=\b(?:no|not|without|skip) )rocky(?=[\s.!]*(?:$|[,.;!?\n]))/gi, "rocky road"],
  [/(?<!\btopo[ -]?)\bchico\b/gi, "topo chico"],
  [/(?<!\bmell?ow?[ -]?)\byello\b/gi, "mello yello"],
  [/\b(no|not|without) (?:fruit|punch)\b(?! ?(?:punch|smoothies?|juices?|flavou?rs?))/gi, "$1 fruit punch"],
  [/\b(no|not|without) packaged(?: (?:drinks?|sodas?))?\b/gi, "$1 cans or bottles"],
  [/\b(two|three|four|six|eight|ten|twelve|twenty[ -]?four|twenty|thirty) ?-?(?=(?:packs?|pk|ounces?|oz)\b)/gi, "<n>$1 "],
  // "Switch from Coke to Sprite" isn't about everything from Coca-Cola.
  [/\b(?:switch|change|swap|move) (?:us )?from (?:the )?([^,.;!?\n]+?) to (?=[^,.;!?\n]+)/gi, "swap the $1 for "],
  // Kitchen talk, and Tagalog for "no more".
  [/\b86(?:[’']?d)? the (?=[a-z\d])|\bhindi na (?=[a-z\d])/gi, "no "],
  // "No quarts or 250ml" is a no to each size.
  [/\b(no|without) ((?:quarts?|gallons?|\d+(?:\.\d+)? ?(?:ml|l|oz))(?: cartons?)?) ?(?:n?or|\/) ?(?=(?:quarts?|gallons?|\d+(?:\.\d+)? ?(?:ml|l|oz))\b)/gi, "$1 $2, no "],
  // "Not the big 6L jug" is about the 6 L.
  [/\b(no|not|without|skip) (?:the |any )?(?:big|large|huge|giant|small|little) (?=\d+(?:\.\d+)? ?(?:gal(?:lons?)?|ml|l|liters?|(?:fl )?oz|quarts?|qts?)\b)/gi, "$1 "],
  // "2 cs fountain, not 2.5 gal" is a no to that size.
  [/,? *\bnot (?=\d+(?:\.\d+)? ?(?:gal(?:lons?)?|ml|l|liters?|(?:fl )?oz|quarts?|qts?)\b)/gi, " no "],
  // Nothing here is cut to order, so "cut the low fat" is a no. "Cut the order in half" isn't.
  [/(?<!\b(?:you|u|they|who|to|i|we|not) )\bcut (?:out )?(?:all )?(?:the|our|my) (?=[a-z\d])(?!(?:price|cost|order|check|bill|delivery|amount|quantity|line|total|number|usual)s?\b)(?![^,;.!?()]*\b(?:to|into|in|down|off|by|half)\b)/gi, "no "],
  // "Fountain syrup only, Coke and Sprite" is those two as syrup.
  [/^\s*(fountain(?: syrups?)?|syrups?|bag[- ]in[- ]box|bibs?|cans|bottles) only[,:;]? (?=\S)(.+?)[\s.!]*$/i, "$2, $1 only"],
];
const IN_DIGITS: Record<string, string> = { two: "2", three: "3", four: "4", six: "6", eight: "8", ten: "10", twelve: "12", twenty: "20", thirty: "30" };
/** "Ice cream for the buffet: vanilla, chocolate. No mint" is each of those as ice cream. */
const FLAVORS_OF = /^([^:\n]*?\b)(ice ?creams?|milk ?shakes?|smoothies?)\b((?: (?:for|flavou?rs?)\b[^:,.;\n]*)?): *([^.;:!?\n]+)/i;
const eachFlavor = (typed: string) =>
  typed.replace(FLAVORS_OF, (all, _lead: string, kind: string, _for: string, list: string) => {
    const flavors = list.split(/\s*,\s*(?:and )?|\s+(?:and|&)\s+/i).map((flavor) => flavor.trim()).filter(Boolean);
    return flavors.length > 1 && flavors.every((flavor) => FLAVOR.test(flavor.toLowerCase())) ? flavors.map((flavor) => `${flavor} ${kind}`).join(", ") : all;
  });
const tidy = (typed: string) => SHORT.reduce((said, [from, to]) => said.replace(from, to), eachFlavor(typed)).replace(/<n>([a-z -]+?) (?=[a-z]+)/gi, (_, word: string) => `${/four$/i.test(word) && word.length > 4 ? "24" : (IN_DIGITS[word.toLowerCase()] ?? word)} `);
/** "Never mind the milk, 6L jugs x 20", "whole milk, wala low fat": each piece by itself is a plain no or a plain ask, so the asks are looked up and the no's hold for all of it. */
const ASKS_FOR = /^(?:(?:please|pls|plz|we|i|just|only|add|send|need|want|give (?:me|us)|get|bring|order|keep|us|me|the|some|take|instead)\b[ ]*)+/i;
function byClauses(typed: string, f: Found): Found | undefined {
  // How sweet a coffee is isn't on the list.
  if (/\bnot too sweet\b/i.test(tidy(typed)) && !firstOf(f) && f.say === UNSORTED) return { ...f, say: CANT_TELL };
  if (f.kind === "place" || f.kind === "service" || f.kind === "items" || f.delivery || HEALTH.test(typed) || ALLERGY.test(typed)) return undefined;
  const said = tidy(typed);
  // "Low fat" and "Snickers" are names here, not questions about what's in one.
  if (f.say === CANT_TELL && !/\b(?:low fat|snickers|oreo|reese\w*)\b/i.test(said)) return undefined;
  const pieces = said.replace(/\(([^()]*)\)/g, ", ($1), ").split(/[,;!?\n]+|\.(?!\d)|\s-\s|\b(?:and|but|then|so)\b(?= *(?:(?:please|just|only|add|send|need|want|give|get|bring|order|keep|we|i)\b|\d+ ?(?:x|cs|cases?)\b))/i).map((part) => part.trim()).filter(Boolean);
  let refusedOne = false;
  const wishes: string[] = [];
  const nos: string[] = [];
  let bareBefore = false;
  for (const piece of pieces) {
    const no = refusals(sized(companies(piece)));
    if (no.refused.length > 0) {
      if ([...no.wanted].some((w) => !/^\d/.test(w))) return undefined;
      // "Sprite, Fanta are not wanted" and "Coke, Sprite and Fanta not needed" may be about all of them.
      if (bareBefore && /\b(?:and|are|were)\b/i.test(piece)) return undefined;
      refusedOne = true;
      nos.push(piece);
      continue;
    }
    if (SIGN_OFF.test(` ${piece}`) && !cleanly(piece)) continue;
    const bare = piece.replace(ASKS_FOR, "").replace(/(?:,? (?:only|please|pls|instead|thanks|asap)|,? x ?\d+)+$/i, "");
    // After a no, a bare name may be one more no: "no Coke, Sprite, Fanta".
    const marked = !refusedOne || bare !== piece || /^\d+ ?(?:x|cs|cases?)?\b/.test(piece) || /\b\d+ ?(?:x|cs|cases?)$/i.test(piece);
    if (!marked || SAYS_NO.test(bare) || !cleanly(bare.replace(HOW_MANY, ""))) return undefined;
    bareBefore = bare === piece;
    wishes.push(bare);
  }
  if (!refusedOne || wishes.length === 0) return undefined;
  const text = meant(typed);
  const g = lastCheck(typed, reading(wishes.join(", ")));
  if (!firstOf(g) || g.held || g.say === CANT_TELL) return undefined;
  const rows = [...g.items, ...g.close];
  // Every wish is in there, and nothing a no names is, unless it's the one kind of it they'd like.
  if (wishes.length > 1 && !wishes.every((wish) => { const own = search(wish); return !firstOf(own) || [...own.items, ...own.close].some((p) => rows.includes(p)); })) return undefined;
  for (const no of nos) {
    const about = rowsOf(match(read(correct(phrases(plain(no)))), true));
    const both = rows.filter((p) => about.includes(p));
    if (both.length > 0 && (both.length < rows.length || rows.length >= about.length)) return undefined;
  }
  return { ...g, places: placesIn(typed), gone: [...new Set([...g.gone, ...PRODUCTS.filter((p) => hides(text, p))])] };
}
/** Everything a row says, for the last check: its names, its size and pack, and its kind as the message has it. */
const ROW_KIND: Record<string, string> = { milk: "milk", water: "water", sparkling: "sparkling", coffee: "iced coffee", icecream: "ice cream", milkshake: "milkshake shake", smoothie: "smoothie", dairy: "dairy", soda: "soda", sports: "sports drink", tea: "tea", juice: "juice" };
const ROW_FORM: Partial<Record<Form, string>> = { bib: "fountain syrup bag in box", base: "fountain base", concentrate: "fountain concentrate", can: "can", bottle: "bottle", carton: "carton", jug: "jug", tub: "tub" };
const PRINTED = new Map(LIST.map((e) => [e.p, [e.p.name, e.p.full, e.p.pack, e.p.kind, e.p.flavors, /coke/.test(e.p.id) ? "Coke Coca-Cola" : "", /^(?:dasani|smartwater)/.test(e.p.id) ? "purified" : "", sideOfItem(e.p) === "foremost" ? "foremostcompany" : isCoke(e.p) && e.p.id !== "co2" ? "cokecompany" : "cokecompany foremostcompany", ROW_FORM[e.form], ...[...e.cats].map((cat) => ROW_KIND[cat])].filter(Boolean).join(" , ")]));
/** The kit stops on the word "constructor", and reads no name shorter than three letters. Sizes the kit treats as everyday words, kept as words of their own: "no quart cartons" is about quarts, not every carton. "Cookies and cream" is one flavor. "No gallons" isn't about a 1.6 gal jug. A box's count isn't a size. */
const sized = (text: string) => text.replace(/\bconstructor\b/gi, "builder").replace(/\bco ?[2₂]\b/gi, "co2gas").replace(/\bcookies? ?(?:and|n|&|[’']n[’']?) ?cream\b/gi, "cookiescream").replace(/\bquarts?\b/gi, "quartsize").replace(/(?<!\d\.\d[\s-]?)\bgal(?:lon)?s?\b/gi, "gallonsize");
const printed = (p: Product) => sized((PRINTED.get(p) ?? p.name).replace(/, (?:24 to a box|two 12-packs)/, ""));
/** "Coca-Cola products", "the Coke side", "anything from Coca-Cola" is all that company sells. "Coke" by itself is the drink. */
const A_COMPANY = (name: string) => new RegExp(`\\b(?:(?:the |any |your |other |all )*(?:${name})(?:[’']s)?(?: (?:beverage|foods?))?(?: (?:brand(?:s|ed)?|products?|company|co\\b\\.?|stuff|side|items?|things?|goods|lines?|range)\\b)+(?: (?:drinks?|beverages?|sodas?)\\b)?|(?:(?:brands?|products?|stuff|items?|things?|drinks?|sodas?) (?:from|by|of)|from|by|made by|sold by) (?:the )?(?:${name})\\b(?! (?:zero|light|cans?|bottles?|syrup)))`, "gi");
const COMPANIES = [["coke", A_COMPANY("coca[ -]?colas?|cokes?")], ["foremost", A_COMPANY("foremost")]] as const;
const companies = (text: string) => COMPANIES.reduce((said, [side, name]) => said.replace(name, `${side}company`), text).replace(/\b(?:nothing|none|not anything)(?: at all)?(?: that[’']?s)? (?=(?:coke|foremost)company)/gi, "no ");
/** Their words for the last check. What isn't a no to an item is said plainly first, since the check reads words and not meanings. */
const meant = (typed: string) => {
  const [, , one = ""] = JUST_ONE.exec(typed.replace(SIGN_OFF, "")) ?? [];
  // "No soda, just Coke": the Coke is one kind of it, and all they'd like.
  if (one && justOne(typed)) return one;
  return sized(companies(tidy(typed))
    // "Diet Coke no Coke" is a no to the classic one.
    .replace(/^.*\b(?:diet coke|cherry coke|coke (?:zero|light))\b.*$/is, (all) => all.replace(/\b(no|not|without|except|instead of) (the |any )?(?:regular |classic |plain )?(?:coke|coca[ -]?cola)\b(?! (?:zero|light|classic))/gi, "$1 $2coke classic"))
    .replace(/ instead of \d+(?=[\s.!]*$)/i, "")
    // "No Quench 6L" is the 6 L Quench, not every Quench.
    .replace(/\b(no|not|without|skip|hold|drop|cancel)( more)?( the)? ([a-z']+(?: [a-z']+)?) (\d+(?:\.\d+)? ?(?:ml|l|liters?|(?:fl )?oz|gal(?:lons?)?))(?= *(?:[,.;!?)\n]|$|and\b|or\b|but\b|just\b|only\b|please\b))/gi, "$1$2$3 $5 $4")
    .replace(/\bno[ -]?fat\b/gi, "skim"));
};
/** A no in brackets is about the item in front of it, unless it ends the order. */
const forRow = (text: string, p: Product) => {
  const own = new Set(plain(printed(p)).split(" "));
  // "Sprite cans, Coke (no cans)" asks for cans on another line, so the brackets are only about the Coke.
  const asked = (all: string, at: number) => all.replace(/\b(?:no|not|without|except)\b/gi, " ").match(/[a-z]{3,}/gi)?.some((w) => new RegExp(`\\b${w.replace(/s$/i, "")}s?\\b`, "i").test(text.slice(0, at).split(/[,;\n]|\band\b/).slice(0, -1).join(" "))) ?? false;
  return text.replace(BRACKET_NO, (all, at: number) => ((/^[\s.!?]*$/.test(text.slice(at + all.length)) && !asked(all, at)) || plain(text.slice(0, at).split(/[,;\n]|\band\b/).at(-1) ?? "").split(" ").some((w) => own.has(w)) ? all : " "));
};
/** Whether their words say no to something this row prints. A gallon pack is made of quarts, so asking for gallons keeps it. */
const hides = (text: string, p: Product, typing = false) => ruledOut(forRow(text, p), /gallonsize/.test(text) && p.id.endsWith("-gallon") ? printed(p).replace(/quartsize/g, "") : printed(p), typing);
const IN_IT = /\b(?:almonds?|peanuts?|walnuts?|pecans?|cashews?|tree ?nuts?|cookies|marshmallows?|cherry pieces|salt|sodium|eggs?|wheat|soy|corn syrup|alcohol|gelatin|colou?ring|additives?|chunks?|chips)\b/i;
/** "No nuts please" on Rocky Road is still Rocky Road, but this site doesn't say what's in it. */
export const noToAnIngredient = (words: string) => SAYS_NO.test(words) && (HEALTH.test(words) || IN_IT.test(words));
/** "Is it sweeter than Coke", "add 2 Sprite", "and 3 Dasani" name something else, and are still about the item. */
const BESIDE = /\b(?:also|too|plus|and|with|add|along|as well|besides|or|both|n|another|more|than|like|as|compared?|same|similar|vs|versus|between|match(?:es)?|goes?|next to|on top)\b|[&+]/i;
const MAKE_IT = /(?:^|[.,;!?\n])\s*(?:actually|instead(?: of (?:this|that|it))?)[, ]+(?:(?:please|just|can you) )*(?:(?:make|change|switch) (?:it|this|that)(?: to)?|(?:send|get|give|bring)(?: (?:me|us))?) ([^.;!?\n]+)/i;
/** In the question box: their words turn down the very row they tapped, or have moved on to something else. With nothing of ours left in the box, naming only another item counts too. */
export function leavesOut(p: Product, words: string, alone = false): boolean {
  if (!words) return false;
  // "No cookies please", and nothing else named, is about what's in it.
  if (noToAnIngredient(words) && !/[a-z]{3}/i.test(words.replace(/\b(?:no|not|without|any|added|please|pls|thanks|thank you|or|and|the|in it)\b/gi, " ").replace(HEALTH, " ").replace(IN_IT, " "))) return false;
  const f = searchProducts(words);
  // "Dasani / skip the Sprite / root beer" asks for the root beer.
  if (f.items.includes(p) && noBetween(words)) return false;
  // "Actually make it root beer", with a Sprite tapped.
  const [, other = ""] = MAKE_IT.exec(words) ?? [];
  const next = other ? searchProducts(other) : undefined;
  if (next && firstOf(next) && ![...next.items, ...next.close].includes(p)) return true;
  // What they name, without the "instead" or "wrong one" around it.
  const named = searchProducts(words.replace(/\s+instead(?=[\s.!?]*$)/i, "").replace(/^\s*(?:not (?:this|that)|(?:the )?wrong) (?:one|item)[,.;:]?\s*/i, ""));
  const rows = [...named.items, ...named.close];
  const text = meant(words);
  // "Can I get Coke instead", with a Coke tapped, is still that one, whichever name the row prints.
  const moved = !rows.includes(p) || /\b(?:not (?:this|that)|never ?mind|nvm|forget|wrong|changed?|different|something else)\b/i.test(words);
  return f.gone.includes(p) || hides(text, p) || (moved && turnsAway(text, sized(p.name), printed(p))) || (/\b(?:only|just|instead|actually|wrong (?:one|item)|(?:make|change|switch) (?:that|it|this))\b/i.test(words) && rows.length > 0 && !rows.includes(p)) || (alone && named.kind === "items" && !named.items.includes(p) && !BESIDE.test(words) && !searchProducts(words.replace(/^\s*\d+ (?=[a-z]{3})/i, "")).items.includes(p));
}
/** The kit's own last check. It only takes rows away. With none left, their words go to a person. While they're still typing, "coke no" isn't a no yet. */
export function lastCheck(typed: string, f: Found, typing = false): Found {
  if (!firstOf(f) && !f.held) return f;
  const text = meant(typed);
  const out = new Set([...f.items, ...f.close, ...(f.held?.items ?? []), ...(f.held?.close ?? [])].filter((p) => hides(text, p, typing)));
  if (out.size === 0) return f;
  const keep = (rows: Product[]) => rows.filter((p) => !out.has(p));
  const trim = (g: Found): Found => {
    const [items, close] = [keep(g.items), keep(g.close)];
    const left = items.length + close.length > 0;
    const had = g.items.length + g.close.length > 0;
    return { ...g, items, close, exact: g.exact && keep(g.exact), parts: g.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...g.gone, ...out])], ...(left ? { kind: items.length > 0 ? "items" : "close" } : had ? { kind: "none", head: undefined, say: UNSORTED, sister: undefined, missing: [], named: sideOf(g) } : {}) };
  };
  const held = f.held && trim(f.held);
  return { ...trim(f), held: held && firstOf(held) ? held : undefined };
}
/** "No Coca-Cola products, just water": the rest is read by itself, and only the other company's rows are left. */
function oneCompany(typed: string): Found | undefined {
  const said = companies(typed);
  if (said === typed) return undefined;
  const out = COMPANIES.map(([side]) => side).filter((side) => ruledOut(said, `${side}company`));
  // "Just Coca-Cola products, water" leaves the other one out.
  const [, just, last] = /\b(?:only|just) (coke|foremost)company\b|\b(coke|foremost)company only\b/.exec(said) ?? [];
  const only = just ?? last;
  if (out.length === 0 && !only) return undefined;
  const gone = out.length > 0 ? out : [only === "coke" ? "foremost" : "coke"];
  const NAME = "(?:coke|foremost)company";
  const NOT = "(?:no|not|none|nothing|without|except(?: for)?|excluding|skip|minus|avoid|hold|other than|anything but|only|just|(?:don[’']?t|do not) (?:want|need|send|bring|like|show me)(?: anything)?)";
  let rest = said
    .replace(new RegExp(`\\b(${NOT}) ${NAME} *(?:,? n?or|,? and|,(?= *(?:n?or)\\b)) (?!(?:just|only|need|want|send|give|get|i|we|\\d)\\b)`, "gi"), "$1 ")
    .replace(new RegExp(`,? (?:n?or|and) (?:any )?${NAME}`, "gi"), "")
    .replace(new RegExp(`(?:,? *\\b(?:but|and|with|that[’']?s|that is))? *\\b${NOT} ${NAME}[,.;:]?`, "gi"), ", ")
    .replace(new RegExp(`${NAME} only[,.;:]?`, "gi"), ", ");
  // However else it was said, that part of the sentence goes.
  if (new RegExp(NAME).test(rest)) rest = rest.split(/[,.;!?\n]|\bbut\b/).filter((part) => !new RegExp(NAME).test(part)).join(", ");
  rest = rest.replace(/^[\s,.]+|[\s,]+$/g, "").replace(/\s+,/g, ",").replace(/,(?: *,)+/g, ",");
  const named = gone.length > 1 ? "both" : gone[0] === "coke" ? "foremost" : "coke";
  const f = /[a-z]/i.test(rest) ? reading(rest) : undefined;
  const keep = (rows: Product[]) => rows.filter((p) => sideOfItem(p) === named);
  const [items, close] = [keep(f?.items ?? []), keep(f?.close ?? [])];
  const left = PRODUCTS.filter((p) => sideOfItem(p) !== named);
  const none = items.length + close.length === 0;
  return {
    places: placesIn(typed), missing: [], ...f, items, close, exact: f?.exact && keep(f.exact), parts: (f?.parts ?? []).map(keep).filter((part) => part.length > 0),
    kind: items.length > 0 ? "items" : close.length > 0 ? "close" : "none", gone: [...new Set([...(f?.gone ?? []), ...left])], named, sister: undefined, held: undefined,
    ...(none ? { head: undefined, say: UNSORTED } : {}),
  };
}
/** The search's own answer, before the last check. */
export function reading(asTyped: string): Found {
  try {
    const typed = tidy(asTyped);
    const sold = oneCompany(typed);
    if (sold) return sold;
    return likelier(typed, delivered(typed, atLeast(typed, unpackedToo(typed, unsaidPack(typed, onlyNos(typed, withChips(typed)))))));
  } catch {
    return { kind: "none", items: [], close: [], places: [], parts: [], missing: [], gone: [] };
  }
}
/** In an order for both companies, cans and bottles of a drink stand before its syrup, unless they speak of the fountain. "The red Powerade" is the Powerade. */
function likelier(typed: string, f: Found): Found {
  const powerade = /\bpowerades?\b/i.test(typed) && !/\b(?:fanta|minute maid|hawaiian|punch)\b/i.test(typed);
  const mixed = sideOf(f) === "both" && f.parts.length > 1 && !/\b(?:fountain|syrups?|bibs?|bag|box|gal(?:lons?)?|dispensers?|concentrate)\b/i.test(typed);
  if (!firstOf(f) || (!powerade && !mixed)) return f;
  const last = (p: Product) => (powerade ? Number(!/^powerade/.test(p.id)) : Number(p.group === "fountain"));
  // Only the rows it's about trade places: a Dasani or a milk they named first keeps its spot.
  const trades = (p: Product) => (powerade ? /^(?:powerade|fanta|minute-maid|hawaiian)/.test(p.id) : isCoke(p));
  const swap = (rows: Product[], own: Product[]) => {
    const drinks = rows.filter((p) => own.includes(p) && trades(p)).sort((a, b) => last(a) - last(b));
    return rows.map((p) => (own.includes(p) && trades(p) ? (drinks.shift() ?? p) : p));
  };
  // Each line of an order keeps its own places.
  const sort = (rows: Product[]) => (f.parts.length > 1 ? f.parts.map((part, i) => part.filter((p) => !f.parts.slice(0, i).some((before) => before.includes(p)))) : [rows]).reduce(swap, rows);
  return { ...f, items: sort(f.items), close: sort(f.close), parts: f.parts.map(sort) };
}
/** "Coke, no cans": a row with no pack on record may come in cans, so it stands apart from the ones we know. */
const NOT_IN = new RegExp(`\\b(?:no|not|without|except)(?: in)?(?: an?| any| the)? (?:${A_CONTAINER})\\b`, "i");
function unsaidPack(typed: string, f: Found): Found {
  if (!NOT_IN.test(typed)) return f;
  const known = (p: Product) => p.group !== "more" && p.group !== "packaged" || /\d|bottle|can|tub|jug|carton/i.test(p.pack);
  const items = f.items.filter(known);
  return items.length === f.items.length || items.length === 0 ? f : { ...f, items, close: [...f.items.filter((p) => !known(p)), ...f.close] };
}
const JUST_NO = /^\s*(?:(?:hi|hello|hey|please|pls|we|i|ok|so)[, ]+)*(?:no|not|without|skip|hold|avoid|minus|cancel|remove|drop|leave out|86|(?:don[’']?t|do not) (?:want|need|send|bring|give us|like|show me|show))(?: more)? (?:the |any |your )?(?=\S)/i;
/** What starts a new wish after a no: "just Fanta", "need Fanta", "2 cs Fanta", "also Fanta". */
const NEW_WISH = new RegExp(`\\b(?:just|only|need|want|wanted|send|give|get|bring|add|order|also|plus|but|instead|yes|keep|have|like|take|can|could|then|with|in|for|to|is|are|from|if|until|sub|swap|substitute|switch)\\b|[.;:!?\\n](?=\\s*\\S)(?!\\d)|\\b\\d+(?:\\.\\d+)?(?! ?-?(?:${A_UNIT}\\b|%|percent|[a-z]?\\d))`, "i");
/** "No Coke, Sprite, also Fanta": the no covers both, up to the new wish. */
const WISH_STARTS = /\s*(?:,|\band\b)\s*(?=(?:(?:just|only|also|plus|need|we need|i need|instead|but)\b|\d+ (?:cs|cases?|packs?|bottles?)\b).*$)/i;
function untilWish(list: string, f: Found): Found {
  const at = WISH_STARTS.exec(list)?.index ?? -1;
  const pieces = at < 0 ? [] : list.slice(0, at).split(/\s*,?\s*\b(?:and|n?or)\b\s*|\s*(?:,|&|\+|\/)\s*/i).filter(Boolean);
  if (pieces.length < 2 || NEW_WISH.test(list.slice(0, at)) || !pieces.every((piece) => cleanly(piece)) || pieces.some((piece) => SIGN_OFF.test(piece))) return f;
  const wish = search(list.slice(at).replace(/^\s*(?:,|and\b)\s*(?:but\b\s*)?/i, ""));
  const wanted = new Set([...wish.items, ...wish.close]);
  const no = new Set(pieces.flatMap((piece) => search(piece).items).filter((p) => !wanted.has(p)));
  const keep = (rows: Product[]) => rows.filter((p) => !no.has(p));
  let [items, close] = [keep(f.items), keep(f.close)];
  if (items.length === 0 && wish.items.length > 0) [items, close] = [wish.items, []];
  if (items.length + close.length === 0 || items.length + close.length === f.items.length + f.close.length) return f;
  return { ...f, kind: items.length > 0 ? "items" : "close", items, close, parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...new Set([...f.gone, ...no])] };
}
/** "No bottled water and canned soda" is one no about both, and nothing they'd like. */
function onlyNos(typed: string, f: Found): Found {
  const said = typed.replace(SIGN_OFF, "");
  if (!JUST_NO.test(said)) return f;
  const list = said.replace(JUST_NO, "").replace(/[\s.!]+$/, "");
  const joined = list.split(/(\s*,?\s*\b(?:and|n?or)\b\s*|\s*(?:,|&|\+|\/)\s*)/i);
  const [pieces, joins] = [joined.filter((_, i) => i % 2 === 0).filter(Boolean), joined.filter((_, i) => i % 2 === 1)];
  const rows = [...f.items, ...f.close, ...(f.held?.items ?? []), ...(f.held?.close ?? [])];
  const [first = ""] = pieces;
  // "No purified water" by itself is a no to one of ours, not an ask for the other waters.
  const pure = /^purified (?:drinking )?waters?$/i.test(first);
  if (rows.length === 0 || (pieces.length < 2 && !pure)) return f;
  if (NEW_WISH.test(list)) return untilWish(list, f);
  // "No diet, Coke" and "no cans, Coke" are about the Coke they'd like. "No syrup and canned soda" is two no's.
  const comma = (joins[0] ?? "").trim() === ",";
  if (plain(first).split(" ").every((w) => VARIANT.has(w)) || (!cleanly(first) && (comma || read(correct(phrases(plain(first)))).forms.length === 0))) return f;
  // "No Coke, Sprite" and "no Sprite or Coke, root beer": one comma, at the end, starts what they'd like. "No Coke, Sprite or Fanta" is three no's.
  const commas = joins.flatMap((join, i) => (join.trim() === "," ? [i] : []));
  if ((commas.length === 1 && commas[0] === joins.length - 1) || commas.some((i) => SIGN_OFF.test(pieces[i] ?? ""))) return f;
  // "No Dasani, water" is the other waters.
  if (joins.at(-1)?.trim() === ",") {
    const last = cleanly(pieces.at(-1) ?? "");
    const kind = last && last.names.length === 0 ? search(pieces.at(-1) ?? "").items : [];
    const out = pieces.slice(0, -1).flatMap((piece) => search(piece).items);
    if (out.some((p) => kind.includes(p)) && kind.some((p) => !out.includes(p))) return f;
  }
  // "No Coke and spr" is on its way to Sprite, or a slip for it.
  const no = new Set(pieces.flatMap((piece, i) => { const g = search(piece); return g.items.length > 0 || i === 0 || /,/.test(joins[i - 1] ?? "") ? g.items : g.close; }));
  return { ...f, kind: "none", items: [], close: [], parts: [], missing: [], sister: undefined, head: undefined, held: undefined, say: UNSORTED, gone: [...new Set([...f.gone, ...no])], named: sideOf({ ...f, named: undefined, items: [...no], close: [] }) ?? "both" };
}
/** A gallon pack is four quart cartons, so "no quarts" is about both. Unless it's the gallon they'd like. */
function unpackedToo(typed: string, f: Found): Found {
  // "6 quarts of whole milk": the quarts come before the packs made of them.
  if (/\bquarts?\b/i.test(typed) && !/\bgal(?:lon)?s?\b|\b(?:4|four) quarts?\b/i.test(typed)) {
    const first = (rows: Product[]) => [...rows].sort((a, b) => Number(a.id.endsWith("-gallon")) - Number(b.id.endsWith("-gallon")));
    Object.assign(f, { items: first(f.items), close: first(f.close) });
  }
  // "Whole milk, only in quarts" leaves the packs out too, and so does a quarter gallon, which is a quart.
  const singles = /\b(?:only|just) (?:in |the |as )*(?:(?:single|\d+) )?quarts?\b|\bquarts?(?: cartons?)? only\b/i.test(typed) && !/\bgal(?:lon)?s?\b|\bpacks?\b/i.test(typed) || /(?:¼|(?<![\d./])1\/4|\bquarter)[ -]?(?:of a )?gal/i.test(typed);
  if (singles && f.items.some((p) => p.id.endsWith("-quart"))) {
    const loose = (rows: Product[]) => rows.filter((p) => !p.id.endsWith("-gallon"));
    Object.assign(f, { items: loose(f.items), close: loose(f.close), parts: f.parts.map(loose).filter((part) => part.length > 0) });
  }
  const made = PRODUCTS.filter((p) => p.id.endsWith("-gallon") && !f.gone.includes(p) && f.gone.some((q) => q.id === p.id.replace("-gallon", "-quart")));
  if (made.length === 0 || /\bgal(?:lon)?s?\b/i.test(typed)) return f;
  const keep = (rows: Product[]) => rows.filter((p) => !made.includes(p));
  const [items, close] = [keep(f.items), keep(f.close)];
  Object.assign(f, { items, close, parts: f.parts.map(keep).filter((part) => part.length > 0), gone: [...f.gone, ...made], held: f.held && unpackedToo(typed, f.held) });
  if (f.kind === "items" || f.kind === "close") Object.assign(f, items.length + close.length > 0 ? { kind: items.length > 0 ? "items" : "close" } : { kind: "none", head: undefined, say: UNSORTED });
  return f;
}
/** Says the day and the place they gave, wherever delivery is asked about. */
function delivered(typed: string, f: Found): Found {
  if (!f.delivery && !(f.say === WHERE_TO || ((f.kind === "place" || (f.kind === "none" && f.gone.length + f.missing.length === 0 && Boolean(typed.match(A_DAY)))) && !f.say && !f.held && !firstOf(f) && /\bdeliver\w*\b/i.test(typed)))) return f;
  Object.assign(f, { delivery: true, say: deliveryLine(typed) });
  return f;
}
/** One thing they don't want and one they do, said in a sentence. Each is put as "root beer, no purified water". */
const THIS = "(?<out>[^,.;:!?\\n]+?)";
const WISH = "(?<want>[^.;:!?\\n]+?)";
const SENTENCES = [
  `(?:i |we )?(?:don[’']?t|do not) (?:want|need) (?:any |the )?${THIS}[,.;] *(?:so )?(?:what|how) about ${WISH}`,
  `(?:the )?${THIS} (?:can|will) wait[,.;] *(?:but |just )?${WISH}`,
  `${WISH}[,.;] *(?:but )?(?:the )?${THIS} (?:can|will) wait`,
  `(?:(?:i|we) )?(?:ordered|got|bought) (?:the )?${THIS} by (?:mistake|accident)[,.;]? *(?:but )?(?:(?:i|we) )?(?:really |actually )?(?:wanted|meant|need|want) ${WISH}`,
  `(?:the |your )?last (?:guy|driver|time|order) (?:sent|brought|gave us) (?:us )?(?:the )?${THIS}[,.;] *(?:(?:i|we) )?(?:need|want) ${WISH},? (?:not that|not those|instead)`,
  `${WISH},? (?:please|pls)[,.;] *(?:the )?${THIS} (?:(?:i|we) )?(?:still )?(?:got|have) (?:tons|plenty|lots|loads|enough)`,
  `(?:please )?(?:send|need|want) ${WISH}[,.;] *not (?:the )?${THIS}(?: ones?)?(?:[,.;] *(?:those|they|it|that)(?:[’']?re| are|[’']?s| is)? (?:too|way too) [a-z]+)?`,
  `${THIS} no[,.;] *${WISH}`,
  `(?:please )?(?:don[’']?t|do not) (?:cancel|drop|remove|skip|forget) (?:the |my |our )?${WISH}`,
  `${WISH},? (?:with )?no (?:fewer|less) than (?:\\d+|[a-z]+) (?:per|to a|in a|a) (?:pack|case|box)`,
].map((form) => new RegExp(`^\\s*${form}[\\s.!?]*$`, "i"));
/** "Milk multipacks" and "no single cartons" are the gallon packs, four quart cartons each. */
const MULTIPACK = /\bmulti[- ]?packs?\b|,? *\b(?:but )?(?:no|not|without) (?:the )?(?:singles?|individuals?|(?:single|individual) (?:cartons?|ones?|quarts?|packs?))\b/i;
/** "Can I get a case of water? No Dasani please.": the no belongs to the order before it. */
const NO_AFTER = /^([^?.!\n]*[a-z][^?.!\n]*)[?.!]+\s*(?:but |and )?((?:no|not|without) (?!thanks?\b|thx\b)[^?.!,;\n]+?)(?:,? (?:please|pls|plz|thanks|thank you))*[\s.!?]*$/i;
function laidOut(asIs: string): string {
  const [, ask = "", no = ""] = NO_AFTER.exec(asIs) ?? [];
  const joined = ask && no && !SAYS_NO.test(ask) && hasHead(phrases(correct(plain(ask)))) && !NEW_WISH.test(no) ? `${ask.trim().replace(/^(?:(?:can|could|may) (?:i|we) (?:please )?(?:get|have|order)|do you have) /i, "")}, ${no}` : asIs;
  const typed = MULTIPACK.test(joined) && /\bmilks?\b/i.test(joined.replace(/\b(?:choc\w*|oat|almond|soy) milks?\b/gi, "")) && !/\b(?:and|or|plus)\b|[&+\n]/.test(joined) ? joined.replace(MULTIPACK, " gallon packs").replace(/\s+/g, " ").trim() : joined;
  for (const form of SENTENCES) {
    const { out = "", want = "" } = form.exec(typed)?.groups ?? {};
    if (!want || SAYS_NO.test(want)) continue;
    const outs = out ? out.split(/\s*(?:&|\+|\/|\band\b|\bor\b)\s*/i).map((part) => part.replace(HOW_MANY, "")) : [];
    if (outs.every((part) => cleanly(part)) && hasHead(phrases(correct(plain(want))))) return outs.length > 0 ? leftOut(want, outs) : want;
  }
  return typed;
}
/** "No chocolate milk" turns down a drink we don't list. It isn't about the milk in an ice cream, unless they speak of health. */
const FLAVORED_MILK = "(?:any other |any |the |other )*(?:choc(?:olate|o)?|strawberry|banana|vanilla|flavou?red) milks?\\b";
const A_REFUSAL = "(?:no|not|without|except(?: for)?|skip|minus|besides|instead of|rather than|other than|hold)";
/** "Water, no potato chips": we don't list those anyway, so the water stands. In an ice cream or a coffee it may be about what's in it. */
function noUnlisted(typed: string): Found {
  const f = noFlavoredMilk(typed);
  if (firstOf(f) || f.held || HEALTH.test(typed) || ALLERGY.test(typed) || !SAYS_NO.test(typed)) return f;
  let safe = true;
  let plainFood = false;
  const rest = typed.replace(new RegExp(`(?:,? *\\b(?:but|and|with))? *\\b${A_REFUSAL} (?:the |any )?([a-z]+(?: [a-z]+)?)(?= *(?:[,.;!?\\n]|$|\\b(?:just|please|pls|also)\\b))[,.;]?`, "gi"), (all, thing: string) => {
    if (!GROCERY.test(thing.toLowerCase()) && !/^(?:potato|tortilla|corn|banana|choc(?:olate)?) chips?$/i.test(thing)) return all;
    plainFood ||= !/chips|towels?|plates?|paper|napkins?$/i.test(thing);
    return ", ";
  }).replace(/^[\s,]+|[\s,]+$/g, "");
  // "No potato chips, root beer" may be a no to both.
  if (!rest || rest === typed.trim() || SAYS_NO.test(rest) || (/^\s*(?:no|not|without|skip|hold)\b[^,.;!?\n]*,/i.test(typed) && !NEW_WISH.test(rest))) return f;
  const g = noFlavoredMilk(rest);
  if (plainFood) safe = [...g.items, ...g.close].every((p) => isCoke(p) || p.group === "water" || p.group === "milk");
  return safe && firstOf(g) && !g.held && g.say !== CANT_TELL ? g : f;
}
function noFlavoredMilk(typed: string): Found {
  const f = search(typed);
  const said = laidOut(typed);
  if (!new RegExp(FLAVORED_MILK, "i").test(said) || HEALTH.test(typed) || ALLERGY.test(typed) || (f.say !== CANT_TELL && firstOf(f))) return f;
  const rest = said
    // "No chocolate milk or Coke Zero", "no Coke Zero or chocolate milk": the other no stays.
    .replace(new RegExp(`\\b(${A_REFUSAL}) ${FLAVORED_MILK} *(?:,? n?or|,? and(?= (?:no|any other)\\b)|\\/) (?:any other |any |no )?`, "gi"), "$1 ")
    .replace(new RegExp(`\\b(${A_REFUSAL} [^,.;!?\\n]+?),? n?or ${FLAVORED_MILK}`, "gi"), "$1")
    .replace(new RegExp(`(?:,? *\\b(?:but|and|with))? *\\b${A_REFUSAL} ${FLAVORED_MILK}[,.;]?`, "gi"), ", ")
    .replace(/^[\s,]+|[\s,]+$/g, "").replace(/\s+,/g, ",");
  // Still chocolate milk in there, or nothing else asked for: a person reads it.
  if (!rest || rest === said || new RegExp(FLAVORED_MILK, "i").test(rest)) return f;
  const g = search(rest);
  return firstOf(g) && g.say !== CANT_TELL && !g.held ? g : f;
}
/** Potato chips aren't mint chip, and neither are "chips" by themselves. They're named as something we don't list. */
const CHIPS = /(?<!\b(?:no|not|without|skip|except|hold|minus|dont want|don[’']t want) (?:the |any )?)\b(?:potato|tortilla|corn|banana) chips?\b/i;
const JUST_CHIPS = /(?<=(?:^|[,.;\n]|\b(?:and|n|or|plus|some|of|cs|cases?|bags?|\d+))\s*)\bchips(?=\s*(?:$|[,.;!?\n]|(?:and|n|or|plus|for|4|please|pls)\b))/i;
/** Chocolate chips by the bag. "Chocolate chip ice cream" and "mint chocolate chips" are ours. */
const BAKING_CHIPS = /(?<!\b(?:mint|no|not|without|skip|except|hold|minus|dont want|don[’']t want) (?:the |any )?)\bchoc(?:olate)? chips\b(?! (?:ice ?creams?|(?:milk)?shakes?|tubs?|flavou?r)\b)/i;
function withChips(typed: string): Found {
  const [bare] = BAKING_CHIPS.exec(typed) ?? JUST_CHIPS.exec(typed) ?? [];
  const f = noUnlisted(bare ? typed.replace(BAKING_CHIPS, "potato chips").replace(JUST_CHIPS, "potato chips").replace(/\bpotato potato\b/gi, "potato") : typed);
  if (!firstOf(f)) return bare ? search(typed) : f;
  const name = bare?.toLowerCase() ?? CHIPS.exec(typed)?.[0].toLowerCase();
  return name ? { ...f, missing: [...f.missing.filter((thing) => !/\bchips?$/i.test(thing)), name] } : f;
}
/** "No fewer than six per pack": a pack we know is smaller goes, and one we don't know stands apart. */
const COUNTS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, ten: 10, twelve: 12, "a dozen": 12 };
function atLeast(typed: string, f: Found): Found {
  const [, said = ""] = /\bno (?:fewer|less) than (\d+|[a-z]+) (?:per|to a|in a|a) (?:pack|case|box)\b/i.exec(typed) ?? [];
  const least = Number(said) || COUNTS[said.toLowerCase()];
  if (!least || !firstOf(f)) return f;
  const count = (p: Product) => Math.max(0, ...(LIST.find((e) => e.p === p)?.counts ?? []));
  const rows = [...f.items, ...f.close].filter((p) => count(p) === 0 || count(p) >= least);
  const items = rows.filter((p) => count(p) > 0 && f.items.includes(p));
  const close = rows.filter((p) => !items.includes(p));
  return { ...f, kind: items.length > 0 ? "items" : close.length > 0 ? "close" : "none", items, close, say: rows.length > 0 ? f.say : UNSORTED };
}
/** The page, the inquiry and the preview ask about the same words, so the last few answers are kept. */
function search(typed: string): Found {
  const known = answers.get(typed);
  if (known) return known;
  readings.clear();
  if (answers.size > 7) answers.clear();
  const heard = marked(laidOut(typed));
  // "[x] Coke [ ] Sprite": a tick may be a yes or a no, so it goes to a person.
  if (heard === undefined) {
    const f: Found = { kind: "none", items: [], close: [], places: placesIn(typed), parts: [], missing: [], gone: [], say: UNSORTED, named: sideOf(find(typed.replace(new RegExp(BOXES, "giu"), ", ").replace(new RegExp(MARKS, "gu"), ", "))) ?? "both" };
    answers.set(typed, f);
    return f;
  }
  if (asksWhereMade(heard)) {
    const f: Found = { kind: "service", items: [], close: [], places: [], parts: [], missing: [], gone: [], named: sideOf(find(heard)) };
    answers.set(typed, f);
    return f;
  }
  const said = sameWords(spaced(notNow(withoutCompany(heard.replace(HELLO, "")))));
  const [, water = ""] = OTHER_WATER.exec(said) ?? [];
  if (water && !SAYS_NO.test(said)) {
    // The waters we do list stand under it, to ask about.
    const near = searchProducts(said.replace(OTHER_WATER, "water"));
    const wet = (p: Product) => LIST.some((e) => e.p === p && inCat(e, "water"));
    const rows = [...near.items, ...near.close];
    if (rows.some(wet) && !near.held) {
      const f: Found = { ...near, kind: "close", items: [], close: rows, exact: [...near.items, ...(near.exact ?? [])].filter((p) => !wet(p)), head: undefined, say: `We don’t list ${water.toLowerCase()} water.` };
      answers.set(typed, f);
      return f;
    }
  }
  const oneSize = inOneSize(said) ?? justOne(said);
  if (oneSize) {
    answers.set(typed, oneSize);
    return oneSize;
  }
  const plainly = asked(said);
  const { text: each, only } = shared(cokeAndDiet(sameKind(turned(plainly))));
  const text = zeroFirst(apart(each));
  const first = whatsIn(text, sayLost(bracketed(text) ?? answerTo(text, only), text));
  // "We can't tell from here" is about what's in something. An order we can't sort out goes to them as it stands.
  const health = first.say === CANT_TELL && (!/\b(?:hold|cancel|stop|remove|drop)\b/i.test(typed) || HEALTH.test(typed)) && (ask(text).need || asksWhatsIn(text) || LOW_IN.test(text) || HEALTH.test(typed) || Boolean(dietRequest(typed, { names: PRODUCT_NAMES })));
  const onHold = /\bhold (?!on\b).*\b(?:until|till|til)\b/is.test(plainly) && first.gone.length === 0;
  const found = onlyOne(plainly) ?? allBut(plainly) ?? honest((firstOf(first) && !onHold ? undefined : (later(plainly) ?? swapped(plainly))) ?? (first.say === CANT_TELL && !health ? { ...first, say: UNSORTED } : first), text);
  const wish = firstOf(found) ? undefined : withoutNo(plainly, found);
  const packed = noPack(said, wish ?? found);
  if (wish || packed !== found) {
    answers.set(typed, packed);
    return packed;
  }
  // "Powerade, not the red one": the row is named for the flavor, so that's what is said.
  const off = /\bpowerade/i.test(said) && firstOf(found) ? ["Mountain Blast", "Fruit Punch"].filter((name) => plainly.toLowerCase().includes(name.toLowerCase()) && !said.toLowerCase().includes(name.toLowerCase()) && found.gone.some((p) => p.name === `Powerade ${name}`) && ![...found.items, ...found.close].some((p) => p.name === `Powerade ${name}`)) : [];
  if (off.length > 0) {
    const f = { ...found, head: found.items.length > 0 ? `We left out ${listed(off)}.` : found.head, say: found.say === "Ask us about ingredients." ? undefined : found.say };
    answers.set(typed, f);
    return f;
  }
  // "Any other Fanta than orange" picks another one. It's no question about what's in it.
  const picks = found.say === "Ask us about ingredients." && /\b(?:other|another|different)\b/i.test(said) && !HEALTH.test(said) ? { ...found, say: undefined } : found;
  const both = SAYS_NO.test(typed) || picks.gone.length > 0 ? picks : chocolateToo(plainly, picks);
  answers.set(typed, both);
  return both;
}
/** Under "we can't tell": never what they said no to. "Is your milk ok for lactose" is a question about what's in it. */
function honest(f: Found, text: string): Found {
  if (/\blactose\b/i.test(text) && !f.say && firstOf(f)) return { ...f, kind: "close", items: [], close: [...f.items, ...f.close], say: CANT_TELL };
  if (f.say !== CANT_TELL || f.close.length === 0 || !SAYS_NO.test(text)) return f;
  const no = new Set(refused(text));
  const close = f.close.filter((p) => !no.has(p));
  return close.length === f.close.length ? f : { ...f, kind: f.items.length > 0 ? f.kind : close.length > 0 ? "close" : "none", close, parts: f.parts.map((part) => part.filter((p) => !no.has(p))).filter((part) => part.length > 0) };
}
/** "Chocolate and mint tubs" is two tubs. The Mint Chocolate Chip has both words, so by itself it would hide the Chocolate. */
function chocolateToo(typed: string, f: Found): Found {
  if (!/\bmint ?(?:,|&|\band\b|(?=\d)) ?(?:\d+ )?chocolate\b(?! ?chip)|\bchocolate(?: (?:ice ?creams?|tubs?))? ?(?:,|&|\band\b|(?=\d)) ?(?:\d+ )?mint\b/i.test(typed)) return f;
  const add = (rows: Product[]) => rows.flatMap((p) => (p.id === "indulgence-mint" ? [...PRODUCTS.filter((other) => other.id === "indulgence-chocolate" && !rows.includes(other)), p] : [p]));
  return { ...f, items: add(f.items), close: add(f.close), parts: f.parts.map(add) };
}
/** Everything after the "no" in a text, piece by piece, read apart from the reading above: whatever fits a piece is never listed. */
function refused(typed: string): Product[] {
  const words = leaveOut(phrases(correct(plain(spellOut(typed))))).split(" ");
  const ours = (w = "") => /^[\d.]+$/.test(w) || UNITS.test(w) || PACK_WORD.test(w) || (w !== RIVAL && !FILLER.has(w) && !nothing(read(w)));
  const pieces: string[] = [];
  const kept: string[] = [];
  for (let i = 0; i < words.length; ) {
    const size = NOT.test(`${words[i]} ${words[i + 1] ?? ""}`) ? 2 : NOT.test(words[i] ?? "") ? 1 : 0;
    if (size === 0 || words[i + 1] === "more" || words.slice(i, i + 5).includes("left") || (words[i] === "not" && words[i - 1] === "you") || words[i] === "never") {
      kept.push(words[i] ?? "");
      i += 1;
      continue;
    }
    kept.push(",");
    let piece: string[] = [];
    let at = i + size;
    const end = () => {
      if (piece.length > 0) pieces.push(piece.join(" "));
      piece = [];
    };
    for (; at < words.length; at += 1) {
      const word = words[at] ?? "";
      if (ours(word)) piece.push(word);
      else if (/^n?or$/.test(word)) end();
      else if ((word === "," || word === "and") && /^(?:,? ?(?:n?or|and)? ?)?[^,]*? n?or /.test(words.slice(at + 1).join(" ").replace(/^, /, "").split(/ (?:but|only|just|send|need|want|we|i|not|no) /)[0] ?? "") && pieces.length + piece.length > 0 && words.slice(at + 1).every((w, n, all) => ours(w) || JOINS.test(w) || w === "," || LEAD_IN.test(w) || TRAIL.test(w) || all.slice(0, n).some((o) => /^n?or$/.test(o)))) end();
      else if (piece.length === 0 && LEAD_IN.test(word)) continue;
      else break;
    }
    end();
    i = at;
  }
  const rest = kept.join(" ").split(LISTED).map(read);
  return pieces.flatMap((piece) => {
    const a = anySize(read(unpacked(piece)));
    if (a.names.length + a.cats.length + a.forms.length + a.sizes.length === 0) return [];
    return LIST.filter((e) => a.names.every((w) => e.shows.has(w)) && a.cats.every((c) => inCat(e, c)) && a.forms.every((f) => formFit(e, f) === "yes") && a.sizes.every((s) => ownSize(e, s)))
      // "Coke Zero, and Sprite not zero": the Coke Zero was asked for by its own name.
      .filter((e) => !rest.some((r) => a.names.length > 0 && a.names.every((w) => r.names.includes(w)) && r.names.every((w) => e.words.has(w)))).map((e) => e.p);
  });
}
const BRACKET_NO = /\(\s*(?:no|not|without|w\/o|except|minus|skip|never|nothing|but not|excluding)\b[^()]*\)/gi;
/** "Coke (not diet) and milk": a "no" in brackets is about the item in front of it, and ends where they close. */
function bracketed(typed: string): Found | undefined {
  if (!typed.match(BRACKET_NO)) return undefined;
  const outside = typed.replace(BRACKET_NO, " ");
  if (saysNo(outside, PRODUCT_NAMES) || leaveOut(phrases(plain(outside))).split(" ").some((w) => NOT.test(w)) || ask(outside).need) return undefined;
  const parts: string[] = [];
  for (const part of partsOf(typed)) {
    const last = parts.at(-1) ?? "";
    if (last.split("(").length > last.split(")").length) parts[parts.length - 1] = typed.slice(typed.indexOf(last), typed.indexOf(part, typed.indexOf(last) + last.length) + part.length);
    else parts.push(part);
  }
  if (parts.length < 2) return undefined;
  const found = parts.map((part) => ({ part, f: answerTo(part, []) }));
  if (!found.some(({ f }) => firstOf(f))) return undefined;
  const says = (part: string, p: Product) => {
    const own = read(correct(phrases(plain(part.replace(BRACKET_NO, " "))))).names;
    return LIST.some((e) => e.p === p && own.some((w) => e.shows.has(w) && !RANGE_NAME.test(w)));
  };
  // At the end of the order it's about every line: "Coke, Sprite, Fanta (no cans)".
  const last = /(\([^()]*\))[\s.!?]*$/.exec(typed)?.[1] ?? "";
  const never = typed.match(BRACKET_NO)?.length === 1 && last.match(BRACKET_NO) ? refused(last.slice(1, -1)) : [];
  const named = never.length > 0 ? wordsIn(last.replace(/^\(\s*\S+/, "")) : [];
  // "Coke Zero and Sprite (no zero)": the Coke Zero was asked for by name.
  const left = (part: string, p: Product) => never.includes(p) && !wordsIn(part.replace(BRACKET_NO, " ")).some((w) => named.includes(w));
  const lists = found.map(({ part, f }) => [...f.items, ...f.close].filter((p) => !left(part, p) && found.every((other) => other.part === part || !other.f.gone.includes(p) || says(part, p))));
  const rows = [...new Set([...lists.flatMap((l) => l.slice(0, 1)), ...lists.flat()])];
  const all = found.every(({ f }) => f.items.length > 0 && f.close.length === 0);
  const sides = [...found.map(({ f }) => f.named), ...lists.map((l, i) => (l.length > 0 || !last ? l : [...(found[i]?.f.items ?? []), ...(found[i]?.f.close ?? [])])).filter((l) => l.length > 0).map((l) => together(l.map(sideOfItem)))].filter((side) => side !== undefined);
  const both = { named: together(sides), items: all ? rows : [], close: all ? [] : rows, places: found.flatMap(({ f }) => f.places), parts: lists.filter((l) => l.length > 0), missing: unplaced(found), gone: PRODUCTS.filter((p) => !rows.includes(p) && found.some(({ f }) => f.gone.includes(p))) };
  // One piece we can't read holds the rest back, as it does everywhere else.
  if (found.some(({ f }) => f.say === MISREAD)) return { ...both, kind: "none", items: [], close: [], parts: [], missing: [], say: MISREAD, held: { ...both, kind: "close", items: [], close: rows } };
  return { ...both, kind: all ? "items" : "close", say: found.map(({ f }) => f.say).find((line) => line && !UNHELPFUL(line) && line !== CANT_TELL) };
}
/** An item of ours they asked for that got no row is said by name, like the eggs. */
function sayLost(f: Found, typed: string): Found {
  if (!firstOf(f) || f.sister || f.head === CAFFEINE_SAY || ask(typed).need || typed.match(CAFFEINE)) return f;
  const parts = partsOf(typed);
  if (parts.length < 2) return f;
  const rows = [...f.items, ...f.close];
  const lost = parts.filter((part) => {
    const it = ask(part);
    const own = it.ruled || it.need || !hasHead(it.rest) ? [] : findNear(part).items;
    return own.length > 0 && !own.some((p) => rows.includes(p) || f.gone.includes(p));
  }).map((part) => part.replace(AMOUNTS, " ").replace(/^[\s,.:;-]+(?:of )?|^\s*of |[\s,.:;-]+$/g, "").replace(/\s+/g, " ").trim()).filter((part) => part && !f.missing.includes(part));
  return lost.length > 0 ? { ...f, missing: [...f.missing, ...lost] } : f;
}
/** The answer to one text that's already been put in plain words. */
const answerTo = (text: string, only: string[]): Found => noCaffeine(text) ?? gate(text, only, guarded(text, sure(text, findOrder(text) ?? findNear(text))));
/** No caffeine, however it's said. "No caffeine free Coke" is the other way round. */
const CAFFEINE = /(?:\b(?:no|low(?:er)?|less|without|w\/o|zero|minus|avoid(?:ing)?|skip|non|nothing with|free of|(?:can[’']?t|cannot|don[’']?t|do not) (?:have|want|do|drink|need))[ -]*(?:any |the )?(?:caffein\w*|caffiene)|(?<!\b(?:not|except|besides|isn[’']?t|aren[’']?t|(?:anything|everything|all) but)(?: for)?(?: the| any)? )\b(?:caffein\w*|caffiene)[ -]?free|\bdecaf\w*)\b(?![ -]?free)/gi;
export const CAFFEINE_SAY = "This one says Caffeine Free in the name.";
/** "Coke cans and tea, no caffeine" is about all of it. "2 Sprite and 3 caffeine free Diet Coke" is about one, and is read as a name. */
function noCaffeine(typed: string): Found | undefined {
  if (!typed.match(CAFFEINE)) return undefined;
  const thing = (text: string) => !nothing(read(correct(phrases(plain(text.replace(/\b(?:sugar|calories?)\b/gi, " "))))));
  const bare = typed.split(/[,;:.\n()]|\s[-–—]\s|\b(?:but|and|or)\b/i).some((part) => part.match(CAFFEINE) && !thing(part.replace(CAFFEINE, " ")));
  const ends = typed.replace(/(?:[\s,.!]|\b(?:please|pls|thanks|thank you|at all|in (?:it|them|any|either)|for (?:me|us|any|either|both|all)(?: of them)?))+$/i, "");
  const last = [...ends.matchAll(CAFFEINE)].at(-1);
  const atEnd = last && last.index + last[0].length === ends.length && !/free$|^decaf/i.test(last[0]);
  const rest = typed.replace(CAFFEINE, " ").replace(/\b(?:but|and|or|with)\s*(?=[,;.!]|$)/gi, " ").replace(/^[\s,;.:-]+|[\s,;-]+$/g, "");
  if (!(bare || atEnd || /\b(?:low(?:er)?|less) caffeine|\b(?:no|without|zero) caffeine (?:on|in|for|with) /i.test(typed)) || !thing(rest)) return undefined;
  const f = gate(rest, [], guarded(rest, sure(rest, findOrder(rest) ?? findNear(rest))));
  const none = { ...f, kind: "none" as const, items: [], close: [], parts: [], sister: undefined, held: undefined, head: undefined, say: f.say === MISREAD ? MISREAD : CANT_TELL, named: sideOf(f) };
  if (!firstOf(f)) return none;
  const close = saying("caffeinefree", trim(ask(rest).query)).filter((p) => !f.gone.includes(p));
  if (close.length === 0) return none;
  // "Diet Coke, caffeine free" is the item's own name.
  const a = read(trim(ask(rest).query));
  if (a.names.join() === "diet,coke" && a.forms.length + a.sizes.length === 0) return { ...none, kind: "items", items: close, say: undefined };
  return { ...none, kind: "close", close, head: CAFFEINE_SAY, say: "We can’t tell about the others from here." };
}
/** The last look at everything that could be drawn. Nothing they ruled out gets through, and a row that's just what they asked for is never called "closest". */
function gate(typed: string, only: string[], f: Found): Found {
  // "Cans only" keeps the syrups out, even as the closest thing. Milk never came in cans, so it stays.
  const barred = (p: Product) => only.length > 0 && isCoke(p) && LIST.some((e) => e.p === p && only.every((form) => formFit(e, form) === "no"));
  const out = new Set([...f.gone, ...refused(typed)]);
  const keep = (rows: Product[]) => rows.filter((p) => !out.has(p) && !barred(p));
  const held = f.held && gate(typed, only, { ...f.held, gone: [...f.held.gone, ...f.gone] });
  const left = { ...f, items: keep(f.items), close: keep(f.close), parts: f.parts.map(keep).filter((part) => part.length > 0), held: held && firstOf(held) ? held : undefined };
  if (left.close.length === 0) return left.items.length === 0 && firstOf(f) ? { ...left, kind: "none", head: undefined, say: CANT_TELL } : left;
  if (f.sister || f.say === CANT_TELL || f.head === ZERO_SAY) return left;
  const fits = exactly(typed);
  const exact = left.close.filter((p) => fits(p) === "yes");
  // "Bottled water for a 5k run": the bottles are the answer, and a brand with no size written down is one to ask about.
  // Beside items that are just what they typed, the rest is there to ask about.
  if (exact.length > 0 && (left.close.every((p) => fits(p) !== "no") || (!left.say && left.parts.every((part) => part.some((p) => exact.includes(p)))))) return { ...left, kind: "items", items: [...left.items, ...exact], close: left.close.filter((p) => !exact.includes(p)) };
  return exact.length > 0 ? { ...left, exact } : left;
}
/** Said of the item itself: "frozen milk" and "half a bottle" aren't quite what's on the list. */
const DESCRIBES = /^(?:fresh|frozen|real|empty|extra|small|smaller|smallest|large|larger|largest|big|bigger|biggest|mini|medium|individual|rental|rent|lease|repair|repairs|replacement|non)$/;
/** Whether an item is just what they typed. How many, where to and when don't change that. Another size, brand or flavor does. */
function exactly(typed: string): (p: Product) => Fit {
  const ours = (w = "") => NAMES.has(single(w)) || CAT_WORDS.has(single(w)) || read(w).forms.length > 0 || UNITS.test(w) || /^packs?$/.test(w);
  /** "Whole milk, 500 mL" and "milk, frozen": a size or a word by itself belongs to the item before it. */
  const whole = (parts: string[]) => parts.reduce<string[]>((all, part) => (all.length > 0 && read(part).names.length + read(part).cats.length === 0 ? [...all.slice(0, -1), `${all.at(-1) ?? ""} ${part}`] : [...all, part]), []);
  /** A word right beside the item that nothing here knows, or one that makes it another thing: "apple juice", "frozen milk". */
  const odd = (query: string) => {
    const words = query.split(" ");
    return words.some((w) => DESCRIBES.test(w)) || read(query).unknown.some((w) => VARIANT.has(w) || !/^(?:dropped|delivered|thinking|mostly|mainly|ordering|kindly)$/.test(w) && words.some((word, i) => single(word) === w && (ours(words[i - 1]) || ours(words[i + 1]))));
  };
  const wants = partsOf(typed).flatMap((part) => {
    const it = ask(part);
    // Choosing a flavor or a full-sugar soda is a choice we can read. A need for someone's health isn't.
    const chosen = !it.sugar && !it.calories && !ALLERGY.test(part) && !/\bfree\b|contain/i.test(part) && it.gone.length > 0 && it.foods.every((food) => FLAVOR.test(food) || OUR_FOODS.has(food) || SHAKE.test(food) || food === "snicker");
    if ((it.need && !chosen && !(REGULAR.test(part) && !it.strict)) || /(?!\p{Script=Latin})\p{L}/u.test(part)) return [];
    return whole(trim(it.query).split(LISTED)).filter((q) => !odd(q)).flatMap((q) => {
      // "2 vanilla 2 strawberry ice cream" is two items.
      const each = q.split(/ (?=\d+ [a-z])/);
      return each.length > 1 && each.every(isThing) ? each : [q];
    }).flatMap((q) => (/\b(?:mccolls|crystalcreamery)\b/.test(q) ? q : split(q))).filter((q) => !q.includes(RIVAL) && !ELSEWHERE.test(q) && !ALCOHOL.test(q));
  }).flatMap((query) => {
    const a = read(query);
    if (a.names.length + a.cats.length === 0 && !a.forms.some((f) => POUR.includes(f))) return [];
    const words = query.split(" ");
    // "2 sprite" and "sprite 5" are how many. "Quench 500" is a size.
    const sizes = a.loose.filter((n) => (n > 9 || n % 1 !== 0) && words.some((w, i) => Number(w) === n && ours(words[i - 1])));
    return [{ a, sizes, version: a.names.some((w) => VARIANT.has(w)) && a.names.some((w) => !VARIANT.has(w)) }];
  });
  const rows = wants.map(({ a, sizes, version }) => {
    const all = LIST.filter((e) => a.names.every((w) => e.words.has(w)) && a.cats.every((c) => inCat(e, c))).map((e) => ({ e, fit: worst([...a.forms.map((f) => formFit(e, f)), ...a.sizes.map((s) => sizeFit(e, s)), ...a.counts.map((n) => countFit(e, n)), ...sizes.map((n) => looseFit(e, n))]) }));
    const fit = all.filter((row) => row.fit === "yes");
    // "Caffeine free Coke" isn't Caffeine Free Diet Coke.
    return version && fit.every(({ e }) => e.core.some((w) => VARIANT.has(w) && w !== "sweet" && !a.names.includes(w))) ? [] : all;
  });
  return (p) => {
    const found = rows.flatMap((row) => row.filter(({ e }) => e.p === p).map(({ fit }) => fit));
    return found.includes("yes") ? "yes" : found.includes("unknown") ? "unknown" : "no";
  };
}
/** Lines that name our own brands. One of those might be what they ruled out. */
const NAMES_OURS = new Set([...RIVALS.map((b) => b.say), DAIRY_SAY]);
/** The last check: they ruled something out in words we can't read, so no item is shown. It might be the one. */
function sure(typed: string, found: Found): Found {
  const f = found.gone.length > 0 && NAMES_OURS.has(found.say) ? { ...found, say: undefined } : found;
  const it = ask(typed.trim());
  // "Protein+, no mocha" can't be a row, since one item prints all three flavors. What it prints can be said.
  const several = /\bprotein ?\+/i.test(typed) ? f.gone.find((p) => p.flavors) : undefined;
  if (several && !it.unsure) return { ...f, kind: "none", items: [], close: [], parts: [], missing: [], sister: undefined, named: sideOfItem(several), say: `${several.full ?? several.name} comes in ${several.flavors?.replace(/, ([^,]*)$/, " and $1")}.` };
  if (!firstOf(f)) return f.kind === "none" && !f.say && it.ruled ? { ...f, say: CANT_TELL } : f;
  // "Ice cream, no chocolate" is choosing a flavor, and this much is certain.
  if (!it.unsure && it.flavors.length > 0 && f.kind === "close" && !f.head && f.say !== CANT_TELL) return { ...f, head: `We left out ${listed(it.flavors.map((what) => AS_SAID.reduce((s, [from, to]) => s.replace(from, to), what)))}.`, say: f.say ?? (it.flavors.some((what) => read(what).names.length > 0) ? "Ask us about ingredients." : undefined) };
  if (!it.unsure) return f;
  return { ...f, kind: "none", items: [], close: [], parts: [], missing: [], sister: undefined, say: CANT_TELL, named: sideOf(f) };
}

export const MISREAD = "We may have read that wrong, so we haven’t guessed.";
/** Every word of ours and of the brands we answer for. */
const OURS = new Set([
  ...PRODUCTS.flatMap((p) => `${p.name} ${p.full ?? ""} ${p.also ?? ""} ${p.kind ?? ""} ${p.pack} ${p.flavors ?? ""}`),
  // Two words run together too: "cocacola", "rockyroad", "redbull".
  ...[...PRODUCTS.map((p) => p.name), ...[...RIVALS, ...SISTERS].flatMap((b) => b.names)].flatMap((name) => [name, plain(name).replaceAll(" ", "")]),
  "cocacola",
  ...NAMES, ...CAT_WORDS, ...VARIANT, ...FORM_WORDS.split(" "), RIVAL,
  ...[...PLACE_WORDS, ...SHARED_WORDS, ...REGION_WORDS].flatMap(([test]) => test.source.match(/[a-z]{3,}/g) ?? []),
  // Names in two pieces, other names for what we supply, and what stores and kitchens say about it.
  TAGALOG, "cok coek koke postmix supercoffee supercoffees gatas tubig dairy choc restocking install installed installing mostly fixed lookin boba",
  "body armor armour lyte power aid mc colls f real b i b u h t wholemilk rootbeer sugarless vitamin mineral skim nonfat condensed unsweet tallboy caffeine kosher halal passover fizzy bubbly float snowcone snow halo scoop scoops " +
    "leak leaks leaking repair fridge convenience hospital marathon typhoon shelter mess hall supplies ebeye kwajalein hanom lechi leche joeten hilton " +
    "smart largest cow cows costco costcos cleanup worth question creamer creamers creme mlk broken rental patients mayor mayors mother email current headstart program k that everything anything " +
    "construction reopening camp league softball baseball basketball volleyball soccer practice daughter daughters son sons father wife husband cousin cousins " +
    "nlt grandkids grandkid grandson grandsons granddaughter granddaughters grandma grandpa auntie uncle nephew niece love loves loved " +
    "fast yet she he deposit opened lets rn lol haha yo bro sis btw lmk ty tysm gonna tryna grab checking confirm confirming update status yesterday earlier recently newly homes household astumbo gathering thirsty hungry appreciate appreciated " +
    "expiry expiration refilled refilling uh uhh um says volunteered volunteering recyclable direct directly live living visiting arriving cooking topping toppings sundae sundaes recipe recipes ingredient ingredients nutrition barcode receipt tax freight truckload apply application license permit sponsor sponsors sponsorship donate donation donations happy sharing split shave space bill setup latte lattes " +
    "minibar minibars sumn sumthin somethin again always gym gyms " +
    "requesting governor governors reply charge exist sweeter sweetest answered working work fit married forgot fix craving lunchboxes lunchbox walk pictures picture freshest process pax",
].flatMap((line) => line.toLowerCase().replace(/['’]/g, "").match(/[a-z]+/g) ?? []));
const IN_NAMES = new Set([...BRANDS, ...RAW, ...PRODUCTS.flatMap((p) => plain(p.name).split(" "))]);
const isOurs = (word: string) => OURS.has(word) || OURS.has(single(word));
/** Ways of asking that are safe whole, though a word in them isn't: "any chance you have", "short notice but", "Hi, it's Ana from". */
const CHATTY = [
  /^(?:(?:hi|hello|hey|hafa adai|good \w+)[,!.]? )?(?:it[’']?s|this is|i[’']?m) (?=[A-Z][a-z]+ (?:from|at|with)\b)[A-Za-z]+/i,
  /\b(?:please )?call (?:(?:us|me|first|ahead) )?before (?:you (?:come|deliver)|coming|deliver(?:y|ing))\b/gi,
  /\bwaiting (?:room|area)\b/gi,
  /\b(?:it[’']?s |its )?(?:just )?me again\b/gi,
  /\b(?:the )?same (?:as|like) (?:always|usual|last (?:time|week|month|order)|before)\b/gi,
  /\b(?:tastes?|tasting|pours?|pouring|com(?:es|ing) out|going|goes|gone|is|was|are) (?:(?:a little|a bit|kind of|kinda|so|really|very) )?flat\b/gi,
  /\btanks?(?:[’']s| is| are)? (?:almost|nearly|about) (?:done|empty|out|finished)\b/gi,
  /\bmy name(?:[’']?s| is) [a-z]+(?: (?!i\b|we\b|and\b|from\b)[a-z]+)?/gi,
  /\b(?:i|we) (?:own|run|manage|operate) (?=(?:a|an|the|two|three|\d)\b)/gi,
  /\b(?:swing|drop|stop|come|pass) by\b/gi,
  /\b(?:setting|acting) up\b/gi,
  /\b(?:you|u|yall)(?: guys)? still (?=(?:got|have|carry|sell)\b)/gi,
  /\b(?:running|run) (?=an? |our )/gi,
  /\bfollow(?:ing)? up on\b/gi,
  /\bdropped (?:off )?at\b/gi,
  /\b(?:can|could|will|would) (?:you|u) hold (?=\d.*\bfor (?:me|us)\b)/gi,
  /\breplacement (?=(?:co2|gas|tank|cylinder))/gi,
  /\bfor (?:an? |the |our |my |his |her )?(?:\w+ )?farewell\b/gi,
  /\bany chance (?=(?:you|u|we|i)\b)/gi,
  /\bshort notice(?:,? but)?\b/gi,
  /\bcom(?:e|es|ing) (?:our|my|this) way\b/gi,
  /\b(?:can|could|do|will|would) (?:you|u) drop (?:it |them )?off\b(?!.* from\b)/gi,
];
/** A plain ask in so many words: "I need 4 cases of", "can you send". */
const ASK = /^need\b|\b(?:i|we)(?: really| also| just)? (?:need|want)\b|\b(?:can|could|may) (?:i|we) (?:get|have|order|buy)\b|\b(?:please|pls|plz|can you|could you) (?:send|add|bring|deliver)\b|\blooking for\b|\blets (?:go with|do|get)\b|\b(?:id|i would|we would|wed) like\b|\bdo (?:you|u|yall)(?: guys)? (?:have|carry|sell|stock|deliver)\b/i;
const POINTS_BACK = /\b(?:it|its|that|thats|this|them|they|those|these|one|ones|no|not|nope|never|none|back|instead|stop|cancel|but|though|except|only|dont|doesnt|wont|cant|didnt)\b/i;
/** "Nobody answered the phone, I need 4 cases of Sprite": what comes with a plain ask is news, unless it points back at the item. */
const askedPlainly = (text: string, plainly: (part: string) => boolean, ours: (part: string) => boolean) => {
  const parts = text.replace(/['’]/g, "").replace(/\b(?:but|so|since|because|and)(?= (?:i|id|we|can|could|may|do|please)\b)/gi, ",").split(/[.,!?;\n]+/).map((part) => part.trim()).filter(Boolean);
  const theirs = parts.filter(ours);
  return parts.length > 1 && theirs.length > 0 && theirs.every(plainly) && theirs.some((part) => ASK.test(part)) && !parts.some((part) => !theirs.includes(part) && POINTS_BACK.test(part));
};
/** "No quote needed on Sprite" and "can the Sprite order" call something off. "Can the Sprite order come Friday?" doesn't. */
const CALLED_OFF = /\bno (?:quotes?|pric(?:es?|ing)) (?:is |are )?(?:needed|necessary|required|wanted) (?:on|for) (?!(?:now|today|this|that|it|me|us|my|our|the (?:orders?|whole|same|usual|list))\b)|^(?:please |pls |just )?can the (?!.*\b(?:be|come|get|go|ship|arrive|include|have|wait)\b)(?:[\w’'%.-]+ ){1,6}orders?\b(?!.*\?)|\bno \d+(?: ?(?:to|thru|[-–/x×]) ?| )\d+\b(?! ?(?:cases?|cs|boxes|bottles|cans|am|pm)\b)|^(?:it|this|that|they)(?:[’']?s|[’']?re| is| are| was| were) (?:(?:so|really|just|too|pretty) )?(?:awful|garbage|terrible|gross|nasty|horrible|trash|disgusting|bad(?= with))\b(?=\s*(?:[,.!]|with\b|at\b|$))|\?\s*(?:maybe |just )?(?:not|never) (?:today|now|right now|this (?:time|week|month)|for (?:us|me)|anymore|again)\b(?!,? (?:but |just |maybe |can you |please )*(?:tomorrow|tmrw?|tmr|next|later|(?:mon|tues|wednes|thurs|fri|satur|sun)day|this (?:weekend|afternoon|evening)|in the (?:morning|afternoon))\b)/i;
/** The same words, when another day comes right after: "5 cases? Not today, tomorrow." That's a delivery day, not a no. */
const OTHER_DAY = /\s*\bnot (?:today|now|right now|this (?:week|month|morning|afternoon)|(?:mon|tues|wednes|thurs|fri|satur|sun)day),? (?:but |just |maybe )?(?=(?:tomorrow|tmrw?|tmr|next|later|(?:mon|tues|wednes|thurs|fri|satur|sun)day|this (?:weekend|afternoon|evening)|in the (?:morning|afternoon))\b)/gi;
/** Whether a brand or an item is named, not only a kind of thing: "my fridge broke" names nobody. */
const namesBrand = (typed: string) => /\b(?:coca[- ]?cola|foremost)\b/i.test(typed) || read(correct(phrases(plain(typed)))).names.some((w) => !WEAK.test(w) && !VARIANT.has(w) || FLAVOR.test(w) || SHAKE.test(w));
/** The other way round from every "no" we know: a word that isn't about finding or ordering, beside something of ours, might mean anything. */
function guarded(typed: string, f: Found): Found {
  // One word by itself is a search, however it's spelled.
  if (!firstOf(f) || /^[a-z0-9'’.-]+$/i.test(typed.trim())) return f;
  const it = ask(typed.trim());
  // A "but" in front of what they ruled out has done its work.
  const text = (it.ruled ? it.rest.replace(/\bbut\b/g, " ") : runningOut(spellOut(typed)).replace(/\bleft\b/gi, (all) => (/\bno\b[^.,\n]* left\b/i.test(typed) ? " " : all))).replace(/\bcaffeine[ -]?free\b/gi, "caffeine");
  const asked = CHATTY.reduce((s, said) => s.replace(said, " "), text);
  // A slip in a name: "desani" is Dasani. "Stale" isn't "stable".
  const slipped = new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter((word) => spell(word) !== word && IN_NAMES.has(spell(word))));
  // "Zero Sprite" is a name here. "Zero Banana Susana" is a no.
  const zero = [...f.items, ...f.close].some((p) => /\bzero\b/i.test(p.name));
  // The kit also tries each word one letter off. That's for its own words: "leaving" isn't "leaking".
  const typedWords = new Set(asked.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").match(/[a-z]+/g) ?? []);
  const knows = (word: string) => typedWords.has(word) && ((isOurs(word) && (zero || !/^zeros?$/.test(word))) || slipped.has(word) || (it.need && /^(?:allerg\w*|intoleran\w*|celiac|vegan|gluten|lactose|contains?)$/.test(word)));
  // "Coke and I are through": a part with a person or a verb in it is a sentence, never the name of an item we don't have.
  const about = (part: string) => /\b(?:it[’']?s|that[’']?s|i|im|we|they|he|she|is|are|was|were)\b/i.test(part) || !nothing(read(correct(phrases(plain(part)))));
  const reads = (part: string) => unsureWords(part, knows, partsOf(part), about).length === 0;
  if (!CALLED_OFF.test(typed) && (reads(asked) || askedPlainly(asked, reads, (part) => !nothing(read(correct(phrases(plain(part)))))))) return f;
  return { ...f, kind: "none", items: [], close: [], parts: [], missing: [], sister: undefined, head: undefined, say: MISREAD, named: namesBrand(typed) ? sideOf(f) : "both", held: plainly(typed, (part) => !CALLED_OFF.test(part) && reads(part)) };
}

/**
 * What "Show what we matched" lists: only the pieces of their text that read plainly by themselves. With none, there's no button.
 * The other pieces may be what they don't want: "the kids are over Snickers, shakes please" lists the shakes without it.
 */
function plainly(typed: string, reads: (part: string) => boolean): Found | undefined {
  const words = CHATTY.reduce((s, said) => s.replace(said, " "), typed);
  const parts = partsOf(words);
  const plainOnes = partsToShow(parts, (part) => !nothing(read(correct(phrases(plain(part))))), undefined, words).filter(reads);
  // "Scrap Rocky Road and Strawberry": what's joined to a piece we can't read goes with it.
  let from = 0;
  let last = "";
  const show: string[] = [];
  for (const part of parts) {
    const at = Math.max(from, words.indexOf(part, from));
    const joined = last && !show.includes(last) && /(?:\b(?:and|n?or|n|plus)|[&+/])\s*$/i.test(words.slice(0, at)) && !ASK.test(part);
    if (plainOnes.includes(part) && !joined) show.push(part);
    from = at + part.length;
    last = part;
  }
  if (show.length === 0) return undefined;
  const doubted = parts.filter((part) => !show.includes(part)).flatMap((part) => {
    const a = read(correct(phrases(plain(part))));
    // "Snickers and the 6 L" is two things, so each name and each size counts by itself.
    const names = a.names.filter((w) => !RANGE_NAME.test(w) && !FILLER.has(w));
    return LIST.filter((e) => names.some((w) => e.words.has(w)) || (names.length === 0 && a.cats.some((c) => inCat(e, c))) || a.forms.some((f) => formFit(e, f) === "yes") || a.sizes.some((s) => sizeFit(e, s) === "yes") || a.loose.some((n) => n > 9 && looseFit(e, n) === "yes")).map((e) => e.p);
  });
  const text = show.join("\n");
  const f = sure(text, findOrder(text) ?? findNear(text));
  // What isn't shown is named, never dropped without a word.
  const lost = parts.filter((part) => !show.includes(part) && !SAYS_NO.test(part) && !CALLED_OFF.test(part)).map((part) => part.replace(AMOUNTS, " ").replace(/\s+/g, " ").replace(/^[\s,.:;-]+(?:of )?|^\s*of |[\s,.:;-]+$/g, "")).filter((part) => /[a-z]{2}/i.test(part) && part.length < 60 && !f.missing.includes(part));
  const left = gate(text, [], { ...f, missing: [...f.missing, ...lost], gone: [...f.gone, ...doubted] });
  return firstOf(left) ? left : undefined;
}

const AMOUNTS = /\b(?:\d+|an?|one|two|three|four|five|six|ten)\s?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|bags?|bibs?|packs?|pallets?|bottles?|cans?|tubs?|jugs?|tanks?)\b/gi;
/** Said when nothing is found. Beside rows, what's missing is named instead. */
const UNHELPFUL = (line: string) => line === WE_SUPPLY || (NOT_LISTED.test(line) && !/ (?:beer|wine|alcohol)\.$/.test(line));
const partsOf = (text: string) => splitOrder(text, { names: [...PRODUCT_NAMES, ...RIVALS.flatMap((b) => b.names).filter((name) => /&| and /i.test(name)), "Ben & Jerry's", "Ben & Jerrys"] });
/** A pasted order: each line or amount is looked up by itself. What has no row is named, never dropped. */
function findOrder(typed: string): Found | null {
  const text = typed.trim();
  if (!text.includes("\n") && (text.match(AMOUNTS)?.length ?? 0) < 2) return null;
  const parts = partsOf(text);
  if (parts.length < 2) return null;
  // Foods and items to leave out count for the whole order.
  const whole = ask(text);
  const answers = parts.map((part) => ({ part, f: findNear(part) }));
  const byName = (part: string) => read(phrases(plain(part))).names.some((w) => !RANGE_NAME.test(w));
  const lists = answers.filter(({ part }) => !whole.strict || byName(part)).map(({ f }) => [...f.items, ...f.close].filter((p) => !whole.gone.includes(p))).filter((rows) => rows.length > 0);
  if (lists.length === 0) return null;
  const rows = [...new Set([...lists.flatMap((l) => l.slice(0, 1)), ...lists.flat()])].filter((p) => !whole.against(p));
  const all = !whole.need && !whole.ruled && answers.every(({ f }) => f.items.length > 0);
  const say = whole.need ? CANT_TELL : answers.map(({ f }) => f.say).find((line) => line && !UNHELPFUL(line) && line !== CANT_TELL);
  const sides = [...answers.map(({ f }) => f.named), ...lists.map((l) => together(l.map(sideOfItem)))].filter((side) => side !== undefined);
  return { kind: all ? "items" : rows.length > 0 ? "close" : "none", named: together(sides), items: all ? rows : [], close: all ? [] : rows, say, places: whole.places, parts: lists, missing: unplaced(answers), gone: whole.gone };
}
/** Parts of a question with no row, without their amounts: "eggs", "laundry soap". A part that's only a date, a place or a thank-you isn't one. */
function unplaced(answers: { part: string; f: Found }[]): string[] {
  return answers
    .filter(({ part, f }) => (answers.length > 1 && /^[^a-z]*(?:cases? (?:of )?|cans? (?:of )?|bottles? (?:of )?|some |the )?tonic(?: waters?)?\b/i.test(part)) || !firstOf(f) && f.gone.length === 0 && f.places.length === 0 && f.kind !== "service" && f.say !== CANT_TELL && !ask(part).ruled && !dietRequest(part) && read(phrases(plain(part.replace(DATES, " ")).replace(CROWD, " "))).unknown.some((w) => w.length > 2))
    .map(({ part }) => part.replace(AMOUNTS, " ").replace(/\b\d+\s?(?:dozens?|dz|lbs?|pounds?|kg|sacks?)\b/gi, " ").replace(/\b(?:maybe|perhaps|buenas|buen dia)\b/gi, " ").replace(/^[\s,.:;-]+(?:of )?|^\s*of |[\s,.:;-]+$/g, "").replace(/\s+/g, " ").trim())
    // Longer than a few words, it's a sentence to read, not a thing to name.
    .filter((part) => part && part.split(" ").length <= 4 && !/\b(?:i|we|you|u|he|she|they|it|is|are|was|at|our|my|thinking)\b|[’'](?:re|s been|ll)\b/i.test(part))
    .map((part) => part.replace(/(?<=[a-z]) for (?:(?:the|my|our|a|an) )?[a-z]+(?: [a-z]+)?$/i, ""));
}

/** A real word that's one letter from a brand, like "fresco", or a slip too short to be sure of. Only ever close. */
function findNear(typed: string): Found {
  const found = find(typed);
  if (found.kind !== "none" || found.say) return found;
  const words = plain(typed).split(" ");
  // A long text with nothing in it isn't a slip.
  if (words.length > 12) return found;
  for (const [i, word] of words.entries()) {
    const slip = /^[a-z]{3,}$/.test(word) && !EVERYDAY.has(word) && (words.length === 1 || !(KNOWN.has(word) || KNOWN.has(single(word)))) ? BRANDS.find((name) => slips(word, name) === 1) : undefined;
    if (!slip) continue;
    const near = find([...words.slice(0, i), slip, ...words.slice(i + 1)].join(" "));
    if (firstOf(near)) return { ...near, kind: "close", items: [], close: [...near.items, ...near.close] };
  }
  return found;
}

/** The readings of the search being answered, so each part of it is read once. */
const readings = new Map<string, Wanted>();
function ask(text: string): Wanted {
  const known = readings.get(text) ?? understand(text);
  readings.set(text, known);
  return known;
}
/** What a text asks for, and what it rules out, before anything is looked up. */
function understand(text: string) {
  // Sugar isn't an item, so "Coke, no sugar and whole milk" still wants the milk.
  const undated = spellOut(text.replace(/(?<!(?:coke|cola|sprite|ade|water|armou?r) )\b(?:no|without|zero) (?:any )?sugar\b(?! added| free)(?!,? ?(?:n?or|free)\b)(?=[ ,.]+(?:and|with|for)\b)/gi, " , ")).replace(DATES, " ").replace(RANGE, " ").replace(/\b([a-z’']+)-free\b/gi, (all, word: string) => (read(phrases(plain(word))).names.length > 0 && !/^(?:sugar|milk)$/i.test(word) ? `no ${word}` : all));
  const uncrowded = plain(undated);
  const raw = uncrowded.replace(CROWD, " ").replace(/\s+/g, " ").trim();
  // Our own things that hide a rival's word, like Mountain Blast, are settled by an exact match below.
  const others = [...RIVALS, ...SISTERS];
  const { marked, found } = brandsIn(raw, others);
  const spelled = correct(marked);
  const { rest: left, gone, ruled, kinds, unread, refused, flavors, loose } = ruleOut(phrases(spelled));
  // A brand they refused is out before anything is matched. Of the rest, the longest name leads and the others stay as typed.
  const kept = found.filter((_, i) => !refused.has(i));
  const rival = kept.reduce<(typeof kept)[number] | undefined>((best, hit) => (best && best.typed.length >= hit.typed.length ? best : hit), undefined);
  let at = -1;
  const rest = left.split(" ").map((w) => (w !== RIVAL || kept[(at += 1)] === rival ? w : correct(kept[at]?.typed ?? ""))).join(" ");
  const { places: spoken, rest: named } = takePlaces(rest);
  const places = loose || notThere(spelled) ? [] : spoken;
  // "Regular soda" is every soda that doesn't say Diet or Zero.
  if (REGULAR.test(text)) for (const { p } of LIST) if (/\b(?:diet|zero)\b/i.test(p.name) && !gone.includes(p)) gone.push(p);
  // "No whole milk" and nothing else is still about milk.
  if (kinds.length === 0 && gone.length > 0 && gone.every((p) => p.group === "milk")) kinds.push("milk");
  const query = kinds.length > 0 && !named.split(" ").some((w) => w.length > 1 && !FILLER.has(w)) ? kinds.join(" ") : named;
  const need = dietRequest(text, { names: PRODUCT_NAMES, isFood: (word) => OUR_FOODS.has(word) });
  const calories = CALORIES.test(text);
  const sugar = SUGAR.test(text.replace(/\bw ?\/ ?o(?:ut)?\b/gi, "without"));
  const foods = need ? [...need.foods.map(single), ...(/\bvegan\b|\bplant[ -]based\b/i.test(text) ? ["vegan"] : []), ...(/\bgluten\b|\bgf\b|\bceliac\b/i.test(text) ? ["gluten"] : [])] : [];
  return {
    raw, rival, others, spelled, flavors, rest: query === named ? rest : query, gone, ruled, places, query, sugar, foods,
    // "Pepsi-free" is everything here.
    unsure: unsure(found.length > 0 ? text.replace(/\b([a-z’']+)[- ]free\b/gi, (all, word: string) => (brandIn(plain(word), false, others) ? " " : all)) : text, rest, ruled, unread.filter((what) => !what.split(" ").some((w) => DIET_WORD.test(w) || foods.some((food) => food === single(w) || slips(food, single(w)) < 3))), Boolean(need), foods),
    far: places.length === 0 && FAR_AWAY.test(spelled),
    kind: need?.kind,
    /** Something in it could matter to someone's health, so no kind of thing is listed for it, only what they name. */
    strict: ALLERGY.test(text) || (Boolean(need) && need?.kind !== "contents" && !sugar && !(foods.length > 0 && foods.every((food) => FLAVOR.test(food)))),
    need: Boolean(need) || sugar || calories,
    calories,
    /** Asking whether it's in there isn't asking to leave it out. */
    against: (p: Product) => Boolean(need) && need?.kind !== "contents" && !isHalal(text) && against(p, foods, LIST.find((e) => e.p === p)?.shows),
    cut: undated !== text || raw !== uncrowded || ruled || UNREAD.test(text),
  };
}
/** "No 24/cs", "no 6 per case": how many to a box, which not every row says. */
const NO_COUNT = /\b(?:no|not|without) (?:the )?\d+ ?(?:ct\b|counts?\b|(?:ea|each)\b|(?:per|\/|to an?|to the|in an?|x) ?(?:cs|case|box|bag|pk|pack|tray|carton|flat)\b)/i;
/** A "no" is left that neither reader could place. */
function unsure(text: string, rest: string, ruled: boolean, unread: string[], need: boolean, foods: string[]): boolean {
  if (unread.length > 0 || NO_COUNT.test(text)) return true;
  // "Allergic to Fanta": the kit knows no food in that, so nothing says which item to leave out.
  if (need) return foods.length === 0 && /\ballerg(?:ic|y|ies)\b|\b(?:sick|ill|itch\w*|hives|rash\w*|swell\w*|stomach|headaches?|migraines?)\b/i.test(text);
  // "Foregost" is Foremost, not "forego".
  const read = text.replace(/[a-z]{5,}/gi, (w) => (BRANDS.includes(spell(w.toLowerCase())) ? spell(w.toLowerCase()) : w));
  // "We have Coke, Sprite but need milk": what they have isn't what they're after.
  const has = /^\s*(?:we|i)(?:[’']ve)? (?:(?:still|already) )?(?:have|got) ([^.\n]*?),? but (?:(?:we|i) )?(?:(?:only|just|really) )?need\b/i.exec(text)?.[1];
  const after = has ? text.slice(text.indexOf(has) + has.length).toLowerCase() : "";
  if (has && !has.toLowerCase().split(/\W+/).filter(isHead).every((w) => after.includes(w)) && !/\b(?:machines?|fountains?|coolers?|dispensers?|accounts?|guns?)\b/i.test(has) && hasHead(correct(phrases(plain(has))))) return true;
  return OFF.test(text) || saysNo(runningOut(read), PRODUCT_NAMES) && (!ruled || saysNo(runningOut(rest)));
}
/** "Is the milk halal" names the milk as the thing to check, not the thing to leave out. */
const isHalal = (text: string) => /\b(?:halal|haram|kosher)\b/i.test(text) && !/allerg|intoleran|\bfree\b|vegan/i.test(text);

function find(typed: string): Found {
  const text = typed.trim();
  const out: Found = { kind: "none", items: [], close: [], places: [], parts: [], missing: [], gone: [] };
  if (!text) return { ...out, kind: "all", items: PRODUCTS };
  const it = ask(text);
  Object.assign(out, { places: it.places, gone: it.gone, far: it.far });
  const settled = (f: Found): Found => {
    if (f.parts.length < 2 && f.kind !== "close") return f;
    const parts = partsOf(text);
    return parts.length < 2 ? f : { ...f, missing: unplaced(parts.map((part) => ({ part, f: look(part, ask(part), out) }))) };
  };
  if (!it.need) return settled(look(text, it, out));

  const none = { ...out, say: CANT_TELL, named: sideOf(look(text, { ...it, unsure: false }, out)) };
  // "If there's no nuts in it, Dasani is ok": nothing here says so either way.
  if (/\bif (?:there(?:[’']?s|[’']?re| is| are)? |it has |it[’']?s got )?no\b/i.test(text)) return none;
  // "Fanta, no strawberry" and "ice cream, no chocolate" are choosing a flavor. With an allergy, nothing is.
  const allergy = ALLERGY.test(text);
  if (it.kind === "avoid" && it.ruled && it.gone.length > 0 && !it.sugar && !allergy) {
    const f = look(text, it, out);
    const rows = [...f.items, ...f.close];
    const choice = !/\bfree\b|contain/i.test(text) && it.foods.length > 0 && it.foods.every((food) => FLAVOR.test(food) || /^(?:oreo|snickers?|coffee)$/.test(food));
    if (rows.length > 0 && choice) return settled(f);
    // "Drinks, no milk" is an order without milk. The coffees and shakes have it in them, so they go too.
    if (!/\bfree\b|contain/i.test(text) && it.foods.length > 0 && it.foods.every((food) => /^(?:milk|cream|icecream)$/.test(food))) {
      const keep = (p: Product) => !against(p, ["milk"], undefined);
      const rest = { ...f, items: f.items.filter(keep), close: f.close.filter(keep), parts: f.parts.map((part) => part.filter(keep)).filter((part) => part.length > 0) };
      if (firstOf(rest)) return settled(rest);
    }
  }
  // What's left names the item, never the food: "does the vanilla ice cream contain nuts".
  const kept = (/peanut ?butter(?! cup)/i.test(text) ? it.query.replace("pb cup", " ") : it.query).split(" ").filter((w) => !DIET_WORD.test(w) && !(!isHalal(text) && (it.foods.includes(w) || it.foods.includes(single(w))))).join(" ").replace(/\b(?:no|without|to|in)$/, "").trim();
  const f: Found = kept && !nothing(read(kept)) && read(kept).names.length + read(kept).cats.length > 0 ? look(kept, { ...it, query: kept, rest: kept, cut: true }, out) : out;
  const rows = [...f.items, ...f.close];
  const side = rows.length > 0 ? together(rows.map(sideOfItem)) : none.named;
  if (it.sugar && NO_SUGAR.test(text) && !SUGAR_HEALTH.test(text) && !allergy && it.foods.every((food) => food === "sugar")) {
    const zero = saysZero(kept).filter((p) => !it.gone.includes(p));
    if (zero.length > 0) return { ...f, kind: "close", items: [], close: zero, parts: [], sister: undefined, say: undefined, head: ZERO_SAY, named: side };
  }
  // A list for "nut free ice cream" would read as if these were. Only something they named is shown, to ask about.
  const theirs = read(kept).names.filter((w) => !RANGE_NAME.test(w));
  const namedHere = (p: Product) => LIST.some((e) => e.p === p && (theirs.some((w) => e.words.has(w)) || e.form === "gas" || e.form === "equipment"));
  const lists = (f.parts.length > 1 ? f.parts : [rows]).filter((list) => !list.some(it.against));
  const close = (it.sugar && !/\b(?:diet|zero)\b/.test(kept)) || allergy || it.calories ? [] : rows.filter((p) => namedHere(p) && lists.some((list) => list.includes(p)));
  return { ...f, kind: close.length > 0 ? "close" : "none", items: [], close, parts: close.length > 0 ? f.parts : [], sister: undefined, say: CANT_TELL, named: side };
}

type Wanted = ReturnType<typeof understand>;
/** What they'll use it for isn't the product: "for my restaurant", "by Friday". */
function trim(query: string): string {
  const [, listedFirst, runOn] = SENT.exec(query) ?? [];
  const lead = listedFirst ?? runOn ?? "";
  const from = hasHead(lead) ? lead : query;
  // "Asking for the orange Fanta in cans": with no item before it, what comes after "for" is the item.
  const bare = dropUse(from).replace(CONTEXT, " ");
  const trimmed = dropUse(hasHead(bare) || !hasHead(from) ? bare : dropUse(from)).replace(/\s+/g, " ").trim();
  return trimmed && (trimmed.includes(RIVAL) || !nothing(read(trimmed))) ? trimmed : from;
}
function look(text: string, it: Wanted, out: Found): Found {
  const { raw, rival, others, spelled, rest: wanted, gone } = it;
  const sentence = isSentence(text);
  let { query } = it;
  const PLACED = /\b(?:for|to|in|on|at|from)(?= (?:,|and|or)\b| ,|$)/g;
  const left = it.cut || leftOver(it.places.length > 0 ? query.replace(PLACED, " ") : query, sentence);
  const settle = ({ items, ask, close, say }: Answer, parts: Product[][] = []): Found => {
    const keep = (rows: Product[]) => rows.filter((p) => !gone.includes(p));
    const near = [...close, ...ask];
    const rows = left ? { items: [], close: keep([...items, ...near]) } : { items, close: near };
    const sister = rival && query.includes(RIVAL) && SISTERS.includes(rival.brand) ? rival.name : undefined;
    return { ...out, ...rows, parts: parts.map(keep).filter((part) => part.length > 0), sister, kind: rows.items.length > 0 ? "items" : rows.close.length > 0 ? "close" : "none", say, named: rows.items.length + rows.close.length > 0 ? undefined : near.length + items.length > 0 ? together([...items, ...near].map(sideOfItem)) : namedSide(query) };
  };

  query = trim(query);
  const a = read(query);
  // "Fountain vs cans", with no brand: some of each, the drinks that come both ways first.
  const poured = a.forms.some((f) => POUR.includes(f) && f !== "concentrate");
  const packed = a.forms.filter((f) => f === "can" || f === "bottle");
  if (poured && packed.length > 0 && a.names.length === 0 && a.unknown.length === 0 && !a.cats.some((cat) => cat !== "soda" && cat !== "drink")) {
    const soda = (e: Entry) => isCoke(e.p) && e.form !== "gas" && e.form !== "equipment" && (!a.cats.includes("soda") || e.cats.has("soda"));
    const syrups = LIST.filter((e) => soda(e) && e.p.group === "fountain").map((e) => e.p);
    const packs = LIST.filter((e) => soda(e) && e.p.group === "packaged" && packed.some((f) => formFit(e, f) === "yes")).map((e) => e.p);
    const pairs = packs.flatMap((p) => [...syrups.filter((s) => s.name === p.name), p]);
    return settle({ items: [], ask: [], close: [...new Set([...pairs, ...syrups])] }, [syrups, packs]);
  }
  // "Just cans and bottles", with no brand: everything that comes in either.
  if (packed.length > 1 && !poured && !rival && a.names.length + a.unknown.length + a.sizes.length === 0 && a.cats.every((cat) => cat === "drink" || cat === "soda")) {
    const by = packed.map((form) => LIST.filter((e) => e.form === form && a.cats.every((c) => inCat(e, c))).map((e) => e.p));
    return settle({ items: [...by.flatMap((rows) => rows.slice(0, 1)), ...by.flatMap((rows) => rows.slice(1))], ask: [], close: [] }, by);
  }
  const whole = one(query, sentence, rival?.brand, wanted);
  const written = query.split(LISTED).filter(isThing);
  // "Coke Zero, Cherry Coke" is two items, though one syrup's name has all of those words.
  // So are two sizes of one thing, and two names typed in full. "Blend iced coffee, Mocha" is one.
  // Protein+ comes in both flavors of "Super Coffee mocha and vanilla", but it isn't what that asks for.
  const firsts = written.length > 1 && whole.items.length > 0 && written.every((part) => read(part).names.length + read(part).cats.length > 0) ? eachPart(written, rival?.brand).map(({ items }) => items[0]) : [];
  const several = firsts.length > 1 && firsts.every(Boolean) && (firsts.every((p) => p && !whole.items.includes(p)) || (new Set(firsts).size > 1 && (written.every((part) => read(part).sizes.length > 0) || written.every((part, i) => LIST.some((e) => e.p === firsts[i] && full(e, read(part)))) || (whole.items.every((p) => p.flavors) && !a.names.includes("protein")))));
  if (whole.items.length > 0 && !several) return settle(whole);
  const parts = written.length > 1 ? written.flatMap((part) => (match(read(part), true).items.length > 0 ? part : split(part))) : split(written[0] ?? query);
  if (parts.length > 1) {
    const answers = eachPart(parts, rival?.brand);
    const lists = answers.map(rowsOf).filter((rows) => rows.length > 0);
    if (lists.length > 1) {
      const rows = [...new Set([...lists.flatMap((l) => l.slice(0, 1)), ...lists.flat()])];
      const say = answers.map((answer) => answer.say).find((line) => line && !UNHELPFUL(line));
      const all = written.length > 1 && answers.every((answer) => answer.items.length > 0);
      return settle(all ? { items: rows, ask: [], close: [] } : { items: [], ask: [], close: rows, say }, lists);
    }
    const [only] = lists;
    if (only && rowsOf(whole).length === 0) return settle({ items: [], ask: [], close: only, say: answers.map((answer) => answer.say).find((line) => line && !UNHELPFUL(line)) });
  }

  // The broken fountain machine, before anything else in the sentence.
  const topic = TOPICS.find(([test]) => test.test(query));
  // "Where is your Saipan office" gets that place's own answer below.
  if (topic && !(out.places.length > 0 && !topic[1]) && ((!isThing(query) && a.sizes.length === 0) || topic === TOPICS.at(-1))) return { ...out, kind: "service", say: topic[1] || undefined, offices: !topic[1] || topic[1].startsWith("Office hours") };

  if (rowsOf(whole).length > 0 || whole.say) return settle(whole);

  if (out.places.length > 0) return { ...out, kind: "place" };
  if (COW.test(spelled)) return { ...out, kind: "service", cow: true };
  if (FAR_AWAY.test(spelled)) return { ...out, kind: "service", say: "We supply ten places, from Guam and Saipan to Palau and Majuro. Ask us about anywhere else." };
  if (/\b(?:deliver\w*|ship\w*)\b/.test(spelled) && a.unknown.length === 0) return { ...out, kind: "service", say: WHERE_TO };
  if (/\b(?:price\w*|cost|how much|quote)\b/.test(spelled) && a.unknown.length === 0) return { ...out, kind: "service", say: "Prices aren’t on this list. Ask us about any item on it." };

  // Still typing: "gato" is on its way to Gatorade, and "dasa" to Dasani.
  const last = query.split(" ").at(-1) ?? "";
  if (last.length >= 2 && !KNOWN.has(last) && !EVERYDAY.has(last)) {
    const words = [...NAMES, ...CATS.map(([cat]) => cat), ...FORM_WORDS.split(" ")].filter((w) => w.startsWith(last));
    for (const word of words) {
      const hits = match(read(`${query.slice(0, -last.length)}${word}`), false);
      if (hits.items.length > 0) {
        const more = words.flatMap((w) => match(read(`${query.slice(0, -last.length)}${w}`), false).items);
        return settle({ items: [...new Set([...hits.items, ...more])], ask: [], close: [] });
      }
    }
    const start = raw.replaceAll(" ", "");
    const coming = start.length > 3 ? others.find(({ names }: Brand) => names.some((name) => plain(name).replaceAll(" ", "").startsWith(start))) : undefined;
    const name = coming?.names.find((n) => plain(n).replaceAll(" ", "").startsWith(start));
    if (coming && name) return { ...out, kind: "close", sister: SISTERS.includes(coming) ? name : undefined, close: coming.items, say: coming.say };
  }
  return { ...out, say: notListed(query) };
}
/** The first row on the page, whichever heading it's under. */
export const firstOf = (f: Found) => f.items[0] ?? f.close[0];
/** Who answers for an item. The orders for CO2 name Foremost Foods, and it's for the Coca-Cola fountain, so both do. */
export function sideOfItem(p: Product): Side {
  return p.id === "co2" ? "both" : isCoke(p) ? "coke" : "foremost";
}
const together = (sides: Side[]): Side => (sides.length > 0 && sides.every((side) => side === sides[0]) ? (sides[0] ?? "both") : "both");
/** Whose product some words name, when there's no row to show for them. */
function namedSide(query: string): Side | undefined {
  const a = read(query);
  // "Coffee filters" aren't ours, whoever sells the coffee.
  if (a.names.length + a.cats.length === 0 || ELSEWHERE.test(query) || ALCOHOL.test(query) || INGREDIENT.test(query)) return undefined;
  const rows = rowsOf(match(a, true));
  return rows.length > 0 ? together(rows.map(sideOfItem)) : undefined;
}
/** Which company a search is about, if it names anything of ours. Rows on the page decide it. With none, it's never only the one they turned down. */
export function sideOf(f: Found): Side | undefined {
  const rows = [...f.items, ...f.close];
  return f.named ?? (rows.length > 0 ? together(rows.map(sideOfItem)) : undefined);
}
/** Who a message is for: whoever sells the item still on it, and the other company too if the words ask for something of theirs. */
export function sideFor(p: Product | undefined, text: string): Side {
  const f = searchProducts(text);
  const said = sideOf(f);
  if (!p) return said ?? "both";
  const own = sideOfItem(p);
  if (!said || said === own) return own;
  const lists = f.parts.length > 1 ? f.parts : [[...f.items, ...f.close]];
  return lists.every((rows) => rows.some((other) => sideOfItem(other) === own)) ? own : "both";
}

/* ---------- The line over the results ---------- */
const NOTHING = "We couldn’t match that wording. Ask us.";
const CLOSEST = "These come closest. Your question goes as you typed it.";

/** Towns as they're written. Any other spelling gets the island's name. */
const TOWNS = "Tamuning Tumon Dededo Yigo Hagåtña Agana Mangilao Harmon Asan Maina Piti Agat Humåtak Umatac Merizo Inarajan Talofofo Yona Ordot Toto Maite Sinajana Barrigada Garapan Susupe Koblerville Dandan Kagman Tanapag Oleai Marpi Koror Airai Weno Palikir Tofol Lelu|Santa Rita|Chalan Pago|Agana Heights|Mongmong|Upper Tumon|Chalan Kanoa|Chalan Piao|San Antonio|San Vicente|San Roque|Capitol Hill|Gualo Rai|Navy Hill".split("|").flatMap((line, i) => (i === 0 ? line.split(" ") : [line]));
const A_DAY = /\b(?:(next|this|every|each) )?((?:mon|tues|wednes|thurs|fri|satur|sun)day)(s)?(?: (morning|afternoon|evening))?\b|\b(today|tomorrow|tonight|(?:this|next) (?:week|weekend|month))\b/gi;
/** What to ask about delivery: with the day and the place they gave, and only for the one they didn't. */
export function deliveryLine(typed: string, known?: string): string {
  const heard = ` ${plain(typed)} `;
  const places = placesIn(typed);
  const towns = TOWNS.filter((town) => heard.includes(` ${plain(town)} `)).filter((town, _, all) => !all.some((other) => other !== town && plain(other).includes(plain(town))));
  const where = places.length === 0 ? known : places.length === 1 && towns.length === 1 ? towns[0] : listed(places.map((p) => p.name));
  const days = [...typed.matchAll(A_DAY)];
  const dates = [...typed.matchAll(DATES)];
  const [day] = days;
  const one = days.length === 1 && dates.length === 0 && day && !/\b(?:not?|never|except|before|after|by|until|till)\b(?: \w+){0,2} *$/i.test(typed.slice(0, day.index)) ? day : undefined;
  const named = one?.[2] ? `${one[2].slice(0, 1).toUpperCase()}${one[2].slice(1).toLowerCase()}` : "";
  // "Tuesday delivery", "delivery next Tuesday", "delivery tomorrow".
  const front = one && named && !one[1] && !one[3] ? `${named}${one[4] ? ` ${one[4].toLowerCase()}` : ""} ` : "";
  const back = !one || front ? "" : ` ${named ? `${one[1] ? `${one[1].toLowerCase()} ` : "on "}${named}${one[3] ?? ""}${one[4] ? ` ${one[4].toLowerCase()}` : ""}` : (one[5] ?? "").toLowerCase()}`;
  if (!where && days.length + dates.length === 0) return WHERE_TO;
  if (!where) return `Ask about ${front}delivery${back}, and tell us where you are.`;
  return `Ask about ${front}delivery to ${where}${back}${days.length + dates.length === 0 ? ", and tell us what day you need it" : ""}.`;
}
/** Another company's brand as its own label has it, where our list has it in the letters people type. */
const ON_LABEL: Record<string, string> = { "Pepsi Cola": "Pepsi", Pepsico: "Pepsi", "Doctor Pepper": "Dr Pepper", "Mtn Dew": "Mountain Dew", "Mt Dew": "Mountain Dew", "7up": "7UP", "7 Up": "7UP", "Seven Up": "7UP", AW: "A&W", "Mug Root Beer": "Mug", "Haagen Dazs": "Häagen-Dazs", "Ben and Jerrys": "Ben & Jerry’s", "Ben Jerrys": "Ben & Jerry’s", Dreyers: "Dreyer’s", Welchs: "Welch’s", "Floridas Natural": "Florida’s Natural", Motts: "Mott’s", "Sunny Delight": "Sunny D", "La Croix": "LaCroix", "San Pellegrino": "S.Pellegrino", Pellegrino: "S.Pellegrino", "Slim Fast": "SlimFast", Slimfast: "SlimFast", Dunkin: "Dunkin’" };
/** "We don't list Pepsi.": the other company's brands they typed, said before what we do list. */
export function notOurs(typed: string, f: Found): string | undefined {
  if (!f.say || f.items.length > 0) return undefined;
  const found = brandsIn(plain(typed), RIVALS).found;
  if (!found.some((hit) => hit.brand.say === f.say)) return undefined;
  const names = [...new Set(found.map((hit) => ON_LABEL[hit.name] ?? hit.name))];
  return `We don’t list ${names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0]}.`;
}
/** What stands above the results, on the page and for a screen reader. It says what a name says or what they left out, never what's in an item. */
export function headline(f: Found): string {
  if (f.kind === "place") return listed(f.places.length === ISLANDS.length ? ["Micronesia"] : f.places.map((p) => p.name));
  if (f.items.length > 0 && f.head) return f.head;
  if (f.items.length > 0) return f.items.length === 1 ? "1 item" : `${f.items.length} items`;
  // One line stands over the rows. When we can't tell, that's the one.
  if (f.close.length > 0) return f.head ?? (f.say === CANT_TELL || f.say === UNSORTED ? f.say : CLOSEST);
  if (f.say === MISREAD) return MISREAD;
  if (f.offices) return f.say?.replace(/(?<=\.) .*$/, "") ?? "Our offices";
  if (f.cow) return "Chamoorita";
  if (f.say?.endsWith(" Ask us about others.")) return f.say.replace(/(?<=\.) .*$/, "");
  if (f.say && NOT_LISTED.test(f.say)) return f.say;
  return f.kind === "service" ? "Ask us about that." : f.say === CANT_TELL ? CANT_TELL : f.say === UNSORTED || f.gone.length > 0 ? UNSORTED : NOTHING;
}
