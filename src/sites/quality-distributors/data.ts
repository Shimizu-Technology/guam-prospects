export const BASE = "/quality-distributors";

export const CONTACT = {
  name: "Quality Distributors",
  phone: "(671) 649-9788",
  phoneHref: "tel:+16716499788",
  email: "qdsales@qualitydistributors.biz",
  emailHref: "mailto:qdsales@qualitydistributors.biz",
  street: "165-K Guerrero Street",
  area: "Harmon Industrial Park, Harmon, GU\u00a096913",
  mailing: "P.O. Box 8780, Tamuning, GU\u00a096931",
  map: "https://www.google.com/maps/search/?api=1&query=165-K+Guerrero+Street+Harmon+Guam+96913",
} as const;

export type HoldId = "frozen" | "chilled" | "dry" | "paper";

export interface Hold {
  id: HoldId;
  name: string;
  /** How it reads after "Ask about". */
  asked: string;
  /** Where the opening starts and how wide it is, in drawing units. */
  x: number;
  w: number;
  question: string;
}

export const HOLDS: readonly Hold[] = [
  {
    id: "frozen",
    name: "Frozen",
    asked: "frozen food",
    x: 150,
    w: 1230,
    question: "What frozen food is in this week?",
  },
  {
    id: "chilled",
    name: "Chilled",
    asked: "chilled food",
    x: 1416,
    w: 1010,
    question: "What chilled food is in this week?",
  },
  {
    id: "dry",
    name: "Dry",
    asked: "dry goods",
    x: 2462,
    w: 1090,
    question: "What dry goods are in this week?",
  },
  {
    id: "paper",
    name: "Paper",
    asked: "paper products",
    x: 3588,
    w: 690,
    question: "Do you sell paper products? If so, what’s in this week?",
  },
];

/** Paper products are something to ask about, not something we list. */
export const PAPER_LINE = "Paper products aren’t listed in these orders. Ask us what we carry.";
/** Every food listed is from here, and says so wherever it can be picked or asked about. Paper products aren't. */
/** Beside the question, for the buyer to read. It isn't part of what they send. */
export const SOURCE_NOTE = "From Quality Distributors’ military orders, 2007 to 2014.";

export const holdOf = (id: HoldId): Hold => HOLDS.find((hold) => hold.id === id) ?? HOLDS[0]!;
export const isHold = (id: string | null): id is HoldId => HOLDS.some((hold) => hold.id === id);

export interface Food {
  id: string;
  name: string;
  hold: HoldId;
  /** Other names for exactly this, and the kinds of food it is. Separated by commas. Checked against the order lines. */
  aka: string;
  /**
   * Words the order lines add, so "frozen salmon" is still a match. One order line to a part, split by semicolons:
   * raw wings and breaded wings were ordered, raw breaded wings weren't.
   */
  says?: string;
  group?: string;
  /** Found by searching, but left off the lists. */
  quiet?: boolean;
}

/** A food with a drawing, and its place in the ship. */
export interface Good extends Food {
  /** The art's own size. */
  w: number;
  h: number;
  /** Where it stands in its hold, from the hold's top left corner, and its scale. */
  x: number;
  y: number;
  s: number;
  /** On the floor and on shelves the name is set on a pale ground; under hung meat, on the dark. */
  on?: "dark";
}

/** Foods from past military orders, plus paper products as a kind of goods. */
export const GOODS: readonly Good[] = [
  { id: "beef-rib", name: "Beef rib", hold: "frozen", group: "Beef", aka: "rib", w: 160, h: 250, x: 34, y: 34, s: 0.8, on: "dark" },
  { id: "beef-loin", name: "Beef loin", hold: "frozen", group: "Beef", aka: "loin", w: 130, h: 250, x: 217, y: 34, s: 0.78, on: "dark" },
  { id: "beef-ribeye", name: "Beef ribeye", hold: "frozen", group: "Beef", aka: "ribeye, ribeye roll, beef ribeye roll, ribeye steak, beef ribeye steak, steak, beef steak", says: "boneless frozen", w: 170, h: 160, x: 322, y: 39, s: 0.92, on: "dark" },
  { id: "beef-top-round", name: "Beef top round", hold: "frozen", group: "Beef", aka: "top round, round, beef round", says: "boneless cap off cooked frozen", w: 170, h: 270, x: 488, y: 30, s: 0.73, on: "dark" },
  { id: "bacon", name: "Sliced bacon", hold: "frozen", group: "Pork", aka: "bacon", says: "frozen", w: 230, h: 120, x: 26, y: 286, s: 1 },
  { id: "shrimp", name: "Shrimp", hold: "frozen", group: "Seafood", aka: "prawn, uhang, hipon, sugpo, shellfish", says: "whole raw peeled deveined frozen", w: 220, h: 160, x: 318, y: 271.6, s: 0.84 },
  { id: "chicken", name: "Chicken", hold: "frozen", group: "Chicken and turkey", aka: "", w: 216, h: 122, x: 710, y: 48.5, s: 0.84 },
  { id: "waffles", name: "Waffles", hold: "frozen", group: "Bakery", aka: "", w: 172, h: 140, x: 904, y: 46, s: 0.75 },
  { id: "pastries", name: "Pastries", hold: "frozen", group: "Bakery", aka: "", w: 230, h: 110, x: 1036, y: 63, s: 0.8 },
  { id: "lobster", name: "Lobster tails", hold: "frozen", group: "Seafood", aka: "lobster, mahongang, shellfish", says: "raw frozen", w: 230, h: 200, x: 648, y: 242, s: 0.82 },
  { id: "crab-legs", name: "Crab legs", hold: "frozen", group: "Seafood", aka: "crab, crab claw, crab leg and claw, panglao, shellfish", w: 226, h: 176, x: 850, y: 259.9, s: 0.83 },
  { id: "cod", name: "Cod fillets", hold: "frozen", group: "Seafood", aka: "cod, cod fish, codfish, fish", says: "raw frozen", w: 230, h: 120, x: 1040, y: 307.6, s: 0.82 },

  { id: "milk", name: "Milk", hold: "chilled", aka: "dairy, skim milk, low fat milk, lowfat milk, nonfat milk, non fat milk, fat free milk, reduced fat milk, leche, gatas", says: "skim nonfat chilled; low fat lowfat chilled", w: 252, h: 276, x: 22, y: 141, s: 0.96 },
  { id: "butter", name: "Butter", hold: "chilled", aka: "dairy, mantekiya", w: 240, h: 150, x: 330, y: 34, s: 0.76 },
  { id: "cheese", name: "Cheese", hold: "chilled", aka: "dairy, cheddar, cheddar cheese, reduced fat cheddar, kesu, keso", w: 240, h: 210, x: 292, y: 229.6, s: 0.84 },
  {
    id: "produce", name: "Produce", hold: "chilled", aka: "fresh produce",
    w: 300, h: 230, x: 520, y: 208.2, s: 0.86,
  },
  { id: "eggs", name: "Eggs", hold: "chilled", aka: "fresh egg, shell egg, chada, chada fresko, itlog", w: 260, h: 150, x: 778, y: 277, s: 0.86 },

  { id: "pasta", name: "Pasta", hold: "dry", aka: "", w: 288, h: 262, x: 28, y: 175.4, s: 0.88 },
  { id: "cereal", name: "Cereal", hold: "dry", aka: "breakfast cereal, variety pack cereal", w: 228, h: 262, x: 296, y: 180.7, s: 0.86 },
  { id: "canned", name: "Canned goods", hold: "dry", aka: "canned food, can good, tinned food", w: 200, h: 254, x: 496, y: 182.5, s: 0.88 },
  { id: "energy-drinks", name: "Energy drinks", hold: "dry", aka: "drink, beverage", w: 258, h: 212, x: 706, y: 232.2, s: 0.82 },
  { id: "candy", name: "Candy", hold: "dry", aka: "candy bar, sweets, kande, snack", w: 240, h: 254, x: 920, y: 238.4, s: 0.66 },

  { id: "paper-products", name: "Paper products", hold: "paper", aka: "paper, paper good, paper supplies", w: 560, h: 380, x: 120, y: 31.7, s: 0.985 },
];

const list = (hold: HoldId, group: string | undefined, rows: [name: string, aka?: string, says?: string][]): Food[] =>
  rows.map(([name, aka = "", says]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, hold, group, aka, says }));

/** The rest of the military orders we can read for certain. No drawings, same Ask. */
export const MORE: readonly Food[] = [
  ...list("frozen", "Beef", [
    ["Ground beef", "minced beef, beef mince, hamburger meat", "bulk frozen"],
    ["Beef patties", "ground beef patty, hamburger patty, burger patty, patty"],
    ["Striploin steaks", "striploin, beef striploin, beef striploin steak, strip steak, new york steak, new york strip, new york strip steak, ny strip, steak, beef steak", "boneless frozen"],
    ["T-bone steaks", "t bone, beef t bone, beef t bone steak, steak, beef steak"],
    ["Beef tenderloin", "tenderloin, beef tenderloin steak, tenderloin steak", "full frozen"],
    ["Beef short ribs", "short rib, rib", "bone in frozen"],
    ["Beef brisket", "brisket"],
    ["Beef chuck", "chuck, shoulder clod, beef shoulder clod, beef chuck shoulder clod", "cooked frozen"],
    ["Beef pot roast", "pot roast, roast", "frozen"],
    ["Stewing beef", "stew beef, beef for stewing, stew meat, beef stew meat, stewing meat", "frozen"],
    ["Beef fajita strips", "fajita strip, beef fajita, fajita meat, beef strip", "raw"],
    ["Corned beef", "", "cooked frozen"],
    ["Swiss steak", "beef swiss steak, braising steak, steak, beef steak", "frozen"],
    ["Beef knuckle", "knuckle, beef round knuckle", "peeled frozen"],
  ]),
  ...list("frozen", "Chicken and turkey", [
    ["Chicken breasts", "chicken, chicken breast fillet, breast", "raw frozen"],
    ["Chicken thighs", "chicken, thigh", "boneless frozen"],
    ["Chicken wings", "chicken, wing", "unbreaded cooked frozen; unbreaded raw frozen; breaded"],
    ["Chicken tenderloins", "chicken, chicken tender, tenderloin", "breaded"],
    ["Chicken nuggets", "chicken, nugget", "breaded frozen"],
    ["Eight-cut chicken", "chicken, cut up chicken", "frozen"],
    ["Chicken quarters", "chicken, quartered chicken, quarter, leg quarter, chicken leg quarter", "frozen"],
    ["Turkey breast", "turkey, breast", "boneless cooked sliced frozen"],
    ["Turkey roast", "turkey, roast", "boneless"],
    ["Whole turkey", "turkey, pabu", "frozen"],
  ]),
  ...list("frozen", "Pork", [
    ["Pork loin", "loin"],
    ["Pork chops", "pork loin chop, chop"],
    ["Pork spareribs", "sparerib, pork rib, rib", "frozen"],
    ["Diced pork", "", "frozen"],
    ["Pork sausage", "sausage"],
  ]),
  ...list("frozen", "Seafood", [
    ["Breaded shrimp", "shrimp, prawn, uhang, hipon, sugpo, shellfish", "whole frozen"],
    ["Salmon fillets", "salmon, fish", "raw frozen"],
    ["Halibut steaks", "halibut, fish", "raw frozen"],
    ["Catfish fillets", "catfish, fish", "raw frozen"],
    ["Pollock fillets", "pollock, fish", "raw frozen; raw stuffed frozen"],
    ["Haddock", "fish"],
    ["Trout fillets", "trout, fish"],
    ["Breaded fish portions", "breaded fish, fish portion, fish", "frozen"],
  ]),
  ...list("frozen", "Bakery", [["Muffins", "", "variety frozen"], ["Dinner rolls", "roll, bread roll", "unbaked frozen"], ["French toast", "", "whole grain cinnamon frozen"], ["Pizza crusts"], ["Tortillas"]]),
  ...list("frozen", "Meals and sides", [
    ["Lasagna", "lasagna with meat, meat lasagna", "frozen"],
    ["Enchiladas"],
    ["Egg rolls"],
    ["Burritos"],
    ["Sandwiches", "sandwich, peanut butter jelly sandwich, pb j, pbj, peanut butter and jelly", "frozen"],
    ["Meatloaf"],
    ["French fries", "fries, straight cut fries", "frozen"],
    ["Green beans", "bean", "frozen"],
    ["Okra", "", "frozen"],
    ["Orange juice", "oj, juice", "frozen"],
    ["Liquid eggs", "egg, liquid whole egg", "frozen"],
  ]),
  ...list("chilled", undefined, [
    ["Chocolate milk", "milk, dairy, choc milk", "skim nonfat chilled; low fat lowfat chilled"],
    ["Cream cheese", "cheese, dairy", "chilled"],
    ["Yogurt", "yoghurt, dairy", "low fat lowfat assorted chilled"],
    ["Ham", "", "boneless cooked chilled; boneless cooked frozen"],
    ["Potatoes", "batatas, patatas"],
  ]),
  ...list("dry", undefined, [
    ["Rice", "pugas, bigas"],
    ["Flour", "wheat flour, harina, arina"],
    ["Sugar", "asukat, asukal"],
    ["Coffee", "kafe, kape"],
    ["Creamer", "coffee creamer"],
    ["Dry milk", "milk, dairy, dried milk, powdered milk, milk powder, instant milk", "instant nonfat"],
    ["Peanut butter", "mantekiyan kakaguates"],
    ["Light tuna", "tuna, tuna fish, fish"],
    ["Canned pineapple", "pineapple", "crushed"],
    ["Canned kidney beans", "kidney bean, bean", "dark"],
    ["Canned chili", "chili, chili con carne", ""],
    ["Raisins", "snack"],
    ["Potato chips", "chip, potato crisp, inafliton batatas, snack", "variety"],
    ["Cookies", "snack"],
    ["Granola bars", "snack"],
    ["Ketchup", "catsup, ketsup, tomato ketchup"],
    ["Mustard", "yellow mustard"],
    ["Ranch dressing", "ranch, dressing, salad dressing, ranch salad dressing", "light"],
    ["Thousand Island dressing", "thousand island, dressing, salad dressing"],
    ["Sweet and sour sauce", "sweet sour sauce, sauce"],
    ["Imitation maple syrup", "syrup, imitation syrup"],
    ["Salad oil", "oil"],
    ["Shortening"],
    ["Sports drinks", "drink, beverage, fruit punch sports drink, lemon lime sports drink"],
    ["Carbonated drinks", "drink, beverage, carbonated beverage, soda, soft drink, soda pop"],
    ["Spring water", "water, hanom, tubig, beverage"],
  ]),
  // One leftover order, eight months after the regular run ended.
  { id: "canned-applesauce", name: "Canned applesauce", hold: "dry", aka: "applesauce", quiet: true },
];

export const FOODS: readonly Food[] = [...GOODS, ...MORE];

/**
 * The order lines that end "P/C", by what they're called there. One military glossary reads that as partially cooked and
 * another as precooked, so nothing here says these are cooked, or that they aren't. "CKD" and "F/C" are cooked.
 */
export const MARKED_PC: Readonly<Record<string, string>> = {
  "beef-pot-roast": "beef pot roast",
  "chicken-wings": "breaded chicken wings",
  "chicken-nuggets": "chicken nuggets",
  "chicken-quarters": "chicken quarters",
  "breaded-shrimp": "breaded shrimp",
  "breaded-fish-portions": "breaded fish portions",
};

export const goodOf = (id: string | null): Good | undefined => GOODS.find((good) => good.id === id);
export const isGood = (food: Food): food is Good => "x" in food;
export const inHold = (id: HoldId): Food[] => FOODS.filter((food) => food.hold === id && !food.quiet);
/** A name in the middle of a sentence. */
export const said = (name: string) => (/^(French|Swiss|T-bone|Thousand)/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
/** "Crab legs" are; "butter" is. */
export const many = (name: string) => name.endsWith("s");
