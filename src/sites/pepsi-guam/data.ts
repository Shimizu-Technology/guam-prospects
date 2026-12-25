export type ProductGroup = "fountain" | "harmon" | "cooler" | "gatorade";

export interface ProductLine {
  id: string;
  code: string;
  name: string;
  shortName: string;
  brand: string;
  group: ProductGroup;
  category: string;
  pack: string;
  sourceLabel: "Guam Product Seal 2026" | "Line supplied";
  note?: string;
  guamCallout?: string;
  defaultQuestion: string;
}

export interface CounterValve {
  id: string;
  slot: string;
  productId: string;
  shortLabel: string;
  placardSub: string;
  name: string;
  brand: string;
  pack: string;
  accent: string;
  liquid: string;
  liquidHighlight: string;
  hoseColor: string;
  guamNote?: string;
  summary: string;
}

export interface HarmonStation {
  id: string;
  productId: string;
  code: string;
  name: string;
  permitNote: string;
  pack: string;
  detail: string;
  accent: string;
}

export const BUSINESS = {
  legalName: "Pepsi-Cola Bottling Company of Guam, Inc.",
  tradeName: "Pepsi Guam Bottling",
  address: "210 Rojas Street, Harmon Industrial Park, Tamuning, Guam 96913",
  shortAddress: "210 Rojas Street, Harmon Industrial Park",
  phone: "(671) 646-6941",
  phoneHref: "tel:+16716466941",
  usdot: "USDOT 2407502",
  fleetUnits: 10,
  fleetDrivers: 12,
  fleetMiles2023: "158,400",
  fleetFilingDate: "Feb 9, 2024",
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
 * The 6 valves across the front of the stainless fountain, mapped 1-to-1
 * to the 6 corrugated BIB cartons on the galvanized rack behind the wall.
 */
export const COUNTER_VALVES: CounterValve[] = [
  {
    id: "v1",
    slot: "01",
    productId: "pepsi-bib",
    shortLabel: "PEPSI",
    placardSub: "COLA",
    name: "Pepsi-Cola (Fountain Syrup)",
    brand: "Pepsi",
    pack: "5 gal BIB",
    accent: "#26458E",
    liquid: "#2B140A",
    liquidHighlight: "#6E351B",
    hoseColor: "#3D6AD6",
    summary: "5-gallon bag-in-box fountain syrup supplied for commercial post-mix dispensers on Guam.",
  },
  {
    id: "v2",
    slot: "02",
    productId: "sugar-free-cola-base",
    shortLabel: "NO SUGAR",
    placardSub: "COLA BASE",
    name: "Sugar-Free Cola Beverage Base",
    brand: "PepsiCo / Fountain",
    pack: "Fountain base · Ask about BIB size",
    accent: "#475B78",
    liquid: "#26150E",
    liquidHighlight: "#5C3522",
    hoseColor: "#7892B8",
    summary: "Sugar-free cola fountain base supplied for commercial dispensers. Ask about current pack size and availability.",
  },
  {
    id: "v3",
    slot: "03",
    productId: "dr-pepper-bib",
    shortLabel: "DR PEPPER",
    placardSub: "5 GAL BIB",
    name: "Dr Pepper (Fountain Syrup)",
    brand: "Dr Pepper",
    pack: "5 gal BIB",
    accent: "#8E1B32",
    liquid: "#3C0D16",
    liquidHighlight: "#8A2438",
    hoseColor: "#C83452",
    guamNote: "Keurig Dr Pepper line — supplied on Guam by Pepsi Guam Bottling.",
    summary: "On Guam, Dr Pepper 5-gallon fountain syrup is supplied by Pepsi Guam Bottling alongside PepsiCo lines.",
  },
  {
    id: "v4",
    slot: "04",
    productId: "mountain-dew-bib",
    shortLabel: "MTN DEW",
    placardSub: "5 GAL BIB",
    name: "Mountain Dew (Fountain Syrup)",
    brand: "Mountain Dew",
    pack: "5 gal BIB",
    accent: "#4A9E24",
    liquid: "#A6D92C",
    liquidHighlight: "#E4FB82",
    hoseColor: "#74C93B",
    summary: "5-gallon bag-in-box Mountain Dew fountain syrup supplied for commercial post-mix systems.",
  },
  {
    id: "v5",
    slot: "05",
    productId: "mug-root-beer-bib",
    shortLabel: "MUG",
    placardSub: "ROOT BEER",
    name: "Mug Root Beer (Fountain Syrup)",
    brand: "Mug",
    pack: "5 gal BIB",
    accent: "#98531E",
    liquid: "#3D1F0D",
    liquidHighlight: "#864C22",
    hoseColor: "#C97A36",
    summary: "5-gallon bag-in-box Mug Root Beer fountain syrup for commercial fountain dispensers.",
  },
  {
    id: "v6",
    slot: "06",
    productId: "lemon-lime-base",
    shortLabel: "LEMON-LIME",
    placardSub: "BASE",
    name: "Lemon-Lime Sweetened Beverage Base",
    brand: "PepsiCo / Fountain",
    pack: "Fountain base · Ask about BIB size",
    accent: "#1B8C60",
    liquid: "#CFECE0",
    liquidHighlight: "#FFFFFF",
    hoseColor: "#35B883",
    summary: "Sweetened lemon-lime fountain beverage base supplied for commercial post-mix heads. Yellow Lemonade base is also supplied.",
  },
];

export const CO2_UNIT = {
  id: "co2",
  slot: "GAS",
  productId: "co2-fountain",
  shortLabel: "CO2",
  name: "Carbon Dioxide (CO2) for Fountain Systems",
  brand: "Pepsi Guam Bottling",
  pack: "Bulk / cylinder CO2 · Ask about size & swaps",
  accent: "#D62323",
  summary: "Commercial carbonation gas supplied for fountain systems on Guam. Ask about cylinder sizes, bulk options, and delivery schedule.",
} as const;

export const HARMON_STATIONS: HarmonStation[] = [
  {
    id: "chamorro-punch",
    productId: "chamorro-punch",
    code: "H-01",
    name: "Chamorro Punch",
    permitNote: "2026 Guam Product Seal · Harmon plant",
    pack: "Locally bottled / packaged · Ask about pack sizes",
    detail: "Guam-packaged fruit punch permitted under GEDA's March 2026 Guam Product Seal directory.",
    accent: "#C82834",
  },
  {
    id: "chamorro-cha",
    productId: "chamorro-cha",
    code: "H-02",
    name: "Chamorro Cha Lemon Tea",
    permitNote: "Launched March 2015 · 2026 Guam Product Seal",
    pack: "PET single-serve bottle · Ask about bottle oz & case count",
    detail: "Created locally by Pepsi Guam Bottling for Mes Chamorro 2015 and packaged on Guam.",
    accent: "#C9821E",
  },
  {
    id: "hanom-water",
    productId: "hanom-water",
    code: "H-03",
    name: "Locally Bottled Drinking Water (Hanom / Tropicool)",
    permitNote: "2026 Guam Product Seal · Jan & Mar 2026",
    pack: "Locally bottled water · Ask about bottle & jug sizes",
    detail: "Bottled on Guam under active 2026 Guam Product Seal permits.",
    accent: "#2662B5",
  },
  {
    id: "packaged-ice",
    productId: "packaged-ice",
    code: "H-04",
    name: "Locally Packaged Ice",
    permitNote: "2026 Guam Product Seal · Jan 2026",
    pack: "Commercial packaged ice · Ask about bag weights",
    detail: "Packaged locally on Guam under GEDA's January 2026 Guam Product Seal directory.",
    accent: "#4F83B8",
  },
];

/**
 * All 26 verified products from facts.json.
 * Items verified via 2026 DLA delivery orders are explicitly labeled "Line supplied" (never "in stock").
 */
export const PRODUCTS: ProductLine[] = [
  // --- Fountain & CO2 (8) ---
  {
    id: "pepsi-bib",
    code: "F-01",
    name: "Pepsi-Cola (Fountain Syrup)",
    shortName: "Pepsi-Cola BIB",
    brand: "Pepsi",
    group: "fountain",
    category: "Carbonated Soft Drink — Fountain BIB",
    pack: "5 gal BIB",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about 5-gal BIB Pepsi-Cola fountain syrup availability, pricing, and delivery for our counter.",
  },
  {
    id: "dr-pepper-bib",
    code: "F-02",
    name: "Dr Pepper (Fountain Syrup)",
    shortName: "Dr Pepper BIB",
    brand: "Dr Pepper",
    group: "fountain",
    category: "Carbonated Soft Drink — Fountain BIB",
    pack: "5 gal BIB",
    sourceLabel: "Line supplied",
    guamCallout: "Keurig Dr Pepper line supplied on Guam",
    defaultQuestion: "We'd like to ask about 5-gal BIB Dr Pepper fountain syrup availability and pricing for our Guam restaurant.",
  },
  {
    id: "mountain-dew-bib",
    code: "F-03",
    name: "Mountain Dew (Fountain Syrup)",
    shortName: "Mountain Dew BIB",
    brand: "Mountain Dew",
    group: "fountain",
    category: "Carbonated Soft Drink — Fountain BIB",
    pack: "5 gal BIB",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about 5-gal BIB Mountain Dew fountain syrup availability and pricing.",
  },
  {
    id: "mug-root-beer-bib",
    code: "F-04",
    name: "Mug Root Beer (Fountain Syrup)",
    shortName: "Mug Root Beer BIB",
    brand: "Mug",
    group: "fountain",
    category: "Carbonated Soft Drink — Fountain BIB",
    pack: "5 gal BIB",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about 5-gal BIB Mug Root Beer fountain syrup availability and pricing.",
  },
  {
    id: "sugar-free-cola-base",
    code: "F-05",
    name: "Sugar-Free Cola Beverage Base",
    shortName: "Sugar-Free Cola Base",
    brand: "PepsiCo / Fountain",
    group: "fountain",
    category: "Fountain Beverage Base",
    pack: "Fountain base · Ask about BIB size",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Sugar-Free Cola fountain base pack size, availability, and pricing.",
  },
  {
    id: "lemon-lime-base",
    code: "F-06",
    name: "Lemon-Lime Sweetened Beverage Base",
    shortName: "Lemon-Lime Base",
    brand: "PepsiCo / Fountain",
    group: "fountain",
    category: "Fountain Beverage Base",
    pack: "Fountain base · Ask about BIB size",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Lemon-Lime sweetened fountain base pack size and availability.",
  },
  {
    id: "yellow-lemonade-base",
    code: "F-07",
    name: "Yellow Lemonade Beverage Base",
    shortName: "Yellow Lemonade Base",
    brand: "PepsiCo / Fountain",
    group: "fountain",
    category: "Fountain Beverage Base",
    pack: "Fountain base · Ask about BIB size",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Yellow Lemonade fountain base pack size and availability.",
  },
  {
    id: "co2-fountain",
    code: "F-08",
    name: "Carbon Dioxide (CO2) for Fountain Systems",
    shortName: "Fountain CO2",
    brand: "Pepsi Guam Bottling",
    group: "fountain",
    category: "Fountain Gas Supply",
    pack: "Bulk / cylinder CO2 · Ask about sizes & swaps",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about commercial CO2 gas supply, cylinder sizes, and swap schedules for our fountain system.",
  },

  // --- Filled in Harmon — Guam Product Seal 2026 (4) ---
  {
    id: "chamorro-punch",
    code: "H-01",
    name: "Chamorro Punch",
    shortName: "Chamorro Punch",
    brand: "Pepsi Guam Bottling (Local)",
    group: "harmon",
    category: "Local Juice Drink / Punch",
    pack: "Locally bottled / packaged · Ask about pack sizes",
    sourceLabel: "Guam Product Seal 2026",
    guamCallout: "Filled on Guam",
    defaultQuestion: "We'd like to ask about Chamorro Punch pack sizes, case counts, and wholesale availability.",
  },
  {
    id: "chamorro-cha",
    code: "H-02",
    name: "Chamorro Cha Lemon Tea",
    shortName: "Chamorro Cha Lemon Tea",
    brand: "Pepsi Guam Bottling (Local)",
    group: "harmon",
    category: "Local Iced Tea",
    pack: "PET single-serve bottle · Ask about bottle oz & case count",
    sourceLabel: "Guam Product Seal 2026",
    guamCallout: "Created on Guam · March 2015",
    defaultQuestion: "We'd like to ask about Chamorro Cha Lemon Tea bottle size, case count, and wholesale pricing.",
  },
  {
    id: "hanom-water",
    code: "H-03",
    name: "Locally Bottled Drinking Water (Hanom / Tropicool)",
    shortName: "Hanom / Tropicool Water",
    brand: "Pepsi Guam Bottling (Local)",
    group: "harmon",
    category: "Bottled Water",
    pack: "Locally bottled water · Ask about bottle & jug sizes",
    sourceLabel: "Guam Product Seal 2026",
    guamCallout: "Bottled on Guam",
    defaultQuestion: "We'd like to ask about Hanom / Tropicool locally bottled water sizes, case packs, and delivery.",
  },
  {
    id: "packaged-ice",
    code: "H-04",
    name: "Locally Packaged Ice",
    shortName: "Packaged Ice",
    brand: "Pepsi Guam Bottling (Local)",
    group: "harmon",
    category: "Packaged Ice",
    pack: "Packaged ice · Ask about bag weights",
    sourceLabel: "Guam Product Seal 2026",
    guamCallout: "Packaged on Guam",
    defaultQuestion: "We'd like to ask about locally packaged ice bag weights, minimum orders, and delivery on Guam.",
  },

  // --- Cooler: Cans, 20 oz Bottles, Tea & Juice (7) ---
  {
    id: "pepsi-20oz",
    code: "C-01",
    name: "Pepsi (20 oz Bottles)",
    shortName: "Pepsi 20 oz",
    brand: "Pepsi",
    group: "cooler",
    category: "Carbonated Soft Drink — Packaged",
    pack: "20 oz plastic bottle · 24/box",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Pepsi 20 oz plastic bottles (24/box) pricing and delivery for our cooler.",
  },
  {
    id: "diet-dr-pepper-cans",
    code: "C-02",
    name: "Diet Dr Pepper (12 oz Cans)",
    shortName: "Diet Dr Pepper 12 oz",
    brand: "Dr Pepper",
    group: "cooler",
    category: "Carbonated Soft Drink — Packaged",
    pack: "12 oz can · 12/pk, 2/box (24 cans)",
    sourceLabel: "Line supplied",
    guamCallout: "Keurig Dr Pepper line supplied on Guam",
    defaultQuestion: "We'd like to ask about Diet Dr Pepper 12 oz cans (24/box) availability and wholesale pricing.",
  },
  {
    id: "aw-root-beer-20oz",
    code: "C-03",
    name: "A&W Root Beer (20 oz Bottles)",
    shortName: "A&W Root Beer 20 oz",
    brand: "A&W",
    group: "cooler",
    category: "Carbonated Soft Drink — Packaged",
    pack: "20 oz plastic bottle · 24/box",
    sourceLabel: "Line supplied",
    guamCallout: "Keurig Dr Pepper line supplied on Guam",
    defaultQuestion: "We'd like to ask about A&W Root Beer 20 oz plastic bottles (24/box) availability and pricing.",
  },
  {
    id: "hawaiian-punch-cans",
    code: "C-04",
    name: "Hawaiian Punch Original Red (12 oz Cans)",
    shortName: "Hawaiian Punch 12 oz",
    brand: "Hawaiian Punch",
    group: "cooler",
    category: "Fruit Drink — Packaged",
    pack: "12 oz can · 24/box",
    sourceLabel: "Line supplied",
    guamCallout: "Keurig Dr Pepper line supplied on Guam",
    defaultQuestion: "We'd like to ask about Hawaiian Punch Original Red 12 oz cans (24/box) availability and pricing.",
  },
  {
    id: "mtn-dew-baja-blast",
    code: "C-05",
    name: "Mountain Dew Baja Blast",
    shortName: "Mountain Dew Baja Blast",
    brand: "Mountain Dew",
    group: "cooler",
    category: "Carbonated Soft Drink — Packaged",
    pack: "Packaged · Ask about case pack & sizes",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Mountain Dew Baja Blast bottle/can sizes, case counts, and availability.",
  },
  {
    id: "lipton-brisk-raspberry",
    code: "C-06",
    name: "Lipton Brisk Raspberry Tea",
    shortName: "Lipton Brisk Raspberry",
    brand: "Lipton Brisk",
    group: "cooler",
    category: "Iced Tea",
    pack: "Pack size · Ask about current format",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Lipton Brisk Raspberry Tea pack formats and wholesale pricing.",
  },
  {
    id: "tropicana-fruit-punch",
    code: "C-07",
    name: "Tropicana Fruit Punch",
    shortName: "Tropicana Fruit Punch",
    brand: "Tropicana",
    group: "cooler",
    category: "Juice / Fruit Drink",
    pack: "Pack size · Ask about current format",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Tropicana Fruit Punch pack sizes and availability.",
  },

  // --- Cooler: Gatorade (7) ---
  {
    id: "gatorade-cool-blue",
    code: "G-01",
    name: "Gatorade Cool Blue",
    shortName: "Cool Blue",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Cool Blue bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-fruit-punch",
    code: "G-02",
    name: "Gatorade Fruit Punch",
    shortName: "Fruit Punch",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Fruit Punch bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-lemon-lime",
    code: "G-03",
    name: "Gatorade Lemon-Lime",
    shortName: "Lemon-Lime",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Lemon-Lime bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-orange",
    code: "G-04",
    name: "Gatorade Orange",
    shortName: "Orange",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Orange bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-glacier-freeze",
    code: "G-05",
    name: "Gatorade Frost Glacier Freeze",
    shortName: "Frost Glacier Freeze",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Frost Glacier Freeze bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-glacier-cherry",
    code: "G-06",
    name: "Gatorade Frost Glacier Cherry",
    shortName: "Frost Glacier Cherry",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink",
    pack: "Sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
    defaultQuestion: "We'd like to ask about Gatorade Frost Glacier Cherry bottle sizes, case count, and wholesale pricing.",
  },
  {
    id: "gatorade-zero",
    code: "G-07",
    name: "Gatorade Zero",
    shortName: "Gatorade Zero",
    brand: "Gatorade",
    group: "gatorade",
    category: "Sports Drink — Zero Sugar",
    pack: "Zero sugar sports drink · Ask about bottle size & case count",
    sourceLabel: "Line supplied",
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
