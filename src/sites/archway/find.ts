import { askMaker, askPartner, askTo, makerId, type Ask, type Need } from "./ask";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type LayerId, type Product } from "./data";
import { asQuestion, asSome, capital, closest, isOwnQuestion, isPlural, isQuestion, isSize, SAME, say, single, thing, tidy, unit, visible, withoutPrice } from "./words";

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
  /** What to say they want when they ask about one item. */
  want?: string;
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

const DIET: Record<string, { say: string; ids: string[]; near?: string[] }> = {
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
  dairyfree: { say: "dairy free", ids: [] },
  nutfree: { say: "nut free", ids: [] },
  soyfree: { say: "soy free", ids: [] },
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
  diabetic: { say: "right for diabetics", ids: [] },
};
const DIET_FACTS = words("allergen allergens allergy allergies ingredient ingredients nutrition nutritional calorie calories caffeine");

/* ---------- Things to ask about ---------- */

const PLACES: Record<string, string> = {
  saipan: "Saipan", tinian: "Tinian", rota: "Rota", cnmi: "the CNMI", palau: "Palau", koror: "Koror", fsm: "the FSM", micronesia: "Micronesia", chuuk: "Chuuk", pohnpei: "Pohnpei", yap: "Yap", kosrae: "Kosrae",
};
const VILLAGES: Record<string, string> = {
  tamuning: "Tamuning", dededo: "Dededo", yigo: "Yigo", mangilao: "Mangilao", barrigada: "Barrigada", hagatna: "Hagåtña", agana: "Hagåtña", tumon: "Tumon", hagat: "Hågat", agat: "Hågat", santarita: "Santa Rita", talofofo: "Talo’fo’fo",
  inarajan: "Inalåhan", merizo: "Malesso’", umatac: "Humåtak", yona: "Yona", sinajana: "Sinajana", piti: "Piti", asan: "Asan", chalanpago: "Chalan Pago", harmon: "Harmon",
};

const DELIVERY = words("delivery deliver delivers delivered deliveries delivering shipping ship ships shipped freight");
const PRICE = words("price prices pricing cost costs");
const SERVICE = words("service services servicing serviced repair repairs repaired repairing fix fixed fixing broken broke maintenance technician technicians leaking leak install installed installer installation descale");
const PARTS = words("part parts gasket gaskets wand portafilter portafilters grouphead seal seals blade blades");
const MACHINES = words(
  "machine machines maker makers equipment icemachine icemachines blender blenders oven ovens grinder grinders refrigerator refrigerators refrigeration fridge fridges freezer freezers juicer juicers dispenser dispensers kettle kettles scale scales toaster toasters dishwasher dishwashers warmer warmers boiler boilers frother frothers steamer steamers brewer brewers vitamix blendtec marzocco simonelli mahlkonig bunn hoshizaki manitowoc breville jura fetco microwave microwaves chiller chillers sealer sealers",
);
/** Said along with a machine, a part or a repair. */
const MACHINE_WORDS = words("coffee espresso tea latte cappuccino bean la nuova commercial rapid turbo ice iced hot water milk steam undercounter drip smoothie food processor automatic super fully used new second hand double single high speed bar replacement spare model filter processors cooler coolers cold display our my cafe");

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
const CONTACT = words("hours hour address phone email location located directions open opening closed closing saturday sunday contact map number parking whatsapp fax");
/** Questions about doing business, not about an item. */
const TOPICS = words(
  "wholesale training jobs job career careers hiring hire employment internship class classes course courses workshop workshops consulting consultation catalog catalogue brochure samples sample tasting tastings discount discounts promo promotion promotions sale sales deal deals payment payments invoice invoices creditcard credit terms account accounts refund refunds return returns exchange warranty warranties rental rent lease leasing financing menu menus recipe recipes pickup partnership partner distributor distributors franchise sponsorship donation donations fundraiser appointment showroom demo minimum minimums moq quote quotes giftcard event events catering resale business barista staff rewards loyalty subscription newsletter tax owner manager history expiration expiry",
);

/* ---------- Words that aren't a misspelling of anything here ---------- */

/** Said along with the thing, not the thing. */
const FILLER = words(
  "a an and or of the for with some any do does did you your u have has carry sell stock got need needs want wants would like im i am we us our my me looking look get buy buying find please thanks thank in on by per to is are there can could best cheap good guam bulk size sizes sized each supplier suppliers supply supplies cafe cafes shop store restaurant hotel blend blends hi hello hey much many how what whats which who where when it its this that these those if so also just really friday monday tuesday wednesday thursday today tomorrow asap week next available show give send list lists selection kind kinds type types brand brands product products item items from at be yall guys new free",
);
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
  ...FLAVORS, ...Object.keys(MADE_WITH), ...Object.keys(DIET), ...DIET_FACTS, ...Object.keys(PLACES), ...Object.keys(VILLAGES), ...DELIVERY, ...PRICE, ...SERVICE, ...PARTS, ...MACHINES, ...MACHINE_WORDS, ...GOODS_WORDS, ...PRINT,
  ...PACKAGING_WORDS, ...ORDERING, ...CONTACT, ...TOPICS, ...FILLER, ...SOFT, ...Object.keys(KINDS),
  ...words(
    "milktea energydrink milk creamer creamers dairy oat soy halfandhalf whippedcream icecream whip honey water soda sodas juice juices lemonade kombucha beer wine cola coke sprite pepsi redbull monster food snacks snack cookies cookie cake cakes muffins donuts croissants bagels bread sandwich sandwiches pastry pastries chips nuts butter cheese eggs spoons spoon forks fork knives cutlery utensils plates plate bowls bowl trays tray carriers holders racks glasses mugs mug glassware gloves towels towel soap cleaner cleaners cleaning descaler detergent tablets sanitizer brush brushes pump pumps shaker shakers pitcher pitchers tamper tampers scoop scoops thermometer timer timers whisk whisks apron aprons sign signs register receipt receipts frenchpress looseleaf chargers nitro instant medium light monin davinci ghirardelli starbucks hershey nescafe folgers illy peets lipton tazo twinings bigelow oatly nutella simple jobs salted unsweetened rice noodles spam treet chicken beef pork fish shrimp sugar salt pepper ketchup mayo mustard sauce oil flour yeast corn tortilla tacos pizza fries candy gum mints ice tape bleach paper towels tissue foam foil wrap diapers shampoo charcoal marshmallows sprinkles whey collagen creatine vitamins matches batteries furniture tables chairs truck car boat house power energy hibachi",
  ),
].flatMap((w) => [w, single(w)]),
);

/* ---------- Reading the search ---------- */

const spellable = (list: Iterable<string>) => [...new Set(list)].filter((t) => t.length > 3 && !/\d/.test(t));
const ITEM_WORDS = spellable([...PRODUCTS.flatMap((p) => tokens(p).own), ...Object.keys(KINDS), ...Object.keys(MADE_WITH).filter((w) => w.length > 5)]);
const MAKER_WORDS = MACHINE_BRANDS.flatMap(tidy).filter((w) => w.length > 3 && w !== "turbo");
const LEAD_WORDS = spellable([...GOODS, ...MACHINES, ...MAKER_WORDS, ...SERVICE, ...DELIVERY, ...Object.keys(PLACES), ...Object.keys(DIET), ...PRICE, ...TOPICS]);
const known = (word: string) =>
  word.length < 4 || /\d/.test(word) || REAL.has(word) || REAL.has(single(word)) || word in SAME || hit(ITEM_WORDS, word) || LEAD_WORDS.some((t) => t.startsWith(word) || single(t) === single(word));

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
    // Sold by weight, and the page doesn't say what it's packed in.
    return vessel === "bag" && pack.some((t) => /lb$|kg$/.test(t)) && !pack.some((t) => HOLDS.has(single(t))) ? 2 : 0;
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

/* ---------- Leads ---------- */

const article = (text: string) => (isPlural(text) || /equipment$/i.test(text) || /^(?:\d|a |an |the |our |my )/i.test(text) || /\b(?:Vitamix|Blendtec|Bunn|Marzocco|Simonelli|Mahlkonig|Hoshizaki|Breville|Jura|Fetco|Manitowoc)$/i.test(text) ? text : `${/^[aeiou]/i.test(text) ? "an" : "a"} ${text}`);
const NEED_TEXT = /\b(?:service|servicing|serviced|repair(?:s|ed|ing)?|fix(?:ed|ing)?|broken?|maintenance|technicians?|install(?:ed|er|ation)?|leak(?:ing)?|parts?|quotes?|not working|is|for|our|my|the|a|an|can|you|to|need|needs)\b/gi;

function machineLead(raw: string, said: string, all: string[], need?: Need): Lead[] {
  const maker = makerIn(all);
  const extra = all.filter((w) => !FILLER.has(w) && !SERVICE.has(w) && !PARTS.has(w) && !PRICE.has(w) && !/^quotes?$/.test(w) && !(maker && tidy(maker).includes(w)));
  const looking: [string, string][] = extra.length > 0 || PARTS.has(all.at(-1) ?? "") ? [["Looking for", raw]] : [];
  if (maker) {
    if (!need) {
      const words = extra.length > 0 ? `?for=${encodeURIComponent(raw)}` : "";
      return [{ title: maker, action: "Quote, service or parts", to: `/archway/machines${words}#${makerId(maker)}` }];
    }
    const ask = askMaker(maker, need);
    return [
      { title: `${maker} ${need.toLowerCase()}`, action: ask.title, ask: { ...ask, about: [...ask.about, ...looking] } },
      { title: maker, action: "Quote, service or parts", to: `/archway/machines?need=${need.toLowerCase()}#${makerId(maker)}` },
    ];
  }
  const page: Lead = { title: "Machines & service", action: "The six makers we sell and service", to: `/archway/machines${need ? `?need=${need.toLowerCase()}` : ""}` };
  const machine = said.replace(NEED_TEXT, " ").replace(/\s+/g, " ").trim();
  if (isOwnQuestion(raw)) {
    const after = need === "Service" ? " The make and model are … and here’s what it’s doing: " : need === "Parts" ? " The make and model are … " : "";
    return [{ title: capital(said), action: "Send us that question", ask: { title: "Ask about a machine", about: [["Machine", machine || "Not named yet"], ...(need ? [["Need", need] as [string, string]] : [])], question: `${asQuestion(raw)}${after}` } }, page];
  }
  let question = `Do you sell ${article(said)}, and what ${isPlural(said) ? "do they" : "does it"} cost?`;
  if (need === "Service")
    question = machine ? `Can you service our ${machine}? The make and model are … and here’s what it’s doing: ` : `I have a question about ${said}. The make and model are … and here’s what it’s doing: `;
  if (all.some((w) => w.startsWith("install"))) question = `Can you install ${machine ? `our ${machine}` : "a machine for us"}? The make and model are … `;
  if (need === "Parts") question = `Can you get ${all.some((w) => /^parts?$/.test(w)) ? `parts${machine ? ` for our ${machine}` : ""}` : `this part: ${said}`}? The make and model are … and the part we need is … `;
  if (need === "Quote") question = `What does ${machine ? article(machine) : "it"} cost? The model we have in mind is … `;
  return [
    {
      title: capital(said),
      action: need === "Service" ? "Ask for service" : need === "Parts" ? "Ask for parts" : "Ask if we can get it",
      ask: { title: `Ask about ${said}`, about: [["Looking for", raw], ...(need ? [["Need", need] as [string, string]] : [])], question },
    },
    page,
  ];
}

function goodsLeads(raw: string, said: string, all: string[]): Lead[] {
  const leads: Lead[] = [];
  const partner = PARTNERS.find((name) => all.includes(tidy(name).join("")));
  const printed = all.some((w) => PRINT.has(w));
  // "cup carrier" and "cup lids" aren't cups.
  const last = all.filter((w) => !FILLER.has(w)).at(-1);
  const printable = all.some((w) => CUPS.has(w) && (w === last || w !== single(w))) || (printed && all.some((w) => PACKAGING_WORDS.has(w))) || all.includes("packaging");
  const bare = all.filter((w) => !FILLER.has(w)).length === 1;
  if (partner && bare) leads.push({ title: partner, action: "Ask what we carry", ask: askPartner(partner) });
  else {
    const them = isPlural(asSome(said)) ? "them" : "it";
    const sized = all.some((w) => isSize(w) && !/^\d+$/.test(w));
    leads.push({
      title: capital(said),
      action: partner ? `${partner} is a partner brand. Ask if we carry ${them}` : `Ask if we carry ${them}`,
      ask: {
        title: `Ask about ${said}`,
        about: [["Looking for", raw]],
        question: isOwnQuestion(raw) ? asQuestion(raw) : all.some((w) => /\dct$/.test(w)) ? `Do you carry ${asSome(said)}, and what do they cost?` : sized ? `Do you carry ${asSome(said)}, and how many come in a case?` : `Do you carry ${asSome(said)}, and in which kinds and sizes?`,
      },
    });
  }
  const print: Lead = { title: "Cups & printing", action: all.includes("packaging") ? "Print your logo on packaging too" : "Print your logo on cups and more", to: "/archway/printing" };
  if (printable) leads.splice(printed ? 0 : leads.length, 0, print);
  return leads;
}

/** "to Hawaii", when it isn't somewhere on the list of places above. */
const farPlace = (raw: string) => {
  const far = /\bto (?!you\b|us\b|me\b|guam\b)(?:the )?(\p{L}[\p{L}'’ -]*)$/iu.exec(raw.replace(/[?.! ]+$/, ""))?.[1];
  return far && !/guam|caf[eé]|shop|store|restaurant|hotel|door|home|office/i.test(far) ? far : undefined;
};

function deliveryLead(raw: string, said: string, all: string[], rest: string[]): Lead {
  const placed = all.filter((w) => w in PLACES).map((w) => PLACES[w]!);
  const looking: [string, string] = ["Looking for", raw];
  if (placed.length > 0) {
    const where = placed.join(" and ");
    return {
      title: `Delivery to ${where}`,
      action: "We distribute to the CNMI, Palau and the FSM. Ask about yours",
      ask: { title: `Ask about delivery to ${where}`, about: [["Deliver to", capital(where)], ...(rest.length > 0 ? [looking] : [])], question: `Do you deliver to ${where}, and what does it cost?` },
    };
  }
  const village = all.map((w) => VILLAGES[w]).find(Boolean);
  const far = farPlace(raw);
  if (!village && far) {
    const where = say(far).replace(/^\p{Ll}/u, (c) => c.toUpperCase()).replace(/^(?=Philippines|Marshall|United States|USA?$|States)/, "the ");
    return { title: `Delivery to ${where}`, action: "Ask us about it", ask: { title: `Ask about delivery to ${where}`, about: [["Deliver to", capital(where)]], question: `Do you deliver to ${where}, and what does it cost?` } };
  }
  if (/\b(?:how much|costs?|fees?|prices?|charge)\b/i.test(raw) && rest.length === 0)
    return { title: "Spend over $50 and delivery on Guam is free", action: "Ask about delivery", ask: { title: "Ask about delivery", about: [["Delivery", "Free on Guam over $50"]], question: "What does delivery cost on an order under $50?" } };
  const special = rest.length > 0 || all.some((w) => /^(same|day|minimum|fee|fees|time|times|schedule|express|overnight|international|days|area|areas)$/.test(w));
  return {
    title: "Spend over $50 and delivery on Guam is free",
    action: "Ask about delivery",
    ask: {
      title: "Ask about delivery",
      about: [["Delivery", "Free on Guam over $50"], ...(special ? [looking] : [])],
      question: isQuestion(raw) && special ? asQuestion(raw) : special ? `I have a question about ${said}. ` : `We’re in ${village ?? "…"} What day could you deliver?`.replace(village ?? "\u0000", `${village}.`),
    },
  };
}

const CONTACT_LEAD: Lead = { title: "Contact", action: "Phone, address and hours", to: "/archway/contact" };
const ORDER_LEAD: Lead = { title: "Ordering", action: "Ask how to order", ask: { title: "Ask about ordering", about: [["About", "Ordering"]], question: "We’d like to order for our café. How do we start?" } };

/* ---------- The search ---------- */

const ALL_OF_IT = /^(?:(?:show me |see )?(?:everything|all|all (?:items|products)|products|items|full list|list)|what (?:do|can) (?:you|i|we) (?:sell|have|carry|stock|offer|buy|get))(?: here)?$/;

export function find(query: string): Found {
  const raw = visible(query).replace(/\s+/g, " ").trim();
  if (!raw) return { items: PRODUCTS, related: [], leads: [] };
  if (!/[\p{L}\p{N}]/u.test(raw)) return { items: [], related: [], leads: [], unread: true };
  if (ALL_OF_IT.test(raw.toLowerCase().replace(/[?.!]+$/, ""))) return { items: PRODUCTS, related: [], leads: [] };

  const { all, forms } = read(raw);
  const has = (set: Set<string>) => all.some((w) => set.has(w));
  const priced = has(PRICE);
  const stripped = thing(raw);
  /** They wrote a question we can send as it is. */
  const own = isOwnQuestion(raw);
  const said = say(priced ? withoutPrice(raw) : stripped);
  const looking: [string, string] = ["Looking for", raw];
  const leads: Lead[] = [];

  const diets = all.filter((w) => w in DIET);
  const facts = all.filter((w) => DIET_FACTS.has(w));
  const machine = has(MACHINES) || makerIn(all) !== undefined;
  const need: Need | undefined = has(PARTS) && !(has(SERVICE) && machine && !all.some((w) => /^parts?$/.test(w))) ? "Parts" : has(SERVICE) ? "Service" : machine && (all.some((w) => /^quotes?$/.test(w)) || (priced && makerIn(all) !== undefined)) ? "Quote" : undefined;
  const delivery = has(DELIVERY) || (all.some((w) => w in PLACES || w in VILLAGES) && !machine);
  const meant = all.filter((w) => !FILLER.has(w));
  const asked = meant.length > 0 ? meant : all;

  // What's left once the price, the place, the diet and the business of it are taken out.
  const place = (w: string) => w in PLACES || w in VILLAGES;
  let core = asked.filter((w) => !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !(delivery && (DELIVERY.has(w) || place(w))));
  const far = delivery ? tidy(farPlace(raw) ?? "") : [];
  if (far.length > 0) core = core.filter((w) => !far.includes(w));
  const topical = core.filter((w) => TOPICS.has(w) || ORDERING.has(w) || CONTACT.has(w));
  const beyond = core.filter((w) => !topical.includes(w));
  const wholeTopic = topical.length > 0;
  if (wholeTopic) core = beyond;

  const layerFirst = (list: string[]) => (list.includes("milktea") ? undefined : [...list].reverse().map((w) => LAYER_WORD[kindOf(w) ?? ""]).find(Boolean));
  const first = layerFirst(core);
  const loose = (list: string[]) => list.filter((w) => !SOFT.has(w));

  function look(list: string[]): { items: Product[]; related: Product[]; vague?: boolean } {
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
    return { items: [], related: [], vague: true };
  }

  const machineOnly = (machine || need !== undefined) && !(need === undefined && core.every((w) => kindOf(w)));
  const goodsKey = core.some((w) => GOODS.has(w)) || has(PRINT);
  const goodsOnly = goodsKey && core.every((w) => GOODS_WORDS.has(w) || GOODS_WORDS.has(single(w)) || isSize(w));

  let { items, related } = machineOnly && !goodsKey ? { items: [] as Product[], related: [] as Product[] } : look(core);
  let missing: string[] = [];
  const packaging = items.length === 0 && core.some((w) => /^(bags?|box(es)?)$/.test(w)) && core.every((w) => PACKAGING_WORDS.has(w)) && !core.every((w) => measures(w) || kindOf(w));

  if (machineOnly && !(items.length > 0 && need === undefined)) leads.push(...machineLead(raw, said, all, need).filter((lead) => !lead.ask || need !== undefined || !wholeTopic));
  else if ((goodsKey && (items.length === 0 || goodsOnly)) || packaging) leads.push(...goodsLeads(raw, said, all));

  // A syrup or flavor that isn't listed is one the business offers to source.
  const flavored = core.some((w) => FLAVORS.has(w)) && core.every((w) => FLAVORS.has(w) || measures(w) || kindOf(w) !== undefined || SOFT.has(w) || w === "sugarfree" || w === "zerosugar" || hit(ITEM_WORDS, w, true));
  const flavoring = core.length > 1 && /^(syrup|sauce|flavor)$/.test(kindOf(core.at(-1) ?? "") ?? "") && !core.some(measures);
  const source = items.length === 0 && (flavored || flavoring);

  // "taro, matcha and straws" is three searches.
  const parts = raw.split(/\s*[,;\n+/]\s*|\s+(?:and|&|plus)\s+/i).map((part) => part.trim()).filter((part) => /[\p{L}\p{N}]/u.test(part));
  const several = parts.length > 1 && core.length > 1 && items.length === 0 && !goodsOnly && !machineOnly && diets.length === 0 && facts.length === 0 && !wholeTopic && !delivery;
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
      missing = each.filter(({ found }) => found.items.length === 0 && found.leads.length === 0).map(({ part }) => say(part));
    }
  }

  // Diet words filter what's there to what the item's own page says.
  let note: string | undefined;
  let heading: string | undefined;
  let ask: Ask | undefined;
  if (diets.length > 0 || facts.length > 0) {
    const label = diets.map((w) => DIET[w]!.say).join(" and ");
    const sourced = (p: Product) => facts.length === 0 && diets.every((w) => DIET[w]!.ids.includes(p.id));
    const pool = core.length > 0 ? items : PRODUCTS;
    const wide = core.length > 0 ? [...items, ...related, ...(items.length + related.length === 0 ? nearest(loose(core), forms) : [])] : [];
    items = pool.filter(sourced);
    const closeBy = PRODUCTS.filter((p) => !items.includes(p) && diets.some((w) => DIET[w]!.near?.includes(p.id)));
    const sourcedClose = related.filter(sourced);
    related = items.length > 0 ? (core.length > 0 ? sourcedClose : closeBy) : sourcedClose.length > 0 ? sourcedClose : wide.length > 6 ? [] : wide;
    note = items.length + sourcedClose.length > 0 ? `${items.length + sourcedClose.length === 1 ? "Its product page says" : "Their product pages say"} ${label}. For anything else, ask us.` : "Ask us.";
    if (note === "Ask us.") heading = "We don’t show diet details here.";
    const phrase = thing(raw);
    const question = isQuestion(phrase)
      ? asQuestion(phrase)
      : facts.length > 0
        ? `I have a question about ${say(phrase)}. `
        : core.length > 0
          ? `I’m looking for ${say(phrase)}. Which of your items fit?`
          : `Which of your items are ${label}?`;
    ask = { title: `Ask about ${say(phrase)}${core.length === 0 && facts.length === 0 && !isQuestion(phrase) ? " items" : ""}`, about: [looking], question };
    if (label === "no added sugar" && core.length === 0) ask.question = "Which of your items have no added sugar?";
  } else if (items.length === 0 && related.length === 0 && core.length > 0) {
    const goodsOrMachine = leads.length > 0;
    const named = core.filter((w) => !GOODS.has(w) && !MACHINES.has(w) && !kindOf(w));
    if (!wholeTopic && !(goodsOrMachine && (goodsOnly || machineOnly || named.length === 0))) related = nearest(loose(core).length > 0 ? loose(core) : core, forms, source);
  }

  if (delivery) leads.push(deliveryLead(raw, said, all, [...core, ...topical]));

  const contactOnly = topical.length > 0 && topical.every((w) => CONTACT.has(w));
  const orderOnly = topical.length > 0 && topical.every((w) => ORDERING.has(w));
  if (contactOnly && !machineOnly && beyond.length === 0) leads.push(CONTACT_LEAD);
  else if (orderOnly && beyond.length === 0) leads.push(ORDER_LEAD);
  else if (!delivery && topical.some((w) => TOPICS.has(w)) && !(need === "Quote" && topical.length === 1)) {
    const phrase = say(stripped);
    leads.push({ title: capital(phrase), action: "Ask us about it", ask: askTo(`Ask about ${phrase}`, raw, own ? asQuestion(raw) : /^(?:open|set up|apply|become|book|schedule|pay|cancel|return|sign up|join|learn|rent|lease|visit|try|make|place|cater)\b/i.test(phrase) ? `I’d like to ${phrase}. ` : `I have a question about ${phrase}. `) });
  }

  if (priced && diets.length === 0) {
    const what = said && beyond.length > 0 ? said : "";
    const listOnly = /\blists?\b/i.test(raw) && !what;
    if (listOnly || beyond.length === 0) {
      if (leads.length === 0) leads.unshift({ title: "Prices", action: listOnly ? "Ask for a price list" : "Ask for a price", ask: askTo("Ask for a price", raw, listOnly ? "Could you send me your price list?" : "What’s the price of … ?") });
    } else if (!machineOnly && !delivery) {
      const bare = capital(what);
      if (leads.length > 0 && items.length === 0) leads.length = 0;
      leads.unshift({ title: "Prices", action: `Ask the price of ${what}`, ask: { title: `Ask the price of ${what}`, about: [["Looking for", bare]], question: `What’s the price of ${what}?` } });
    } else if (machineOnly && leads[0]?.ask && need === undefined) leads[0].ask.question = `What’s the price of ${article(what)}? The model we have in mind is … `;
  }

  // Not on the list: say what they said, and offer to look.
  if (!ask && items.length === 0 && leads.length === 0) {
    const them = isPlural(asSome(said)) ? "them" : "it";
    if (source) note = "If you need a syrup, frappe powder or tea flavor that isn’t on this list, we’ll source it for you.";
    ask = askTo(`Ask about ${said}`, raw, own ? asQuestion(raw) : source ? `Can you source ${said} for us?` : core.every(measures) ? `Do you carry anything in ${said}?` : `Do you carry ${asSome(said)}, or can you get ${them}?`);
  }
  // "hello" isn't a thing to carry.
  if (meant.length === 0 && items.length + related.length + leads.length === 0) return { items, related, leads, unread: true };
  if (missing.length > 0) {
    const list = missing.join(" or ");
    note = `No exact match for “${list}”.`;
    ask = askTo(`Ask about ${list}`, raw, `Do you carry ${asSome(list)}, or can you get ${missing.length > 1 || isPlural(list) ? "them" : "it"}?`);
  }

  // Say what they want when it's more than the item's own name.
  const extra = diets.length > 0 || core.some((w) => measures(w) || w === "wholebean" || w === "ground") || items.length === 0 || /\b\d/.test(raw) || raw.length > 40;
  let want = extra && said && !isQuestion(said) && core.length > 0 ? said : undefined;
  if (want && core.every(measures)) want = core.some((w) => vesselOf(w)) || /pack|box|case/i.test(want) ? `the ${want}` : `the ${want} size`;
  if (want && core.every((w) => w === "wholebean" || w === "ground")) want += " coffee";
  return { items, related: related.filter((p) => !items.includes(p)), leads, note, heading, ask, first, want, unlisted: core.length > 0 && !delivery && !wholeTopic && !machineOnly };
}
