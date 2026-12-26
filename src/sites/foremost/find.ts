import { isCoke, PRODUCTS, type Product } from "./data";
import { ISLANDS, type Island } from "./places";
import { FILLER, phrases, plain, sameSize, single, slips, takeSizes, type Sizes } from "./words";

/**
 * Finds what a buyer means. Product, size and container decide what matches and in what order.
 * The rest of a sentence never does.
 */
export interface Found {
  kind: "all" | "match" | "close" | "place" | "service" | "none";
  /** Everything they asked for is written down for these. */
  items: Product[];
  /** The nearest we list. Something they typed isn't written down for these, like a size nobody publishes. */
  close: Product[];
  /** A sentence above the results. It's about our list, never about what they typed. */
  say?: string;
  /** One of Coca-Cola's own brands that isn't on the list. */
  sister?: string;
  /** They asked where to find or reach the offices. */
  offices?: boolean;
  places: Island[];
}

/* ---------- The list, in the same words as a search ---------- */
type Form = "bib" | "base" | "concentrate" | "gas" | "equipment" | "can" | "bottle" | "packaged" | "brand" | "carton" | "jug" | "tub" | "cup";
interface Entry {
  p: Product;
  words: Set<string>;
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
const said = (text: string) => phrases(plain(text));
const wordsIn = (text: string) => said(text).split(" ").map(single).filter((w) => w && !FILLER.has(w) && !/^[\d.]+$/.test(w));
const CAT_WORDS = new Set([...CATS.map(([name]) => name), "drink", "beverage"]);
const LIST: Entry[] = PRODUCTS.map((p) => {
  const packed = takeSizes(said(`${p.name} , ${p.pack}`));
  const name = takeSizes(said(p.name)).rest;
  return {
    p,
    words: new Set([...wordsIn(name), ...wordsIn(p.full ?? ""), ...wordsIn(p.also ?? ""), ...(p.id === "super-protein" ? ["protein"] : []), ...(p.id === "core-power" ? ["protein"] : [])]),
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
const COFFEE_SAY = "Our iced coffees are Foremost Blend and Super Coffee.";
const SODA_SAY = "Our Coca-Cola soft drinks include Coca-Cola, Diet Coke, Coke Zero Sugar, Sprite, Fanta, Barq’s, Mello Yello and Fresca.";
const JUICE_SAY = "Our juices are Minute Maid and Paradise Sun.";
const ICE_SAY = "Our ice cream is Indulgence.";

interface Brand {
  /** Spelled right, then other spellings. */
  names: string[];
  say: string;
  items: Product[];
}
/** Other companies' brands. Searching one gets what we do supply, never a "maybe". */
const RIVALS: Brand[] = [
  { names: ["Gatorade", "Gatorlyte", "Propel", "Prime", "Pedialyte", "Liquid IV", "Electrolit", "Pocari Sweat"], say: "Our sports drinks are Powerade and Bodyarmor.", items: SPORTS },
  { names: ["Lipton", "Brisk", "Arizona", "Pure Leaf", "Snapple", "Nestea", "Ito En", "Tejava"], say: "Our teas are Gold Peak and Fuze.", items: TEAS },
  { names: ["Aquafina", "Lifewtr", "Lifewater", "Evian", "Fiji", "Voss", "Crystal Geyser", "Arrowhead", "Kirkland", "Bubly", "La Croix", "Perrier", "San Pellegrino", "Pellegrino", "Poland Spring", "Deer Park"], say: "Our waters are Quench, Dasani, Smartwater and Topo Chico Sabores.", items: WATERS },
  { names: ["Starbucks", "Frappuccino", "Dunkin", "Nescafe", "UCC", "Boss Coffee", "Folgers", "Maxwell House"], say: COFFEE_SAY, items: COFFEES },
  { names: ["Red Bull", "Rockstar", "Monster", "Celsius", "Bang", "5 Hour Energy", "Alani Nu", "Reign"], say: COFFEE_SAY, items: [...named("super"), ...named("blend")] },
  { names: ["Tropicana", "Ocean Spray", "Welchs", "Dole", "Floridas Natural", "Capri Sun", "Juicy Juice", "Motts", "Sunny D", "Sunny Delight", "Hawaiian Punch", "Hawaiian Sun", "Aloha Maid", "V8"], say: JUICE_SAY, items: JUICES },
  { names: ["Mountain Dew", "Mtn Dew", "Mt Dew"], say: SODA_SAY, items: [...named("mello-yello"), ...cansFirst("sprite-cans")] },
  { names: ["Sierra Mist", "Starry", "7up", "7 Up", "Seven Up"], say: SODA_SAY, items: cansFirst("sprite") },
  { names: ["Mug", "A&W", "AW", "Mug Root Beer"], say: "Our root beer is Barq’s.", items: named("barqs") },
  { names: ["Mirinda", "Crush", "Sunkist"], say: SODA_SAY, items: cansFirst("fanta-orange", "fanta") },
  { names: ["Canada Dry", "Schweppes"], say: "Seagram’s is our ginger ale.", items: named("seagrams") },
  { names: ["Pepsi", "Pepsi Cola", "Pepsico", "Dr Pepper", "Doctor Pepper", "RC Cola", "Squirt", "Big Red"], say: SODA_SAY, items: cansFirst("coke-cans", "coke-fountain") },
  { names: ["Haagen Dazs", "Ben and Jerrys", "Ben Jerrys", "Dreyers", "Breyers", "Blue Bell", "Magnolia", "Blue Bunny"], say: ICE_SAY, items: named("indulgence") },
  { names: ["Darigold", "Meadow Gold", "Horizon", "Organic Valley", "Lactaid"], say: "Our milk is Foremost, whole and 1% low-fat.", items: named("milk") },
];
/** Coca-Cola brands that aren't on this list. They may well carry them, so the answer is to ask. */
const SISTERS: Brand[] = [
  { names: ["Fairlife"], say: "Core Power, from the same maker, is on the list.", items: named("core-power") },
  { names: ["Hi-C", "Simply", "Simply Orange", "Simply Lemonade"], say: JUICE_SAY, items: JUICES },
  { names: ["AHA"], say: "Topo Chico Sabores is our sparkling water.", items: named("topo-chico") },
  { names: ["Peace Tea"], say: "Our teas are Gold Peak and Fuze.", items: TEAS },
  { names: ["Mr Pibb", "Pibb"], say: SODA_SAY, items: cansFirst("coke-cans", "coke-fountain") },
];
/** Also everyday words or parts of others, so they need to stand alone or beside what kind of drink it is. */
const TOUCHY = new Set(["mug", "crush", "prime", "squirt", "starry", "horizon", "dole", "monster", "bang", "magnolia", "simply", "aha", "aw", "reign", "propel", "arizona", "brisk", "bigred", "kirkland", "ucc"]);

const ALCOHOL = /\b(?:beers?|wines?|gin|vodka|rum|whiske?y|bourbon|scotch|tequila|liquors?|spirits|soju|sake|champagne|prosecco|brandy|cognac|alcohol(?:ic)?|budweiser|bud light|heineken|coronas?|coors|miller|modelo|san miguel|asahi|sapporo|kirin|stella artois|white claw|hard seltzer|cocktails?)\b/;
/** Things a kitchen or store buys from someone else. Some share a word with a drink. */
const ELSEWHERE = /\b(?:(?:potato|tortilla|corn|chocolate|banana) chips?|milk chocolate|(?:hot|baking) (?:chocolate|cocoa)|(?:pancake|maple|chocolate|simple|corn) syrup|k ?cups?|coffee (?:filters?|beans?|grounds?|machines?|makers?|tables?|mugs?|cups?|pods?)|espresso machines?|(?:paper|plastic|foam|hot|cold|solo|to go|styrofoam) cups?|filters?|towels?|scoops?|cones?|crackers?|bread|straws?|lids?|napkins?|heaters?|hoses?|pitchers?|candy|candies|cereal|extract|sauces?|makers?|spoons?|detergent|softener|trays?|holders?|signs?|shirts?|chicken|beef|pork|fish|tuna|shrimp|spam|cake mix|cookie dough|gum|sticks?|stirrers?|(?:tea|garbage|trash|plastic|paper) bags?|(?:chocolate|candy|granola|protein|energy) bars?|coconut (?:milk|water)|ice cream sandwich(?:es)?|bowls?|dressing|soup|crates?|frothers?|eggs?|rice|noodles?|pasta|ketchup|mustard|mayo|flour|salt|pepper(?!mint)|oil|bagged ice|ice (?:cubes?|bags?|machines?|makers?)|bags? of ice|vending|soap|bleach|toilet paper|gloves|foil|vegetables?|lettuce|onions?|potato(?:es)?|fries|pizza|burgers?|buns?|gasoline|propane|butane|water ?melons?|vitamins|seeds?|snacks?|nuts?|jerky|baby formula|formula|diapers|dog food|cat food)\b/;
const INGREDIENT = /^(?:(?:white|brown|cane|raw|powdered) )?(?:sugar|cocoa|honey|fruit|ice|chips?|blender|cups?|flavou?ring|energy bars?)$/;
const DAIRY = /\b(?:(?:coffee )?creamers?|halfandhalf|coffee ?mate|buttermilk|butter|margarine|(?:cream |cottage |string |shredded |sliced )?chee?se|cheddar|mozzarella|parmesan|yogh?urts?|chobani|yoplait|dannon|sour cream|(?:heavy |light )?(?:whipp(?:ing|ed)|heavy|table) cream|whipped topping|kefir|custard|ghee|cream)\b/;
const PLANT_MILK = /\b(?:oat|almond|soya?|coconut|rice|cashew|hemp|pea|plant(?: based)?|non ?dairy|dairy ?free|vegan|silk|oatly) ?(?:milks?|beverages?|drinks?|creamers?)?\b/;
/** Never matched, because a wrong yes could hurt someone. Nothing we list prints any of these. */
const DIET = /\b(gluten ?free|celiac|vegan|vegetarian|halal|haram|kosher|keto|paleo|organic|non ?gmo|(?:tree ?)?nut ?free|peanut ?free|egg ?free|soy ?free|allerg\w*|dairy ?free|non ?dairy|lactose(?: ?free| intoleran\w*)?|low ?sugar|low ?carb|low ?sodium|calories?|plant ?based|diabet\w+|ingredients?|(?:no|without|free of|contain(?:s|ing)?) (?:any )?(?:tree ?nuts?|nuts?|peanuts?|eggs?|soy|dairy|wheat|gluten|milk|lactose|pork|gelatin|msg|alcohol)|contain(?:s|ing)?|peanuts?(?! ?butter)|(?:tree )?nuts|wheat|gluten|gelatin|msg)\b/;
const DIETS = new RegExp(DIET.source, "g");
/** Close to what's printed, not the same: "sugar free" isn't the words "zero sugar". */
const NOT_PRINTED = /\b(?:sugar ?free|sugarless|(?:no|without|0) (?:added )?sugar|no caffeine|without caffeine|decaf\w*)\b/;
const NOT_THAT = /\b(?:no|not|without|except|instead|besides|minus)\b/;
export const CANT_TELL = "We can’t tell from here. Ask us.";
/** The things a need rules out by name are never suggested for it. */
const RULED_OUT: [RegExp, RegExp][] = [
  [/nut|allerg/, /pb-cup|snickers/],
  [/dairy|lactose|milk|vegan|plant/, /^(?:milk|blend|super|indulgence|freal|crystal|mccolls|core-power)/],
  [/gluten|wheat|celiac/, /cookies|oreo|cake/],
];

/** A different thing from the plain one: peach tea isn't lemon tea. */
const VARIANT = new Set(
  ("peach lime lemon mango grape orange pineapple cherry raspberry watermelon coconut vanilla chocolate strawberry banana diet zero light green black sweet unsweetened caffeinefree skim twopercent percent goat evaporated condensed powder powdered dry malted glass mexican nitro spring alkaline flavored flavoured sparkling peppermint hazelnut caramel pecan coffee blue red purple pink white yellow lemonade apple guava calamansi passion cranberry kiwi melon pomegranate butter espresso cinnamon matcha ube taro pistachio " +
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
const PLACE_WORDS: [RegExp, string[]][] = [
  [/\b(?:guam|gu|barrigada(?: heights)?|tamuning|tumon|dededo|yigo|hagatna|agana|mangilao|andersen|naval base)\b/, ["guam"]],
  [/\b(?:saipan|garapan|chalan (?:laulau|kanoa|piao)|susupe)\b/, ["saipan"]],
  [/\b(?:tinian|san jose tinian)\b/, ["tinian"]],
  [/\b(?:rota|songsong)\b/, ["rota"]],
  [/\b(?:palau|koror|babeldaob|belau)\b/, ["palau"]],
  [/\byap\b/, ["yap"]],
  [/\b(?:chuuk|truk|weno)(?: lagoon)?\b/, ["chuuk"]],
  [/\b(?:pohnpei|ponape|kolonia)\b/, ["pohnpei"]],
  [/\b(?:kosrae|kusaie)\b/, ["kosrae"]],
  [/\b(?:majuro|marshall islands?|marshalls|rmi)\b/, ["majuro"]],
  [/\b(?:cnmi|northern marianas?(?: islands)?|marianas)\b/, ["saipan", "tinian", "rota"]],
  [/\b(?:fsm|federated states(?: of micronesia)?)\b/, ["yap", "chuuk", "pohnpei", "kosrae"]],
  [/\bmicronesia\b/, ISLANDS.map((i) => i.id)],
];
const FAR_AWAY = /\b(?:hawaii|honolulu|philippines|manila|japan|okinawa|tokyo|korea|seoul|china|taiwan|california|mainland|usa|australia|fiji islands|samoa|kiribati|nauru|kwajalein|ebeye|wake island|singapore|hong kong)\b/;
const TOPICS: [RegExp, string][] = [
  [/\b(?:jobs?|hiring|careers?|employment|vacanc\w+|work for you)\b/, "Call or write to ask about jobs."],
  [/\b(?:address|located|location|directions|phone|telephone|fax|email|contact|where (?:are you|is your|can i find you)|your offices?)\b/, ""],
  [/\b(?:invoice|payment|pay|credit|account|statement|bill|billing|cod|sales ?(?:rep|man|person)|representative|catalog(?:ue)?|price ?list|minimums?)\b/, "Send us your question, or call."],
  [/\b(?:hours|open|close|closed|closing|opening)\b/, "Office hours aren’t on this site. Call to check before you come."],
  [/\b(?:recall|expired?|expiration|damaged|wrong|missing|missed|complaints?|returns?|refunds?)\b/, "Call the office about that, so someone can help right away."],
];

/* ---------- Spelling ---------- */
/** Real words that sit one letter from something on the list. They're never "corrected". */
const REAL = new Set(
  ("bag bags bang bank cold gold cork cake cakes bake baker coat boat goat silk mild mile mill mall malt mint mind mine kind tea teas ten sea pea peas team tear seat cream dream crab cram clean crown grape grapes drape great green greek treat bread broad brand blend bland blond spend super supper paper upper soup soap sofa solar cane cone pane range change orange lemon melon demon candy handy sandy sand card cart cast cash wash wish dish fish fist list water waiter winter later matter wafer whale while white wheat wheel meat meal mean peach beach reach teach pearl plate slate late lady laid maid main rain grain train brain brake drake shake snake shaker spring string sprint spirit spite spice space sprouts sprout price prince print pride prime crime cherry berry merry ferry jelly belly bully jolly fresh fresco flash flesh fuse fuze ruse rush bush dust rust trust crust toast roast coast boast frost cost post past pasta paste taste waste waist latte latter letter litter butter better batter bitter battle bottle bottles cattle kettle little settle title tile file filet fillet mocha match milo bacon bagel beans blueberry blackberry cabbage carrot carrots celery cocoa coconut cookie cookies cooking cooler cooker copper corn crackers cucumber curry custard donut donuts flour gravy grill ham honey hotdog hotdogs juicy kale kimchi lamb liver lobster lollipop mango mangos mushroom olive olives pancake pancakes pepper peppers pickle pickles pie pizza popcorn popper powder power prawns pretzels pudding ramen salad salmon salsa sausage scallops sesame spinach squash squid steak sugar sushi taco tacos tofu tomato tomatoes turkey turnip vinegar waffle waffles walnuts wings yam yeast clamato chamoy tang kool boba milkfish blended blender dairy diary daily basil classic plastic elastic glass class grass brass brush crush crushed plush bliss miss mist mister sister master minute minutes minus menus music mystery history misty fountain mountain maintain captain curtain certain container containers syrup shrimp stamp stamps swamp lamp chips ships chops shops chill child chili chilli drill thrill mango tango bingo vanilla villa canola canon cannon carbon carton cotton button mutton classics snicker sneaker sneakers speaker power flower tower lower rocky rock rocks road roads read bead beads bean lead leaf loaf snack snacks " +
    "back call calls called talk speak person last late left door floor drive driver email mail message text phone number street town village island tropical snow table chair wait problem wrong missing short return refund help pay paid bill invoice black blue block clock stock sock lock luck lunch dinner breakfast birthday bounce castle card cards cost coast mess miss missed track tracks trick ride rider wide side site size sign song sing ring king wing thing plan plant plants planet pant pants point paint pain " +
    "santa manta manga mange mangy real freak fuzz fume faze poke joke woke cuke cope code core come cone cove yoke spite nickers knickers slickers stickers mastery bars barks barns bards barbs quelch").split(" "),
);
const FORM_WORDS = "syrup concentrate base bib fountain can canned bottle bottled carton jug tub cup gallon ounce liter quart";
const RAW = [...new Set([
  ...PRODUCTS.flatMap((p) => `${plain(p.name)} ${plain(p.full ?? "")} ${plain(p.also ?? "")}`.split(" ")),
  ..."coke cola coca soda water juice milk coffee tea smoothie milkshake shake icecream cream sparkling ginger ale root beer dispenser machine sports drink protein mountain".split(" "),
  ..."powerade bodyarmor smartwater vitaminwater fountain delivery".split(" "),
  ...FORM_WORDS.split(" "),
])].filter((w) => w.length > 3 && /^[a-z]+$/.test(w));
const KNOWN = new Set([...RAW, ...RAW.map(single), ...FILLER, ...REAL, ...VARIANT, ...NAMES]);
const ISLAND_NAMES = ISLANDS.map((i) => i.id).filter((id) => id.length > 4);
/** The brands and the names of one word. A slip in one of these is likelier than in any other word. */
const BRANDS = ["coke", "cocacola", "foremost", "indulgence", "quench", "freal", "mccolls", "barqs", "powerade", "fanta", "fuze", "vitaminwater", "seagrams", "oreo", "sprite", "dispensers", ...PRODUCTS.map((p) => plain(p.name)).filter((name) => /^[a-z]{4,}$/.test(name))];
/** "bannana susana", "desani" and "sprtie" are still those. Short words get one slip, long ones two. */
function spell(word: string): string {
  if (word.length < 4 || /\d/.test(word) || KNOWN.has(word) || KNOWN.has(single(word)) || ELSEWHERE.test(word) || ALCOHOL.test(word) || DAIRY.test(word) || DIET.test(word)) return word;
  let best = { word, off: 9 };
  for (const target of new Set([...BRANDS, ...RAW, ...ISLAND_NAMES])) {
    const allowed = target.length >= 7 && word.length >= 5 ? 2 : 1;
    // A dropped letter is a slip. A different one in a four-letter word is a different word, unless it's at the end.
    const off = Math.min(slips(word, target), slips(word, `${target}s`));
    // The first letter is rarely the wrong one, so only a brand's may be, and nothing else.
    if (target[0] !== word[0] && !(off === 1 && target.length > 4 && word.length > 3 && BRANDS.includes(target))) continue;
    if (off <= allowed && off < best.off) best = { word: target, off };
  }
  return best.word;
}

/** Another company's brand in what they typed, and the words left over. */
function brandIn(text: string, loose: boolean, from: Brand[]): { brand: Brand; name: string; rest: string } | null {
  const words = text.split(" ").filter((w) => w !== ",");
  let best: { brand: Brand; name: string; rest: string; size: number } | null = null;
  for (const brand of from) {
    for (const name of brand.names) {
      const target = plain(name).replaceAll(" ", "");
      const allowed = !loose ? 0 : target.length >= 8 ? 2 : target.length >= 5 ? 1 : 0;
      for (let size = 1; size <= Math.min(words.length, 4); size += 1) {
        for (let i = 0; i + size <= words.length; i += 1) {
          const run = words.slice(i, i + size);
          const typed = run.join("");
          if (loose && (typed[0] !== target[0] || typed.length < 5 || run.some((w) => KNOWN.has(w) || KNOWN.has(single(w))))) continue;
          if (typed !== target && !(allowed > 0 && slips(typed, target) <= allowed) && !(typed === `${target}s` && target.length > 4)) continue;
          const rest = [...words.slice(0, i), ...words.slice(i + size)].join(" ");
          if (TOUCHY.has(target) && read(phrases(rest)).unknown.some((w) => !/^(?:energy|hydration)$/.test(w))) continue;
          if (!best || typed.length > best.size) best = { brand, name, rest, size: typed.length };
        }
      }
    }
  }
  return best;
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
function read(text: string): Asked {
  const sized = takeSizes(text);
  const out: Asked = {
    ...sized, names: [], cats: [], forms: [], unknown: [],
    packaged: /\b(?:cases?|packs?|bottled?s?|cans?|tall ?boys?)\b/.test(text) || sized.counts.length > 0,
    small: /\b(?:small|smaller|smallest|single|schools?|kids?|children|individual|mini|students?)\b/.test(text),
    big: /\b(?:large|larger|largest|big|bigger|biggest|jumbo|bulk)\b/.test(text),
  };
  let rest = ` ${sized.rest} `.replace(/\bpb cup\b/g, "pbcup").replace(/\b(\w+) (?:from|for) (?:the |a |my |our )?(?:soda )?fountain(?: machine)?\b/g, "$1 fountain");
  if (MACHINE.test(rest) && !ELSEWHERE.test(rest)) {
    // Dispensers and displays are what they publish. A fridge or a rack is a question.
    const other = /\b(?:guns?|towers?|racks?|coolers?|fridges?|refrigerators?|dispensing)\b/.exec(rest)?.[0];
    if (other) out.unknown.push(other);
    rest = rest.replace(MACHINE, " ");
    out.cats.push("equipment");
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
      if (/^\s*(?:drinks?|beverages?)\s*$/.test(rest)) out.cats.push("drink");
    } else if (word === "carbondioxide" || word === "gas") out.cats.push("gas");
    else if (CATS.some(([cat]) => cat === word)) out.cats.push(word);
    else if (NAMES.has(word)) out.names.push(word);
    else if (!FILLER.has(word) && word.length > 1) out.unknown.push(word);
  }
  // Bottled water is water. "Milk" next to "shake" is a shake.
  if (out.cats.includes("smoothie") || out.cats.includes("milkshake") || out.cats.includes("shake")) out.cats = out.cats.filter((c) => c !== "milk");
  out.names = [...new Set(out.names)];
  out.cats = [...new Set(out.cats)];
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
const countFit = ({ counts, form }: Entry, n: number): Fit => (counts.includes(n) ? "yes" : counts.length === 0 && !["equipment", "gas", "bib", "base", "concentrate"].includes(form) ? "unknown" : "no");
/** "dasani 16.9": a bare number is any size or count it could be. */
const looseFit = (e: Entry, n: number): Fit => (e.counts.includes(n) || e.sizes.some((s) => [1, 29.5735, 1000, 3785.41].some((unit) => sameSize(s, n * unit))) ? "yes" : (e.p.unsized ?? false) ? "unknown" : "no");
const worst = (fits: Fit[]): Fit => (fits.includes("no") ? "no" : fits.includes("unknown") ? "unknown" : "yes");
const inCat = (e: Entry, cat: string) => (cat === "drink" ? !["icecream", "gas", "equipment"].some((c) => e.cats.has(c)) && e.form !== "brand" : e.cats.has(cat));
/** In a longer sentence, "birthday" or "black" alone isn't a product. */
const WEAK = /^(?:birthday|batter|blast|bliss|cool|mystery|black|southern|style|classic|chill|single|purified|drinking|foremost|sweet|mountain)$/;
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
  const key = (e: Entry) => [Number(!full(e, a)), formRank(e), pour(e), jug(e), sizeOff(e, a), Number(/^milk-.*gallon/.test(e.p.id) && a.sizes.some((s) => sameSize(s.ml, 946.353)))];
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
  if (!byName || (a.names.length === 0 && a.unknown.some((w) => !VARIANT.has(w)))) return hits.ask.length > 0 ? hits : { items: [], ask: [], close: [] };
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
const CONTEXT = /\b(?:for|at|by|before|to|in) (?:(?:my|our|the|a|an|this|that|next) (?!coffee\b(?! shop)|(?:soda )?fountain\b|case\b|box\b|pack\b|flat\b|pallet\b|gallon\b|can\b|bottle\b)[a-z]+(?: [a-z]+)?|(?:a |the |my |our )?(?:coffee shop|gas station|food truck|mini ?mart|corner store|small business)|(?:a |the |my |our )?(?:soda )?(?:fountain|machine) ?(?:machine)?|[a-z]+day)(?= |$)/g;

/** "by Friday, Jan 15", "12/31" and "the 5th" say when, never a size or a count. */
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const NOT_AMOUNT = "(?!\\s*-?\\s*(?:x|fl|oz|ounces?|gal|gallons?|ml|l|liters?|quarts?|pints?|cases?|box|boxes|cans?|bottles?|packs?|pk|ct|pallets?)\\b)(?![\\d.])";
const DATES = new RegExp(`\\b${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d\\d)?${NOT_AMOUNT}|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? 20\\d\\d)?|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?!1/[248]\\b|3/[48]\\b)(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\\d|3[01])(?:[/-](?:20)?\\d\\d)?${NOT_AMOUNT}|\\b20[2-4]\\d-\\d\\d-\\d\\d\\b`, "gi");

/** A real word that's one letter from a brand, like "fresco", or a slip too short to be sure of. Only close, never a match. */
export function searchProducts(typed: string): Found {
  const found = find(typed);
  if (found.kind !== "none" || found.say) return found;
  const words = plain(typed).split(" ");
  for (const [i, word] of words.entries()) {
    const brand = /^[a-z]{3,}$/.test(word) && (words.length === 1 || !(KNOWN.has(word) || KNOWN.has(single(word)))) ? BRANDS.find((name) => slips(word, name) === 1) : undefined;
    if (!brand) continue;
    const near = find([...words.slice(0, i), brand, ...words.slice(i + 1)].join(" "));
    if (firstOf(near)) return { ...near, kind: "close", items: [], close: [...near.items, ...near.close] };
  }
  return found;
}
function find(typed: string): Found {
  const text = typed.trim();
  const out: Found = { kind: "all", items: PRODUCTS, close: [], places: [] };
  if (!text) return out;
  const sentence = isSentence(text);
  out.items = [];
  out.kind = "none";

  const raw = plain(text.replace(DATES, " "));
  const spelled = raw.split(" ").map(spell).join(" ");
  let query = phrases(spelled);
  // "Coke cans, no diet": what they don't want never picks the rows.
  query = query.replace(/ (?:, )?(?:no|not|without|except|besides|minus) (?:the |any |a )?[a-z]+/g, " ").replace(/\s+/g, " ").trim();

  // Places first: "do you deliver to palau", and "coke for saipan".
  for (const [test, ids] of PLACE_WORDS) {
    if (!test.test(query)) continue;
    out.places.push(...ISLANDS.filter((i) => ids.includes(i.id) && !out.places.includes(i)));
    query = query.replace(test, " ").replace(/\s+/g, " ").trim();
    if (ids.length === ISLANDS.length) break;
  }

  // The place they're for isn't the product: "for my restaurant", "by Friday".
  const trimmed = query
    .replace(CONTEXT, " ")
    // "for daycare": a word nothing here knows, after "for", is who it's for.
    .replace(/ for ([a-z]+)$/, (whole, word: string) => (KNOWN.has(word) || KNOWN.has(single(word)) || CAT_WORDS.has(single(word)) ? whole : " ")).replace(/\s+/g, " ").trim();
  const useful = trimmed && !nothing(read(trimmed)) ? trimmed : query;
  query = useful;

  const plant = PLANT_MILK.test(query) && /milk|dairy|oat|almond|silk|soy/.test(query) && !/\bquench|coke|sprite|icecream/.test(query) && !/\bchocolate|strawberry\b/.test(query);
  const needs = `${raw} ${spelled}`.match(DIETS)?.join(" ");
  if (needs || plant) {
    const a = read(phrases(plain(spelled.replace(DIETS, " ").replace(/\b(?:free|(?:pea)?nuts?|eggs?|soy|milk (?=allerg))\b/g, " "))));
    const hits = !plant && a.names.length + a.cats.length > 0 ? match({ ...a, unknown: [] }, true) : undefined;
    const close = hits ? [...hits.items, ...hits.ask, ...hits.close].filter((p) => !RULED_OUT.some(([need, item]) => need.test(needs ?? "") && item.test(p.id))) : [];
    return { ...out, kind: close.length > 0 ? "close" : "none", close, say: CANT_TELL };
  }

  // Our own things that hide a rival's word, like Mountain Blast, are settled by an exact match below.
  const others = [...RIVALS, ...SISTERS];
  const other = brandIn(raw, false, others) ?? brandIn(spelled, false, others) ?? brandIn(raw.split(" ").map((w) => (BRANDS.includes(spell(w)) ? spell(w) : w)).join(" "), true, others);
  if (other) {
    const a = read(phrases(other.rest));
    const isSister = SISTERS.includes(other.brand);
    // "pepsi or coke": one of those is ours.
    const ours = a.names.length > 0 && !a.names.every((w) => VARIANT.has(w)) ? match(a, true).items : [];
    // "diet pepsi" is closest to Diet Coke, and "pepsi syrup" to Coca-Cola syrup.
    const pool = LIST.filter((e) => other.brand.items.includes(e.p) || (other.brand.say === SODA_SAY && SODAS.includes(e.p)));
    const wanted = pool.filter((e) => (a.names.length + a.forms.length + a.sizes.length > 0) && a.names.every((w) => e.words.has(w)) && a.forms.every((f) => formFit(e, f) === "yes") && a.sizes.every((s) => sizeFit(e, s) === "yes")).map((e) => e.p);
    const near = wanted.length > 0 ? [...rank(LIST.filter((e) => wanted.includes(e.p) && other.brand.items.includes(e.p)), a).map((e) => e.p), ...wanted.filter((p) => !other.brand.items.includes(p))] : [];
    const close = [...new Set([...ours, ...near, ...other.brand.items])];
    return { ...out, kind: "close", sister: isSister ? other.name : undefined, close, say: other.brand.say };
  }
  if (/\benergy\b/.test(query) && read(query.replace(/\benergy\b/g, " ")).names.length === 0) return { ...out, kind: "close", close: [...named("super"), ...named("blend")], say: COFFEE_SAY };

  const a = read(query);
  a.small ||= read(phrases(spelled)).small;
  if (ALCOHOL.test(query) && !(a.names.length > 0 && match(a, false).items.length > 0)) return { ...out, say: "Foremost and Coca-Cola Guam are non-alcoholic beverage companies." };

  const parts = query.split(/ , | and | or /).map((part) => part.trim()).filter(Boolean);
  /** "Sprite with no sugar" isn't a plain Sprite, so nothing is counted as a match. */
  const softer = NOT_PRINTED.test(raw);
  const unsure = softer || NOT_THAT.test(raw);
  const settle = ({ items, ask, close }: Hits, say?: string): Found => {
    const near = [...close, ...ask];
    const rows = unsure ? { items: [], close: [...items, ...near] } : { items, close: near };
    return { ...out, ...rows, kind: rows.items.length > 0 ? "match" : rows.close.length > 0 ? "close" : "none", say: softer ? CANT_TELL : say };
  };
  const whole = match(a, sentence);

  const brandish = a.names.some((w) => !VARIANT.has(w) && !["chip", "cookie", "cake", "milk"].includes(w));
  if ((whole.items.length === 0 || (!brandish && a.cats.length === 0)) && ELSEWHERE.test(spelled) && !(a.cats.includes("icecream") && whole.items.length > 0) && parts.length < 2) return { ...out, say: "We supply milk, ice cream, iced coffee, water and Coca-Cola drinks." };
  if (INGREDIENT.test(query)) return { ...out, say: "We supply milk, ice cream, iced coffee, water and Coca-Cola drinks." };

  // Dairy we don't list by item. The two dairy brands are who to ask about.
  if (DAIRY.test(query.replace(/\bpb cup\b|\bcookiesncream\b|\bbutter ?pecan\b/g, "")) && whole.items.length === 0) {
    const brands = /mccolls/.test(query) ? DAIRY_BRANDS.slice(1) : /crystal/.test(query) ? DAIRY_BRANDS.slice(0, 1) : DAIRY_BRANDS;
    return { ...out, kind: "close", close: brands, say: "We carry two dairy brands, Crystal Creamery and McColl’s. Tap a name to ask if we bring that in." };
  }
  if (/\b(?:crystalcreamery|mccolls)\b/.test(query) && whole.items.length === 0) return { ...out, kind: "close", close: DAIRY_BRANDS.filter((p) => query.includes(p.id === "mccolls" ? "mccolls" : "crystal")) };

  if (whole.items.length > 0) return settle(whole);

  for (const [test, cat] of CLOSE_WORDS) {
    if (test.test(query)) {
      const near = match({ ...read(query.replace(test, " ")), unknown: [], cats: [cat] }, true);
      return settle({ items: [], ask: [], close: [...near.items, ...near.close, ...near.ask] });
    }
  }

  // Two things at once: "fountain machine and CO2 gas".
  if (parts.length > 1) {
    const reads = parts.map(read);
    const last = reads.at(-1);
    const found = reads.map((r) => match({ ...r, forms: r.forms.length === 0 && last && r !== last && !r.cats.includes("gas") && !r.cats.includes("equipment") ? last.forms : r.forms }, true));
    const lists = found.map((f, i) => (f.items.length > 0 ? f.items : match(reads[i] ?? a, true).items)).filter((l) => l.length > 0);
    if (lists.length > 0) {
      const merged = [...new Set([...lists.map((l) => l[0]), ...lists.flat()])].filter((p) => p !== undefined);
      const all = lists.length === parts.filter((part) => !nothing(read(part)) || read(part).unknown.length > 0).length;
      return settle(all ? { items: merged, ask: [], close: [] } : { items: [], ask: [], close: merged });
    }
  }

  // The broken fountain machine, before anything else in the sentence.
  const topic = TOPICS.find(([test]) => test.test(query));
  // "Where is your Saipan office" gets that place's own answer below.
  if (topic && !(out.places.length > 0 && !topic[1]) && ((a.names.length === 0 && a.cats.length === 0) || topic === TOPICS.at(-1))) return { ...out, kind: "service", say: topic[1] || undefined, offices: !topic[1] };

  if (whole.close.length > 0 || whole.ask.length > 0) {
    // The low-fat milk is nearer to skim than the whole milk is.
    if (a.cats.includes("milk") && a.unknown.some((w) => w === "skim" || w === "twopercent")) whole.close.sort((x, y) => Number(!x.id.startsWith("milk-lowfat")) - Number(!y.id.startsWith("milk-lowfat")));
    return settle(whole);
  }
  if (/^(?:skim|twopercent|percent)$/.test(query)) return settle({ items: [], ask: [], close: [...named("milk-lowfat"), ...named("milk-whole")] });

  if (out.places.length > 0) return { ...out, kind: "place" };
  if (FAR_AWAY.test(spelled)) return { ...out, kind: "service", say: "We supply ten places, from Guam and Saipan to Palau and Majuro. Ask us about anywhere else." };
  if (/\b(?:deliver\w*|ship\w*)\b/.test(spelled) && a.unknown.length === 0) return { ...out, kind: "service", say: "Tell us where you are and we’ll answer about delivery." };
  if (/\b(?:price\w*|cost|how much|quote)\b/.test(spelled) && a.unknown.length === 0) return { ...out, kind: "service", say: "Prices aren’t on this list. Ask us about any item on it." };

  // Still typing: "gato" is on its way to Gatorade, and "dasa" to Dasani.
  const last = query.split(" ").at(-1) ?? "";
  if (last.length >= 2 && !KNOWN.has(last)) {
    const words = [...NAMES, ...CATS.map(([cat]) => cat), ...FORM_WORDS.split(" ")].filter((w) => w.startsWith(last));
    for (const word of words) {
      const hits = match(read(`${query.slice(0, -last.length)}${word}`), false);
      if (hits.items.length > 0) {
        const more = words.flatMap((w) => match(read(`${query.slice(0, -last.length)}${w}`), false).items);
        return settle({ items: [...new Set([...hits.items, ...more])], ask: [], close: [] });
      }
    }
    const start = raw.replaceAll(" ", "");
    const coming = start.length > 3 ? others.find(({ names }) => names.some((name) => plain(name).replaceAll(" ", "").startsWith(start))) : undefined;
    const name = coming?.names.find((n) => plain(n).replaceAll(" ", "").startsWith(start));
    if (coming && name) return { ...out, kind: "close", sister: SISTERS.includes(coming) ? name : undefined, close: coming.items, say: coming.say };
  }
  return out;
}
/** The first row on the page, whichever heading it's under. */
export const firstOf = (f: Found) => f.items[0] ?? f.close[0];
/** Which company's lines a search is about. */
export function sideOf(f: Found) {
  const shown = [...f.items, ...f.close];
  return shown.length === 0 ? "both" : shown.every(isCoke) ? "coke" : shown.some(isCoke) ? "both" : "foremost";
}
