import { fold, searchItems } from "../../kit/search";
import older from "./older.json";

export type AisleId = "candy" | "pantry" | "care" | "clean";

export interface Posted {
  name: string;
  /** Only when the post gave one. */
  size?: string;
}

export interface Brand {
  /** Also the pack drawing's id. */
  id: string;
  name: string;
  aisle: AisleId;
  /** Other ways a buyer types it, never shown. */
  also: string;
  /** Products Cosmos has posted since 2023, newest first. Empty: the name is on its brand sheet only. */
  posted: Posted[];
}

export const AISLES: { id: AisleId; title: string; line: string; packs: string[] }[] = [
  { id: "candy", title: "Candy and gum", line: "Fifteen names, from Hershey’s to Dentyne.", packs: ["trolli", "hersheys", "mms"] },
  { id: "pantry", title: "Breakfast and pantry", line: "Six cereals, pancake mix, mayonnaise, tea and crackers.", packs: ["cheerios", "best-foods", "lipton"] },
  { id: "care", title: "Hair and skin", line: "Shampoo, conditioner, soap and petroleum jelly.", packs: ["sunsilk", "dove", "tresemme", "st-ives"] },
  { id: "clean", title: "Cleaning and laundry", line: "Disinfectant, detergent, toilet bowl cleaner and air freshener.", packs: ["lysol", "omo", "lime-a-way", "air-wick"] },
];

const b = (id: string, name: string, aisle: AisleId, also: string, ...posted: (string | [string, string])[]): Brand => ({
  id,
  name,
  aisle,
  also,
  posted: posted.map((p) => (typeof p === "string" ? { name: p } : { name: p[0], size: p[1] })),
});

/** In the order they stand on the wall: mixed, so any screenful shows the range. */
export const BRANDS: Brand[] = [
  b("lysol", "Lysol", "clean", "reckitt lisol cleaner", "Disinfectant Spray"),
  b("skittles", "Skittles", "candy", "mars skitles", "Skittles"),
  b("best-foods", "Best Foods", "pantry", "unilever bestfoods mayo hellmanns condiment", ["Real Mayonnaise, squeeze bottle", "20 fl oz"], ["Real Mayonnaise, jar", "8 fl oz"]),
  b("tresemme", "TRESemmé", "care", "unilever tresseme tresemmy tressemme", "Keratin Smooth shampoo"),
  b("cinnamon-toast-crunch", "Cinnamon Toast Crunch", "pantry", "general mills cereal ctc", "Cinnamon Toast Crunch"),
  b("omo", "OMO", "clean", "unilever laundry washing", ["Ultra Fast Clean liquid detergent", "65 oz and 98 oz"]),
  b("mentos", "Mentos", "candy", "mint mints chewy roll", "Mint", "Strawberry", "Green Apple", "Rainbow"),
  b("nutella", "Nutella", "pantry", "ferrero nuttela chocolate spread", "Hazelnut spread", "Nutella & Go with breadsticks", ["B-ready", "6 pack"]),
  b("sunsilk", "Sunsilk", "care", "unilever sun silk", "Smooth & Manageable shampoo"),
  b("cheerios", "Cheerios", "pantry", "general mills cereal cherios", "Multi Grain Cheerios"),
  b("dove", "Dove", "care", "unilever soap sanitizer", ["Beauty Bar", "90 g"], "Go Fresh bar", "Shea Butter bar", "Deep Moisture body wash", "Hand wash", "Nourishing Hand Sanitizer"),
  b("mms", "M&M’s", "candy", "mars m and ms m and m m&m mms eminem chocolate"),
  b("axe", "Axe", "care", "unilever deodorant", "Apollo body spray"),
  b("lipton", "Lipton", "pantry", "unilever tea teabags", ["Yellow Label", "25 bags"], ["Black Tea Mint", "25 bags"], ["Black Tea Cardamom", "25 bags"], ["Black Tea bags", "100 bags"]),
  b("trolli", "Trolli", "candy", "trolly gummy gummies gummi worms"),
  b("st-ives", "St. Ives", "care", "unilever saint ives lotion scrub"),
  b("kinder", "Kinder", "candy", "ferrero chocolate", "Bueno", "Bueno White"),
  b("trix", "Trix", "pantry", "general mills cereal", ["Trix", "10.7 oz"]),
  b("starburst", "Starburst", "candy", "mars star burst fruit chews", "Tropical, Sharing Size"),
  b("vaseline", "Vaseline", "care", "unilever vasoline", "Petroleum jelly, jar", "Petroleum jelly, tube"),
  b("suave", "Suave", "care", "unilever", "Wild Cherry Blossom shampoo", "Almond & Shea conditioner", "Aloe & Waterlily"),
  b("skyflakes", "SkyFlakes", "pantry", "monde my san m y san mysan sky flakes biscuits", ["Crackers, single pack", "25 g"], ["Crackers", "10 single packs"], ["Crackers", "24 single packs, 600 g"]),
  b("sour-patch-kids", "Sour Patch Kids", "candy", "mondelez gummy gummies"),
  b("air-wick", "Air Wick", "clean", "reckitt airwick", "Air freshener", "Fresh New Day air freshener"),
  b("dentyne", "Dentyne", "candy", "dentine gum mint", ["Ice Arctic Chill", "16 pieces a pack"], ["Ice Peppermint", "9 packs of 16"]),
  b("hersheys", "Hershey’s", "candy", "hershey hersheys hersey chocolate"),
  b("lucky-charms", "Lucky Charms", "pantry", "general mills cereal", "Lucky Charms"),
  b("cream-silk", "Cream Silk", "care", "unilever creamsilk", "Standout Straight conditioner"),
  b("tropigo-hawaii", "TropiGo Hawai’i", "candy", "tropigo hawaii", ["Mango gummies", "5 oz"], ["Passion Fruit gummies", "5 oz"], ["Plum “Ume” gummies", "5 oz"], ["Pineapple gummies", "5 oz"], ["Lychee gummies", "5 oz"]),
  b("ferrero-rocher", "Ferrero Rocher", "candy", "chocolate hazelnut", "Ferrero Rocher", "Grand Ferrero Rocher", "Raffaello"),
  b("golden-grahams", "Golden Grahams", "pantry", "general mills cereal", "Golden Grahams, Family Size"),
  b("lime-a-way", "Lime-A-Way", "clean", "reckitt limeaway bathroom", "Toilet Bowl Cleaner", "Trigger spray cleaner"),
  b("reeses", "Reese’s", "candy", "hershey reese reeses chocolate", ["2 Peanut Butter Cups", "42 g"]),
  b("chex-mix", "Chex Mix", "pantry", "general mills snack", ["Traditional", "8 oz"]),
  b("trident", "Trident", "candy", "gum sugar free mint", "Perfect Peppermint", ["Original Flavor", "15 packs of 14 sticks"], "Watermelon Twist", ["White Spearmint", "9 packs of 16"]),
  b("cocoa-puffs", "Cocoa Puffs", "pantry", "general mills cereal", "Cocoa Puffs"),
  b("efrutti", "eFrutti", "candy", "e frutti efruti gummy", "Hot Dog gummi candy", "Mini Burger gummi candy"),
  b("betty-crocker", "Betty Crocker", "pantry", "general mills", "Complete Pancake Mix, Original", "Complete Pancake Mix, Buttermilk"),
  b("mars", "Mars", "candy", "chocolate bar", "Milky Way"),
];

export const byId = new Map(BRANDS.map((brand) => [brand.id, brand]));

const aisleWords: Record<AisleId, string> = {
  candy: "candy sweets",
  pantry: "food grocery",
  care: "hair skin personal care",
  clean: "cleaning laundry household",
};

const callText = (brand: Brand) => `${brand.name} ${brand.also}`;
const fullText = (brand: Brand) => `${callText(brand)} ${aisleWords[brand.aisle]} ${brand.posted.map((p) => p.name).join(" ")}`;

const contains = (text: string, query: string) => {
  const joined = fold(text).replace(/ /g, "");
  return fold(query)
    .split(" ")
    .every((word) => joined.includes(word));
};

export interface Found {
  brands: Brand[];
  /** True when nothing matched as typed and these are the closest spellings. */
  near: boolean;
}

/** What's left standing on the wall for this text. */
export function findBrands(query: string): Found {
  const typed = fold(query);
  if (!typed) return { brands: BRANDS, near: false };
  const run = typed.replace(/ /g, "");
  const exact = BRANDS.filter((brand) => fold(brand.name).replace(/ /g, "") === run);
  if (exact.length > 0) return { brands: exact, near: false };
  const byName = searchItems(BRANDS, query, (brand) => brand.name);
  const named = byName.filter((brand) => contains(brand.name, query));
  if (named.length > 0) return { brands: named, near: false };
  const described = searchItems(BRANDS, query, fullText).filter((brand) => contains(fullText(brand), query));
  if (described.length > 0) return { brands: described, near: false };
  // Forgive a slip in a name at any length, but only in longer everyday words, or "spam" finds shampoo.
  const close = byName.length > 0 || run.length < 6 ? byName : searchItems(BRANDS, query, fullText);
  return { brands: close, near: close.length > 0 };
}

/** Names from the catalog Cosmos ran years ago. Search results only, never as stock. */
export function findOlder(query: string): string[] {
  if (fold(query).length < 3) return [];
  return searchItems(older as string[], query, (name) => name).filter((name) => contains(name, query));
}

export interface Line {
  brand: Brand;
  item?: Posted;
}

export const LINES: Line[] = BRANDS.flatMap((brand): Line[] => (brand.posted.length > 0 ? brand.posted.map((item) => ({ brand, item })) : [{ brand }]));

export function findLines(query: string): { lines: Line[]; near: boolean } {
  const text = ({ brand, item }: Line) => `${callText(brand)} ${aisleWords[brand.aisle]} ${item?.name ?? ""} ${item?.size ?? ""}`;
  const lines = searchItems(LINES, query, text).filter((line) => contains(text(line), query));
  if (lines.length > 0) return { lines, near: false };
  const close = new Set(findBrands(query).brands.map((brand) => brand.id));
  return { lines: LINES.filter((line) => close.has(line.brand.id)), near: close.size > 0 };
}

export const CONTACT = { label: "Cosmos Distributing", email: "sales@cosmosdistributing.com", phone: "(671) 477-5973" };
