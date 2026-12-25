import { searchItems } from "../../kit/search";

export const BASE = "/quality-distributors";

export const CONTACT = {
  name: "Quality Distributors",
  phone: "(671) 649-9788",
  phoneHref: "tel:+16716499788",
  email: "qdsales@qualitydistributors.biz",
  emailHref: "mailto:qdsales@qualitydistributors.biz",
  street: "165-K Guerrero Street",
  area: "Harmon Industrial Park, Harmon, GU 96913",
  mailing: "P.O. Box 8780, Tamuning, GU 96931",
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
  /** Other things a buyer might ask for that would be kept here. We have no record of selling these. */
  nearby: string;
}

export const HOLDS: readonly Hold[] = [
  {
    id: "frozen",
    name: "Frozen",
    asked: "frozen food",
    x: 150,
    w: 1230,
    question: "What’s in the freezer this week? We’re looking for beef, seafood or frozen bakery.",
    nearby:
      "frozen freezer meat chicken wings thighs breast poultry turkey duck pork chops belly ribs loin ham sausage hot dogs lamb veal ground beef patties burger hamburger brisket chuck tuna salmon mahi tilapia squid calamari octopus scallops mussels clams oysters fish sticks fries french fries hash browns tater tots pizza dough ice cream gelato sorbet ice pies cakes short ribs bacon bits bread rolls dumplings gyoza lumpia spam nuggets",
  },
  {
    id: "chilled",
    name: "Chilled",
    asked: "chilled food",
    x: 1416,
    w: 1010,
    question: "What’s in the chiller this week? We’re looking for dairy or fresh produce.",
    nearby:
      "chilled chiller refrigerated cooler cold eggs yogurt yoghurt cream sour cream cream cheese half and half whipping margarine juice tofu kimchi deli ham salami hummus flowers",
  },
  {
    id: "dry",
    name: "Dry",
    asked: "dry goods",
    x: 2462,
    w: 1090,
    question: "What’s in dry storage this week? We’re looking for pantry goods, drinks or snacks.",
    nearby:
      "dry pantry grocery staples rice flour sugar salt oil fryer oil shortening vinegar soy sauce ketchup mustard mayo mayonnaise hot sauce spices pepper seasoning beans lentils oats granola canned tomatoes corn tuna spam soup stock broth coffee tea creamer chips crackers cookies nuts chocolate jam jelly honey syrup peanut butter soda pop cola water bottled sports drink juice beverages drinks noodles ramen baking powder yeast",
  },
  {
    id: "paper",
    name: "Paper",
    asked: "paper products",
    x: 3588,
    w: 690,
    question: "Which paper products are in this week, and what sizes do the cases come in?",
    nearby:
      "paper supplies plastic foam disposable disposables packaging cups lids plates bowls straws forks spoons knives cutlery containers clamshells takeout boxes foil film cling wrap gloves aprons hairnets trash bags garbage liners soap bleach detergent sanitizer sponges chopsticks",
  },
];

export const holdOf = (id: HoldId): Hold => HOLDS.find((hold) => hold.id === id) ?? HOLDS[0]!;
export const isHold = (id: string | null): id is HoldId => HOLDS.some((hold) => hold.id === id);

export interface Good {
  id: string;
  name: string;
  hold: HoldId;
  /** Other names people type. */
  aka: string;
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

/** Only things from past orders, plus paper products as a kind of goods. */
export const GOODS: readonly Good[] = [
  { id: "beef-rib", name: "Beef rib", hold: "frozen", aka: "prime rib roast standing rib bone in ribs meat steak tomahawk", w: 160, h: 250, x: 34, y: 34, s: 0.8, on: "dark" },
  { id: "beef-loin", name: "Beef loin", hold: "frozen", aka: "striploin strip loin new york steak ny strip t-bone tbone porterhouse short loin sirloin tenderloin filet mignon meat", w: 130, h: 250, x: 204, y: 34, s: 0.82, on: "dark" },
  { id: "beef-ribeye", name: "Beef ribeye", hold: "frozen", aka: "rib eye rib-eye steak prime rib boneless meat", w: 170, h: 160, x: 338, y: 54, s: 0.98, on: "dark" },
  { id: "beef-top-round", name: "Beef top round", hold: "frozen", aka: "inside round topside roast beef london broil steak meat", w: 170, h: 270, x: 514, y: 30, s: 0.77, on: "dark" },
  { id: "bacon", name: "Sliced bacon", hold: "frozen", aka: "pork breakfast meat rashers streaky", w: 230, h: 120, x: 36, y: 286, s: 1 },
  { id: "shrimp", name: "Shrimp", hold: "frozen", aka: "prawns prawn shellfish seafood uhang", w: 220, h: 160, x: 292, y: 262, s: 0.9 },
  { id: "pastries", name: "Frozen pastries", hold: "frozen", aka: "pastry croissant croissants danish bakery breakfast baked goods", w: 230, h: 110, x: 706, y: 62, s: 0.82 },
  { id: "waffles", name: "Frozen waffles", hold: "frozen", aka: "waffle bakery breakfast", w: 172, h: 140, x: 904, y: 46, s: 0.75 },
  { id: "burritos", name: "Frozen burritos", hold: "frozen", aka: "burrito wrap wraps tortilla breakfast", w: 216, h: 122, x: 1042, y: 56, s: 0.78 },
  { id: "lobster", name: "Lobster", hold: "frozen", aka: "lobster tails tail shellfish seafood", w: 230, h: 238, x: 664, y: 216, s: 0.8 },
  { id: "crab-legs", name: "Crab legs", hold: "frozen", aka: "crab leg king crab snow crab shellfish seafood", w: 226, h: 176, x: 846, y: 256, s: 0.86 },
  { id: "cod", name: "Cod fillets", hold: "frozen", aka: "cod fish filet filets fillet white fish whitefish seafood", w: 230, h: 120, x: 1034, y: 305, s: 0.84 },

  { id: "milk", name: "Milk", hold: "chilled", aka: "dairy gallon jug whole low fat reduced fat", w: 252, h: 276, x: 22, y: 141, s: 0.96 },
  { id: "butter", name: "Butter", hold: "chilled", aka: "dairy unsalted salted", w: 240, h: 150, x: 330, y: 34, s: 0.76 },
  { id: "cheese", name: "Cheese", hold: "chilled", aka: "dairy sliced cheese cheddar american swiss mozzarella", w: 240, h: 210, x: 292, y: 229, s: 0.84 },
  { id: "produce", name: "Fresh produce", hold: "chilled", aka: "vegetables veg veggies fruit greens lettuce cabbage tomatoes tomato carrots onions potatoes salad broccoli cucumber celery bell peppers garlic ginger herbs apples bananas oranges lemons limes avocado pineapple mango berries", w: 300, h: 230, x: 520, y: 208, s: 0.86 },
  { id: "watermelons", name: "Watermelons", hold: "chilled", aka: "watermelon melon melons fruit produce", w: 292, h: 200, x: 780, y: 258, s: 0.74 },

  { id: "pasta", name: "Pasta", hold: "dry", aka: "spaghetti penne macaroni noodles lasagna linguine fettuccine", w: 288, h: 262, x: 28, y: 175, s: 0.88 },
  { id: "cereal", name: "Cereal", hold: "dry", aka: "breakfast cereals corn flakes", w: 228, h: 262, x: 296, y: 181, s: 0.86 },
  { id: "applesauce", name: "Canned applesauce", hold: "dry", aka: "apple sauce canned fruit cans tins tinned can", w: 200, h: 254, x: 506, y: 182, s: 0.88 },
  { id: "energy-drinks", name: "Energy drinks", hold: "dry", aka: "energy drink", w: 258, h: 212, x: 698, y: 232, s: 0.82 },
  { id: "candy", name: "Candy", hold: "dry", aka: "sweets confectionery lollipops snacks", w: 240, h: 254, x: 916, y: 238, s: 0.66 },

  { id: "paper-products", name: "Paper products", hold: "paper", aka: "paper toilet paper tp tissue toilet rolls bath tissue napkins napkin serviettes paper towels towel hand towels kitchen roll", w: 560, h: 380, x: 66, y: 32, s: 0.985 },
];

export const goodOf = (id: string | null): Good | undefined => GOODS.find((good) => good.id === id);
export const inHold = (id: HoldId): Good[] => GOODS.filter((good) => good.hold === id);

/**
 * What matches, and failing that the hold it would be kept in. Both are searched together, so a word
 * we know from the second list ("rice") is never bent into something on the first ("ribeye").
 */
export function find(query: string): { goods: Good[]; nearest?: Hold } {
  const look = (words: string) =>
    searchItems<Good | Hold>([...GOODS, ...HOLDS], words, (item) => ("nearby" in item ? item.nearby : `${item.name} ${holdOf(item.hold).name} ${item.aka}`));
  const hits = look(query);
  const goods = hits.filter((item): item is Good => "hold" in item);
  if (goods.length > 0) return { goods };
  // "Beef tongue" is no match, but either word still says which hold.
  const near = [hits, ...query.split(/\s+/).filter((word) => word.length > 2).map(look)].flat()[0];
  return { goods, nearest: near && ("hold" in near ? holdOf(near.hold) : near) };
}
