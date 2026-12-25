import { fold, searchItems } from "../../kit/search";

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
  /** Things a buyer might ask for that would be kept here. We have no order for these. */
  nearby: string;
}

export const HOLDS: readonly Hold[] = [
  {
    id: "frozen",
    name: "Frozen",
    asked: "frozen food",
    x: 150,
    w: 1230,
    question: "What’s in the freezer this week? We’re looking for beef, chicken, pork or seafood.",
    nearby:
      "freezer duck lamb veal goat mutton hot dog hot dogs hotdogs corn dogs bologna salami pepperoni chorizo oxtail tripe liver mahi ahi tilapia tuna steaks sashimi squid calamari octopus scallops mussels clams oysters snapper parrotfish fish sticks hash browns tater tots pizza ice cream gelato sorbet ice pies cakes bread lumpia gyoza dumplings siomai siopao edamame",
  },
  {
    id: "chilled",
    name: "Chilled",
    asked: "chilled food",
    x: 1416,
    w: 1010,
    question: "What’s in the chiller this week? We’re looking for eggs, dairy or fresh produce.",
    nearby: "chiller refrigerated cooler cold cream sour cream half and half whipping cream whipped cream margarine tofu kimchi deli hummus flowers cottage cheese",
  },
  {
    id: "dry",
    name: "Dry",
    asked: "dry goods",
    x: 2462,
    w: 1090,
    question: "What’s in dry storage this week? We’re looking for rice, canned goods or drinks.",
    nearby:
      "pantry grocery groceries staples salt vinegar soy sauce mayo mayonnaise hot sauce spices pepper seasoning lentils oats soup stock broth tea crackers nuts chocolate jam jelly honey ramen noodles baking powder yeast spam beer wine liquor",
  },
  {
    id: "paper",
    name: "Paper",
    asked: "paper products",
    x: 3588,
    w: 690,
    question: "Which paper products are in this week, and what sizes do the cases come in?",
    nearby:
      "toilet paper tp tissue toilet rolls bath tissue napkins napkin serviettes paper towels hand towels kitchen roll paper cups paper plates plastic foam disposable disposables packaging cups lids plates bowls straws forks spoons knives cutlery containers clamshells takeout boxes foil film cling wrap gloves aprons hairnets trash bags garbage liners soap bleach detergent sanitizer sponges chopsticks",
  },
];

/** The paper hold has its own words: we have the kind of goods, and no orders to list. */
export const PAPER_LINE = "We carry paper products. Ask what’s in this week.";
export const SOURCE_LINE = "From our military orders, 2007 to 2014.";

export const holdOf = (id: HoldId): Hold => HOLDS.find((hold) => hold.id === id) ?? HOLDS[0]!;
export const isHold = (id: string | null): id is HoldId => HOLDS.some((hold) => hold.id === id);

export interface Food {
  id: string;
  name: string;
  hold: HoldId;
  /** Other names people type for the same thing. */
  aka: string;
  /** Things we have no order for, but this is the closest to them. */
  near?: string;
  group?: string;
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
  { id: "beef-rib", name: "Beef rib", hold: "frozen", group: "Beef", aka: "prime rib roast standing rib bone in ribs meat", near: "tomahawk wagyu", w: 160, h: 250, x: 34, y: 34, s: 0.8, on: "dark" },
  { id: "beef-loin", name: "Beef loin", hold: "frozen", group: "Beef", aka: "short loin sirloin meat", near: "porterhouse picanha", w: 130, h: 250, x: 204, y: 34, s: 0.82, on: "dark" },
  { id: "beef-ribeye", name: "Beef ribeye", hold: "frozen", group: "Beef", aka: "rib eye rib-eye ribeye roll steak steaks prime rib boneless meat", near: "wagyu angus", w: 170, h: 160, x: 338, y: 42, s: 0.98, on: "dark" },
  { id: "beef-top-round", name: "Beef top round", hold: "frozen", group: "Beef", aka: "inside round topside roast beef meat", near: "london broil", w: 170, h: 270, x: 514, y: 30, s: 0.77, on: "dark" },
  { id: "bacon", name: "Sliced bacon", hold: "frozen", group: "Pork", aka: "breakfast meat rashers streaky", w: 230, h: 120, x: 36, y: 286, s: 1 },
  { id: "shrimp", name: "Shrimp", hold: "frozen", group: "Seafood", aka: "prawns prawn peeled deveined shellfish seafood uhang", w: 220, h: 160, x: 292, y: 262, s: 0.9 },
  { id: "pastries", name: "Pastries", hold: "frozen", group: "Bakery", aka: "frozen pastry bakery breakfast baked goods", near: "croissant croissants danish donuts doughnuts", w: 230, h: 110, x: 706, y: 62, s: 0.82 },
  { id: "waffles", name: "Waffles", hold: "frozen", group: "Bakery", aka: "frozen waffle bakery breakfast", near: "pancakes hotcakes", w: 172, h: 140, x: 904, y: 46, s: 0.75 },
  { id: "burritos", name: "Burritos", hold: "frozen", group: "Meals and sides", aka: "frozen burrito breakfast", near: "wraps tacos quesadillas", w: 216, h: 122, x: 1042, y: 56, s: 0.78 },
  { id: "lobster", name: "Lobster", hold: "frozen", group: "Seafood", aka: "lobster tails tail shellfish seafood", w: 230, h: 238, x: 664, y: 216, s: 0.8 },
  { id: "crab-legs", name: "Crab legs", hold: "frozen", group: "Seafood", aka: "crab leg claws shellfish seafood", near: "king crab snow crab imitation crab", w: 226, h: 176, x: 846, y: 256, s: 0.86 },
  { id: "cod", name: "Cod fillets", hold: "frozen", group: "Seafood", aka: "cod fish filet filets fillet seafood", near: "white fish whitefish", w: 230, h: 120, x: 1034, y: 305, s: 0.84 },

  { id: "milk", name: "Milk", hold: "chilled", aka: "dairy skim nonfat low fat reduced fat", near: "soy milk oat milk almond milk", w: 252, h: 276, x: 22, y: 141, s: 0.96 },
  { id: "butter", name: "Butter", hold: "chilled", aka: "dairy", w: 240, h: 150, x: 330, y: 34, s: 0.76 },
  { id: "cheese", name: "Cheese", hold: "chilled", aka: "dairy sliced cheese cheddar", near: "american cheese swiss cheese mozzarella parmesan", w: 240, h: 210, x: 292, y: 229, s: 0.84 },
  {
    id: "produce", name: "Fresh produce", hold: "chilled", aka: "vegetables vegetable veg veggies fruit fruits greens salad",
    near: "lettuce cabbage tomatoes carrots onions broccoli cauliflower spinach kale cucumber celery corn peppers bell peppers garlic ginger herbs cilantro mushrooms squash eggplant beets apples bananas oranges lemons limes grapes avocado mango papaya berries strawberries watermelon watermelons melon",
    w: 300, h: 230, x: 520, y: 208, s: 0.86,
  },
  { id: "eggs", name: "Eggs", hold: "chilled", aka: "egg fresh eggs shell eggs dairy breakfast", w: 260, h: 150, x: 778, y: 276, s: 0.86 },

  { id: "pasta", name: "Pasta", hold: "dry", aka: "spaghetti macaroni", near: "penne noodles linguine fettuccine", w: 288, h: 262, x: 28, y: 175, s: 0.88 },
  { id: "cereal", name: "Cereal", hold: "dry", aka: "breakfast cereals variety pack", near: "corn flakes oatmeal", w: 228, h: 262, x: 296, y: 181, s: 0.86 },
  { id: "canned", name: "Canned goods", hold: "dry", aka: "cans tins tinned can canned food", near: "canned tomatoes canned corn canned fruit canned vegetables", w: 200, h: 254, x: 506, y: 182, s: 0.88 },
  { id: "energy-drinks", name: "Energy drinks", hold: "dry", aka: "energy drink beverages drinks", near: "red bull monster", w: 258, h: 212, x: 698, y: 232, s: 0.82 },
  { id: "candy", name: "Candy", hold: "dry", aka: "hard candy candy bars sweets snacks", near: "lollipops gum", w: 240, h: 254, x: 916, y: 238, s: 0.66 },

  { id: "paper-products", name: "Paper products", hold: "paper", aka: "paper", w: 560, h: 380, x: 66, y: 32, s: 0.985 },
];

const list = (hold: HoldId, group: string | undefined, rows: [string, string?, string?][]): Food[] =>
  rows.map(([name, aka = "", near]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name, hold, group, aka, near }));

/** The rest of the military orders we can read for certain. No drawings, same Ask. */
export const MORE: readonly Food[] = [
  ...list("frozen", "Beef", [
    ["Ground beef", "minced beef mince hamburger meat"],
    ["Beef patties", "ground beef burger burgers hamburger hamburgers patty"],
    ["Striploin steaks", "beef strip loin steak new york ny strip", "wagyu"],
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
    ["Chicken thighs", "poultry thigh boneless", "drumsticks legs"],
    ["Chicken wings", "poultry wing"],
    ["Chicken tenderloins", "poultry chicken tenders strips breaded"],
    ["Chicken nuggets", "poultry nugget breaded"],
    ["Eight-cut chicken", "poultry 8-cut 8 cut 8 piece whole chicken"],
    ["Chicken quarters", "poultry quarter"],
    ["Turkey breast", "poultry sliced"],
    ["Turkey roast", "poultry"],
    ["Whole turkey", "poultry turkeys"],
  ]),
  ...list("frozen", "Pork", [["Pork loin"], ["Pork chops", "chop loin"], ["Pork spareribs", "spare ribs pork ribs", "baby back ribs"], ["Diced pork", "", "pork belly"], ["Pork sausage", "sausages breakfast", "bratwurst longanisa"]]),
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
  ...list("frozen", "Meals and sides", [["Lasagna", "lasagne entree"], ["Enchiladas", "enchilada entree"], ["Egg rolls", "egg roll", "spring rolls lumpia"], ["Meatloaf", "meat loaf"], ["French fries", "fries potatoes chips"], ["Green beans", "vegetables"], ["Okra", "vegetables"], ["Orange juice", "oj juice", "apple juice grape juice"], ["Liquid eggs", "whole egg"]]),
  ...list("chilled", undefined, [["Chocolate milk", "dairy"], ["Cream cheese", "dairy"], ["Yogurt", "yoghurt dairy low fat"], ["Ham", "boneless cooked", "prosciutto"], ["Potatoes", "potato"]]),
  ...list("dry", undefined, [
    ["Rice", "", "calrose jasmine basmati sushi rice brown rice"],
    ["Flour", "wheat flour"],
    ["Sugar"],
    ["Coffee", "", "espresso"],
    ["Creamer", "coffee creamer"],
    ["Dry milk", "powdered milk instant nonfat"],
    ["Peanut butter"],
    ["Tuna", "light tuna canned fish"],
    ["Canned pineapple", "crushed pineapple"],
    ["Canned kidney beans", "dark red beans"],
    ["Canned chili", "chili con carne"],
    ["Canned applesauce", "apple sauce"],
    ["Raisins"],
    ["Potato chips", "crisps snacks"],
    ["Cookies", "cookie snacks"],
    ["Granola bars", "granola bar snacks"],
    ["Ketchup", "catsup", "tomato sauce"],
    ["Mustard", "yellow mustard"],
    ["Ranch dressing", "salad dressing"],
    ["Thousand Island dressing", "1000 island salad dressing"],
    ["Sweet and sour sauce"],
    ["Syrup", "maple flavored pancake"],
    ["Salad oil", "cooking oil", "olive oil canola oil fryer oil vegetable oil"],
    ["Shortening"],
    ["Sports drinks", "sports drink fruit punch lemon lime beverages", "gatorade powerade"],
    ["Carbonated drinks", "soda pop soft drinks cola beverages", "coke pepsi sprite"],
    ["Spring water", "bottled water beverages"],
  ]),
];

const FOODS: readonly Food[] = [...GOODS, ...MORE];

export const goodOf = (id: string | null): Good | undefined => GOODS.find((good) => good.id === id);
export const isGood = (food: Food): food is Good => "x" in food;
export const inHold = (id: HoldId): Food[] => FOODS.filter((food) => food.hold === id);
/** A name in the middle of a sentence. */
export const said = (name: string) => (/^(French|Swiss|T-bone|Thousand)/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
/** "Crab legs" are; "butter" is. */
export const many = (name: string) => name.endsWith("s");

type Lead = { text: string; food?: Food; near?: Food | Hold };
const LEADS: readonly Lead[] = [
  ...FOODS.map((food) => ({ text: `${food.name} ${holdOf(food.hold).name} ${food.aka}`, food })),
  ...FOODS.flatMap((food) => (food.near ? [{ text: food.near, near: food }] : [])),
  ...HOLDS.map((hold) => ({ text: hold.nearby, near: hold })),
];

const bare = (text: string) => fold(text).split(" ").map((word) => (word.length > 3 ? word.replace(/s$/, "") : word));

function look(words: string): Lead[] {
  const asked = bare(words).filter((word) => word.length > 2);
  const hits = searchItems(LEADS, words, (lead) => lead.text);
  // The whole word beats the start of one: "ham" is not "hamburger".
  const whole = hits.filter(({ text }) => asked.length > 0 && asked.every((word) => bare(text).includes(word)));
  if (whole.length > 0) return whole;
  // Short words are one slip from too many others: "beer" is not "beef".
  const short = asked.filter((word) => word.length < 5);
  return hits.filter(({ text }) => short.every((word) => fold(text).replaceAll(" ", "").includes(word)));
}

export interface Found {
  /** What we've supplied that matches. */
  foods: Food[];
  /** Failing that, the closest things we've supplied, and the hold it would be kept in. */
  closest: Food[];
  hold?: Hold;
}

/**
 * Orders and near misses are searched together, so a word we know from the second list ("calrose")
 * is never bent into something on the first.
 */
export function find(query: string): Found {
  const hits = look(query);
  const foods = hits[0]?.food ? hits.flatMap(({ food }) => food ?? []) : [];
  if (foods.length > 0) return { foods, closest: [] };
  // "Beef tongue" is no match, but one of its words still says where to look.
  const leads = [hits, ...fold(query).split(" ").filter((word) => word.length > 2).map(look)].find((row) => row.length > 0) ?? [];
  const closest = leads.flatMap(({ food, near }) => food ?? (near && "hold" in near ? near : [])).slice(0, 4);
  const first = leads[0]?.near;
  return { foods, closest, hold: closest[0] ? holdOf(closest[0].hold) : first && "asked" in first ? first : undefined };
}
