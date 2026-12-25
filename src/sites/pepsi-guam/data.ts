export type ProductGroup = "fountain" | "harmon" | "cooler" | "gatorade";

export interface ProductLine {
  id: string;
  name: string;
  shortName: string;
  /** Consumer brand when distinct; empty for generic fountain bases. */
  brand?: string;
  group: ProductGroup;
  category: string;
  /** Exact verified format/size/case count only. */
  pack?: string;
  seal?: boolean;
  defaultQuestion: string;
}

export interface CounterValve {
  id: string;
  productId: string;
  shortLabel: string;
  labelLines?: [string, string];
  name: string;
  pack: string;
  isFiveGalBib: boolean;
  phoneFeatured?: boolean;
  accent: string;
  accentDark: string;
  liquid: string;
  liquidMid: string;
  liquidHighlight: string;
  foam: string;
  hoseColor: string;
}

export interface HarmonItem {
  id: "chamorro-punch" | "chamorro-cha" | "hanom-water" | "packaged-ice";
  productId: string;
  name: string;
  sentence: string;
  vesselColor: string;
}

export const BUSINESS = {
  legalName: "Pepsi-Cola Bottling Company of Guam, Inc.",
  tradeName: "Pepsi Guam Bottling",
  address: "210 Rojas Street, Harmon Industrial Park, Tamuning, Guam 96913",
  shortAddress: "210 Rojas Street, Harmon Industrial Park",
  phone: "(671)\u00A0646-6941",
  phoneHref: "tel:+16716466941",
  fleetUnits: 10,
  fleetDrivers: 12,
  parentGroup: "Calvo Enterprises, Inc.",
  calvoEra: "1970s",
  priorOwner: "J&G Enterprises",
  exportMarkets: ["American Samoa", "Nauru", "Kiribati", "Solomon Islands", "Tonga"],
  sisterCompany: "Pacific Trading Company, Ltd. (PTC)",
  participatingRetail: [
    "Pay-Less Supermarket",
    "Kmart",
    "7Day Supermarket",
    "Circle K",
    "Mobil",
  ],
  participatingDining: [
    "Pika's Cafe",
    "Mosa's Joint",
    "Beachin' Shrimp",
    "Fizz & Co",
    "Eat Street Grill Guam",
    "Pasak Chicken Shop",
    "Capricciosa",
    "Tony Roma's",
    "Pieology",
    "Maui Taco",
    "Applebee's",
    "Olive Garden",
    "IHOP Tumon Bay",
    "Longhorn Steakhouse",
  ],
} as const;

export const ASK_CONTACT = {
  label: "Pepsi Guam Bottling",
  phone: BUSINESS.phone,
};

/**
 * Six desktop fountain lines mapped 1-to-1 to the six boxes behind the counter wall.
 * Ordered so the four 5-gallon bag-in-box lines sit together on the left and the two
 * fountain beverage bases sit together beside the CO2 cylinder; on the front close-up,
 * starting on Pepsi-Cola places Mountain Dew to the left and Dr Pepper to the right.
 */
export const COUNTER_VALVES: CounterValve[] = [
  {
    id: "v4",
    productId: "mountain-dew-bib",
    shortLabel: "MTN DEW",
    name: "Mountain Dew",
    pack: "5-gallon bag-in-box",
    isFiveGalBib: true,
    phoneFeatured: true,
    accent: "#2C7D14",
    accentDark: "#1B520B",
    liquid: "#2F6B04",
    liquidMid: "#7FC710",
    liquidHighlight: "#E3FF5C",
    foam: "#F3FFD4",
    hoseColor: "#6CC92C",
  },
  {
    id: "v1",
    productId: "pepsi-bib",
    shortLabel: "PEPSI",
    name: "Pepsi-Cola",
    pack: "5-gallon bag-in-box",
    isFiveGalBib: true,
    phoneFeatured: true,
    accent: "#14378A",
    accentDark: "#0B2259",
    liquid: "#0F0401",
    liquidMid: "#3E1405",
    liquidHighlight: "#9E3E11",
    foam: "#E8C6A2",
    hoseColor: "#2C62DC",
  },
  {
    id: "v3",
    productId: "dr-pepper-bib",
    shortLabel: "DR PEPPER",
    name: "Dr Pepper",
    pack: "5-gallon bag-in-box",
    isFiveGalBib: true,
    phoneFeatured: true,
    accent: "#8A142C",
    accentDark: "#540A19",
    liquid: "#190207",
    liquidMid: "#62091C",
    liquidHighlight: "#C92444",
    foam: "#F0C5CF",
    hoseColor: "#CF2F4E",
  },
  {
    id: "v5",
    productId: "mug-root-beer-bib",
    shortLabel: "MUG",
    name: "Mug Root Beer",
    pack: "5-gallon bag-in-box",
    isFiveGalBib: true,
    accent: "#944913",
    accentDark: "#5C2B08",
    liquid: "#180601",
    liquidMid: "#5B2407",
    liquidHighlight: "#BD611E",
    foam: "#F7E2C2",
    hoseColor: "#D17E32",
  },
  {
    id: "v2",
    productId: "sugar-free-cola-base",
    shortLabel: "SUGAR-FREE",
    labelLines: ["SUGAR-FREE", "COLA"],
    name: "Sugar-Free Cola Beverage Base",
    pack: "Fountain beverage base",
    isFiveGalBib: false,
    accent: "#3D4E66",
    accentDark: "#243040",
    liquid: "#110502",
    liquidMid: "#421808",
    liquidHighlight: "#944219",
    foam: "#E6CBB0",
    hoseColor: "#7592B8",
  },
  {
    id: "v6",
    productId: "lemon-lime-base",
    shortLabel: "LEMON-LIME",
    name: "Lemon-Lime Sweetened Beverage Base",
    pack: "Fountain beverage base",
    isFiveGalBib: false,
    accent: "#0E7A52",
    accentDark: "#084D33",
    liquid: "#3F9472",
    liquidMid: "#A2E3C8",
    liquidHighlight: "#F4FFF9",
    foam: "#FFFFFF",
    hoseColor: "#2BC288",
  },
];

export const PHONE_VALVES: CounterValve[] = COUNTER_VALVES.filter((v) => v.phoneFeatured);

export const CO2_UNIT = {
  id: "co2",
  productId: "co2-fountain",
  shortLabel: "CO2",
  name: "Fountain CO2",
  pack: "Bulk or cylinder gas",
  accent: "#D11F26",
} as const;

export const HARMON_ITEMS: HarmonItem[] = [
  {
    id: "chamorro-punch",
    productId: "chamorro-punch",
    name: "Chamorro Punch",
    sentence: "Local fruit punch bottled at the Harmon plant.",
    vesselColor: "#C41828",
  },
  {
    id: "chamorro-cha",
    productId: "chamorro-cha",
    name: "Chamorro Cha Lemon Tea",
    sentence: "Created on Guam in March 2015 for Mes Chamorro.",
    vesselColor: "#B55A12",
  },
  {
    id: "hanom-water",
    productId: "hanom-water",
    name: "Hanom & Tropicool Water",
    sentence: "Drinking water bottled locally in Harmon.",
    vesselColor: "#2570BA",
  },
  {
    id: "packaged-ice",
    productId: "packaged-ice",
    name: "Packaged Ice",
    sentence: "Bagged at the plant for island kitchens and coolers.",
    vesselColor: "#4D92CC",
  },
];

export const COOLER_HIGHLIGHTS = [
  {
    id: "pepsi-20oz",
    name: "Pepsi",
    detail: "20 oz bottles · 24 per box",
    shelf: "bottles" as const,
  },
  {
    id: "diet-dr-pepper-cans",
    name: "Diet Dr Pepper",
    detail: "12 oz cans · 24 per box",
    shelf: "cans" as const,
  },
  {
    id: "aw-root-beer-20oz",
    name: "A&W Root Beer",
    detail: "20 oz bottles · 24 per box",
    shelf: "bottles" as const,
  },
  {
    id: "hawaiian-punch-cans",
    name: "Hawaiian Punch Original Red",
    detail: "12 oz cans · 24 per box",
    shelf: "cans" as const,
  },
  {
    id: "gatorade-cool-blue",
    name: "Gatorade",
    detail: "Cool Blue, Fruit Punch, Lemon-Lime, Orange, Frost & Zero",
    shelf: "gatorade" as const,
  },
];

/**
 * All 26 verified product lines from facts.json.
 * Every row shows name, verified size/case count (or product type when unstated), and Ask.
 */
export const PRODUCTS: ProductLine[] = [
  // --- Fountain & CO2 (8) ---
  {
    id: "pepsi-bib",
    name: "Pepsi-Cola (Fountain Syrup)",
    shortName: "Pepsi-Cola fountain syrup",
    brand: "Pepsi",
    group: "fountain",
    category: "Fountain syrup",
    pack: "5-gallon bag-in-box",
    defaultQuestion: "We'd like to ask about 5-gallon bag-in-box Pepsi-Cola fountain syrup availability and delivery on Guam.",
  },
  {
    id: "dr-pepper-bib",
    name: "Dr Pepper (Fountain Syrup)",
    shortName: "Dr Pepper fountain syrup",
    brand: "Dr Pepper",
    group: "fountain",
    category: "Fountain syrup",
    pack: "5-gallon bag-in-box",
    defaultQuestion: "We'd like to ask about 5-gallon bag-in-box Dr Pepper fountain syrup availability for our Guam restaurant.",
  },
  {
    id: "mountain-dew-bib",
    name: "Mountain Dew (Fountain Syrup)",
    shortName: "Mountain Dew fountain syrup",
    brand: "Mountain Dew",
    group: "fountain",
    category: "Fountain syrup",
    pack: "5-gallon bag-in-box",
    defaultQuestion: "We'd like to ask about 5-gallon bag-in-box Mountain Dew fountain syrup availability and pricing.",
  },
  {
    id: "mug-root-beer-bib",
    name: "Mug Root Beer (Fountain Syrup)",
    shortName: "Mug Root Beer fountain syrup",
    brand: "Mug",
    group: "fountain",
    category: "Fountain syrup",
    pack: "5-gallon bag-in-box",
    defaultQuestion: "We'd like to ask about 5-gallon bag-in-box Mug Root Beer fountain syrup availability and pricing.",
  },
  {
    id: "sugar-free-cola-base",
    name: "Sugar-Free Cola Beverage Base",
    shortName: "Sugar-Free Cola Beverage Base",
    group: "fountain",
    category: "Fountain beverage base",
    defaultQuestion: "We'd like to ask about Sugar-Free Cola Beverage Base pack size and availability.",
  },
  {
    id: "lemon-lime-base",
    name: "Lemon-Lime Sweetened Beverage Base",
    shortName: "Lemon-Lime Beverage Base",
    group: "fountain",
    category: "Fountain beverage base",
    defaultQuestion: "We'd like to ask about Lemon-Lime Sweetened Beverage Base pack size and availability.",
  },
  {
    id: "yellow-lemonade-base",
    name: "Yellow Lemonade Beverage Base",
    shortName: "Yellow Lemonade Beverage Base",
    group: "fountain",
    category: "Fountain beverage base",
    defaultQuestion: "We'd like to ask about Yellow Lemonade Beverage Base pack size and availability.",
  },
  {
    id: "co2-fountain",
    name: "Carbon Dioxide (CO2) for Fountain Systems",
    shortName: "Fountain CO2",
    group: "fountain",
    category: "Fountain gas",
    pack: "Bulk or cylinder CO2",
    defaultQuestion: "We'd like to ask about commercial CO2 supply, cylinder sizes, and swap schedules for our fountain system.",
  },

  // --- Filled in Harmon (4) ---
  {
    id: "chamorro-punch",
    name: "Chamorro Punch",
    shortName: "Chamorro Punch",
    group: "harmon",
    category: "Local fruit punch",
    seal: true,
    defaultQuestion: "We'd like to ask about Chamorro Punch pack sizes, case counts, and wholesale availability.",
  },
  {
    id: "chamorro-cha",
    name: "Chamorro Cha Lemon Tea",
    shortName: "Chamorro Cha Lemon Tea",
    group: "harmon",
    category: "Local iced tea",
    pack: "Single-serve PET bottle",
    seal: true,
    defaultQuestion: "We'd like to ask about Chamorro Cha Lemon Tea bottle size, case count, and wholesale pricing.",
  },
  {
    id: "hanom-water",
    name: "Locally Bottled Drinking Water (Hanom / Tropicool)",
    shortName: "Hanom & Tropicool Water",
    group: "harmon",
    category: "Bottled water",
    seal: true,
    defaultQuestion: "We'd like to ask about Hanom / Tropicool locally bottled water sizes, case packs, and delivery.",
  },
  {
    id: "packaged-ice",
    name: "Locally Packaged Ice",
    shortName: "Packaged Ice",
    group: "harmon",
    category: "Packaged ice",
    seal: true,
    defaultQuestion: "We'd like to ask about locally packaged ice bag weights, minimum orders, and delivery on Guam.",
  },

  // --- Cooler: Cans, 20 oz Bottles, Tea & Juice (7) ---
  {
    id: "pepsi-20oz",
    name: "Pepsi",
    shortName: "Pepsi 20 oz",
    brand: "Pepsi",
    group: "cooler",
    category: "Carbonated soft drink",
    pack: "20 oz plastic bottles · 24 per box",
    defaultQuestion: "We'd like to ask about Pepsi 20 oz bottles (24 per box) pricing and delivery for our cooler.",
  },
  {
    id: "diet-dr-pepper-cans",
    name: "Diet Dr Pepper",
    shortName: "Diet Dr Pepper 12 oz",
    brand: "Dr Pepper",
    group: "cooler",
    category: "Carbonated soft drink",
    pack: "12 oz cans · 12-pack, 2 per box (24 cans)",
    defaultQuestion: "We'd like to ask about Diet Dr Pepper 12 oz cans (24 per box) availability and wholesale pricing.",
  },
  {
    id: "aw-root-beer-20oz",
    name: "A&W Root Beer",
    shortName: "A&W Root Beer 20 oz",
    brand: "A&W",
    group: "cooler",
    category: "Carbonated soft drink",
    pack: "20 oz plastic bottles · 24 per box",
    defaultQuestion: "We'd like to ask about A&W Root Beer 20 oz bottles (24 per box) availability and pricing.",
  },
  {
    id: "hawaiian-punch-cans",
    name: "Hawaiian Punch Original Red",
    shortName: "Hawaiian Punch 12 oz",
    brand: "Hawaiian Punch",
    group: "cooler",
    category: "Fruit drink",
    pack: "12 oz cans · 24 per box",
    defaultQuestion: "We'd like to ask about Hawaiian Punch Original Red 12 oz cans (24 per box) availability and pricing.",
  },
  {
    id: "mtn-dew-baja-blast",
    name: "Mountain Dew Baja Blast",
    shortName: "Mountain Dew Baja Blast",
    brand: "Mountain Dew",
    group: "cooler",
    category: "Carbonated soft drink",
    defaultQuestion: "We'd like to ask about Mountain Dew Baja Blast bottle or can sizes and case counts.",
  },
  {
    id: "lipton-brisk-raspberry",
    name: "Lipton Brisk Raspberry Tea",
    shortName: "Lipton Brisk Raspberry",
    brand: "Lipton Brisk",
    group: "cooler",
    category: "Iced tea",
    defaultQuestion: "We'd like to ask about Lipton Brisk Raspberry Tea pack formats and wholesale pricing.",
  },
  {
    id: "tropicana-fruit-punch",
    name: "Tropicana Fruit Punch",
    shortName: "Tropicana Fruit Punch",
    brand: "Tropicana",
    group: "cooler",
    category: "Juice & fruit drink",
    defaultQuestion: "We'd like to ask about Tropicana Fruit Punch pack sizes and availability.",
  },

  // --- Cooler: Gatorade (7) ---
  {
    id: "gatorade-cool-blue",
    name: "Gatorade Cool Blue",
    shortName: "Gatorade Cool Blue",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Cool Blue bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-fruit-punch",
    name: "Gatorade Fruit Punch",
    shortName: "Gatorade Fruit Punch",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Fruit Punch bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-lemon-lime",
    name: "Gatorade Lemon-Lime",
    shortName: "Gatorade Lemon-Lime",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Lemon-Lime bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-orange",
    name: "Gatorade Orange",
    shortName: "Gatorade Orange",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Orange bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-glacier-freeze",
    name: "Gatorade Frost Glacier Freeze",
    shortName: "Gatorade Frost Glacier Freeze",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Frost Glacier Freeze bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-glacier-cherry",
    name: "Gatorade Frost Glacier Cherry",
    shortName: "Gatorade Frost Glacier Cherry",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Frost Glacier Cherry bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-zero",
    name: "Gatorade Zero",
    shortName: "Gatorade Zero",
    brand: "Gatorade",
    group: "gatorade",
    category: "Zero-sugar sports drink",
    defaultQuestion: "We'd like to ask about Gatorade Zero flavors, bottle sizes, and case count.",
  },
];

export const GROUP_LABELS: Record<ProductGroup | "all", string> = {
  all: "All lines",
  fountain: "Fountain & CO2",
  harmon: "Filled in Harmon",
  cooler: "Cans & bottles",
  gatorade: "Gatorade",
};
