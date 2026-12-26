/**
 * Every name a buyer might type, and what it means here. lookup.ts reads a search with these.
 *
 * line:  a drink on the list. kind: a sort of drink ("tea", "root beer"). past: supplied before 2025.
 * other: something we haven't listed. We never say whose it is, only that it isn't here.
 */
export interface Thing {
  id: string;
  kind: "line" | "kind" | "past" | "other";
  name: string;
  /** Spelled as typed, "and" and punctuation aside. The spelling search forgives small slips. */
  names: string[];
  /** What it is on the list, or what to offer beside "we haven't listed that". */
  ids: string[];
  /** What to offer when they asked for a sugar-free one. Left out, it is everything sugar-free. */
  diet?: string[];
  /** Kinds that say nothing new beside this name: "Mug" and "root beer". */
  covers?: string[];
  /** A flavor or a sort, so it describes the brand it stands next to instead of being a second drink. */
  weak?: boolean;
  /** Also shown when no pack was asked for. */
  also?: string[];
  /** For the past ones, how it came. */
  how?: string;
  /** One row stands for several brands, so say the one they typed. */
  many?: boolean;
  /** A drink with its own rival on our list: offer ours, without a button to ask for theirs. Never guessed from a near spelling. */
  rival?: boolean;
}

const list = (names: string) => names.split(",").map((n) => n.trim());
const line = (id: string, name: string, names: string, ids: string[], covers = "", more: Partial<Thing> = {}): Thing => ({ id, kind: "line", name, names: list(names), ids, covers: list(`soda, drinks, ${covers}`), ...more });
const kind = (id: string, name: string, names: string, ids: string[], more: Partial<Thing> = {}): Thing => ({ id, kind: "kind", name, names: list(names), ids, weak: true, ...more });
const past = (id: string, name: string, names: string, how: string, ids: string[]): Thing => ({ id, kind: "past", name, names: list(names), how, ids, covers: ["soda", "drinks", "cola", "fruit-punch", "punch"] });
const other = (name: string, names: string, ids: string[] = [], more: Partial<Thing> = {}): Thing => ({ id: `other-${name}`, kind: "other", name, names: list(names), ids, covers: ["soda", "drinks", "cola", "tea", "water", "juice", "sports", "root-beer"], ...more });
/** Several names on one row, each said back as it is spelled here. */
const many = (id: string, names: string, ids: string[] = [], more: Partial<Thing> = {}): Thing => other(id, names, ids, { many: true, ...more });
const rival = (name: string, names: string, ids: string[], diet?: string[]): Thing => other(name, names, ids, { diet, rival: true });

const PEPSI = ["pepsi-20oz", "pepsi-cans", "pepsi-bib"];
const ROOT_BEER = ["aw-root-beer-20oz", "aw-root-beer-cans", "mug-bib"];
const LEMON_LIME = ["7up-cans", "7up-fountain", "lemon-lime-base"];
const TEAS = ["brisk-lemon-cans", "brisk-raspberry", "chamorro-cha"];
const PUNCHES = ["hawaiian-punch-cans", "tropicana-punch", "chamorro-punch"];
const DIET_COLA = ["sugar-free-cola-base", "diet-dr-pepper-cans"];
const DIET_CITRUS = ["orange-lemon-lime-base"];
export const SYRUPS = ["pepsi-bib", "dr-pepper-bib", "mug-bib", "dew-bib"];
const SODA_CANS = ["pepsi-20oz", "pepsi-cans", "dr-pepper-20oz", "dr-pepper-cans", "aw-root-beer-20oz", "aw-root-beer-cans", "dew-cans", "diet-dr-pepper-cans", "7up-cans", "orange-crush-cans", "strawberry-crush-cans"];

export const THINGS: Thing[] = [
  line("pepsi", "Pepsi", "pepsi, pepsi cola, peps", PEPSI, "cola", { diet: ["sugar-free-cola-base", "diet-dr-pepper-cans"] }),
  line("dr-pepper", "Dr Pepper", "dr pepper, doctor pepper, dr p, d pepper", ["dr-pepper-20oz", "dr-pepper-cans", "dr-pepper-bib"]),
  line("aw", "A&W Root Beer", "aw, aw root beer", ["aw-root-beer-20oz", "aw-root-beer-cans"], "root-beer"),
  line("mug", "Mug Root Beer", "mug, mug root beer", ["mug-bib"], "root-beer"),
  line("dew", "Mountain Dew", "mountain dew, mtn dew, mt dew, mnt dew, mntn dew, dew, mtn due, mt due, mountain due, mountain doo, mtn doo", ["dew-cans", "dew-bib"], "", { also: ["baja-blast"] }),
  line("baja", "Mountain Dew Baja Blast", "baja blast, baja, mountain dew baja blast, mtn dew baja blast, mt dew baja blast, mountain dew baja, mtn dew baja", ["baja-blast"]),
  line("7up", "7UP", "sevenup", ["7up-cans", "7up-fountain"], "lemon-lime"),
  line("orange-crush", "Orange Crush", "orange crush, crush orange", ["orange-crush-cans"], "orange"),
  line("strawberry-crush", "Strawberry Crush", "strawberry crush, crush strawberry", ["strawberry-crush-cans"], "strawberry"),
  line("crush", "Crush", "crush", ["orange-crush-cans", "strawberry-crush-cans"]),
  line("hawaiian-punch", "Hawaiian Punch", "hawaiian punch, hawaiian, hawaiian punch original red, hawaiian punch red, hawaiian red punch, hwn punch", ["hawaiian-punch-cans"], "punch, fruit-punch, juice"),
  line("brisk", "Lipton Brisk", "brisk, lipton brisk, lipton, lipton tea, brisk tea, lipton iced tea, brisk iced tea, lipton brisk iced tea", ["brisk-lemon-cans", "brisk-raspberry"], "tea"),
  line("brisk-lemon", "Lipton Brisk Lemon", "brisk lemon, lemon brisk, lipton lemon, lipton lemon tea, lipton brisk lemon, brisk lemon tea, lipton brisk lemon tea", ["brisk-lemon-cans"], "tea, lemon, lemon-tea"),
  line("brisk-raspberry", "Lipton Brisk Raspberry Tea", "brisk raspberry, raspberry brisk, lipton raspberry, raspberry lipton, lipton raspberry tea, raspberry tea, raspberry iced tea, raspberry, lipton brisk raspberry, brisk raspberry tea, lipton brisk raspberry tea, raspberry lipton tea", ["brisk-raspberry"], "tea"),
  line("gatorade", "Gatorade", "gatorade, gator, cool blue, glacier freeze, frost glacier freeze, glacier cherry, frost glacier cherry, fierce blue cherry, blue cherry, strawberry watermelon, frost, glacier, fierce, freeze", ["gatorade"], "sports"),
  line("tropicana", "Tropicana Fruit Punch", "tropicana, tropicana fruit punch, tropicana punch", ["tropicana-punch"], "punch, fruit-punch"),
  line("chamorro-punch", "Chamorro Punch", "chamorro punch, chamoru punch, chamorro fruit punch", ["chamorro-punch"], "punch, fruit-punch, local"),
  line("chamorro-cha", "Chamorro Cha Lemon Tea", "chamorro cha, chamoru cha, cha, chamorro tea, chamoru tea, chamorro lemon tea, chamorro cha lemon tea, chamorro cha tea", ["chamorro-cha"], "tea, lemon, lemon-tea, local"),
  line("hanom", "Hanom water", "hanom, hanom water, hanom drinking water, hanom bottled water, hanum", ["hanom-water"], "water"),
  line("ice", "packaged ice", "ice, packaged ice, ice cubes, ice cube, ice bags, cube ice, cubes", ["ice"]),
  line("co2", "CO2", "co2, co2 gas, carbonation, carb gas", ["co2"]),

  kind("chamorro", "Chamorro", "chamorro, chamoru", ["chamorro-punch", "chamorro-cha"], { weak: false }),
  kind("local", "local drinks", "local, guam made, made in guam, local drinks, locally made, bottled on guam", ["chamorro-punch", "chamorro-cha", "hanom-water", "ice"], { covers: ["drinks"] }),
  kind("drinks", "drinks", "drinks, beverage, everything, products, menu, catalog, selection, flavors, brands, soft beverages", []),
  kind("soda", "soda", "soda, pop, soft drinks, soda pop, carbonated drinks, carbonated soda", [...SODA_CANS, "baja-blast", "lemon-lime-soda", "root-beer-soda", ...SYRUPS], { covers: ["drinks"], diet: ["diet-dr-pepper-cans", "sugar-free-cola-base", "orange-lemon-lime-base"] }),
  kind("cola", "cola", "cola, kola", [...PEPSI, "sugar-free-cola-base"], { covers: ["soda", "drinks"], diet: ["sugar-free-cola-base"] }),
  kind("root-beer", "root beer", "root beer, root ber, rut beer, root bear", [...ROOT_BEER, "root-beer-soda"], { covers: ["soda", "drinks"], diet: [] }),
  kind("lemon-lime", "lemon-lime", "lemon lime, lime lemon", ["7up-cans", "lemon-lime-soda", "lemon-lime-base", "7up-fountain", "gatorade"], { covers: ["soda", "drinks", "lemon"], diet: [] }),
  kind("orange", "orange", "orange", ["orange-crush-cans", "gatorade"], { covers: ["soda", "drinks"], diet: DIET_CITRUS }),
  kind("strawberry", "strawberry", "strawberry", ["strawberry-crush-cans"], { covers: ["soda", "drinks"], diet: [] }),
  kind("fruit-punch", "fruit punch", "fruit punch, red punch", [...PUNCHES, "gatorade"], { covers: ["punch", "drinks", "juice"] }),
  kind("punch", "punch", "punch", PUNCHES, { covers: ["drinks"] }),
  kind("tea", "iced tea", "tea, iced tea, ice tea, sweet tea, black tea, sweet iced tea", TEAS, { covers: ["drinks"] }),
  kind("lemon-tea", "lemon tea", "lemon tea, lemon iced tea, iced lemon tea, lemon ice tea", ["brisk-lemon-cans", "chamorro-cha"], { covers: ["tea", "drinks"] }),
  kind("water", "water", "water, drinking water, bottled water, water bottles, purified water", ["hanom-water"], { weak: false, covers: ["drinks"] }),
  kind("lemon", "lemon", "lemon", ["brisk-lemon-cans", "chamorro-cha", "7up-cans", "lemon-lime-soda", "lemon-lime-base", "lemonade-base"], { covers: ["drinks"] }),
  kind("lemonade", "lemonade", "lemonade, yellow lemonade", ["lemonade-base"], { covers: ["drinks"], diet: [] }),
  kind("sports", "sports drinks", "sports drinks, sport drink, electrolyte drinks, electrolytes, isotonic", ["gatorade"], { covers: ["drinks"] }),

  past("diet-pepsi", "Diet Pepsi", "", "It was for the fountain, in 3-gallon and 5-gallon bag-in-box.", DIET_COLA),
  past("pepsi-free", "caffeine-free Pepsi", "pepsi free", "It was in 12 oz cans, 24 together.", []),
  past("diet-pepsi-free", "caffeine-free Diet Pepsi", "", "It was in 12 oz cans, 24 together.", []),
  past("wild-cherry", "Wild Cherry Pepsi", "wild cherry pepsi, cherry pepsi, pepsi wild cherry, pepsi cherry, wild cherry, cherry cola", "It was for the fountain, in a 3-gallon bag-in-box.", ["pepsi-bib"]),
  past("code-red", "Mountain Dew Code Red", "code red, mountain dew code red, mtn dew code red, mt dew code red, dew code red", "It was for the fountain, in a 3-gallon bag-in-box.", ["dew-bib"]),
  past("rain-berry", "Gatorade Rain Berry", "rain berry, gatorade rain berry, frost rain berry, gatorade frost rain berry", "", ["gatorade"]),
  past("g2", "Gatorade G2", "g2, gatorade g2", "It was Fruit Punch.", ["gatorade"]),
  past("carbonated-punch", "carbonated fruit punch", "carbonated fruit punch, fruit punch soda", "", PUNCHES),
  past("lemon-base", "lemon base", "", "", ["lemonade-base", "lemon-lime-base"]),
  past("diet-lemon-lime", "sugar-free lemon-lime base", "", "", DIET_CITRUS),

  rival("Coke", "coke, coca cola, coca, coka cola, coco cola, coke cola, coke classic", PEPSI, DIET_COLA),
  rival("Cherry Coke", "cherry coke, cherry coca cola", ["dr-pepper-20oz", "dr-pepper-cans", "dr-pepper-bib", "pepsi-20oz", "pepsi-cans"], DIET_COLA),
  rival("Vanilla Coke", "vanilla coke", ["pepsi-20oz", "pepsi-cans"], DIET_COLA),
  rival("Sprite", "sprite, sprit, spirte, sprtie", LEMON_LIME, DIET_CITRUS),
  rival("Fresca", "fresca", LEMON_LIME, DIET_CITRUS),
  rival("Fanta", "fanta, phanta, fanata, fanta orange, orange fanta", ["orange-crush-cans"], DIET_CITRUS),
  rival("Fanta Strawberry", "fanta strawberry, strawberry fanta", ["strawberry-crush-cans"]),
  rival("Mello Yello", "mello yello, mellow yellow, mello yellow", ["dew-cans", "dew-bib"]),
  rival("Barq’s", "barqs, barq, barqs root beer, barqs rootbeer", ROOT_BEER),
  rival("Powerade", "powerade, poweraid, power ade", ["gatorade"], ["gatorade"]),
  rival("BodyArmor", "bodyarmor, body armor", ["gatorade"], ["gatorade"]),
  rival("Vitaminwater", "vitamin water", ["hanom-water"]),
  rival("Dasani", "dasani, desani, dasini", ["hanom-water"]),
  rival("Smartwater", "smart water", ["hanom-water"]),
  rival("Minute Maid", "minute maid, minute made, minit maid, minute maid lemonade", ["lemonade-base"]),
  rival("Hi-C", "hic", PUNCHES),
  rival("Fuze", "fuze, fuze tea", TEAS),
  rival("Gold Peak", "gold peak", TEAS),

  many("Starry", "Starry, Sierra Mist, Mist Twst, Squirt", LEMON_LIME, { diet: DIET_CITRUS }),
  other("RC Cola", "rc cola, rc", PEPSI, { diet: DIET_COLA }),
  many("Sunkist", "Sunkist, Mirinda, Slice, Grape Crush, Pineapple Crush, Peach Crush, Grape Fanta", ["orange-crush-cans", "strawberry-crush-cans"], { diet: DIET_CITRUS }),
  other("grape soda", "grape", ["orange-crush-cans", "strawberry-crush-cans"], { weak: true }),
  other("pineapple soda", "pineapple", ["orange-crush-cans", "strawberry-crush-cans"], { weak: true }),
  other("peach soda", "peach", ["orange-crush-cans", "strawberry-crush-cans"], { weak: true }),
  many("Propel", "Propel, Liquid IV, Pedialyte, Electrolit, Prime Hydration", ["gatorade"], { diet: ["gatorade"] }),
  many("Aquafina", "Aquafina, LIFEWTR, Evian, Fiji, Fiji water, Arrowhead, Crystal Geyser", ["hanom-water"]),
  many("bottled teas", "Pure Leaf, Nestea, Snapple, Arizona, Arizona tea, Ito En, Oi Ocha", TEAS),
  many("other teas", "unsweet tea, unsweetened tea, unsweetened iced tea, green tea, jasmine tea, oolong tea, peach tea, peach iced tea", TEAS),
  many("milk tea", "milk tea, boba, bubble tea, hot tea"),
  other("Country Time", "country time", ["lemonade-base"]),
  many("other lemonades", "pink lemonade, strawberry lemonade, raspberry lemonade", ["lemonade-base"]),
  many("juices", "orange juice, Tropicana orange juice, OJ, Sunny D, apple juice, Tropicana apple juice, cranberry juice, cranberry, grape juice, juice boxes, Ocean Spray", PUNCHES),
  other("juice", "juice, fruit juice", PUNCHES, { weak: true, covers: ["drinks"] }),
  other("Kool-Aid", "kool aid", PUNCHES),
  many("fizzy water", "soda water, club soda, seltzer, seltzer water, sparkling water, carbonated water, mineral water, tonic water, tonic, fizzy water, fizz water, bubbly water"),
  many("mixers", "ginger ale, ginger beer, Canada Dry, Schweppes, Vernors, LaCroix, Bubly, Perrier, Topo Chico, San Pellegrino, Pellegrino, Waterloo, Liquid Death"),
  many("coconut water", "coconut water, Vita Coco"),
  many("cream soda", "cream soda, Big Red"),
  many("energy", "energy drinks, Monster, Monster Energy, Red Bull, Bang, Bang Energy, Rockstar, Celsius, Reign, Prime, Alani Nu, NOS, Ghost Energy"),
  many("coffee", "Starbucks, Frappuccino, Starbucks Frappuccino, Doubleshot, coffee, iced coffee, ice coffee, cold brew, espresso"),
  many("milk", "milk, chocolate milk, almond milk, Muscle Milk, protein shakes, creamer"),
  many("alcohol", "beer, Budweiser, Bud Light, Coors Light, Miller Lite, Corona, Heineken, San Miguel, wine, liquor, alcohol, vodka, White Claw, hard seltzer"),
  many("frozen", "ice cream, Slurpee, Icee, slushies, slush, popsicles, shave ice, ice candy"),
  other("dry ice", "dry ice"),
  many("gases", "beer gas, nitrogen, helium, propane, oxygen"),
  many("ice machine", "ice machine, ice maker", ["ice"]),
  many("other machines", "vending machine, coffee machine, coffee maker, espresso machine, slush machine, slushie machine"),
  many("supplies", "cups, paper cups, plastic cups, cups lids, lids, straws, napkins"),
  many("food", "chips, Doritos, Lays, Cheetos, Fritos, Frito Lay, Ruffles, snacks, food, Quaker, cereal, candy, cookies, gum"),
];

/** Words that never tell one drink from another. */
export const STOP = new Set(
  ("i im we us our my me you your u ya it its this that these those a an the of for with in on at to from by and or per is are be was do does did have has had got get gets getting can could would will should " +
    "need needs needed want wants wanted wanna like looking look find search sell sells selling carry carries stock stocks stocked supply supplies supplied offer offers order orders ordering ordered buy buying purchase " +
    "please pls plz thanks thank hi hello hey hafa adai good morning afternoon some any all more also still currently available availability now here there much many how what whats which who when where so just only really " +
    "restaurant store shop bar cafe kitchen party event school office business food truck guam regular original classic normal standard plain cold fresh brand product flavor size sizes kind kinds type types option options new best cheap cheapest " +
    "wholesale bulk retail packaging packed pack packs case cases box boxes crate bag bags bagged tray flat pallet pallets each single unit units quantity let know if not no yes ok okay about guys drink drinks beverage beverages them they one something stuff thing things run out low were weve ive id wed full anymore new").split(" "),
);
/** Real words close enough in spelling to a drink to be mistaken for one. */
export const NOT_A_SLIP = new Set("spice spicy crust crusts wafer wafers later paper papers pepper peppers squid sprint price prize pinch lunch bunch brush crash cocoa cream crema grade grape grapes orange origin crisp crisps chicken shrimp rice sauce salsa sugar salt sweet waiter daisy melon lemons mango guava cherry vanilla lime coconut berry apple banana kiwi watermelon passion blue red green yellow purple white black".split(" "));
