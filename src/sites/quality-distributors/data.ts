export type HoldId = "frozen" | "chilled" | "dry" | "paper";

export interface HoldDefinition {
  id: HoldId;
  name: string;
  shortName: string;
  summary: string;
  categoryList: string;
  askLabel: string;
  defaultQuestion: string;
  /** Desktop SVG x-center of this hold (in 3840x470 viewBox) */
  desktopCenterX: number;
  /** Desktop SVG x-range [start, end] of this hold interior */
  desktopRange: [number, number];
  /** Phone SVG x-range [start, end] of this hold interior (in 2040x420 viewBox) */
  phoneRange: [number, number];
}

export interface HistoricalLine {
  id: string;
  name: string;
  hold: HoldId;
  group: string;
  searchTerms: string;
}

export const CONTACT = {
  businessName: "Quality Distributors",
  phone: "(671) 649-9788",
  phoneHref: "tel:+16716499788",
  email: "qdsales@qualitydistributors.biz",
  emailHref: "mailto:qdsales@qualitydistributors.biz",
  streetAddress: "165-K Guerrero Street, Harmon Industrial Park, Harmon, GU 96913",
  streetShort: "165-K Guerrero Street, Harmon Industrial Park",
  mailingAddress: "P.O. Box 8780, Tamuning, GU 96931",
} as const;

export const ASK_CONTACT = {
  label: "Quality Distributors Sales",
  email: CONTACT.email,
  phone: CONTACT.phone,
} as const;

export const HOLDS: readonly [HoldDefinition, HoldDefinition, HoldDefinition, HoldDefinition] = [
  {
    id: "frozen",
    name: "Frozen",
    shortName: "Frozen",
    summary:
      "Ask what’s in the freezer this week across beef cuts, sliced bacon, shrimp, lobster, crab legs, cod fillets, and frozen bakery items.",
    categoryList: "Beef rib, loin, ribeye, top round, sliced bacon, shrimp, lobster, crab legs, cod fillets, frozen pastries, waffles, burritos.",
    askLabel: "Ask what’s in the freezer this week",
    defaultQuestion: "What frozen beef cuts, seafood, or other freezer items are available this week?",
    desktopCenterX: 940,
    desktopRange: [640, 1240],
    phoneRange: [180, 580],
  },
  {
    id: "chilled",
    name: "Chilled",
    shortName: "Chilled",
    summary:
      "Ask what’s coming out of the chiller this week across butter, milk, cheese, fresh produce, watermelons, and refrigerated food.",
    categoryList: "Butter, milk, cheese, fresh produce, watermelons, refrigerated food.",
    askLabel: "Ask what’s in the chiller this week",
    defaultQuestion: "What chilled dairy, fresh produce, or refrigerated items are available this week?",
    desktopCenterX: 1564,
    desktopRange: [1264, 1864],
    phoneRange: [604, 1004],
  },
  {
    id: "dry",
    name: "Dry",
    shortName: "Dry",
    summary:
      "Ask what’s on the dry floor this week across dry bulk commodities, pasta, cereal, canned applesauce, candy, energy drinks, and beverages.",
    categoryList: "Dry bulk commodities, pasta, cereal, canned applesauce, energy drinks, candy, beverages.",
    askLabel: "Ask what’s in dry storage",
    defaultQuestion: "What dry bulk goods, pantry lines, or beverages are available this week?",
    desktopCenterX: 2188,
    desktopRange: [1888, 2488],
    phoneRange: [1028, 1428],
  },
  {
    id: "paper",
    name: "Paper & supplies",
    shortName: "Paper",
    summary:
      "Ask what’s available this week in paper products and general freight for kitchens and dining rooms.",
    categoryList: "Paper products and general freight.",
    askLabel: "Ask about paper and supplies",
    defaultQuestion: "What paper products and kitchen supplies are available this week?",
    desktopCenterX: 2812,
    desktopRange: [2512, 3112],
    phoneRange: [1452, 1852],
  },
] as const;

export const HOLD_BY_ID: Record<HoldId, HoldDefinition> = {
  frozen: HOLDS[0],
  chilled: HOLDS[1],
  dry: HOLDS[2],
  paper: HOLDS[3],
};

/**
 * Every line below comes strictly from verified historical supply and cargo categories (f6 and f15).
 * Framed solely as questions to sales—never presented as current stock.
 */
export const HISTORICAL_LINES: readonly HistoricalLine[] = [
  // Frozen hold (f15)
  { id: "beef-rib", name: "Beef rib", hold: "frozen", group: "Beef & pork", searchTerms: "meat primal cuts roast ribs" },
  { id: "beef-loin", name: "Beef loin", hold: "frozen", group: "Beef & pork", searchTerms: "meat striploin steak cuts" },
  { id: "beef-ribeye", name: "Beef ribeye", hold: "frozen", group: "Beef & pork", searchTerms: "meat steak rib eye cuts" },
  { id: "beef-top-round", name: "Beef top round", hold: "frozen", group: "Beef & pork", searchTerms: "meat roast sliced cuts" },
  { id: "sliced-bacon", name: "Sliced bacon", hold: "frozen", group: "Beef & pork", searchTerms: "pork breakfast meat" },
  { id: "shrimp", name: "Shrimp", hold: "frozen", group: "Seafood", searchTerms: "prawns shellfish fish frozen" },
  { id: "lobster", name: "Lobster", hold: "frozen", group: "Seafood", searchTerms: "tails shellfish fish frozen" },
  { id: "crab-legs", name: "Crab legs", hold: "frozen", group: "Seafood", searchTerms: "crab leg shellfish snow king fish frozen" },
  { id: "cod-fillets", name: "Cod fillets", hold: "frozen", group: "Seafood", searchTerms: "cod fillet whitefish fish filets frozen" },
  { id: "frozen-pastries", name: "Frozen pastries", hold: "frozen", group: "Frozen bakery & prepared", searchTerms: "pastry bakery breakfast dough" },
  { id: "frozen-waffles", name: "Frozen waffles", hold: "frozen", group: "Frozen bakery & prepared", searchTerms: "waffle breakfast bakery" },
  { id: "frozen-burritos", name: "Frozen burritos", hold: "frozen", group: "Frozen bakery & prepared", searchTerms: "burrito prepared handheld" },

  // Chilled hold (f15, f6)
  { id: "butter", name: "Butter", hold: "chilled", group: "Dairy", searchTerms: "dairy baking blocks chilled" },
  { id: "milk", name: "Milk", hold: "chilled", group: "Dairy", searchTerms: "dairy gallons cartons chilled" },
  { id: "cheese", name: "Cheese", hold: "chilled", group: "Dairy", searchTerms: "dairy blocks cheddar mozzarella chilled" },
  { id: "fresh-produce", name: "Fresh produce", hold: "chilled", group: "Produce", searchTerms: "vegetables greens fruit chilled" },
  { id: "watermelons", name: "Watermelons", hold: "chilled", group: "Produce", searchTerms: "watermelon melon fresh fruit produce" },
  { id: "refrigerated-food", name: "Refrigerated food", hold: "chilled", group: "Chilled freight", searchTerms: "cold chain cooler perishable" },

  // Dry hold (f15, f6)
  { id: "dry-bulk", name: "Dry bulk commodities", hold: "dry", group: "Dry staples", searchTerms: "bulk sacks staples pantry dry goods" },
  { id: "pasta", name: "Pasta", hold: "dry", group: "Dry staples", searchTerms: "noodles spaghetti macaroni dry" },
  { id: "cereal", name: "Cereal", hold: "dry", group: "Dry staples", searchTerms: "breakfast oats grains dry" },
  { id: "canned-applesauce", name: "Canned applesauce", hold: "dry", group: "Canned & pantry", searchTerms: "canned fruit tins apple sauce" },
  { id: "beverages", name: "Beverages", hold: "dry", group: "Beverages & snacks", searchTerms: "beverage drink drinks cases bottles cans" },
  { id: "energy-drinks", name: "Energy drinks", hold: "dry", group: "Beverages & snacks", searchTerms: "energy drink beverages cans cold drinks" },
  { id: "candy", name: "Candy", hold: "dry", group: "Beverages & snacks", searchTerms: "confectionery sweets snacks" },

  // Paper & supplies hold (f6)
  { id: "paper-products", name: "Paper products", hold: "paper", group: "Paper & kitchen supplies", searchTerms: "napkins towels tissue disposables bales cartons" },
  { id: "general-freight", name: "General freight", hold: "paper", group: "Paper & kitchen supplies", searchTerms: "kitchen supplies packaging wholesale cases" },
] as const;

export const AWARDS = [
  {
    year: "2002",
    title: "New Contractor of the Year Award",
    issuer: "Defense Supply Center Philadelphia",
    detail: "Awarded for military subsistence prime vendor performance on Guam.",
  },
  {
    year: "2003",
    title: "Prime Vendor of the Year Award of the Pacific Region",
    issuer: "Defense Supply Center Philadelphia",
    detail: "Outperforming other vendors from Hawaii, Alaska, Singapore, Japan, and Korea.",
  },
] as const;
