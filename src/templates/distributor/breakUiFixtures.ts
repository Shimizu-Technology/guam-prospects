import type { CatalogItem, ContactDesk, SystemSheet } from "./types";

/**
 * Dev-only realistic worst-case fixtures for `break-ui` stress testing.
 * Never rendered in production builds (gated by `import.meta.env.DEV`).
 */
export const WORST_CASE_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: "worst-1",
    itemNumber: "000016-XL-99284",
    description:
      "DRINK POCARI SWEAT (FUNCTIONAL ELECTROLYTE REHYDRATION BEVERAGE IN RECYCLABLE P.E.T. BOTTLE IMPORTED CASE) 08750-SPECIAL-EDITION",
    brand: "RANGE LINE / NATIONAL BEEF & PACIFIC FOODS INTERNATIONAL",
    packSize: "24/14.1 OZ (400GM) ASSORTED",
    uom: "CASE",
    category: "Dry Goods",
    subcategory: "Canned Goods, Rice & Noodles, Oil, Seasoning & Condiments",
  },
  {
    id: "worst-2",
    itemNumber: "961620",
    description: "SHRIMP WHITE 16/20 H-ON/S-ON — NO BRAND RECORDED IN SOURCE TABLE",
    brand: "",
    packSize: "12/1 LB",
    uom: "CS",
    category: "Frozen",
    subcategory: "Beef, Pork, Poultry, Seafood & Prepared",
  },
  {
    id: "worst-3",
    itemNumber: "7",
    description: "SALT",
    brand: "M",
    packSize: "",
    uom: "",
    category: "Dry Goods",
    subcategory: "Seasoning",
  },
  {
    id: "worst-4",
    itemNumber: "853407",
    description:
      "HEAVY-DUTY COMPOSTABLE CLAMSHELL CONTAINER 9X9 THREE-COMPARTMENT HINGED LID FOR HOT TAKEOUT ENTREES & CATERING TRAYS",
    brand: "AXXION",
    packSize: "100/4/25 CT (1,000 TOTAL)",
    uom: "CS",
    category: "Non-Food",
    subcategory: "Foam, Paper, Plastic & Food Storage",
  },
  {
    id: "worst-5",
    itemNumber: "992104",
    description:
      "UNBREAKABLE_ITEM_CODE_WITHOUT_SPACES_2026_IMPORT_BATCH_PACIFIC_FOODSERVICE_SPECIFICATION_SHEET_V4",
    brand: "S&W",
    packSize: "6/#10 CANS (106 OZ EACH)",
    uom: "CS",
    category: "Dry Goods",
    subcategory: "Canned Goods",
  },
  // Catalogs listed by brand and pack, with no item numbers.
  {
    id: "worst-6",
    itemNumber: "",
    description:
      "Breakfast Claws & Swedish Horns Variety Pack, Individually Wrapped Assorted Danish for Hotel Breakfast Buffets (12 count, 2 oz)",
    brand: "Svenhard's Swedish Bakery Wholesale & Foodservice Division",
    packSize: "11 trays / case (132 pieces, frozen, thaw-and-serve)",
    uom: "",
    category: "Snack Packs",
    subcategory: "Breads & Pastries",
  },
  {
    id: "worst-7",
    itemNumber: "",
    description: "Pão de Queijo · 芝士面包 · Crêpe 🥐",
    brand: "",
    packSize: "",
    uom: "",
    category: "Pastries",
    subcategory: "Breads & Pastries",
  },
];

export const WORST_CASE_DESKS: ContactDesk[] = [
  {
    id: "worst-desk-1",
    name: "Wholesale Restaurant, Hotel, Resort & Institutional Foodservice Purchasing Desk",
    shortLabel: "Foodservice Sales",
    handles:
      "Case pricing, container-load special orders, frozen seafood and beef allocations, dry pantry staples, non-food packaging, and walk-in counter pickups.",
    categories: ["Frozen", "Dry Goods", "Non-Food"],
    email: "bartholomew.fitzgerald-wholesale-orders@guam-pacific-foodservice-distribution.example.com",
    phone: "+1 671-646-7072 ext. 402",
    whatsapp: "+1 671-555-0199",
    location: "Tamuning Main Office & USDA Cold Storage Facility",
    hours: "Mon–Fri 8:00 AM – 5:00 PM · Sat 8:00 AM – 1:00 PM · Closed Sunday & Guam Holidays",
  },
  {
    id: "worst-desk-2",
    name: "Produce",
    shortLabel: "Produce",
    handles: "",
    categories: ["Produce & Chilled"],
    email: "produce@luenfungent.com",
    phone: "",
    whatsapp: "",
    location: "",
    hours: "",
  },
];

/**
 * Published sheets at their worst: a long two-line name, a five-letter code, a lane id no
 * lane matches, no date at all, a date years old, and more rows than a business lists.
 */
export const WORST_CASE_SHEETS: SystemSheet[] = [
  { code: "PRD", name: "Produce", lane: "sea", updated: "2026-12-12", color: "#3F6B3A", onColor: "#FFFFFF" },
  {
    code: "AIR",
    name: "Air-flown produce from Hawaiʻi, California and the Philippines",
    lane: "air",
    updated: "2026-12-07",
    color: "#E2B23A",
    onColor: "#1A232E",
  },
  { code: "BAKRY", name: "Le Chef bakery & frozen dough (Croissants, Danish, Puff Pastry)", updated: "2026-11-20", color: "#1A232E", onColor: "#FFFFFF" },
  { code: "MTS", name: "Meat & seafood", lane: "truck", updated: "", color: "#34455B", onColor: "#FFFFFF" },
  { code: "EGG", name: "Eggs", updated: "2019-02-28", color: "#34455B", onColor: "#FFFFFF" },
  { code: "CHS", name: "Cheese", updated: "2026-11-28", color: "#34455B", onColor: "#FFFFFF" },
  { code: "FRZ", name: "Freeze", updated: "2026-11-20", color: "#1A232E", onColor: "#FFFFFF" },
  { code: "SPC", name: "Specialty", updated: "2026-11-20", color: "#34455B", onColor: "#FFFFFF" },
  { code: "SNK", name: "Snack", updated: "2026-08-03", color: "#34455B", onColor: "#FFFFFF" },
  { code: "BEV", name: "Beverages", updated: "2026-10-01", color: "#34455B", onColor: "#FFFFFF" },
  { code: "PPR", name: "Paper & disposables", updated: "2026-09-15", color: "#34455B", onColor: "#FFFFFF" },
  { code: "X", name: "Ti", updated: "2026-12-10", color: "#34455B", onColor: "#FFFFFF" },
];
