import { fold } from "../../kit/search";
import { afterwards, askMaker, askPartner, makerId, QUESTION, type Ask, type Need, type Want } from "./ask";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type LayerId, type Product } from "./data";
import { allOfIt, AMOUNT, asSome, capital, closest, isPlural, isQuestion, isSize, SAME, say, single, thing, tidy, typed, unit, visible, withoutPrice } from "./words";

/** Somewhere to go when what a buyer types isn't one of the listed items. */
export interface Lead {
  title: string;
  action: string;
  to?: string;
  ask?: Ask;
}

export interface Found {
  /** Everything that is what they asked for. */
  items: Product[];
  /** Close to it, but not it. Listed under its own heading and never counted. */
  related: Product[];
  leads: Lead[];
  /** One line on why the list looks the way it does. */
  note?: string;
  /** Said in place of "No exact match". */
  heading?: string;
  /** The leads are for something that isn't on the item list, not for a page or a service. */
  unlisted?: boolean;
  /** The message about the search as a whole, in their words. */
  ask?: Ask;
  /** The layer to list first. */
  first?: LayerId;
  /** The item they named in full. */
  top?: Product;
  /** What to carry along when they ask about one item. */
  want?: Want;
  /** What to call the related items, and what to say about them. */
  relatedAs?: { title?: string; note?: string };
  /** Nothing in it could be read as a word: an emoji, or punctuation. */
  unread?: boolean;
}

const words = (list: string) => new Set(list.split(" "));

/* ---------- What each item is ---------- */

/** Other words for an item, each taken from its own product page. Only for finding it; none of this is shown. */
const ALSO: Record<string, string> = {
  "lavazza-super-crema": "espresso",
  "lavazza-filtro-classico": "robusta",
  "lavazza-dek-decaf-espresso": "robusta",
  "black-label": "organic dark roast house",
  "kona-fancy": "arabica medium roast",
  "jamaican-blue-mountain": "arabica medium roast",
  "decaf-colombian-supremo": "arabica medium roast",
  "colombian-supremo": "arabica medium roast",
  "french-roast-dark-italian": "arabica",
  "100-crushed-strawberry-banana": "puree fruit",
  "100-crushed-strawberry": "puree fruit",
  "100-crushed-mango": "puree fruit",
  "hot-cocoa": "chocolate",
  "belgian-hot-chocolate": "dark",
  "pb2-original-powdered-peanut-butter": "pb",
  "aiya-matcha-zen-cafe-blend": "green japanese latte",
  "tiger-spice-chai": "chaitea",
  "japanese-sencha-tea-box-of-50": "green",
  "organic-spring-jasmine": "green",
  "english-breakfast": "black",
  "organic-breakfast": "black",
  "organic-earl-grey": "black",
  "plain-black-pekoe-tea-1-gallon": "organic iced",
  "shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20": "black",
  "shangri-la-tropical-passion-iced-tea-1-gallon-box-of-20": "black",
  "chamomile-citrus": "herbal",
  "wild-berry-hibiscus": "herbal",
  "honeydew-creme": "melon",
  watermelon: "melon",
};

/** Near enough to list as related, and no nearer. */
const NEAR: Record<string, string> = {
  "mango-passion-lotus-fruit-fusion-concentrate": "energydrink puree",
  "strawberry-lotus-fruit-fusion-concentrate": "energydrink puree",
  "lavazza-dek-decaf-espresso": "cappuccino arabica italian italy",
  "lavazza-filtro-classico": "arabica italian italy",
  "lavazza-gran-espresso": "cappuccino italian italy",
  "lavazza-super-crema": "cappuccino italian italy",
  "caramel-latte": "arabica",
  "kona-fancy": "hawaii hawaiian",
  "kona-mocha": "hawaii hawaiian",
  "tart-culture": "cappuccino",
  "red-velvet": "cappuccino",
  "toasted-pistachio": "cappuccino",
  "extreme-toffee-coffee": "cappuccino",
  "chamomile-citrus": "decaf",
  "wild-berry-hibiscus": "decaf",
  "belgian-hot-chocolate": "cocoa",
  "puremade-dark-chocolate-sauce": "mocha",
  "pb2-original-powdered-peanut-butter": "protein",
  "thai-tea": "milktea black",
  "green-tea-matcha": "milktea latte",
  "aiya-matcha-zen-cafe-blend": "milktea",
  "tiger-spice-chai": "milktea black latte",
  taro: "milktea ube",
};

const TOKENS = new Map(
  PRODUCTS.map((p) => {
    const family = `${/(straw|rasp|blue)berry/i.test(p.name) ? "berry" : ""} ${/hazelnut/i.test(p.name) ? "nut" : ""} ${p.group === "Puremade Zero Sugar" ? "sugarfree" : ""}`;
    return [
      p,
      {
        name: tidy(p.name),
        own: tidy(`${p.name} ${p.brand} ${p.group.replace(/ Syrups$| Sauces$/, "")} ${ALSO[p.id] ?? ""} ${family}`),
        near: tidy(`${NEAR[p.id] ?? ""} ${p.group === "Sugar Free Syrups" ? "zerosugar" : ""}`),
        pack: tidy(p.pack.replace("beans", "bean").replace(" cup each", "")),
      },
    ] as const;
  }),
);
const tokens = (p: Product) => TOKENS.get(p)!;

/** These begin another word without being the start of it. */
const FALSE_START: Record<string, RegExp> = {
  ice: /^iced/, honey: /^honeydew/, jam: /^jamaican/, can: /^candy/, cans: /^candy/, juice: /^juicer/, pop: /^popping/, straw: /^strawberr/, straws: /^strawberr/, water: /^watermelon/,
  pea: /^pea(ch|nut)/, tart: /^tarts/, sugar: /^sugarfree/, car: /^caramel/, rob: /^robusta/, men: /^men/, ham: /./, bun: /./, corn: /./, bar: /./, straight: /./, cap: /^cappuccine/, pan: /./, pin: /^pineapple/, ban: /^banana/,
};

/** Does any of these begin with this word? With `whole`, it has to be the word itself, in singular or plural. */
function hit(list: string[], word: string, whole = false): boolean {
  const forms = [word, single(word), SAME[word] ?? word];
  return list.some((t) => forms.some((form) => t === form || single(t) === form || (!whole && t.startsWith(form) && !FALSE_START[word]?.test(t))));
}

/* ---------- Kinds: "syrups" is a sort of thing, not a name ---------- */

type Grade = 0 | 1 | 2;
const SAUCES = "Puremade Sauces";
const inLayer = (id: LayerId) => (p: Product): Grade => (p.layer === id ? 2 : 0);

/** 2 when it is one, 1 when it's close. `alone` when nothing else says which. */
const KINDS: Record<string, (p: Product, alone: boolean) => Grade> = {
  syrup: (p) => (p.layer !== "syrup" ? 0 : p.group === SAUCES ? 1 : 2),
  sauce: (p, alone) => (p.group === SAUCES ? 2 : p.layer === "syrup" && !alone ? 1 : 0),
  flavor: inLayer("syrup"),
  coffee: (p) => (p.layer === "coffee" ? 2 : p.group === "Blended Coffee" ? 1 : 0),
  tea: (p, alone) => (p.layer === "tea" ? 2 : p.group !== "Blended Tea" ? 0 : alone ? 1 : 2),
  espresso: (p) => (hit(tokens(p).own, "espresso", true) ? 2 : 0),
  bean: inLayer("coffee"),
  wholebean: inLayer("coffee"),
  smoothie: (p) => (p.layer === "smoothie" ? 2 : p.brand === "Dr. Smoothie" || p.id === "tart-culture" ? 1 : 0),
  base: inLayer("smoothie"),
  concentrate: (p) => (hit(tokens(p).name, "concentrate") ? 2 : 0),
  puree: (p) => (hit(tokens(p).own, "puree") ? 2 : hit(tokens(p).near, "puree") ? 1 : 0),
  frappe: (p) => (p.layer !== "frappe" ? 0 : p.group === "Add-ins" ? 1 : 2),
  powder: inLayer("frappe"),
  mix: (p) => (p.layer !== "frappe" ? 0 : p.group === "Add-ins" ? 1 : 2),
  latte: (p) => (hit(tokens(p).own, "latte") ? 2 : hit(tokens(p).near, "latte") ? 1 : 0),
  addin: (p) => (p.group === "Add-ins" ? 2 : 0),
};
/** "curtis" is enough to mean Wilbur Curtis; "turbo" could be either of two. */
const MAKER_ALIAS: Record<string, string> = { curtis: "Wilbur Curtis", wilbur: "Wilbur Curtis", coupe: "Robot Coupe" };
const makerIn = (all: string[]) =>
  MACHINE_BRANDS.find((name) => tidy(name).every((w) => all.some((t) => t === w || (w.length > 4 && t.length > 4 && t.startsWith(w))))) ?? all.map((w) => MAKER_ALIAS[w]).find(Boolean);

const LAYER_WORD: Record<string, LayerId> = {
  coffee: "coffee", espresso: "coffee", bean: "coffee", wholebean: "coffee", tea: "tea", smoothie: "smoothie", syrup: "syrup", sauce: "syrup", frappe: "frappe", powder: "frappe", latte: "frappe",
};

/** "coff" already means coffee while it's being typed. */
function kindOf(word: string): string | undefined {
  const one = SAME[word] ?? single(word);
  if (one in KINDS) return one;
  return word.length > 3 ? Object.keys(KINDS).find((k) => k.startsWith(word)) : undefined;
}

/* ---------- Diet: only what a product's own page says ---------- */

/** `listed`: some pages publish the opposite, so "don't say" would be wrong. */
const DIET: Record<string, { say: string; ids: string[]; near?: string[]; listed?: boolean }> = {
  vegan: { say: "vegan", ids: ["mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate"] },
  glutenfree: {
    say: "gluten free",
    ids: [
      "mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate", "vanilla-whey-protein", "chocolate-whey-protein", "cafe-caramel-latte",
      "extreme-toffee-coffee", "tart-culture", "red-velvet", "toasted-pistachio",
    ],
  },
  caffeinefree: { say: "caffeine free", ids: ["tart-culture", "red-velvet", "wild-berry-hibiscus", "chamomile-citrus"], near: ["decaf-colombian-supremo", "lavazza-dek-decaf-espresso"] },
  lactosefree: { say: "lactose free", ids: ["tart-culture"] },
  fatfree: { say: "fat free", ids: ["vanilla-whey-protein", "chocolate-whey-protein", "tart-culture", "hot-cocoa"] },
  noaddedsugar: { say: "no added sugar", ids: ["vanilla-whey-protein", "chocolate-whey-protein"] },
  dairyfree: { say: "dairy free", ids: [], listed: true },
  nutfree: { say: "nut free", ids: [], listed: true },
  soyfree: { say: "soy free", ids: [], listed: true },
  halal: { say: "halal", ids: [] },
  kosher: { say: "kosher", ids: [] },
  keto: { say: "keto", ids: [] },
  paleo: { say: "paleo", ids: [] },
  vegetarian: { say: "vegetarian", ids: [] },
  plantbased: { say: "plant based", ids: [] },
  nongmo: { say: "non-GMO", ids: [] },
  lowfat: { say: "low fat", ids: [] },
  lowcarb: { say: "low carb", ids: [] },
  lowcalorie: { say: "low calorie", ids: [] },
  lowsugar: { say: "low sugar", ids: [] },
};
const NO_WORD = "The product pages don’t say. Ask us.";
/** Pages that list milk or dairy among the ingredients. */
const MILK = words("thai-tea green-tea-matcha java-chip puremade-white-chocolate-sauce puremade-caramel-sauce");
const factWord = (word: string) => (/^calorie/.test(word) ? "calories" : /^nutrition/.test(word) ? "nutrition facts" : /^allerg/.test(word) ? "allergens" : /^caffeine/.test(word) ? "caffeine amounts" : /^sugar/.test(word) ? "sugar amounts" : "ingredients");
const DIET_FACTS = words("allergen allergens allergy allergies ingredient ingredients nutrition nutritional calorie calories caffeine sugarcontent");

/* ---------- Things to ask about ---------- */

const PLACES: Record<string, string> = {
  saipan: "Saipan", tinian: "Tinian", rota: "Rota", cnmi: "the CNMI", palau: "Palau", koror: "Koror", fsm: "the FSM", micronesia: "Micronesia", chuuk: "Chuuk", pohnpei: "Pohnpei", yap: "Yap", kosrae: "Kosrae",
};
const VILLAGES: Record<string, string> = {
  tamuning: "Tamuning", dededo: "Dededo", yigo: "Yigo", mangilao: "Mangilao", barrigada: "Barrigada", hagatna: "Hagåtña", agana: "Hagåtña", tumon: "Tumon", hagat: "Hågat", agat: "Hågat", santarita: "Santa Rita", talofofo: "Talo’fo’fo",
  inarajan: "Inalåhan", merizo: "Malesso’", umatac: "Humåtak", yona: "Yona", sinajana: "Sinajana", piti: "Piti", asan: "Asan", chalanpago: "Chalan Pago", harmon: "Harmon",
};

/** Places people here order from that the business doesn't say it delivers to. */
const FAR: Record<string, string> = {
  marshalls: "the Marshall Islands", majuro: "Majuro", kwajalein: "Kwajalein", honolulu: "Honolulu", oahu: "Oahu", maui: "Maui", philippines: "the Philippines", manila: "Manila", cebu: "Cebu", japan: "Japan", okinawa: "Okinawa", korea: "Korea", taiwan: "Taiwan", samoa: "Samoa", nauru: "Nauru", kiribati: "Kiribati", fiji: "Fiji",
};
const DELIVERY = words("delivery deliver delivers delivered deliveries delivering shipping ship ships shipped freight");
const PRICE = words("price prices pricing cost costs");
/** Said about a machine that has stopped working. None of them is a misspelling. */
const FAULTS = words("leaking leaks leak leaky broken broke clogged clog jammed jam stuck noise noises noisy loud error errors fault faulty overheating overheats burning burnt smoke smoking spark sparking tripping dead died dripping cracked blocked pressure problem problems issue issues heating heats cooling cools warming grinding brewing steaming turning starting spinning pumping dispensing blending freezing power sound weird strange acting order malfunctioning");
const SERVICE = words("service services servicing serviced repair repairs repaired repairing fix fixed fixing broken broke maintenance technician technicians install installed installer installation installing descale");
const PARTS = words("part parts gasket gaskets wand wands portafilter portafilters grouphead seal seals blade blades burr burrs hopper hoppers knob knobs pitcher pitchers");
const MACHINES = words(
  "machine machines maker makers equipment icemachine icemachines blender blenders oven ovens grinder grinders refrigerator refrigerators refrigeration fridge fridges freezer freezers juicer juicers dispenser dispensers kettle kettles scale scales toaster toasters dishwasher dishwashers warmer warmers boiler boilers frother frothers steamer steamers brewer brewers vitamix blendtec marzocco simonelli mahlkonig bunn hoshizaki manitowoc breville jura fetco microwave microwaves chiller chillers sealer sealers",
);
/** Said along with a machine, a part or a repair. */
const MACHINE_WORDS = words("coffee espresso tea latte cappuccino bean la nuova commercial rapid turbo ice iced hot water milk steam undercounter drip smoothie food processor automatic super fully used new second hand double single high speed bar replacement spare model filter processors cooler coolers cold display cafe commercial");

const CUPS = words("cups cup napkins napkin tumblers tumbler jackets jacket sleeves sleeve");
/** What cafés buy by the case and the public list leaves out. */
const GOODS = words(
  `boba tapioca pearls bubble straws straw lids lid filters filter kcups keurig pods pod capsules capsule nespresso sugar sugars sweeteners sweetener splenda stevia agave honey stirrers stirrer stir packaging containers container ${[...CUPS].join(" ")} ${PARTNERS.map((name) => tidy(name).join("")).join(" ")}`,
);
const GOODS_WORDS = words(
  `${[...GOODS].join(" ")} popping milk tea coffee espresso smoothie boxes box bags bag cases case pack packets sticks cubes cane raw white brown liquid paper plastic bubble drinking compostable eco biodegradable dome flat basket cone water brewer machine single serve lavazza wooden wood disposable cold hot iced branded clear small medium large togo takeout takeaway java cocktail cafe kraft custom printed logo print printing branding dinner beverage insulated your our with name`,
);
const PRINT = words("print prints printing printed logo logos branding branded custom customized");
/** Bags and boxes are packaging only when these are all that comes with them. */
const PACKAGING_WORDS = words("bag bags box boxes paper kraft togo takeout takeaway gift bakery pastry printed custom branded logo print printing food plastic coffee cup cups");

const ORDERING = words("order orders ordering checkout cart online");
const CONTACT = words("hours hour address phone email location located directions open opening close closes closed closing saturday sunday contact map number parking whatsapp fax");
/** Only about opening hours when the search is: "lunch bags" isn't. */
const HOURS = words("lunch lunchtime noon 12pm midday weekend weekends weekday weekdays today tonight holiday holidays");
/** Questions about doing business, not about an item. */
const TOPICS = words(
  "wholesale training jobs job career careers hiring hire employment internship class classes course courses workshop workshops consulting consultation catalog catalogue brochure samples sample tasting tastings discount discounts promo promotion promotions sale sales deal deals payment payments invoice invoices creditcard credit terms account accounts refund refunds return returns exchange warranty warranties rental rent lease leasing financing menu menus recipe recipes pickup partnership partner distributor distributors franchise sponsorship donation donations fundraiser appointment showroom demo minimum minimums moq quote quotes giftcard event events catering resale business barista staff rewards loyalty subscription newsletter tax owner manager history expiration expiry",
);

/* ---------- Words that aren't a misspelling of anything here ---------- */

/** Said along with the thing, not the thing. */
const FILLER = words(
  "a an and or of the for with some any do does did you your u have has carry sell stock got need needs want wants would like im i am we us our my me looking look get buy buying find please thanks thank in on by per to is are there can could best cheap good guam bulk size sizes sized each supplier suppliers supply supplies cafe cafes shop store restaurant hotel blend blends hi hello hey much many how what whats which who where when it its this that these those if so also just really over under about than then there here into onto through until during while before after since without within around anything something nothing everything someone somebody anyone anybody everyone thing things one ones going come comes coming make makes making made use uses using used work works working worked ask asking tell know think time times way maybe please kindly currently regularly usually always still already again too very more most less other another same different both every all only not dont doesnt cant wont im ive id weve wed were was been being start starting business new brand people customers customer guests kids small smaller bigger biggest large little lot lots bit good ok okay safe suitable right fit fits better great nice decent high low quick friday monday tuesday wednesday thursday today tomorrow asap week next available show give send list lists selection kind kinds type types brand brands product products item items from at be yall guys free",
);
const TOPIC_WORDS = new Set([...TOPICS, ...ORDERING, ...CONTACT, ...DELIVERY, ...words("for policy policies online form account options program programs schedule fee fees service same day time times local tax exempt")]);
/** Fine to leave out when nothing says it: "hot tea" is tea. */
const SOFT = words("hot fresh premium quality gourmet drink drinks beverage beverages mix commercial real authentic instock pure restock cafe style tasting fancy favorite popular organicc");

/** Drinks they'd make, and what's on the list for making them. */
const MADE_WITH: Record<string, string> = {
  cappuccino: "espresso", americano: "espresso", macchiato: "espresso", cortado: "espresso", flatwhite: "espresso", ristretto: "espresso", affogato: "espresso",
  coldbrew: "coffee", drip: "coffee", light: "coffee", ethiopian: "coffee", ethiopia: "coffee", sumatra: "coffee", guatemala: "coffee", guatemalan: "coffee", brazilian: "coffee", brazil: "coffee", kenya: "coffee",
  oolong: "tea", rooibos: "tea", darjeeling: "tea", italiansoda: "syrup", milkshake: "frappe",
};

/** Flavors that aren't on the list. The business does source those. */
const FLAVORS = words(
  "lavender rose pumpkin pumpkinspice gingerbread ginger peppermint almond amaretto irishcream cookiescream butterscotch maple cherry lychee guava lemon lime orange grape apple pomegranate cranberry blackberry elderflower dragonfruit papaya kiwi ube pandan durian tiramisu toffee marshmallow smores eggnog cardamom turmeric tumeric sesame acai yuzu calamansi cucumber basil mochi praline chestnut walnut pecan oreo cheesecake custard tres",
);
const REAL = new Set(
  [
  ...FAULTS, ...FLAVORS, ...Object.keys(MADE_WITH), ...Object.keys(DIET), ...DIET_FACTS, ...Object.keys(PLACES), ...Object.keys(VILLAGES), ...DELIVERY, ...PRICE, ...SERVICE, ...PARTS, ...MACHINES, ...MACHINE_WORDS, ...GOODS_WORDS, ...PRINT,
  ...PACKAGING_WORDS, ...ORDERING, ...CONTACT, ...TOPICS, ...FILLER, ...SOFT, ...Object.keys(KINDS),
  ...words(
    "milktea energydrink milk creamer creamers dairy oat soy halfandhalf whippedcream icecream whip honey water soda sodas juice juices lemonade kombucha beer wine cola coke sprite pepsi redbull monster bull food snacks snack cookies cookie cake cakes muffins donuts croissants bagels bread sandwich sandwiches pastry pastries chips nuts butter cheese eggs spoons spoon forks fork knives cutlery utensils plates plate bowls bowl trays tray carriers holders racks glasses mugs mug glassware gloves towels towel soap cleaner cleaners cleaning descaler detergent tablets sanitizer brush brushes pump pumps shaker shakers pitcher pitchers tamper tampers scoop scoops thermometer timer timers whisk whisks apron aprons sign signs register receipt receipts frenchpress looseleaf chargers nitro instant medium light monin davinci ghirardelli starbucks hershey nescafe folgers illy peets lipton tazo twinings bigelow oatly nutella simple jobs salted unsweetened rice noodles spam treet chicken beef pork fish shrimp sugar salt pepper ketchup mayo mustard sauce oil flour yeast corn tortilla tacos pizza fries candy gum mints ice tape bleach paper towels tissue foam foil wrap diapers shampoo charcoal marshmallows sprinkles whey collagen creatine vitamins matches batteries furniture tables chairs truck car boat house power energy hibachi",
  ),
].flatMap((w) => [w, single(w)]),
);

/* ---------- Reading the search ---------- */

const spellable = (list: Iterable<string>) => [...new Set(list)].filter((t) => t.length > 3 && !/\d/.test(t));
const ITEM_WORDS = spellable([...PRODUCTS.flatMap((p) => tokens(p).own), ...Object.keys(KINDS), ...Object.keys(MADE_WITH).filter((w) => w.length > 5)]);
const EVERY_WORD = [...new Set(PRODUCTS.flatMap((p) => tokens(p).own))];
const MAKER_WORDS = MACHINE_BRANDS.flatMap(tidy).filter((w) => w.length > 3 && w !== "turbo");
const LEAD_WORDS = spellable([...GOODS, ...MACHINES, ...MAKER_WORDS, ...SERVICE, ...DELIVERY, ...Object.keys(PLACES), ...Object.keys(DIET), ...PRICE, ...TOPICS]);
const known = (word: string) =>
  word.length < 4 || /\d/.test(word) || REAL.has(word) || REAL.has(single(word)) || word in SAME || hit(ITEM_WORDS, word) || BREAKS.has(word) || word in FAR || HOURS.has(word) || LEAD_WORDS.some((t) => t.startsWith(word) || single(t) === single(word));

/** The words, with a misspelled one standing for the closest ones there are. */
function read(text: string): { all: string[]; forms: (word: string) => string[] } {
  const near = new Map<string, string[]>();
  const corrected = tidy(text).map((word) => {
    if (known(word)) return SAME[word] ?? word;
    for (const list of [ITEM_WORDS, LEAD_WORDS]) {
      const close = closest(list, word);
      if (close[0]) {
        near.set(close[0], close);
        return close[0];
      }
    }
    return word;
  });
  // A corrected word can complete a phrase: "glutten free".
  const all = near.size > 0 ? tidy(corrected.join(" ").replace(/(\d)p(\d)/g, "$1.$2")) : corrected;
  return { all, forms: (word) => near.get(word) ?? [word] };
}

const VESSELS: Record<string, string> = { bag: "bag", sack: "bag", box: "box", carton: "box", case: "case", jug: "jug", jar: "jar", tub: "jar", bottle: "bottle", pouch: "pouch", sachet: "pouch", teabag: "teabag" };
const vesselOf = (word: string) => VESSELS[single(word)];
const HOLDS = words("bag jar jug bottle pouch");

function sizeGrade(p: Product, word: string): Grade {
  const { pack, name } = tokens(p);
  const vessel = vesselOf(word);
  if (vessel) {
    if (hit([...name, ...pack], vessel, true)) return 2;
    if (pack.length === 0) return 1;
    // Sold by weight, and the page doesn't say what it's packed in: close, but not a match.
    return vessel === "bag" && pack.some((t) => /lb$|kg$/.test(t)) && !pack.some((t) => HOLDS.has(single(t))) ? 1 : 0;
  }
  if (/^\d+$/.test(word)) return name.includes(word) || pack.includes(`${word}ct`) ? 2 : 0;
  if (unit(word) === word) return pack.some((t) => /^\d/.test(t) && t.endsWith(word) && !/\d(?:ml|kg)$/.test(word === "l" || word === "g" ? t : "")) ? 2 : 0;
  return pack.includes(word) ? 2 : 0;
}
const measures = (word: string) => isSize(word) || vesselOf(word) !== undefined;

/** Everything that fits every word, and what comes close. */
function match(asked: string[], forms: (word: string) => string[]): { items: Product[]; related: Product[] } {
  const naming = asked.filter((w) => !measures(w));
  const grade = (p: Product): Grade => {
    const { own, near, name, pack } = tokens(p);
    let least: Grade = 2;
    for (const word of asked) {
      let best: Grade = 0;
      for (const form of forms(word)) {
        const kind = kindOf(form);
        let g: Grade = 0;
        if (kind) {
          const others = naming.filter((w) => w !== word);
          g = KINDS[kind]!(p, others.length === 0);
          if (g < 2 && others.length > 0 && hit(name, kind) && others.every((w) => forms(w).some((f) => kindOf(f) !== undefined || hit(own, f)))) g = 2;
        } else if (measures(form)) g = sizeGrade(p, form);
        else if (hit(own, form) || (form === "ground" && pack.includes("ground"))) g = 2;
        else if (hit(near, form, true)) g = 1;
        if (g > best) best = g;
      }
      if (best < least) least = best;
      if (least === 0) return 0;
    }
    return least;
  };
  const grades = PRODUCTS.map((p) => [p, grade(p)] as const);
  return { items: grades.filter(([, g]) => g === 2).map(([p]) => p), related: grades.filter(([, g]) => g === 1).map(([p]) => p) };
}

/** Words that never carry a search by themselves once the rest of it has failed. */
const WEAK = words("sugarfree zerosugar whole ground iced hot cold free sugar zero blended original classic fruit natural plain super half black white green blue red dark golden creme label tropical wild jamaican big train fusion spice crushed fancy medium roast bean butter spring");

/** Nothing fits every word, so go by the ones that name a product, then by the kind of thing it is. */
function nearest(asked: string[], forms: (word: string) => string[], byName = false): Product[] {
  const listed = (w: string) => forms(w).some((f) => PRODUCTS.some((p) => hit(tokens(p).own, f, true)));
  const names = asked.filter((w) => w.length > 2 && !measures(w) && !kindOf(w) && !WEAK.has(single(w)) && !(single(w) in MADE_WITH) && listed(w));
  if (names.length > 0) {
    const score = (p: Product) => names.filter((w) => forms(w).some((f) => hit(tokens(p).own, f, true))).length;
    const best = Math.max(...PRODUCTS.map(score));
    return PRODUCTS.filter((p) => score(p) === best);
  }
  if (byName) return [];
  // "coffee mugs" is about mugs, and there aren't any.
  const last = asked.filter((w) => !measures(w)).at(-1) ?? "";
  const kinds = asked.map((w) => kindOf(MADE_WITH[single(w)] ?? w)).filter((k) => k !== undefined);
  if (kinds.length === 0 || !(kindOf(MADE_WITH[single(last)] ?? last) || listed(last))) return [];
  const near = PRODUCTS.filter((p) => kinds.every((k) => KINDS[k]!(p, true) === 2));
  // Every syrup there is says nothing about the one they asked for.
  return near.length > 15 && !asked.some((w) => single(w) in MADE_WITH) ? [] : near;
}

/* ---------- Is it a plain name, a question or a statement? ---------- */

/** Any of these and it's a sentence, not the name of a thing. */
const BREAKS = words(
  "i im we us our ours my mine me you u your they them their he she it its this that these those someone somebody anyone anybody something anything everyone who whom what whats which where when why how is are was were am be been being isnt arent wasnt do does did dont doesnt didnt can cant cannot could couldnt will wont would wouldnt should shall may might must has have had havent get got getting gets give gives giving go going goes went come comes coming came make makes making made use uses using used work works working worked want wants wanted need needs needed looking look help tell told know think find found show see send sent bring buy buying bought sell sells selling carry carries stock offer supply start starting open opening opened run running ran out keep keeps keeping stop stops stopped turn turns turning turned not never no nor only just please thanks thank but if because so than then for to from at on by into onto about over under until during while before after without within near around since also too very really much many few more most less least better best worst cheaper cheapest worth enough instead need way ways lot lots until there here same other another both each every all any some long soon fast quick old",
);
const JOINERS = words("and or with of per n");
const PLAIN_EXTRA = words("bulk new cheap fresh large small big mini medium original premium size sizes sized kind kinds brand brands flavor flavors flavored supplies supply items assorted variety single double commercial used");
const LINKS = words("for in from on at to by the a an my our your");
const NOT_A_THING = [SERVICE, DELIVERY, PRICE, CONTACT, ORDERING, TOPICS, new Set(Object.keys(PLACES)), new Set(Object.keys(VILLAGES)), new Set(Object.keys(FAR)), FILLER];

/** A product, a machine or a kind of supply we recognise, and nothing else. Only these go inside one of our sentences. */
function plain(text: string, also?: Set<string>): boolean {
  const typedWords = fold(visible(text).replace(/['’]/g, "")).split(" ").filter(Boolean);
  if (typedWords.length === 0 || typedWords.length > 9 || typedWords.some((w, i) => BREAKS.has(w) && !also?.has(w) && !(w === "used" && i === 0))) return false;
  if (JOINERS.has(typedWords[0]!) || JOINERS.has(typedWords.at(-1)!)) return false;
  const list = read(text).all;
  const thingy = (w: string) => hit(EVERY_WORD, w) || MAKER_WORDS.includes(w) || w === "turbo" || w in DIET || PLAIN_EXTRA.has(w) || also?.has(w) || (REAL.has(w) && !NOT_A_THING.some((set) => set.has(w)));
  const counted = (w: string) => isSize(w) || /^\d/.test(w);
  return list.some((w) => thingy(w) || counted(w)) && list.every((w) => JOINERS.has(w) || thingy(w) || counted(w));
}

/** How to put what they typed in a message. */
interface Said {
  kind: "name" | "question" | "statement" | "rough";
  /** For a name, the name. For the rest, their whole sentence. */
  text: string;
  /** The plain thing it's about, when there is one. */
  subject?: string;
}
function hear(raw: string, priced: boolean): Said {
  const about = priced ? withoutPrice(raw) : thing(raw);
  const subject = plain(about) ? say(about) : undefined;
  if (isQuestion(raw)) return { kind: "question", text: typed(raw, "?"), subject };
  // "need rice by Friday" says more than "rice".
  if (subject && (priced || allOfIt(raw) === thing(raw))) return { kind: "name", text: subject, subject };
  const sentence = fold(visible(raw).replace(/['’]/g, "")).split(" ").some((w) => BREAKS.has(w) && !LINKS.has(w));
  return { kind: sentence ? "statement" : "rough", text: typed(raw, "."), subject };
}
/** "Kirkland: do you carry this, or can you get it?" reads right around any words at all. */
const colon = (said: Said) => said.text.replace(/[.?]$/, ":");
const them = (text: string) => (isPlural(asSome(text)) ? "them" : "it");

/* ---------- Leads ---------- */

const MODELS = /\b(?:Vitamix|Blendtec|Bunn|Marzocco|Simonelli|Mahlkonig|Hoshizaki|Breville|Jura|Fetco|Manitowoc)$/i;
const article = (text: string) => (isPlural(text) || /equipment$/i.test(text) || /^(?:\d|a |an |the )/i.test(text) || MODELS.test(text) ? text : `${/^(?!us|uni|eu)[aeiou]/i.test(text) ? "an" : "a"} ${text}`);
const NEED_TEXT = /\b(?:service|servicing|serviced|repair(?:s|ed|ing)?|fix(?:ed|ing)?|broken?|maintenance|technicians?|install(?:ed|er|ation|ing)?|parts?|quotes?|not working)\b/gi;
const MAKE = "The make and model are … ";
const DOING = "and here’s what it’s doing: ";
/** Something is wrong with a machine. */
const FAULT =
  /\b(?:not|isn['’]?t|aren['’]?t|won['’]?t|will not|wont|doesn['’]?t|does not|can['’]?t|cannot|stopped|stops|quit|quits|keeps?|no longer|barely)\s+(?:\w+ing|turn|work|heat|cool|start|brew|grind|steam|run|power|make|spin|blend|pump|freeze|get|go|dispense|hold|cold|hot|on)\b|\b(?:broken?|broke|leak(?:s|ing|y)?|clog(?:s|ged|ging)?|jam(?:med|ming)|stuck|nois(?:e|y|es)|loud|grinding sound|errors?|fault(?:y)?|overheat(?:s|ing)?|burn(?:ing|t)|smok(?:e|es|ing)|spark(?:s|ing)?|tripp(?:ed|ing)|dead|died|dripping|down|crack(?:ed)?|blocked|low pressure|no (?:pressure|steam|power|heat|hot water|water)|too (?:hot|cold|slow|weak)|look at|check (?:out|on)|problems?|issues?|acting up|out of order|malfunction\w*)\b/i;
/** Kinds of service, not kinds of machine. */
const KIND_OF_SERVICE = /^(?:(?:emergency|urgent|preventi(?:ve|tive)|annual|yearly|regular|routine|scheduled|monthly|on[- ]?site|same[- ]day|machine|equipment) )*(?:emergency|urgent|preventi(?:ve|tive)|annual|yearly|regular|routine|scheduled|monthly|on[- ]?site|same[- ]day) (?:repairs?|maintenance|service|servicing|tune[- ]?ups?|inspections?|cleaning|descaling|calibration)$|^(?:(?:machine |equipment )?maintenance|descaling|calibration|tune[- ]?ups?) ?(?:plans?|contracts?|agreements?|service)?$/i;

const whereRow = (all: string[]): [string, string][] => {
  const place = all.map((w) => PLACES[w] ?? VILLAGES[w] ?? FAR[w]).find(Boolean);
  return place ? [["Where", capital(place)]] : [];
};

function machineLead(raw: string, said: Said, all: string[], need: Need | undefined, faulty: boolean): Lead[] {
  const maker = makerIn(all);
  const installing = all.some((w) => w.startsWith("install"));
  const where = whereRow(all);
  const theirs = said.kind === "name" && !faulty ? "" : typed(raw, said.kind === "question" ? "?" : ".");
  if (maker) {
    const extra = all.some((w) => !FILLER.has(w) && !BREAKS.has(w) && !SERVICE.has(w) && !/^(?:parts?|quotes?)$/.test(w) && !PRICE.has(w) && !tidy(maker).includes(w) && !(w in MAKER_ALIAS));
    const words = extra || faulty || installing || said.kind === "question" ? typed(raw, said.kind === "question" ? "?" : ".") : "";
    // "do you sell Rancilio?" is answered by the page about it.
    if (!need && !installing) return [{ title: maker, action: "Quote, service or parts", to: `/archway/machines${extra ? `?for=${encodeURIComponent(raw)}` : ""}#${makerId(maker)}` }];
    const ask = askMaker(maker, need ?? "Quote", words);
    const about = installing ? [ask.about[0]!, ["Need", "Installation"] as [string, string]] : ask.about;
    const question = installing ? `${words} The model is … ` : ask.question;
    const more = new URLSearchParams({ need: (need ?? "Quote").toLowerCase(), ...(words && { for: raw }) });
    return [
      { title: words ? words.replace(/\.$/, "") : `${maker} ${(need ?? "Quote").toLowerCase()}`, action: said.kind === "question" ? "Ask this question" : installing ? "Ask about installation" : ask.title, ask: { title: said.kind === "question" ? QUESTION : ask.title, about: [...about, ...where], question } },
      { title: maker, action: "Quote, service or parts", to: `/archway/machines?${more}#${makerId(maker)}` },
    ];
  }
  const carry = new URLSearchParams({ ...(need && { need: need.toLowerCase() }), ...(theirs && { for: raw }) }).toString();
  const page: Lead = { title: "Machines & service", action: "The six makers we sell and service", to: `/archway/machines${carry && `?${carry}`}` };
  const about: [string, string][] = [...(need && !installing ? [["Need", need] as [string, string]] : []), ...where];
  const send = (title: string, action: string, ask: Ask): Lead[] => [{ title, action, ask }, page];

  // "can you fix my grinder?" is about one machine; "do you service grinders?" isn't yet.
  const mine = need === "Service" && !faulty && /\b(?:my|our)\b/i.test(raw);
  if (said.kind === "question") return send(said.text, "Ask this question", { title: QUESTION, about, question: need || installing ? `${said.text} ${MAKE}${mine ? DOING : ""}` : said.text });
  if (faulty) return send(theirs.replace(/\.$/, ""), "Ask for service", { title: "Ask for service", about, question: `${theirs} ${afterwards("Service", theirs, MAKE)}` });

  const phrase = say(thing(raw));
  if (KIND_OF_SERVICE.test(phrase)) return send(capital(phrase), "Ask for service", { title: `Ask about ${phrase}`, about, question: /^(?:emergency|urgent)/i.test(phrase) ? `Do you offer ${phrase}? ${MAKE}${DOING}` : `Do you offer ${phrase}? ${MAKE}` });
  const machine = phrase.replace(NEED_TEXT, " ").replace(/\s+/g, " ").replace(/^(?:our|my|the|a|an) | (?:for|on|of|our|my)$/gi, "").replace(/^(?:for|on|of) (?:our|my|the|a|an)? ?/i, "").trim();
  const clear = machine === "" || plain(machine);
  let title = `Ask about ${phrase}`;
  let action = need === "Service" ? "Ask for service" : need === "Parts" ? "Ask for parts" : installing ? "Ask about installation" : "Ask if we can get it";
  let question: string;
  if (!clear || (said.kind !== "name" && !need && !installing)) {
    title = need ? `Ask for ${need.toLowerCase()}` : QUESTION;
    if (!need) action = "Ask us about it";
    question = need ? `${theirs || typed(raw)} ${afterwards(need, theirs, MAKE)}` : said.kind === "statement" ? `${said.text} Can you help with this?` : `${typed(raw, ":")} can you help with this?`;
  } else if (installing) question = `Can you install ${machine ? `our ${machine}` : "a machine for us"}? ${MAKE}`;
  else if (need === "Service") question = `Can you ${/\b(?:repair|fix)/i.test(raw) ? "repair" : "service"} our ${machine || "machine"}? ${MAKE}${DOING}`;
  else if (need === "Parts") {
    const general = all.some((w) => /^parts?$/.test(w));
    question = general ? `Can you get parts for our ${machine || "machine"}? ${MAKE}and the part we need is … ` : `${typed(raw)} Can you get this part? ${MAKE}`;
  } else if (need === "Quote") question = `What does ${machine ? article(machine) : "it"} cost? The model we have in mind is … `;
  else question = `Do you sell ${article(phrase)}, and what ${isPlural(phrase) ? "do they" : "does it"} cost?`;
  return send(capital(clear ? phrase : typed(raw).replace(/\.$/, "")), action, { title, about: [...(said.kind === "name" ? [["Looking for", phrase] as [string, string]] : []), ...about], question });
}

/** "Do you carry …?" only around a plain name. Their own sentence, or a colon, around anything else. */
function askThing(said: Said, template: (name: string) => string): Ask {
  const about: Ask["about"] = said.subject ? [["Looking for", said.subject]] : [];
  if (said.kind === "name") return { title: `Ask about ${said.text}`, about, question: template(said.text) };
  if (said.kind === "question") return { title: QUESTION, about, question: said.text };
  if (said.kind === "rough") return { title: QUESTION, about, question: `${colon(said)} do you carry this, or can you get it?` };
  return { title: QUESTION, about, question: `${said.text} ${said.subject ? `Do you carry ${them(said.subject)}, or can you get ${them(said.subject)}?` : "Can you help with this?"}` };
}
/** The line on the page that opens it. */
const asked = (said: Said) => (said.kind === "name" ? capital(said.text) : said.text.replace(/\.$/, ""));
const sending = (said: Said, name: string) => (said.kind === "question" ? "Ask this question" : name);

function goodsLeads(said: Said, all: string[]): Lead[] {
  const leads: Lead[] = [];
  const meant = all.filter((w) => !FILLER.has(w) && !BREAKS.has(w));
  const partner = PARTNERS.find((name) => all.includes(tidy(name).join("")));
  const printed = all.some((w) => PRINT.has(w));
  // "cup carrier" and "cup lids" aren't cups.
  const last = meant.at(-1);
  const printable = all.some((w) => CUPS.has(w) && (w === last || w !== single(w))) || (printed && all.some((w) => PACKAGING_WORDS.has(w))) || all.includes("packaging");
  const print: Lead = { title: "Cups & printing", action: all.includes("packaging") ? "Print your logo on packaging too" : "Print your logo on cups and more", to: "/archway/printing" };
  // "do you print custom cups?" is answered by the page that does it.
  if (printable && printed && meant.every((w) => PRINT.has(w) || PACKAGING_WORDS.has(w) || CUPS.has(w) || CUPS.has(`${w}s`) || w === "name")) return [print];
  if (partner && meant.length === 1 && said.kind === "name") leads.push({ title: partner, action: "Ask what we carry", ask: askPartner(partner) });
  else {
    const ct = all.some((w) => /\dct$/.test(w));
    const sized = all.some((w) => isSize(w) && !/^\d+$/.test(w));
    const it = said.subject ? them(said.subject) : "it";
    leads.push({
      title: asked(said),
      action: sending(said, partner ? `${partner} is a partner brand. Ask if we carry ${it}` : `Ask if we carry ${it}`),
      ask: askThing(said, (name) => `Do you carry ${asSome(name)}, and ${ct ? "what do they cost" : sized ? "how many come in a case" : "in which kinds and sizes"}?`),
    });
  }
  if (printable) leads.splice(printed ? 0 : leads.length, 0, print);
  return leads;
}

/** "to Hawaii", when it isn't somewhere on the list of places above. */
const farPlace = (raw: string) => {
  const far = /\bto (?!you\b|us\b|me\b|guam\b)(?:the )?(\p{L}[\p{L}'’ -]*)$/iu.exec(raw.replace(/[?.! ]+$/, "").replace(/ (?:for )?free$/i, ""))?.[1];
  return far && !/guam|caf[eé]|shop|store|restaurant|hotel|door|home|office|customer/i.test(far) && far.split(" ").length < 4 ? far : undefined;
};

const FREE_LEAD = "Spend over $50 and delivery on Guam is free";
function deliveryLead(raw: string, said: Said, all: string[], rest: string[]): Lead {
  const listed = all.filter((w) => w in PLACES).map((w) => PLACES[w]!);
  const far = farPlace(raw);
  const beyondList = all.map((w) => FAR[w]).find(Boolean) ?? (far && listed.length === 0 && !all.some((w) => w in VILLAGES) ? say(far).replace(/^\p{Ll}/u, (c) => c.toUpperCase()).replace(/^(?=Philippines|United States|USA?$|States)/, "the ") : undefined);
  const where = listed.length > 0 ? listed.join(" and ") : beyondList;
  const free = /\bfree\b|\$ ?50\b|\b50 dollars\b/i.test(raw);
  if (where) {
    const only = rest.length === 0 && said.kind !== "question";
    return {
      title: free ? "Free delivery over $50 is for Guam" : `Delivery to ${where}`,
      action: free ? `Ask what delivery to ${where} costs` : listed.length > 0 ? "We distribute to the CNMI, Palau and the FSM. Ask about yours" : "Ask us about it",
      ask: {
        title: said.kind === "question" ? QUESTION : `Ask about delivery to ${where}`,
        about: [["Deliver to", capital(where)]],
        question: said.kind === "question" ? said.text : only ? `Do you deliver to ${where}, and what does it cost?` : `${typed(raw)} Do you deliver there, and what does it cost?`,
      },
    };
  }
  const village = all.map((w) => VILLAGES[w]).find(Boolean);
  const about: Ask["about"] = [["Delivery", "Free on Guam over $50"]];
  const lead = (question: string, title = "Ask about delivery"): Lead => ({ title: FREE_LEAD, action: said.kind === "question" ? "Ask this question" : "Ask about delivery", ask: { title, about, question } });
  if (said.kind === "question") return lead(said.text, QUESTION);
  if (/\b(?:how much|costs?|fees?|prices?|charges?)\b/i.test(raw) && rest.every((w) => /^(?:fees?|charges?)$/.test(w))) return lead("What does delivery cost on an order under $50?");
  if (rest.length === 0) return lead(village ? `We’re in ${village}. What day could you deliver?` : "We’re in … What day could you deliver?");
  const phrase = say(thing(raw));
  return lead(plain(phrase, TOPIC_WORDS) ? `I have a question about ${phrase}. ` : `${typed(raw)} Can you help with this?`);
}

const askTo = (title: string, question: string): Ask => ({ title, about: [], question });
const HOURS_LEAD: Lead = { title: "Contact", action: "Monday to Friday, 8am to 4pm. Closed for lunch, 12pm to 1pm", to: "/archway/contact" };
const CONTACT_LEAD: Lead = { title: "Contact", action: "Phone, address and hours", to: "/archway/contact" };
const ORDER_LEAD: Lead = { title: "Ordering", action: "Ask how to order", ask: { title: "Ask about ordering", about: [["About", "Ordering"]], question: "We’d like to order for our café. How do we start?" } };

/* ---------- The search ---------- */

const ALL_OF_IT = /^(?:(?:show me |see )?(?:everything|all|all (?:items|products)|products|items|full list|list)|what (?:do|can) (?:you|i|we) (?:sell|have|carry|stock|offer|buy|get))(?: here)?$/;
/** "coffee for a hotel breakfast": what comes after "for" is why they want it. */
const USE = /^(.*?\S)\s+(?:for|to use (?:in|with|for)|to go with|that works? (?:in|with|for)|to serve (?:at|for|with))\s+(.+)$/i;
/** One thing with "and" in its name. */
const PAIRS = /\b(cookies?|half|harney|shaved ice|peanut butter) (?:and|&|n) (?=cream|half|sons|jelly)/gi;

export function find(query: string): Found {
  const raw = visible(query).replace(/\s+/g, " ").trim();
  if (!raw) return { items: PRODUCTS, related: [], leads: [] };
  if (!/[\p{L}\p{N}]/u.test(raw)) return { items: [], related: [], leads: [], unread: true };
  if (ALL_OF_IT.test(raw.toLowerCase().replace(/[?.!]+$/, ""))) return { items: PRODUCTS, related: [], leads: [] };

  const { all, forms } = read(raw);
  const priced = all.some((w) => PRICE.has(w));
  const said = hear(raw, priced);
  const stripped = thing(raw);
  const leads: Lead[] = [];

  const diets = all.filter((w) => w in DIET);
  const facts = all.filter((w) => DIET_FACTS.has(w));
  const diabetic = all.includes("diabetic");
  const meaning = (list: string[]) => list.filter((w) => !FILLER.has(w) && !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && w !== "diabetic");

  // What it's for only counts when it helps: "ground coffee for a drip machine" is ground coffee.
  let scope = all;
  let use = false;
  const [, before = "", after = ""] = USE.exec(stripped) ?? [];
  if (before) {
    const head = read(before).all;
    const main = meaning(head);
    const about = main.some((w) => SERVICE.has(w) || PARTS.has(w) || DELIVERY.has(w) || MACHINES.has(w) || w === "machine") || FAULT.test(before) || makerIn(head);
    const named = main.some((w) => !TOPICS.has(w) && !ORDERING.has(w) && !CONTACT.has(w) && !SOFT.has(w) && !measures(w));
    if (named && !about && match(meaning(all), forms).items.length === 0) {
      const tail = read(after).all.filter((w) => w in DIET || DIET_FACTS.has(w) || w === "diabetic" || w in PLACES || w in VILLAGES || w in FAR || DELIVERY.has(w));
      scope = [...head, ...tail];
      if (after && /\bespresso\b/i.test(after) && main.every((w) => kindOf(w) === "coffee" || kindOf(w) === "bean" || w === "wholebean")) scope.push("espresso");
      use = true;
    }
  }
  const has = (set: Set<string>) => scope.some((w) => set.has(w));

  const maker = makerIn(scope);
  const fixing = has(SERVICE);
  const machineWord = has(MACHINES) || maker !== undefined;
  const wholeTopicOnly = !machineWord && !has(PARTS) && scope.some((w) => TOPICS.has(w) || ORDERING.has(w));
  const thingsListed = meaning(scope).filter((w) => !BREAKS.has(w));
  const faulty = FAULT.test(raw) && !use && (machineWord || has(PARTS) || (thingsListed.length < 2 && !thingsListed.some((w) => hit(ITEM_WORDS, w, true)))) && !scope.some((w) => TOPICS.has(w) || CONTACT.has(w) || DELIVERY.has(w));
  const installing = scope.some((w) => w.startsWith("install"));
  const machine = machineWord || faulty || (installing && !wholeTopicOnly);
  // A named part is a part to buy, unless it's the thing that's broken.
  const wantsPart = has(PARTS) && !(faulty && !/\b(?:new|replacement|replace|spare|parts?)\b/i.test(raw)) && !(fixing && machineWord && !scope.some((w) => /^parts?$/.test(w)));
  const need: Need | undefined = installing ? undefined : wantsPart ? "Parts" : faulty || (fixing && !wholeTopicOnly) ? "Service" : machine && (scope.some((w) => /^quotes?$/.test(w)) || (priced && maker !== undefined)) ? "Quote" : undefined;

  const place = (w: string) => w in PLACES || w in VILLAGES || w in FAR;
  const free = /\$ ?50\b|\bfree (?:delivery|shipping)\b/i.test(raw);
  const delivery = !machine && need === undefined && (has(DELIVERY) || scope.some(place) || free);
  const meant = scope.filter((w) => !FILLER.has(w) && w !== "diabetic");
  const asking = meant.length > 0 ? meant : scope;

  // What's left once the price, the place, the diet and the business of it are taken out.
  let core = asking.filter((w) => !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !(delivery && (DELIVERY.has(w) || place(w) || (free && /^(?:50|free|orders?|dollars?)$/.test(w)))));
  const far = delivery ? tidy(farPlace(raw) ?? "") : [];
  if (far.length > 0) core = core.filter((w) => !far.includes(w));
  const hours = /\b(?:open|opened|close|closed|closes|hours?|there|come|call|visit|pick ?up)\b/i.test(raw) || core.every((w) => HOURS.has(w));
  const isContact = (w: string) => (CONTACT.has(w) && !(w === "opening" && !/\b(?:hours?|times?)\b/i.test(raw))) || (hours && HOURS.has(w));
  const topical = core.filter((w) => TOPICS.has(w) || ORDERING.has(w) || isContact(w));
  const beyond = core.filter((w) => !topical.includes(w));
  const wholeTopic = topical.length > 0;
  if (wholeTopic) core = beyond;

  const layerFirst = (list: string[]) => (list.includes("milktea") ? undefined : [...list].reverse().map((w) => LAYER_WORD[kindOf(w) ?? ""]).find(Boolean));
  const first = layerFirst(core);
  const loose = (list: string[]) => list.filter((w) => !SOFT.has(w));

  function look(list: string[]): { items: Product[]; related: Product[] } {
    if (list.length === 0) return { items: [], related: [] };
    const exact = match(list, forms);
    if (exact.items.length > 0) return exact;
    const soft = loose(list);
    if (soft.length > 0 && soft.length < list.length) {
      const close = match(soft, forms);
      if (close.items.length > 0) return close;
    }
    if (exact.related.length > 0) return exact;
    // Another size or grind of the same thing, or one nobody publishes for it.
    const naming = soft.filter((w) => !measures(w) && w !== "ground" && w !== "wholebean");
    if (naming.length > 0 && naming.length < soft.length) {
      const close = match(naming, forms);
      // "50 taro": a bare number is how many they want.
      if (close.items.length > 0 && soft.every((w) => naming.includes(w) || /^\d+$/.test(w))) return close;
      if (close.items.length + close.related.length > 0) return { items: [], related: close.items.length > 0 ? close.items : close.related };
    }
    return { items: [], related: [] };
  }

  const machineOnly = (machine || need !== undefined) && !(need === undefined && !installing && core.length > 0 && core.every((w) => kindOf(w)));
  const goodsKey = core.some((w) => GOODS.has(w)) || has(PRINT);
  const goodsOnly = goodsKey && core.every((w) => GOODS_WORDS.has(w) || GOODS_WORDS.has(single(w)) || isSize(w));

  let { items, related } = machineOnly && !(goodsKey && !need) ? { items: [] as Product[], related: [] as Product[] } : look(core);
  let missing: string[] = [];
  const packaging = items.length === 0 && core.some((w) => /^(bags?|box(es)?)$/.test(w)) && core.every((w) => PACKAGING_WORDS.has(w)) && !core.every((w) => measures(w) || kindOf(w));

  if (machineOnly && !(items.length > 0 && need === undefined)) leads.push(...machineLead(raw, said, all, need, faulty).filter((lead) => !lead.ask || need !== undefined || installing || !wholeTopic));
  else if ((goodsKey && (items.length === 0 || goodsOnly)) || packaging) leads.push(...goodsLeads(said, scope));

  // A syrup or flavor that isn't listed is one the business offers to source.
  const flavored = core.some((w) => FLAVORS.has(w)) && core.every((w) => FLAVORS.has(w) || measures(w) || kindOf(w) !== undefined || SOFT.has(w) || w === "sugarfree" || w === "zerosugar" || hit(ITEM_WORDS, w, true));
  const flavoring = core.length > 1 && /^(syrup|sauce|flavor)$/.test(kindOf(core.at(-1) ?? "") ?? "") && !core.some(measures);
  const source = items.length === 0 && (flavored || flavoring);

  // "taro, matcha and straws" is three searches.
  const HELD = "\u0001";
  const parts = allOfIt(raw).replace(PAIRS, (all) => all.replace(/ (and|&|n) $/i, ` ${HELD} `)).split(/\s*[,;\n+/]\s*|\s+(?:and|&|plus)\s+/i).map((part) => part.replaceAll(HELD, "and").trim()).filter((part) => /[\p{L}\p{N}]/u.test(part));
  const several = parts.length > 1 && core.length > 1 && items.length === 0 && !goodsOnly && !machineOnly && diets.length === 0 && facts.length === 0 && !diabetic && !wholeTopic && !delivery && !use;
  if (several) {
    // "vanilla and caramel syrup" is two syrups.
    const kind = /\s(syrups?|sauces?|powders?|teas?|coffees?|beans?|purees?|smoothies?|frappes?)$/i.exec(parts.at(-1) ?? "")?.[0] ?? "";
    const each = parts.map((words) => {
      const part = kind && !tidy(words).some((w) => kindOf(w)) ? `${thing(words)}${kind}` : thing(words);
      return { part, found: find(part) };
    });
    if (each.some(({ found }) => found.items.length > 0 || (found.leads.length > 0 && found.related.length === 0))) {
      leads.length = 0;
      const union = new Set(each.flatMap(({ found }) => found.items));
      const near = new Set(each.flatMap(({ found }) => found.related));
      items = PRODUCTS.filter((p) => union.has(p));
      related = PRODUCTS.filter((p) => near.has(p) && !union.has(p));
      leads.push(...each.flatMap(({ found }) => found.leads.filter((lead) => lead.title !== "Prices")));
      missing = each.filter(({ found }) => found.items.length === 0 && found.leads.length === 0).map(({ part }) => part);
    }
  }

  // Diet words filter what's there to what the item's own page says.
  let note: string | undefined;
  let heading: string | undefined;
  let ask: Ask | undefined;
  let relatedAs: Found["relatedAs"];
  const subject = core.length > 0 ? scope.filter((w) => core.includes(w)) : [];
  if (diabetic) {
    // No page says who a syrup suits. Show the ones sold as sugar free, call them that, and pass the question on.
    const light = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar");
    const wanted = core.filter((w) => w !== "sugarfree" && w !== "zerosugar");
    const same = wanted.length > 0 ? light.filter((p) => match(wanted, forms).items.includes(p)) : [];
    related = same.length > 0 ? same : light;
    items = [];
    relatedAs = { title: "Sugar-free syrups" };
    heading = NO_WORD;
    ask = { title: QUESTION, about: [], question: said.kind === "question" ? said.text : `${typed(raw)} Can you help with this?` };
  } else if (diets.length > 0 || facts.length > 0) {
    const label = diets.map((w) => DIET[w]!.say).join(" and ");
    const sourced = (p: Product) => facts.length === 0 && diets.every((w) => DIET[w]!.ids.includes(p.id));
    const pool = core.length > 0 ? items : PRODUCTS;
    const wide = core.length > 0 ? [...items, ...related, ...(items.length + related.length === 0 ? nearest(loose(core), forms) : [])] : [];
    items = pool.filter(sourced);
    const closeBy = PRODUCTS.filter((p) => !items.includes(p) && diets.some((w) => DIET[w]!.near?.includes(p.id)));
    const sourcedClose = related.filter(sourced);
    related = items.length > 0 ? (core.length > 0 ? sourcedClose : closeBy) : sourcedClose.length > 0 ? sourcedClose : wide.length > 6 ? [] : wide;
    if (items.length + sourcedClose.length > 0) note = `${items.length + sourcedClose.length === 1 ? "Its product page says" : "Their product pages say"} ${label}. For anything else, ask us.`;
    else {
      heading = facts.length > 0 ? `We don’t show ${factWord(facts[0]!)} here. Ask us.` : diets.some((w) => DIET[w]!.listed) ? `No product page says ${label}. Ask us.` : NO_WORD;
      // Some pages do say the opposite, and that's worth knowing.
      const milky = diets.includes("dairyfree") ? related.filter((p) => MILK.has(p.id)) : [];
      if (milky.length > 0) relatedAs = { note: milky.length === related.length ? `${milky.length === 1 ? "Its page lists" : "Their pages list"} milk.` : `The ${milky.map((p) => p.name).join(", ")} ${milky.length === 1 ? "page lists" : "pages list"} milk.` };
    }
    const looking: Ask["about"] = said.kind !== "name" && said.subject ? [["Looking for", said.subject]] : [];
    if (said.kind === "question") ask = { title: QUESTION, about: looking, question: said.text };
    else if (said.kind !== "name") ask = { title: QUESTION, about: looking, question: `${said.text} Can you help with this?` };
    else if (facts.length > 0) ask = { title: `Ask about ${said.text}`, about: [["Looking for", said.text]], question: `I have a question about ${said.text}. ` };
    else if (core.length > 0) ask = { title: `Ask about ${said.text}`, about: [["Looking for", said.text]], question: `I’m looking for ${said.text}. Which of your items fit?` };
    else ask = { title: `Ask about ${label} items`, about: [["Looking for", capital(label)]], question: label === "no added sugar" ? "Which of your items have no added sugar?" : `Which of your items are ${label}?` };
  } else if (items.length === 0 && related.length === 0 && core.length > 0) {
    const goodsOrMachine = leads.length > 0;
    const named = core.filter((w) => !GOODS.has(w) && !MACHINES.has(w) && !kindOf(w));
    if (!wholeTopic && !(goodsOrMachine && (goodsOnly || machineOnly || named.length === 0))) related = nearest(loose(core).length > 0 ? loose(core) : core, forms, source);
  }
  related = related.filter((p) => !items.includes(p));
  // Sold by weight, and the page doesn't say what it's packed in.
  if (!relatedAs && related.length > 0 && scope.some((w) => vesselOf(w) === "bag") && related.every((p) => p.pack && sizeGrade(p, "bag") === 1)) relatedAs = { note: related.length === 1 ? "The page doesn’t say bags." : "These pages don’t say bags." };

  if (delivery) leads.push(deliveryLead(raw, said, all, [...core, ...topical]));

  const contactOnly = topical.length > 0 && topical.every(isContact);
  const orderOnly = topical.length > 0 && topical.every((w) => ORDERING.has(w));
  const topicAsk: Said = said.kind === "name" || said.kind === "question" ? said : { ...said, text: typed(raw) };
  if (contactOnly && !machineOnly && beyond.length === 0) leads.push(topical.some((w) => HOURS.has(w) || /^(?:hours?|open|opening|clos\w+|saturday|sunday)$/.test(w)) ? HOURS_LEAD : CONTACT_LEAD);
  else if (orderOnly && beyond.length === 0 && said.kind !== "question") leads.push(ORDER_LEAD);
  else if (!delivery && !diabetic && topical.some((w) => TOPICS.has(w) || (ORDERING.has(w) && said.kind === "question")) && !(need === "Quote" && topical.length === 1)) {
    const phrase = say(stripped);
    const verb = /^(?:open|set up|apply|become|book|schedule|pay|cancel|return|sign up|join|learn|rent|lease|visit|make|place|cater)\b/i.test(phrase);
    const simple = plain(phrase, TOPIC_WORDS);
    const template = verb && plain(phrase.replace(/^(?:sign up|set up|\S+)(?: for| to)?(?: an?| the| our)? ?/i, "") || "account", TOPIC_WORDS) ? `I’d like to ${phrase}. ` : simple ? `I have a question about ${phrase}. ` : "";
    leads[said.kind === "question" ? "unshift" : "push"]({
      title: said.kind === "question" ? said.text : capital(phrase),
      action: said.kind === "question" ? "Ask this question" : "Ask us about it",
      ask: said.kind === "question" ? askTo(QUESTION, said.text) : template ? askTo(`Ask about ${verb ? "this" : phrase}`, template) : askTo(QUESTION, topicAsk.kind === "rough" ? `${colon(topicAsk)} can you help with this?` : `${typed(raw)} Can you help with this?`),
    });
  }

  if (priced && diets.length === 0 && !diabetic) {
    const listOnly = /\blists?\b/i.test(raw) && beyond.length === 0;
    if (listOnly || beyond.length === 0) {
      if (leads.length === 0) leads.unshift({ title: "Prices", action: listOnly ? "Ask for a price list" : "Ask for a price", ask: askTo("Ask for a price", listOnly ? "Could you send me your price list?" : "What’s the price of … ?") });
    } else if (!machineOnly && !delivery) {
      if (leads.length > 0 && items.length === 0) leads.length = 0;
      const what = said.subject?.replace(/^(?=(?:case|box|bag|bottle|jug|jar|pack) of )/i, "a ");
      const question = said.kind === "question" ? said.text : what ? `What’s the price of ${what}?` : `${typed(raw)} What does it cost?`;
      leads.unshift({ title: "Prices", action: what ? `Ask the price of ${what}` : "Ask this question", ask: { title: said.kind === "question" || !what ? QUESTION : `Ask the price of ${what}`, about: what ? [["Looking for", capital(what)]] : [], question } });
    } else if (machineOnly && leads[0]?.ask && need === undefined && !installing && said.kind === "name") leads[0].ask.question = `What’s the price of ${article(say(withoutPrice(raw)))}? The model we have in mind is … `;
  }

  // Not on the list: say what they said, and offer to look.
  if (!ask && items.length === 0 && leads.length === 0) {
    if (source) note = "If you need a syrup, frappe powder or tea flavor that isn’t on this list, we’ll source it for you.";
    ask = askThing(said, (name) => (source ? `Can you source ${name} for us?` : core.length > 0 && core.every(measures) ? `Do you carry anything in ${/^\d.*\b(?:bag|box|case|jug|jar|bottle|pouch|pack)$/i.test(name) ? `a ${name}` : name}?` : `Do you carry ${asSome(name)}, or can you get ${them(name)}?`));
    if (source && said.kind === "rough") ask.question = `${colon(said)} can you source this for us?`;
  }
  // "hello" isn't a thing to carry.
  if (meant.length === 0 && !diabetic && diets.length === 0 && items.length + related.length + leads.length === 0 && raw.split(" ").length < 3) return { items, related, leads, unread: true };
  if (missing.length > 0) {
    const list = missing.map(say).join(" or ");
    note = `No exact match for “${list}”.`;
    ask = said.kind === "question" ? { title: QUESTION, about: [["Looking for", list]], question: said.text } : askThing(hear(missing.join(" or "), false), (name) => `Do you carry ${asSome(name)}, or can you get ${missing.length > 1 ? "them" : them(name)}?`);
  }

  // What they named in full comes first: "100% crushed strawberry" before the strawberry banana.
  const named = (p: Product) => tokens(p).name.every((w) => scope.includes(w) || w === "syrup" || /^\d+$/.test(w));
  const exact = items.filter(named);
  if (exact.length > 0 && exact.length < items.length) items = [...exact, ...items.filter((p) => !exact.includes(p))];

  return { items, related, leads, note, heading, ask, first: exact[0]?.layer ?? first, top: exact[0], relatedAs, want: wanted(), unlisted: core.length > 0 && !delivery && !wholeTopic && !machineOnly };

  /** What to carry to an item they pick: nothing when they only named it, and all of it otherwise. */
  function wanted(): Want | undefined {
    const more = diets.length > 0 || facts.length > 0 || diabetic || delivery || use || wholeTopic;
    const counted = subject.some((w) => measures(w) || w === "wholebean" || w === "ground") || /\d/.test(raw.replace(/\b100 ?(?:%|percent)/i, "")) || AMOUNT.test(raw);
    const left = read(allOfIt(raw)).all.filter((w) => !/^(?:a|an|the|of|some|any|is|are|in|and|or|&)$/.test(w));
    const bare = left.every((w) => core.includes(w) || PRICE.has(w));
    if (!more && !counted && bare && items.length > 0) return undefined;
    if (items.length + related.length === 0) return undefined;
    const then: Want["then"] = priced ? "size" : diabetic ? "fit" : diets.length > 0 || facts.length > 0 ? (said.kind === "question" && core.length > 0 ? "nothing" : "fit") : use ? "fit" : delivery || wholeTopic ? (said.kind === "question" ? "nothing" : "all") : "all";
    if (said.kind === "question") return { line: said.text, then };
    if (said.kind !== "name") return facts.length > 0 ? { line: `${typed(raw)} Can you help with this?`, then: "nothing" } : { line: typed(raw), then };
    if (facts.length > 0) return { line: `I have a question about ${said.text}.`, then: "nothing" };
    let line = core.length > 0 && core.every(measures) ? said.text : asSome(said.text);
    if (core.length === 0 && diets.length > 0) line = diets.includes("noaddedsugar") ? "something with no added sugar" : `something ${diets.map((w) => DIET[w]!.say).join(" and ")}`;
    else if (core.length > 0 && core.every((w) => w === "wholebean" || w === "ground")) line += " coffee";
    else if (core.length > 0 && core.every(measures)) line = /\bper\b|\bof\b/i.test(line) ? line : core.some((w) => vesselOf(w)) || /pack|box|case/i.test(line) ? `the ${line}` : `the ${line} size`;
    if (priced) return { line: `What’s the price of ${line.replace(/^(?=(?:case|box|bag|bottle|jug|jar|pack) of )/i, "a ")}?`, then };
    return { line: `I’m looking for ${line}.`, then };
  }
}
