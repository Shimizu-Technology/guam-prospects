export type AisleId = "candy" | "pantry" | "care" | "clean";

export interface Posted {
  name: string;
  /** Only when a post or shelf sign gave one that can be trusted. */
  size?: string;
  /** What a buyer would call it, for search. Never shown. */
  is: string;
  /** The scents or flavors on the label, when one product comes in several. */
  kinds?: string;
  /** When Cosmos last posted it, if that was a good while ago. */
  last?: string;
  /** Known by its own name, without the brand it's listed under. */
  own?: boolean;
}

export interface Brand {
  /** Also its photo's name. */
  id: string;
  name: string;
  aisle: AisleId;
  /** Its other real names, for search. Commas between them. */
  also: string;
  /** Slips worth catching outright. */
  slips: string;
  /** What it is, when no single product says so. */
  is: string;
  /** The years Cosmos posted it, when that was a good while ago. */
  last?: string;
  /** Products Cosmos has posted, or pictures on its website. */
  posted: Posted[];
}

export const AISLES: { id: AisleId; title: string; line: string; packs: string[] }[] = [
  { id: "candy", title: "Candy and gum", line: "Sixteen names, from Hershey’s to Dentyne.", packs: ["skittles", "sour-patch-kids", "hersheys", "trolli", "mentos"] },
  { id: "pantry", title: "Breakfast and pantry", line: "Six cereal brands, pancake mix, mayonnaise, tea and crackers.", packs: ["cheerios", "best-foods", "lipton", "lucky-charms"] },
  { id: "care", title: "Hair and skin", line: "Shampoo, conditioner, soap, deodorant and petroleum jelly.", packs: ["sunsilk", "dove", "tresemme", "vaseline", "lifebuoy", "st-ives"] },
  { id: "clean", title: "Cleaning and laundry", line: "Detergent, fabric softener, dish soap, disinfectant and air freshener.", packs: ["lysol", "omo", "sunlight", "persil", "air-wick"] },
];

const p = (name: string, is: string, size?: string, more?: Pick<Posted, "kinds" | "last" | "own">): Posted => ({ name, is, size, ...more });
const IN_2023 = { last: "Posted 2023" };
const IN_2024 = { last: "Posted 2024" };
/** On the giveaway banner, September 15 to October 29, 2025, and on the picture after it, which has no date. */
const BANNER = { last: "On Cosmos’s home page, fall 2025" };
const HOME_PAGE = { last: "On Cosmos’s home page" };
const b = (id: string, name: string, aisle: AisleId, about: Partial<Pick<Brand, "also" | "slips" | "is" | "last">>, ...posted: Posted[]): Brand => ({ id, name, aisle, also: "", slips: "", is: "", ...about, posted });

/** Everything a row says: whose it is, its name, size, scent and kind. One that comes in several scents is a row for each. Every Mentos is "mints", whatever its flavor. */
export const says = (brand: Brand, item: Posted): string[] =>
  (item.kinds?.split(", ") ?? [""]).map((kind) => [brand.name, item.name, item.size, kind, brand.is, brand.id === "mentos" ? "" : item.is].filter(Boolean).join(" "));

const CEREAL = "cereal breakfast";

/** In the order they stand on the wall: mixed, so any screenful shows the range. */
export const BRANDS: Brand[] = [
  b("lysol", "Lysol", "clean", { slips: "lisol,lysal,lysoll,lyson" }, p("Disinfectant Spray", "disinfectant cleaner cleaning surface bathroom"), p("Hand soap", "handwash wash liquid")),
  b("skittles", "Skittles", "candy", { slips: "skitles,skittels" }, p("Skittles", "candy fruit chews")),
  b(
    "best-foods",
    "Best Foods",
    "pantry",
    {},
    p("Real Mayonnaise, squeeze bottle", "mayo mayonnaise condiment spread"),
    p("Real Mayonnaise, jar", "mayo mayonnaise condiment spread"),
  ),
  b("tresemme", "TRESemmé", "care", { slips: "tresseme,tresemmy,tressemme,tresemi,tresame" }, p("Keratin Smooth shampoo", "shampoo hair")),
  b("cinnamon-toast-crunch", "Cinnamon Toast Crunch", "pantry", { also: "CTC", slips: "cinamon,cinammon" }, p("Cinnamon Toast Crunch", `${CEREAL} cinnamon`)),
  b(
    "omo",
    "OMO",
    "clean",
    { is: "detergent laundry washing wash clothes" },
    p("Ultrafast Cleaning Liquid", "", "98.15 oz"),
    p("Lavender liquid detergent", "", "65.4 oz"),
  ),
  b("mentos", "Mentos", "candy", { slips: "mentoes,mintos", is: "candy chewy" }, p("Mint", "mints"), p("Strawberry", "mints", undefined, IN_2024), p("Green Apple", "mints", undefined, IN_2023), p("Rainbow", "mints", undefined, { last: "Posted before August 2023" })),
  b(
    "nutella",
    "Nutella",
    "pantry",
    { slips: "nuttela,nutela,nuttella" },
    p("Hazelnut spread", "chocolate spread jar"),
    p("Nutella & Go with breadsticks", "snack snacks"),
    p("B-ready", "bready snack snacks", "6 pack"),
    p("B-ready", "bready snack snacks", "15 pack"),
  ),
  b("sunsilk", "Sunsilk", "care", { slips: "sunsilck" }, p("Smooth & Manageable shampoo", "shampoo hair")),
  b("cheerios", "Cheerios", "pantry", { slips: "cherios,cheerois,cheereos" }, p("Cheerios", `${CEREAL} plain original`), p("Multi Grain Cheerios", CEREAL)),
  b(
    "dove",
    "Dove",
    "care",
    {},
    p("Beauty Bar", "barsoap soap bath"),
    p("Go Fresh bar", "barsoap soap bath"),
    p("Shea Butter bar", "barsoap soap bath"),
    p("Deep Moisture body wash", "shower gel"),
    p("Hand wash", "soap handwash liquid"),
    p("Nourishing Hand Sanitizer", "sanitizer sanitiser", undefined, IN_2024),
  ),
  b("mms", "M&M’s", "candy", { also: "MMs,M and Ms,m n ms", slips: "mnm,mnms,eminem,emandems", is: "candy chocolate chocolates" }, p("Chocolate", "plain"), p("Peanut", "")),
  b("axe", "Axe", "care", {}, p("Apollo body spray", "bodyspray")),
  b("lipton", "Lipton", "pantry", { slips: "liptons,lipten", is: "tea teabags" }, p("Yellow Label", "black plain", "25 bags"), p("Black Tea Mint", "", "25 bags"), p("Black Tea Cardamom", "", "25 bags"), p("Black Tea bags", "plain", "100 bags", IN_2024)),
  b("snickers", "Snickers", "candy", { slips: "snikers", is: "candy chocolate chocolates" }, p("Snickers bar", "candybar")),
  b("persil", "Persil", "clean", { slips: "persill,pursil,percil,presil", is: "detergent laundry washing wash clothes" }, p("Sensitive liquid detergent", "", undefined, BANNER)),
  b("trolli", "Trolli", "candy", { slips: "trolly,troli", is: "candy gummy gummi gummies" }, p("Classic Bears", "gummy fruit")),
  b("st-ives", "St. Ives", "care", { also: "Saint Ives", slips: "st yves", is: "skin" }, p("Fresh Skin scrub", "face"), p("Gentle Smoothing scrub", "face"), p("Soothing body lotion", "moisturizer cream")),
  b("kinder", "Kinder", "candy", { slips: "kindr", is: "chocolate chocolates candy" }, p("Bueno", "candybar"), p("Bueno White", "candybar")),
  b("trix", "Trix", "pantry", {}, p("Trix", CEREAL)),
  b("rexona", "Rexona", "care", { slips: "rexena,rexsona,roxona" }, p("Deodorant stick", "deodorant antiperspirant", undefined, BANNER)),
  b("starburst", "Starburst", "candy", { slips: "starbust" }, p("Original", "candy fruit chews"), p("Tropical, Sharing Size", "candy fruit chews", undefined, IN_2023)),
  b("vaseline", "Vaseline", "care", { slips: "vasoline,vaselin,vasaline", is: "skin" }, p("Petroleum jelly, jar", ""), p("Petroleum jelly, tube", "", undefined, IN_2024), p("Hair Care shampoo", "hair")),
  b("suave", "Suave", "care", { slips: "suav,swave,suavey", is: "" }, p("Wild Cherry Blossom shampoo", "hair"), p("Almond & Shea Butter conditioner", "hair", undefined, IN_2024), p("Aloe & Waterlily conditioner", "hair", undefined, IN_2024), p("Hand sanitizer", "sanitiser gel"), p("Deep Moisture shampoo", "hair", undefined, HOME_PAGE), p("Suave Kids", "kids shampoo, shampoo, hair", undefined, BANNER)),
  b("sunlight", "Sunlight", "clean", { slips: "sunlite" }, p("Dishwashing liquid", "dish soap", undefined, BANNER)),
  b("skyflakes", "SkyFlakes", "pantry", { also: "M.Y. San,Monde,Monde M.Y. San", slips: "skyflaks", is: "crackers biscuits snack snacks saltines" }, p("Crackers", "plain", undefined, IN_2024), p("Crackers, single pack", "plain")),
  b("sour-patch-kids", "Sour Patch Kids", "candy", { also: "SPK,Sour Patch", is: "candy gummy gummi gummies sour" }, p("Watermelon", "fruit")),
  b("air-wick", "Air Wick", "clean", { slips: "airwik,airwix,air wic", is: "air freshener fragrance scent spray room bathroom" }, p("Fresh New Day air freshener", "", undefined, { kinds: "Apple Cinnamon Medley, Fresh Waters, Lavender & Chamomile, Fresh Linen, Mango & Hibiscus", ...IN_2024 })),
  b("dentyne", "Dentyne", "candy", { slips: "dentine,dentin,dentyn", is: "gum chewing" }, p("Ice Arctic Chill", ""), p("Ice Peppermint", "mint", "9 packs of 16")),
  b("comfort", "Comfort", "clean", { slips: "confort,comfert" }, p("Kiss of Flowers fabric conditioner", "laundry clothes", undefined, BANNER)),
  b("hersheys", "Hershey’s", "candy", { slips: "hersey,herseys,hershy,hershys,hershies", is: "candy chocolate chocolates" }, p("Chocolate bar", "chocolate")),
  b("lifebuoy", "Lifebuoy", "care", { slips: "lifeboy,lifebouy,life boy" }, p("Hand wash", "soap handwash liquid")),
  b("lucky-charms", "Lucky Charms", "pantry", {}, p("Lucky Charms", CEREAL)),
  b("cream-silk", "Cream Silk", "care", { slips: "creme silk" }, p("Standout Straight conditioner", "hair"), p("Triple Keratin Rescue conditioner", "hair", undefined, BANNER)),
  b(
    "tropigo-hawaii",
    "TropiGo Hawai’i",
    "candy",
    { also: "TropiGo", slips: "tropico", is: "candy gummy gummi fruit", last: "2023 and 2024" },
    p("Mango gummies", "142 g", "5 oz"),
    p("Passion Fruit gummies", "142 g", "5 oz"),
    p("Plum “Ume” gummies", "142 g", "5 oz", IN_2023),
    p("Pineapple gummies", "142 g", "5 oz", IN_2023),
    p("Lychee gummies", "142 g", "5 oz", IN_2023),
  ),
  // Raffaello is a Ferrero name, so the list and the message say Ferrero.
  b("ferrero-rocher", "Ferrero", "candy", { also: "Ferrero Rocher", slips: "ferero,ferraro,fererro,ferrerro", is: "candy chocolate chocolates hazelnut" }, p("Ferrero Rocher", ""), p("Grand Ferrero Rocher", "", undefined, IN_2023), p("Raffaello", "rafaello raffaelo coconut", undefined, { ...IN_2023, own: true })),
  b("lever-2000", "Lever 2000", "care", { also: "Lever", slips: "leaver" }, p("Bar soap", "barsoap soap bath", undefined, HOME_PAGE)),
  b("golden-grahams", "Golden Grahams", "pantry", { also: "Golden Graham" }, p("Golden Grahams, Family Size", CEREAL)),
  b("lime-a-way", "Lime-A-Way", "clean", { also: "Lime Away", is: "bathroom cleaning clean cleaner lime remover limescale descaler" }, p("Toilet Bowl Cleaner", ""), p("Trigger spray cleaner", "", undefined, IN_2023)),
  b("reeses", "Reese’s", "candy", { slips: "reeces,reesees,reesie", is: "candy chocolate chocolates" }, p("2 Peanut Butter Cups", "", "42 g")),
  b("chex-mix", "Chex Mix", "pantry", { also: "Chex" }, p("Traditional", "snack snacks snackmix")),
  b("trident", "Trident", "candy", { slips: "tridant,tridnet", is: "gum chewing" }, p("Perfect Peppermint", "mint"), p("Original Flavor", ""), p("Watermelon Twist", "", undefined, IN_2023), p("White Spearmint", "mint", "9 packs of 16", { last: "Posted before August 2023" })),
  b("cocoa-puffs", "Cocoa Puffs", "pantry", { also: "Coco Puffs" }, p("Cocoa Puffs", `${CEREAL} chocolate`)),
  b("efrutti", "eFrutti", "candy", { slips: "efruti,e fruity,efruity", is: "candy gummy gummies" }, p("Hot Dog gummi candy", ""), p("Mini Burger gummi candy", "", undefined, IN_2023)),
  b("betty-crocker", "Betty Crocker", "pantry", { slips: "betty croker,bety crocker" }, p("Complete Pancake Mix, Original", "pancakes batter"), p("Complete Pancake Mix, Buttermilk", "pancakes batter")),
  b("mars", "Mars", "candy", { is: "chocolate candy" }, p("Mars bar", "candybar"), p("Milky Way", "milkyway candybar", undefined, { own: true })),
];

/** "Mentos Green Apple", but "Milky Way" and "Golden Grahams, Family Size". */
export const fullName = (brand: Brand, { name, own }: Posted) => (own || name.includes(brand.name) ? name : `${brand.name} ${name}`);

export const byId = new Map(BRANDS.map((brand) => [brand.id, brand]));

export const CONTACT = { label: "Cosmos Distributing", email: "sales@cosmosdistributing.com", phone: "(671) 477-5973" };
