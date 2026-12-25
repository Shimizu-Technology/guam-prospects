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
    question: "What’s in the freezer this week? We’re looking for beef, chicken, pork or seafood.",
  },
  {
    id: "chilled",
    name: "Chilled",
    asked: "chilled food",
    x: 1416,
    w: 1010,
    question: "What’s in the chiller this week? We’re looking for eggs, dairy or fresh produce.",
  },
  {
    id: "dry",
    name: "Dry",
    asked: "dry goods",
    x: 2462,
    w: 1090,
    question: "What’s in dry storage this week? We’re looking for rice, canned goods or drinks.",
  },
  {
    id: "paper",
    name: "Paper",
    asked: "paper products",
    x: 3588,
    w: 690,
    question: "Which paper products are in this week, and what sizes do the cases come in?",
  },
];

/** The paper hold has its own words: we have the kind of goods, and no orders to list. */
export const PAPER_LINE = "We carry paper products. Ask what’s in this week.";
/** Every food listed is from here, and says so wherever it can be picked or asked about. */
export const SOURCE = "Our military orders, 2007 to 2014";
export const SOURCE_LINE = "From our military orders, 2007 to 2014.";

export const holdOf = (id: HoldId): Hold => HOLDS.find((hold) => hold.id === id) ?? HOLDS[0]!;
export const isHold = (id: string | null): id is HoldId => HOLDS.some((hold) => hold.id === id);

export interface Food {
  id: string;
  name: string;
  hold: HoldId;
  /** Other names people type for the same thing. */
  aka: string;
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
  { id: "beef-rib", name: "Beef rib", hold: "frozen", group: "Beef", aka: "prime rib roast standing rib bone in ribs meat", w: 160, h: 250, x: 34, y: 34, s: 0.8, on: "dark" },
  { id: "beef-loin", name: "Beef loin", hold: "frozen", group: "Beef", aka: "short loin sirloin meat", w: 130, h: 250, x: 204, y: 34, s: 0.82, on: "dark" },
  { id: "beef-ribeye", name: "Beef ribeye", hold: "frozen", group: "Beef", aka: "rib eye rib-eye ribeye roll steak steaks prime rib boneless meat", w: 170, h: 160, x: 338, y: 42, s: 0.98, on: "dark" },
  { id: "beef-top-round", name: "Beef top round", hold: "frozen", group: "Beef", aka: "inside round topside roast beef meat", w: 170, h: 270, x: 514, y: 30, s: 0.77, on: "dark" },
  { id: "bacon", name: "Sliced bacon", hold: "frozen", group: "Pork", aka: "breakfast meat rashers streaky", w: 230, h: 120, x: 36, y: 286, s: 1 },
  { id: "shrimp", name: "Shrimp", hold: "frozen", group: "Seafood", aka: "prawns prawn peeled deveined shellfish seafood uhang", w: 220, h: 160, x: 292, y: 262, s: 0.9 },
  { id: "chicken", name: "Chicken", hold: "frozen", group: "Chicken and turkey", aka: "poultry", w: 216, h: 122, x: 710, y: 51, s: 0.84 },
  { id: "waffles", name: "Waffles", hold: "frozen", group: "Bakery", aka: "frozen waffle bakery breakfast", w: 172, h: 140, x: 904, y: 46, s: 0.75 },
  { id: "pastries", name: "Pastries", hold: "frozen", group: "Bakery", aka: "frozen pastry bakery breakfast baked goods", w: 230, h: 110, x: 1032, y: 63, s: 0.8 },
  { id: "lobster", name: "Lobster", hold: "frozen", group: "Seafood", aka: "lobster tails tail shellfish seafood", w: 230, h: 238, x: 664, y: 216, s: 0.8 },
  { id: "crab-legs", name: "Crab legs", hold: "frozen", group: "Seafood", aka: "crab leg claws shellfish seafood", w: 226, h: 176, x: 846, y: 256, s: 0.86 },
  { id: "cod", name: "Cod fillets", hold: "frozen", group: "Seafood", aka: "cod fish filet filets fillet seafood", w: 230, h: 120, x: 1034, y: 305, s: 0.84 },

  { id: "milk", name: "Milk", hold: "chilled", aka: "dairy skim nonfat low fat reduced fat", w: 252, h: 276, x: 22, y: 141, s: 0.96 },
  { id: "butter", name: "Butter", hold: "chilled", aka: "dairy", w: 240, h: 150, x: 330, y: 34, s: 0.76 },
  { id: "cheese", name: "Cheese", hold: "chilled", aka: "dairy sliced cheese cheddar", w: 240, h: 210, x: 292, y: 229, s: 0.84 },
  {
    id: "produce", name: "Fresh produce", hold: "chilled", aka: "vegetables vegetable veg veggies fruit fruits greens salad",
    w: 300, h: 230, x: 520, y: 208, s: 0.86,
  },
  { id: "eggs", name: "Eggs", hold: "chilled", aka: "egg fresh eggs shell eggs dairy breakfast", w: 260, h: 150, x: 778, y: 276, s: 0.86 },

  { id: "pasta", name: "Pasta", hold: "dry", aka: "spaghetti macaroni", w: 288, h: 262, x: 28, y: 175, s: 0.88 },
  { id: "cereal", name: "Cereal", hold: "dry", aka: "breakfast cereals variety pack", w: 228, h: 262, x: 296, y: 181, s: 0.86 },
  { id: "canned", name: "Canned goods", hold: "dry", aka: "cans tins tinned can canned food", w: 200, h: 254, x: 506, y: 182, s: 0.88 },
  { id: "energy-drinks", name: "Energy drinks", hold: "dry", aka: "energy drink beverages drinks", w: 258, h: 212, x: 698, y: 232, s: 0.82 },
  { id: "candy", name: "Candy", hold: "dry", aka: "hard candy candy bars sweets snacks", w: 240, h: 254, x: 916, y: 238, s: 0.66 },

  { id: "paper-products", name: "Paper products", hold: "paper", aka: "paper", w: 560, h: 380, x: 66, y: 32, s: 0.985 },
];

const list = (hold: HoldId, group: string | undefined, rows: [string, string?][]): Food[] =>
  rows.map(([name, aka = ""]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, hold, group, aka }));

/** The rest of the military orders we can read for certain. No drawings, same Ask. */
export const MORE: readonly Food[] = [
  ...list("frozen", "Beef", [
    ["Ground beef", "minced beef mince hamburger meat"],
    ["Beef patties", "ground beef burger burgers hamburger hamburgers patty"],
    ["Striploin steaks", "beef strip loin steak new york ny strip"],
    ["T-bone steaks", "beef tbone t bone steak"],
    ["Beef tenderloin", "filet mignon fillet steak"],
    ["Beef short ribs", "shortribs kalbi galbi"],
    ["Beef brisket"],
    ["Beef chuck", "shoulder clod"],
    ["Beef pot roast"],
    ["Stewing beef", "beef stew meat"],
    ["Beef fajita strips", "beef fajitas"],
    ["Corned beef"],
    ["Swiss steak", "beef braising steak"],
    ["Beef knuckle"],
  ]),
  ...list("frozen", "Chicken and turkey", [
    ["Chicken breasts", "poultry breast boneless"],
    ["Chicken thighs", "poultry thigh boneless"],
    ["Chicken wings", "poultry wing"],
    ["Chicken tenderloins", "poultry chicken tenders strips breaded"],
    ["Chicken nuggets", "poultry nugget breaded"],
    ["Eight-cut chicken", "poultry 8-cut 8 cut 8 piece whole chicken"],
    ["Chicken quarters", "poultry quarter"],
    ["Turkey breast", "poultry sliced"],
    ["Turkey roast", "poultry"],
    ["Whole turkey", "poultry turkeys"],
  ]),
  ...list("frozen", "Pork", [["Pork loin"], ["Pork chops", "chop loin"], ["Pork spareribs", "spare ribs pork ribs"], ["Diced pork"], ["Pork sausage", "sausages breakfast"]]),
  ...list("frozen", "Seafood", [
    ["Breaded shrimp", "prawns seafood"],
    ["Salmon fillets", "fish filet seafood"],
    ["Halibut steaks", "fish seafood"],
    ["Catfish fillets", "fish filet seafood"],
    ["Pollock fillets", "fish filet seafood"],
    ["Haddock", "fish seafood"],
    ["Trout fillets", "fish filet seafood"],
    ["Breaded fish portions", "seafood"],
  ]),
  ...list("frozen", "Bakery", [["Muffins", "muffin bakery breakfast"], ["Dinner rolls", "bread rolls bakery buns"], ["French toast", "breakfast"], ["Pizza crusts", "pizza crust dough"], ["Tortillas", "tortilla"]]),
  ...list("frozen", "Meals and sides", [["Lasagna", "lasagne entree"], ["Enchiladas", "enchilada entree"], ["Egg rolls", "egg roll"], ["Burritos", "frozen burrito breakfast"], ["Meatloaf", "meat loaf"], ["French fries", "fries fry potatoes ff"], ["Green beans", "vegetables"], ["Okra", "vegetables"], ["Orange juice", "oj juice"], ["Liquid eggs", "whole egg"]]),
  ...list("chilled", undefined, [["Chocolate milk", "dairy"], ["Cream cheese", "dairy"], ["Yogurt", "yoghurt dairy low fat"], ["Ham", "boneless cooked"], ["Potatoes", "potato"]]),
  ...list("dry", undefined, [
    ["Rice"],
    ["Flour", "wheat flour"],
    ["Sugar"],
    ["Coffee"],
    ["Creamer", "coffee creamer"],
    ["Dry milk", "powdered milk instant nonfat"],
    ["Peanut butter"],
    ["Tuna", "light tuna canned fish"],
    ["Canned pineapple", "crushed pineapple"],
    ["Canned kidney beans", "beans"],
    ["Canned chili", "chili con carne"],
    ["Raisins"],
    ["Potato chips", "crisps snacks"],
    ["Cookies", "cookie snacks"],
    ["Granola bars", "granola bar snacks"],
    ["Ketchup", "catsup"],
    ["Mustard", "yellow mustard"],
    ["Ranch dressing", "salad dressing"],
    ["Thousand Island dressing", "1000 island salad dressing"],
    ["Sweet and sour sauce"],
    ["Syrup", "maple"],
    ["Salad oil", "cooking oil"],
    ["Shortening"],
    ["Sports drinks", "sports drink beverages"],
    ["Carbonated drinks", "soda pop soft drinks cola beverages"],
    ["Spring water", "bottled water beverages"],
  ]),
  // One leftover order, eight months after the regular run ended.
  { id: "canned-applesauce", name: "Canned applesauce", hold: "dry", aka: "", quiet: true },
];

export const FOODS: readonly Food[] = [...GOODS, ...MORE];

export const goodOf = (id: string | null): Good | undefined => GOODS.find((good) => good.id === id);
export const isGood = (food: Food): food is Good => "x" in food;
export const inHold = (id: HoldId): Food[] => FOODS.filter((food) => food.hold === id && !food.quiet);
/** A name in the middle of a sentence. */
export const said = (name: string) => (/^(French|Swiss|T-bone|Thousand)/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
/** "Crab legs" are; "butter" is. */
export const many = (name: string) => name.endsWith("s");
