export type AisleId = "candy" | "pantry" | "care" | "clean";

export interface Posted {
  name: string;
  /** Only when a post or shelf sign gave one that can be trusted. */
  size?: string;
  /** What a buyer would call it, for search. Never shown. */
  is: string;
}

export interface Brand {
  /** Also the pack drawing's id. */
  id: string;
  name: string;
  aisle: AisleId;
  /** Its other real names, for search. Commas between them. */
  also: string;
  /** Slips worth catching outright. */
  slips: string;
  /** Who makes it. */
  maker: string;
  /** What it is, when no single product says so. */
  is: string;
  /** When Cosmos last posted it, if that was a good while ago. */
  last?: string;
  /** Products Cosmos has posted, or pictures on its brands page. */
  posted: Posted[];
}

export const AISLES: { id: AisleId; title: string; line: string; packs: string[] }[] = [
  { id: "candy", title: "Candy and gum", line: "Sixteen names, from Hershey’s to Dentyne.", packs: ["trolli", "hersheys", "mms"] },
  { id: "pantry", title: "Breakfast and pantry", line: "Six cereals, pancake mix, mayonnaise, tea and crackers.", packs: ["cheerios", "best-foods", "lipton"] },
  { id: "care", title: "Hair and skin", line: "Shampoo, conditioner, hand wash and petroleum jelly.", packs: ["sunsilk", "dove", "tresemme", "lifebuoy"] },
  { id: "clean", title: "Cleaning and laundry", line: "Disinfectant, detergent, toilet bowl cleaner and air freshener.", packs: ["lysol", "omo", "lime-a-way", "air-wick"] },
];

const p = (name: string, is: string, size?: string): Posted => ({ name, is, size });
const b = (id: string, name: string, aisle: AisleId, about: Partial<Pick<Brand, "also" | "slips" | "maker" | "is" | "last">>, ...posted: Posted[]): Brand => ({ id, name, aisle, also: "", slips: "", maker: "", is: "", ...about, posted });

const MILLS = "General Mills";
const CEREAL = "cereal breakfast";

/** In the order they stand on the wall: mixed, so any screenful shows the range. */
export const BRANDS: Brand[] = [
  b("lysol", "Lysol", "clean", { slips: "lisol,lysal,lysoll,lyson", maker: "Reckitt" }, p("Disinfectant Spray", "disinfectant cleaner cleaning surface"), p("Hand soap", "handwash wash liquid")),
  b("skittles", "Skittles", "candy", { slips: "skitles,skittels", maker: "Mars" }, p("Skittles", "candy fruit chews")),
  b(
    "best-foods",
    "Best Foods",
    "pantry",
    { maker: "Unilever" },
    p("Real Mayonnaise, squeeze bottle", "mayo mayonnaise condiment spread"),
    p("Real Mayonnaise, jar", "mayo mayonnaise condiment spread"),
  ),
  b("tresemme", "TRESemmé", "care", { slips: "tresseme,tresemmy,tressemme,tresemi,tresame", maker: "Unilever" }, p("Keratin Smooth shampoo", "shampoo hair")),
  b("cinnamon-toast-crunch", "Cinnamon Toast Crunch", "pantry", { also: "CTC", slips: "cinamon,cinammon", maker: MILLS }, p("Cinnamon Toast Crunch", CEREAL)),
  b(
    "omo",
    "OMO",
    "clean",
    { maker: "Unilever", is: "laundry detergent washing clothes" },
    p("Ultrafast Cleaning Liquid", "", "98.15 oz"),
    p("Lavender liquid detergent", "", "65.4 oz"),
  ),
  b("mentos", "Mentos", "candy", { slips: "mentoes,mintos", is: "candy chewy" }, p("Mint", "mints peppermint"), p("Strawberry", "mints"), p("Green Apple", "mints"), p("Rainbow", "mints")),
  b(
    "nutella",
    "Nutella",
    "pantry",
    { slips: "nuttela,nutela,nuttella", maker: "Ferrero" },
    p("Hazelnut spread", "chocolate spread"),
    p("Nutella & Go with breadsticks", "snack snacks"),
    p("B-ready", "bready snack snacks", "6 pack"),
    p("B-ready", "bready snack snacks", "15 pack"),
  ),
  b("sunsilk", "Sunsilk", "care", { slips: "sunsilck", maker: "Unilever" }, p("Smooth & Manageable shampoo", "shampoo hair")),
  b("cheerios", "Cheerios", "pantry", { slips: "cherios,cheerois,cheereos", maker: MILLS }, p("Cheerios", CEREAL), p("Multi Grain Cheerios", CEREAL)),
  b(
    "dove",
    "Dove",
    "care",
    { maker: "Unilever" },
    p("Beauty Bar", "barsoap soap bath"),
    p("Go Fresh bar", "barsoap soap bath"),
    p("Shea Butter bar", "barsoap soap bath"),
    p("Deep Moisture body wash", "shower gel"),
    p("Hand wash", "soap handwash liquid"),
    p("Nourishing Hand Sanitizer", "sanitizer sanitiser"),
  ),
  b("mms", "M&M’s", "candy", { also: "MMs,M and Ms", slips: "mnm,mnms,m n ms,eminem,emandems", maker: "Mars", is: "candy chocolate chocolates" }, p("Chocolate", "plain"), p("Peanut", "")),
  b("axe", "Axe", "care", { maker: "Unilever" }, p("Apollo body spray", "bodyspray")),
  b("lipton", "Lipton", "pantry", { slips: "liptons,lipten", is: "tea teabags" }, p("Yellow Label", "black", "25 bags"), p("Black Tea Mint", "", "25 bags"), p("Black Tea Cardamom", "", "25 bags"), p("Black Tea bags", "", "100 bags")),
  b("snickers", "Snickers", "candy", { slips: "snicker,snikers", maker: "Mars", is: "candy chocolate chocolates" }, p("Snickers bar", "candybar")),
  b("trolli", "Trolli", "candy", { slips: "trolly,trolley,troli", is: "candy gummy gummi gummies" }, p("Classic Bears", "gummy")),
  b("st-ives", "St. Ives", "care", { also: "Saint Ives", slips: "st yves", maker: "Unilever", is: "skin" }, p("Fresh Skin scrub", "face apricot"), p("Gentle Smoothing scrub", "face"), p("Soothing body lotion", "moisturizer cream")),
  b("kinder", "Kinder", "candy", { slips: "kindr", maker: "Ferrero", is: "chocolate chocolates candy" }, p("Bueno", "candybar"), p("Bueno White", "candybar")),
  b("trix", "Trix", "pantry", { slips: "tricks", maker: MILLS }, p("Trix", CEREAL)),
  b("starburst", "Starburst", "candy", { slips: "starbust", maker: "Mars" }, p("Original", "candy fruit chews"), p("Tropical, Sharing Size", "candy fruit chews")),
  b("vaseline", "Vaseline", "care", { slips: "vasoline,vaselin,vasaline", maker: "Unilever", is: "skin" }, p("Petroleum jelly, jar", ""), p("Petroleum jelly, tube", ""), p("Hair Care shampoo", "hair")),
  b("suave", "Suave", "care", { slips: "suav,swave,suavey", maker: "Unilever", is: "" }, p("Wild Cherry Blossom shampoo", "hair"), p("Almond & Shea conditioner", "hair"), p("Aloe & Waterlily", ""), p("Hand sanitizer", "sanitiser gel")),
  b("skyflakes", "SkyFlakes", "pantry", { also: "M.Y. San,Monde,Monde M.Y. San", slips: "skyflake,skyflaks", is: "crackers biscuits snack snacks saltines" }, p("Crackers, single pack", ""), p("Crackers", "", "10 single packs")),
  b("sour-patch-kids", "Sour Patch Kids", "candy", { also: "SPK", maker: "Mondelez", is: "candy gummy gummi gummies" }, p("Watermelon", "")),
  b("air-wick", "Air Wick", "clean", { slips: "airwik,airwix,air wic", maker: "Reckitt", is: "air freshener fragrance scent spray room" }, p("Air freshener", ""), p("Lavender air freshener", ""), p("Fresh New Day air freshener", "")),
  b("dentyne", "Dentyne", "candy", { slips: "dentine,dentin,dentyn", maker: "Mondelez", is: "gum chewing" }, p("Ice Arctic Chill", ""), p("Ice Peppermint", "mint", "9 packs of 16")),
  b("hersheys", "Hershey’s", "candy", { slips: "hersey,herseys,hershy,hershys,hershies", is: "candy chocolate chocolates" }, p("Chocolate bar", "chocolate")),
  b("lifebuoy", "Lifebuoy", "care", { slips: "lifeboy,lifebouy,life boy", maker: "Unilever" }, p("Hand wash", "soap handwash liquid antibacterial")),
  b("lucky-charms", "Lucky Charms", "pantry", { maker: MILLS }, p("Lucky Charms", CEREAL)),
  b("cream-silk", "Cream Silk", "care", { slips: "creme silk", maker: "Unilever" }, p("Standout Straight conditioner", "hair")),
  b(
    "tropigo-hawaii",
    "TropiGo Hawai’i",
    "candy",
    { slips: "tropico,tropigo hawaii", is: "candy gummy gummi fruit", last: "early 2024" },
    p("Mango gummies", "142 g", "5 oz"),
    p("Passion Fruit gummies", "142 g", "5 oz"),
    p("Plum “Ume” gummies", "142 g", "5 oz"),
    p("Pineapple gummies", "142 g", "5 oz"),
    p("Lychee gummies", "142 g", "5 oz"),
  ),
  // Raffaello is a Ferrero name, so the list and the message say Ferrero.
  b("ferrero-rocher", "Ferrero", "candy", { also: "Ferrero Rocher", slips: "ferero,ferraro,fererro,ferrerro", is: "candy chocolate chocolates hazelnut" }, p("Ferrero Rocher", ""), p("Grand Ferrero Rocher", ""), p("Raffaello", "rafaello raffaelo coconut")),
  b("golden-grahams", "Golden Grahams", "pantry", { also: "Golden Graham", maker: MILLS }, p("Golden Grahams, Family Size", CEREAL)),
  b("lime-a-way", "Lime-A-Way", "clean", { also: "Lime Away", maker: "Reckitt", is: "bathroom cleaning lime remover limescale descaler" }, p("Toilet Bowl Cleaner", ""), p("Trigger spray cleaner", "")),
  b("reeses", "Reese’s", "candy", { slips: "reeces,reesees,reesie", maker: "Hershey’s,Hershey", is: "candy chocolate" }, p("2 Peanut Butter Cups", "", "42 g")),
  b("chex-mix", "Chex Mix", "pantry", { also: "Chex", maker: MILLS }, p("Traditional", "snack snacks snackmix")),
  b("trident", "Trident", "candy", { slips: "tridant,tridnet", maker: "Mondelez", is: "gum chewing" }, p("Perfect Peppermint", "mint"), p("Original Flavor", ""), p("Watermelon Twist", ""), p("White Spearmint", "mint", "9 packs of 16")),
  b("cocoa-puffs", "Cocoa Puffs", "pantry", { also: "Coco Puffs", slips: "coco puff", maker: MILLS }, p("Cocoa Puffs", CEREAL)),
  b("efrutti", "eFrutti", "candy", { slips: "efruti,e fruity,efruity", is: "candy gummy gummies" }, p("Hot Dog gummi candy", ""), p("Mini Burger gummi candy", "")),
  b("betty-crocker", "Betty Crocker", "pantry", { slips: "betty croker,bety crocker", maker: MILLS }, p("Complete Pancake Mix, Original", "pancakes batter"), p("Complete Pancake Mix, Buttermilk", "pancakes batter")),
  b("mars", "Mars", "candy", { is: "chocolate candy" }, p("Mars bar", "candybar"), p("Milky Way", "milkyway candybar")),
];

export const byId = new Map(BRANDS.map((brand) => [brand.id, brand]));

export const CONTACT = { label: "Cosmos Distributing", email: "sales@cosmosdistributing.com", phone: "(671) 477-5973" };
