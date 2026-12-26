import { dietRequest, saysNo } from "../../kit/diet";
import { splitOrder } from "../../kit/order";
import { askThis, makerId, type Ask } from "./ask";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type LayerId, type Product } from "./data";
import { EVERYDAY } from "./everyday";
import { closest, isSize, SAME, single, slips, table, thing, tidy, unit, visible } from "./words";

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
  /** Every word they typed is something the items are. Otherwise the page says these come closest. */
  understood: boolean;
  /** Said when nothing here can answer it. It never says what an item is or isn't. */
  heading?: string;
  /** A syrup, powder or tea flavor that isn't listed, which the business offers to source. */
  source?: boolean;
  /** The leads are for something that isn't on the item list, not for a page or a service. */
  unlisted?: boolean;
  /** The layer to list first. */
  first?: LayerId;
  /** The item they named in full. */
  top?: Product;
  /** What to call the related items. */
  relatedTitle?: string;
  /** Partner brands they named, which the item list doesn't have. */
  partners?: string[];
  /** Parts of a whole order that found nothing, as they typed them. */
  missing?: string[];
  /** Items they named, with no other size asked for. Any other item in a list that's only close is the closest, and says so. */
  named?: Set<Product>;
  /** Nothing in it could be read as a word: an emoji, or punctuation. */
  unread?: boolean;
}

const words = (list: string) => new Set(list.split(" "));

/* ---------- What each item is ---------- */

/** Other words for an item, each taken from its own product page. Only for finding it; none of this is shown. */
const ALSO = table<string>({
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
});

/** Near enough to list as related, and no nearer. */
const NEAR = table<string>({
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
});

const TOKENS = new Map(
  PRODUCTS.map((p) => {
    const family = `${/(straw|rasp|blue)berry/i.test(p.name) ? "berry" : ""} ${/hazelnut|pistachio|peanut/i.test(p.name) ? "nut" : ""} ${p.group === "Puremade Zero Sugar" ? "sugarfree" : ""}`;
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
const FALSE_START = table<RegExp>({
  ice: /^iced/, honey: /^honeydew/, jam: /^jamaican/, can: /^candy/, cans: /^candy/, juice: /^juicer/, pop: /^popping/, straw: /^strawberr/, straws: /^strawberr/, water: /^watermelon/,
  pea: /^pea(ch|nut)/, tart: /^tarts/, sugar: /^sugarfree/, car: /^caramel/, rob: /^robusta/, men: /^men/, ham: /./, bun: /./, corn: /./, bar: /./, straight: /./, cap: /^cappuccine/, pan: /./, pin: /^pineapple/, ban: /^banana/,
});

/** Does any of these begin with this word? With `whole`, it has to be the word itself, in singular or plural. */
function hit(list: string[], word: string, whole = false): boolean {
  const forms = [word, single(word), SAME[word] ?? word];
  return list.some((t) => forms.some((form) => t === form || single(t) === form || (!whole && !EVERYDAY.has(word) && t.startsWith(form) && !FALSE_START[word]?.test(t))));
}

/* ---------- Kinds: "syrups" is a sort of thing, not a name ---------- */

type Grade = 0 | 1 | 2;
const SAUCES = "Puremade Sauces";
const inLayer = (id: LayerId) => (p: Product): Grade => (p.layer === id ? 2 : 0);

/** 2 when it is one, 1 when it's close. `alone` when nothing else says which. */
const KINDS = table<(p: Product, alone: boolean) => Grade>({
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
});
/** "curtis" is enough to mean Wilbur Curtis; "turbo" could be either of two. */
const MAKER_ALIAS = table<string>({ curtis: "Wilbur Curtis", wilbur: "Wilbur Curtis", coupe: "Robot Coupe" });
const makerIn = (all: string[]) =>
  MACHINE_BRANDS.find((name) => tidy(name).every((w) => all.some((t) => t === w || (w.length > 4 && t.length > 4 && t.startsWith(w))))) ?? all.map((w) => MAKER_ALIAS[w]).find(Boolean);

const LAYER_WORD = table<LayerId>({
  coffee: "coffee", espresso: "coffee", bean: "coffee", wholebean: "coffee", tea: "tea", smoothie: "smoothie", syrup: "syrup", sauce: "syrup", frappe: "frappe", powder: "frappe", latte: "frappe",
});

/** "coff" already means coffee while it's being typed. */
function kindOf(word: string): string | undefined {
  const one = SAME[word] ?? single(word);
  if (one in KINDS) return one;
  return word.length > 3 && !EVERYDAY.has(word) ? Object.keys(KINDS).find((k) => k.startsWith(word)) : undefined;
}

/* ---------- Diet: only what a product's own page says ---------- */

const DIET = table<string[]>({
  vegan: ["mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate"],
  glutenfree: [
    "mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate", "vanilla-whey-protein", "chocolate-whey-protein", "cafe-caramel-latte",
    "extreme-toffee-coffee", "tart-culture", "red-velvet", "toasted-pistachio",
  ],
  caffeinefree: ["tart-culture", "red-velvet", "wild-berry-hibiscus", "chamomile-citrus"],
  lactosefree: ["tart-culture"],
  fatfree: ["vanilla-whey-protein", "chocolate-whey-protein", "tart-culture", "hot-cocoa"],
  noaddedsugar: ["vanilla-whey-protein", "chocolate-whey-protein"],
  ...Object.fromEntries("dairyfree nutfree soyfree halal kosher keto paleo vegetarian plantbased nongmo unsweetened lowfat lowcarb lowcalorie lowsugar".split(" ").map((w) => [w, []])),
});
/** Nothing prints these either, but there are syrups sold as sugar free to show beside the question. */
const LESS_SUGAR = words("diabetic lesssugar");
const CANT_TELL = "We can’t tell from here. Ask us.";
const hasMilk = (p: Product) => p.warns.foods.includes("milk") || /\b(?:whey|latte)\b/i.test(p.name);
/** Items whose own name or page has the thing they can't have. Never put forward for that search. */
const HAS = table<(p: Product) => boolean>({
  dairyfree: hasMilk, lactosefree: hasMilk, vegan: hasMilk, plantbased: hasMilk,
  nutfree: (p) => /nut\b|pistachio|\bPB2\b/i.test(p.name) || p.warns.facility !== undefined,
  caffeinefree: (p) => p.layer === "coffee" || p.layer === "tea" || /coffee|latte|mocha|chai|tea|matcha/i.test(p.name),
});
const DIET_FACTS = words("allergen allergens allergy allergies ingredient ingredients nutrition nutritional calorie calories caffeine sugarcontent");

/* ---------- Things to ask about ---------- */

const PLACES = words("saipan tinian rota cnmi palau koror fsm micronesia chuuk pohnpei yap kosrae");
const VILLAGES = words("tamuning dededo yigo mangilao barrigada hagatna agana tumon hagat agat santarita talofofo inarajan merizo umatac yona sinajana piti asan chalanpago harmon");

/** Places people here order from that the business doesn't say it delivers to. */
const FAR = words("marshalls majuro kwajalein honolulu oahu maui philippines manila cebu japan okinawa korea taiwan samoa nauru kiribati fiji");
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
const HOURS = words("lunch break lunchtime noon 12pm midday weekend weekends weekday weekdays today tonight holiday holidays");
/** Questions about doing business, not about an item. */
const TOPICS = words(
  "wholesale training jobs job career careers hiring hire employment internship class classes course courses workshop workshops consulting consultation catalog catalogue brochure samples sample tasting tastings discount discounts promo promotion promotions sale sales deal deals payment payments invoice invoices creditcard credit terms account accounts refund refunds return returns exchange warranty warranties rental rent lease leasing financing menu menus recipe recipes pickup partnership partner distributor distributors franchise sponsorship donation donations fundraiser appointment showroom demo minimum minimums moq quote quotes giftcard event events catering resale business barista staff rewards loyalty subscription newsletter tax owner manager history expiration expiry",
);

/* ---------- Words that aren't a misspelling of anything here ---------- */

/** Said along with the thing, not the thing. */
const FILLER = words(
  "a an and or of the for with some any do does did you your u have has carry sell stock got need needs want wants would like im i am we us our my me looking look get buy buying find please thanks thank in on by per to is are there can could best cheap good guam bulk size sizes sized each supplier suppliers supply supplies cafe cafes shop store restaurant hotel blend blends hi hello hey much many how what whats which who where when it its this that these those if so also just really over under about than then there here into onto through until during while before after since without within around anything something nothing everything someone somebody anyone anybody everyone thing things one ones going come comes coming make makes making made use uses using used work works working worked ask asking tell know think time times way maybe please kindly currently regularly usually always still already again too very more most less other another same different both every all only not dont doesnt cant wont im ive id weve wed were was been being start starting business new brand people customers customer guests kids serving servings yield yields portion portions couple pair few several handful bunch dozen stuff month months monthly weekly daily year yearly out small smaller bigger biggest large little lot lots bit good ok okay safe suitable right fit fits better great nice decent high low quick friday monday tuesday wednesday thursday today tomorrow asap week next available show give send list lists ur r cheapest cheaper selection kind kinds type types brand brands product products item items from at be yall guys free rush hurry worries sure son daughter wife husband mom mother dad father kid child children baby friend",
);
/** Fine to leave out when nothing says it: "hot tea" is tea. */
const SOFT = words("hot fresh premium quality gourmet drink drinks beverage beverages mix commercial real authentic instock pure restock cafe style tasting fancy favorite popular organicc");

/** Drinks they'd make, and what's on the list for making them. */
const MADE_WITH = table<string>({
  cappuccino: "espresso", americano: "espresso", macchiato: "espresso", cortado: "espresso", flatwhite: "espresso", ristretto: "espresso", affogato: "espresso",
  coldbrew: "coffee", drip: "coffee", ethiopian: "coffee", ethiopia: "coffee", sumatra: "coffee", guatemala: "coffee", guatemalan: "coffee", brazilian: "coffee", brazil: "coffee", kenya: "coffee",
  oolong: "tea", rooibos: "tea", darjeeling: "tea", italiansoda: "syrup", milkshake: "frappe",
});

/** Flavors that aren't on the list. The business does source those. */
const FLAVORS = words(
  "lavender rose pumpkin pumpkinspice gingerbread ginger peppermint almond amaretto irishcream cookiescream butterscotch maple cherry lychee guava lemon lime orange grape apple pomegranate cranberry blackberry elderflower dragonfruit papaya kiwi ube pandan durian tiramisu toffee marshmallow smores eggnog cardamom turmeric tumeric sesame acai yuzu calamansi cucumber basil mochi praline chestnut walnut pecan oreo cheesecake custard tres",
);
const REAL = new Set(
  [
  ...FAULTS, ...FLAVORS, ...Object.keys(MADE_WITH), ...Object.keys(DIET), ...DIET_FACTS, ...PLACES, ...VILLAGES, ...DELIVERY, ...PRICE, ...SERVICE, ...PARTS, ...MACHINES, ...MACHINE_WORDS, ...GOODS_WORDS, ...PRINT,
  ...PACKAGING_WORDS, ...ORDERING, ...CONTACT, ...TOPICS, ...FILLER, ...SOFT, ...Object.keys(KINDS),
  ...words(
    "milktea energydrink milk creamer creamers dairy oat soy halfandhalf whippedcream icecream whip honey water soda sodas juice juices lemonade kombucha beer wine cola coke sprite pepsi redbull monster bull food snacks snack cookies cookie cake cakes muffins donuts croissants bagels bread sandwich sandwiches pastry pastries chips nuts butter cheese eggs spoons spoon forks fork knives cutlery utensils plates plate bowls bowl trays tray carriers holders racks glasses mugs mug glassware gloves towels towel soap cleaner cleaners cleaning descaler detergent tablets sanitizer brush brushes pump pumps shaker shakers pitcher pitchers tamper tampers scoop scoops thermometer timer timers whisk whisks apron aprons sign signs register receipt receipts frenchpress looseleaf chargers nitro instant medium light monin davinci ghirardelli starbucks hershey nescafe folgers illy peets lipton tazo twinings bigelow oatly nutella simple jobs salted unsweetened rice noodles spam treet chicken beef pork fish shrimp sugar salt pepper ketchup mayo mustard sauce oil flour yeast corn tortilla tacos pizza fries candy gum mints ice tape bleach paper towels tissue foam foil wrap diapers shampoo charcoal marshmallows sprinkles whey collagen creatine vitamins matches batteries furniture tables chairs truck car boat house power energy hibachi",
  ),
].flatMap((w) => [w, single(w)]),
);

/* ---------- Reading the search ---------- */

const spellable = (list: Iterable<string>) => [...new Set(list)].filter((t) => t.length > 3 && !/\d/.test(t));
const ITEM_WORDS = spellable([...PRODUCTS.flatMap((p) => tokens(p).own), ...Object.keys(KINDS), ...Object.keys(MADE_WITH).filter((w) => w.length > 5)]);
const MAKER_WORDS = MACHINE_BRANDS.flatMap((text) => tidy(text)).filter((w) => w.length > 3 && w !== "turbo");
const LEAD_WORDS = spellable([...GOODS, ...MACHINES, ...MAKER_WORDS, ...SERVICE, ...DELIVERY, ...PLACES, ...Object.keys(DIET), ...PRICE, ...TOPICS]);
const known = (word: string) =>
  word.length < 4 || /\d/.test(word) || EVERYDAY.has(word) || REAL.has(word) || REAL.has(single(word)) || word in SAME || hit(ITEM_WORDS, word) || BREAKS.has(word) || FAR.has(word) || HOURS.has(word) || LEAD_WORDS.some((t) => t.startsWith(word) || single(t) === single(word));

/** The words, with a misspelled one standing for the closest ones there are. */
function read(text: string): { all: string[]; forms: (word: string) => string[] } {
  const near = new Map<string, string[]>();
  const corrected = tidy(text).map((word) => {
    if (known(word)) return SAME[word] ?? word;
    // An item before a page or a service, unless the other is the closer spelling: "tapoica" is tapioca, not tropical.
    const close = [closest(ITEM_WORDS, word), closest(LEAD_WORDS, word)].filter((list) => list[0]).sort((a, b) => slips(word, a[0]!) - slips(word, b[0]!))[0];
    if (!close) return word;
    near.set(close[0]!, close);
    return close[0]!;
  });
  // A corrected word can complete a phrase: "glutten free".
  const all = near.size > 0 ? tidy(corrected.join(" ").replace(/(\d)p(\d)/g, "$1.$2")) : corrected;
  return { all, forms: (word) => near.get(word) ?? [word] };
}

/** Did spelling help turn this word into another one? The tests ask it about every everyday word. */
export const respelled = (word: string) => read(word).all.some((w) => read(word).forms(w)[0] !== w || !tidy(word).includes(w)) && !(word in SAME);

const VESSELS = table<string>({ bag: "bag", sack: "bag", box: "box", carton: "box", case: "case", jug: "jug", jar: "jar", tub: "jar", bottle: "bottle", pouch: "pouch", sachet: "pouch", teabag: "teabag" });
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
  // The one they named in full, whatever else they said.
  const full = PRODUCTS.filter((p) => tokens(p).name.every((w) => FILLER.has(w) || asked.some((a) => forms(a).includes(w))));
  if (full.length > 0) return full;
  const listed = (w: string) => forms(w).some((f) => PRODUCTS.some((p) => hit(tokens(p).own, f, true)));
  const names = asked.filter((w) => w.length > 2 && !measures(w) && !kindOf(w) && !WEAK.has(single(w)) && !(single(w) in MADE_WITH) && listed(w));
  if (names.length > 0) {
    // "blue mountain" is the one with both words in it.
    const count = (p: Product, list: string[]) => list.filter((w) => forms(w).some((f) => hit(tokens(p).own, f, true))).length;
    const score = (p: Product) => count(p, names) * 10 + (count(p, names) > 0 ? count(p, asked) : 0);
    const best = Math.max(...PRODUCTS.map(score));
    const top = PRODUCTS.filter((p) => score(p) === best);
    // "Torani pumps" isn't all 31 Torani syrups.
    return top.length > 15 ? [] : top;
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

/** Said in a sentence, not part of a name. */
const BREAKS = words(
  "i im we us our ours my mine me you u your they them their he she it its this that these those someone somebody anyone anybody something anything everyone who whom what whats which where when why how is are was were am be been being isnt arent wasnt do does did dont doesnt didnt can cant cannot could couldnt will wont would wouldnt should shall may might must has have had havent get got getting gets give gives giving go going goes went come comes coming came make makes making made use uses using used work works working worked want wants wanted need needs needed looking look help tell told know think find found show see send sent bring buy buying bought sell sells selling carry carries stock offer supply start starting open opening opened run running ran out keep keeps keeping stop stops stopped turn turns turning turned not never no nor only just please thanks thank but if because so than then for to from at on by into onto about over under until during while before after without within near around since also too very really much many few more most less least better best worst cheaper cheapest worth enough instead need way ways lot lots until there here same other another both each every all any some long soon fast quick old",
);
/* ---------- Leads ---------- */

/** Something is wrong with a machine. */
const FAULT =
  /\b(?:not|isn['’]?t|aren['’]?t|won['’]?t|will not|wont|doesn['’]?t|does not|can['’]?t|cannot|stopped|stops|quit|quits|keeps?|no longer|barely)\s+(?:\w+ing|turn|work|heat|cool|start|brew|grind|steam|run|power|make|spin|blend|pump|freeze|get|go|dispense|hold|cold|hot|on)\b|\b(?:broken?|broke|leak(?:s|ing|y)?|clog(?:s|ged|ging)?|jam(?:med|ming)|stuck|nois(?:e|y|es)|loud|grinding sound|errors?|fault(?:y)?|overheat(?:s|ing)?|burn(?:ing|t)|smok(?:e|es|ing)|spark(?:s|ing)?|tripp(?:ed|ing)|dead|died|dripping|down|crack(?:ed)?|blocked|low pressure|no (?:pressure|steam|power|heat|hot water|water)|too (?:hot|cold|slow|weak)|look at|check (?:out|on)|problems?|issues?|acting up|out of order|malfunction\w*)\b/i;
/** Their own search, sent as it is. */
const own = (typed: string): Lead => ({ title: `“${typed}”`, action: "Ask us about this", ask: askThis(typed) });

/** `typed` is the whole search, for the message. The page it goes to carries it along. */
const along = (to: string, typed: string, { item, hash = "" }: { item?: string; hash?: string } = {}) => `${to}?${new URLSearchParams({ ...(item ? { item } : {}), for: typed })}${hash}`;

/** A machine that needs something is a question first. A maker's name on its own is the page first. */
function machineLeads(typed: string, all: string[], needs: boolean): Lead[] {
  const maker = makerIn(all);
  const page: Lead = {
    title: maker ?? "Machines & service",
    action: maker ? "Quote, service or parts" : "The six makers we sell and service",
    to: along("/archway/machines", typed, { hash: maker && `#${makerId(maker)}` }),
  };
  return needs ? [own(typed), page] : [page, own(typed)];
}

/** The five things the business prints on, by what people call them. A cup is only a cup when it's none of the others. */
const PRINTED: [Set<string>, item: string][] = [
  [words("napkin napkins"), "napkins"],
  [words("tumbler tumblers"), "tumblers"],
  [words("jacket jackets sleeve sleeves"), "jackets"],
  [words("cup cups"), "cups"],
  [words("packaging bag bags box boxes"), "packaging"],
];

function goodsLeads(typed: string, all: string[], partners: string[]): Lead[] {
  const meant = all.filter((w) => !FILLER.has(w) && !BREAKS.has(w));
  // "cup carrier" and "cup lids" aren't cups.
  const last = meant.at(-1);
  const printable = all.some((w) => CUPS.has(w) && (w === last || w !== single(w))) || (all.some((w) => PRINT.has(w)) && all.some((w) => PACKAGING_WORDS.has(w))) || all.includes("packaging");
  const print: Lead = {
    title: "Cups & printing",
    action: all.includes("packaging") ? "Print your logo on packaging too" : "Print your logo on cups and more",
    to: along("/archway/printing", typed, { item: PRINTED.find(([names]) => all.some((w) => names.has(w)))?.[1] }),
  };
  // A partner brand has its own line and its own way to ask.
  return [...(printable ? [print] : []), ...(partners.length > 0 ? [] : [own(typed)])];
}

/** "to Hawaii", when it isn't somewhere on the list of places above. */
const farPlace = (raw: string) => {
  const far = /\bto (?!you\b|us\b|me\b|guam\b)(?:the )?(\p{L}[\p{L}'’ -]*)$/iu.exec(raw.replace(/[?.! ]+$/, "").replace(/ (?:for )?free$/i, ""))?.[1];
  return far && !/guam|caf[eé]|shop|store|restaurant|hotel|door|home|office|customer/i.test(far) && far.split(" ").length < 4 ? far : undefined;
};

/** The published offer first, then a way to ask under it. */
function deliveryLeads(raw: string, typed: string, all: string[]): Lead[] {
  const listed = all.some((w) => PLACES.has(w));
  const village = all.some((w) => VILLAGES.has(w));
  const beyond = listed || all.some((w) => FAR.has(w)) || (!village && farPlace(raw) !== undefined);
  const answer: Lead | undefined = !beyond
    ? { title: "Spend over $50 and delivery on Guam is free", action: "Delivery and hours", to: along("/archway/contact", typed) }
    : /\bfree\b|\$ ?50\b|\b50 dollars\b/i.test(raw)
      ? { title: "Free delivery over $50 is for Guam", action: "Delivery and hours", to: along("/archway/contact", typed) }
      : listed
        ? { title: "We distribute to the CNMI, Palau and the FSM", action: "Delivery and hours", to: along("/archway/contact", typed) }
        : undefined;
  return answer ? [answer, own(typed)] : [own(typed)];
}

const hoursLead = (typed: string): Lead => ({ title: "Open Monday to Friday, 8am to 4pm", action: "Closed for lunch, 12pm to 1pm", to: along("/archway/contact", typed) });
const contactLead = (typed: string): Lead => ({ title: "Contact", action: "Phone, address and hours", to: along("/archway/contact", typed) });

/* ---------- The search ---------- */

const ALL_OF_IT = /^(?:(?:show me |see )?(?:everything|all|all (?:items|products)|products|items|full list|list)|what (?:do|can) (?:you|i|we) (?:sell|have|carry|stock|offer|buy|get))(?: here)?$/;
/** "coffee for a hotel breakfast": what comes after "for" is why they want it. */
const USE = /^(.*?\S)\s+(?:for|to use (?:in|with|for)|to go with|that works? (?:in|with|for)|to serve (?:at|for|with))\s+(.+)$/i;
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATES = new RegExp(`(?:\\b(?:by|on|before|after|for|until)\\s+)?(?:\\bthe\\s+)?(?:\\b(?:${MONTH})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!\\s*(?:lb|oz|kg|gal|case|box|bag|bottle))|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTH})\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b(?!\\s*(?:lb|oz|kg|gal|pound|ounce))|\\b\\d{1,2}(?:st|nd|rd|th)\\b)`, "gi");

/** "@ $20", "$20 each": what they'd pay isn't a size either. */
const PRICED = /@\s*\$?\d+(?:[.,]\d+)*|\$\s?\d+(?:[.,]\d+)* ?(?:each|ea|per|a)\b(?: (?:case|box|bag|bottle|jug|lb|pound)\b)?/gi;

const FLAVOR_WORDS = new Set(PRODUCTS.flatMap((p) => tokens(p).name).filter((w) => w.length > 3 && !kindOf(w) && !WEAK.has(w) && !/\d/.test(w)));
const NAMES = PRODUCTS.flatMap((p) => (/[“”]/.test(p.name) ? [p.name, p.name.replace(/[“”]/g, "")] : [p.name]));

const RULING = /\b(?:hates?|dislikes?|sick of|tired of|can(?:no|['’]?)t stand|(?:do|does)n['’]?t (?:like|want|need)|not (?:a )?(?:big )?fans? of|(?:but )?not|(?:are|is)n['’]?t|no|except(?: for)?|without|minus|besides|other than|(?:anything|everything|all) but|instead of|omit|avoid(?:ing)?|skip|exclud(?:e|ing)|leave out|nothing (?:from|with|by))\s+(?:(?:the|any|from|your)\s+)*/gi;
const BRANDS = [...new Set([...PRODUCTS.map((p) => p.brand), ...PARTNERS, ...MACHINE_BRANDS])];
const BRAND_STARTS = BRANDS.map((name) => [name, tidy(name).join(" ")] as const);
/** Enough of a brand to rule it out by: "Dr. Smoothie" by both words, "Lavazza" or "Curtis" by the one. */
const SHORT = words("lavazza torani mountanos harney lotus shangri aiya mocafe cappuccine curtis wilbur rancilio egro karat teazone drsmoothie frozenbean pb2 mighty devil rio");

const BRAND_FREE = new RegExp(`\\b(${BRANDS.join("|").replace(/[.]/g, "\\.")})[- ]free\\b`, "gi");

/** "Coffee, no Lavazza" and "caramel but not the syrup": what they ruled out is never the answer. `text` is the search without it. */
function ruledOut(said: string): { text: string; out: (p: Product) => boolean } {
  const gone: ((p: Product) => boolean)[] = [];
  // "Torani-free" and "leave the Torani out" say it the other way around.
  const raw = said.replace(BRAND_FREE, "no $1").replace(/\b(?:leave|keep)\s+(?:the\s+)?((?:\S+\s+){1,3}?)out\b/gi, "no $1");
  let text = raw;
  for (const { 0: no, index } of raw.matchAll(RULING)) {
    const clause = /^[^,.;?!]*/.exec(raw.slice(index + no.length))![0];
    const names = clause.split(" ");
    // As far as it names something here: "not Torani or Monin" goes on past the "or".
    let last = 0;
    for (let i = 0; i < names.length; i += 1) {
      const one = /^(?:or|and|nor|any)$/i.test(names[i]!);
      if (one) continue;
      const rest = tidy(names.slice(i).join(" ")).join(" ");
      const brand = BRAND_STARTS.find(([, start]) => rest.startsWith(start))?.[0];
      const long = brand ? brand.split(" ").length : 1;
      const [word = ""] = read(names.slice(i, i + long).join(" ")).all;
      const pair = tidy(names.slice(i, i + 2).join(" "))[0] ?? "";
      const kind = kindOf(word);
      if (brand) gone.push((p) => p.brand === brand);
      else if (SHORT.has(word)) gone.push((p) => hit(tidy(p.brand), word, true));
      else if (pair === "sugarfree" || pair === "zerosugar") gone.push((p) => hit(tokens(p).own, "sugarfree"));
      else if (word === "decaf") gone.push((p) => hit(tokens(p).own, "decaf", true));
      else if (kind) gone.push((p) => KINDS[kind]!(p, true) === 2);
      else break;
      i += brand ? long - 1 : pair === "sugarfree" || pair === "zerosugar" ? 1 : 0;
      last = i + 1;
    }
    if (last > 0) text = text.replace(`${no}${names.slice(0, last).join(" ")}`, " ");
  }
  return { text: text.replace(/[^\S\n]+/g, " ").replace(/^[\s,.;]+|[\s,;]+$/g, ""), out: (p) => gone.some((is) => is(p)) };
}

/** A word in an item's name that makes it another item. Asked for without it, that item is close and no more. */
const OTHERWISE = words("decaf sugarfree zerosugar");
const otherwise = (p: Product) => tokens(p).name.some((w) => OTHERWISE.has(w));
/** The words around a name when they ask for it. Anything else they add changes the question. */
const POLITE = words("a an all in the and or of any some i im we need want like would looking do does you u have has got carry sell can get me is are there please thanks thank hi hello hey");
/** Asked along with an item, these are about what's in it. */
const INGREDIENTS = words("milk dairy nut nuts peanut peanuts soy gluten wheat egg eggs lactose");

const SUGARLESS = words("sugarfree zerosugar");
const SUGAR_FREE = /\b(?:sugar[- ]?free|zero[- ]sugar)\b/gi;
/** Said of one item in a list, so the "sugar free" before it isn't about this one. */
const REGULAR = /\b(?:regular|original|normal|full[- ]sugar|with sugar)\b/i;
const NOT_SUGARLESS = "Not listed as sugar-free";
/** The title for an item they named with an allergy or a diet. Its row has what its own page says. */
export const ASKED = "You asked about";
/** The same food by another name. */
const FOOD = table({ dairy: "milk", lactose: "milk", cheese: "milk", butter: "milk", soya: "soy", coconuts: "coconut" });

/* ---------- A whole order ---------- */

/** "3 cases", "a dozen", "2x". */
const COUNTED = /(?:^|[^\p{L}\p{N}/.])(?:\d+|an?|one|two|three|four|five|six|ten|half an?|dozen|couple(?: of)?|few)\s*(?:more\s+)?(?:cases?|cs|ctns?|cartons?|boxe?s?|bags?|bottles?|btls?|jugs?|jars?|packs?|pouches|dozen|pcs|units?|x)(?![\p{L}\p{N}])/iu;
/** Only says more about what's beside it: "ground", "3 lb", "gluten free". */
const describes = (part: string) => read(part).all.every((w) => FILLER.has(w) || BREAKS.has(w) || WEAK.has(w) || measures(w) || w === "wholebean" || w in DIET || SOFT.has(w));

/** "Whole order:" */
const LEAD_IN = /^([^:\d]{1,60}):\s*(?=\S)/;
/** Only when it says nothing but that a list is coming: "Sizes for taro:" is part of the question. */
const listing = (text: string) => text.replace(LEAD_IN, (lead, says: string) => (tidy(says).every((w) => FILLER.has(w) || BREAKS.has(w) || ORDERING.has(w) || POLITE.has(w) || /^(?:whole|full|list|following|items?)$/.test(w)) ? "" : lead));

/** A "no" the diet words above already answer. */
const NO_DIET = /\b(?:no|without|with no|zero|non|free of|free from)[- ]+(?:any |added )?(?:caffeine|sugar|fat|carbs?|calories|gmo)(?: added)?\b|\b(?:caffeine|gluten|dairy|lactose|soy|gmo|carb)[- ]free\b|\b(?:non|un)[- ]?(?:gmo|sweetened|dairy)\b/gi;

/** Ways to say no that the kit's check doesn't list. */
const REFUSED = /\b(?:nobody|no[- ]?one|pass on|hold (?:the|off)|(?:keep|leave|hold)\b.*\boff)\b/i;

/** The flavors here that a word nobody spells that way was meant to be. */
const misspelt = (word: string): string[] => {
  if (word.length < 4 || known(word)) return [];
  const close = closest(ITEM_WORDS, word);
  return close.filter((w) => slips(word, w) === slips(word, close[0]!)).slice(0, 3);
};

/** What they typed, cut into its items. A part that only describes stays with the one before it. */
function cut(lines: string): string[] {
  const parts: string[] = [];
  let lead = "";
  const text = lines.replace(/\bharney (?:and|&|n) sons\b/gi, "harney sons");
  for (const one of splitOrder(text, { names: NAMES })) {
    // "6 honeydew, 6 taro": in a list, a bare number is how many.
    const part = one.replace(/^\d+\s+(?=\p{L}{3})/iu, (count) => (COUNTED.test(one) || isSize(tidy(one.slice(count.length))[0] ?? "") ? count : ""));
    if (!describes(part)) {
      parts.push(`${lead}${part}`);
      lead = "";
    } else if (parts.length > 0) parts[parts.length - 1] += ` ${part}`;
    else lead += `${part} `;
  }
  return parts;
}

interface Limits {
  /** Never listed for this search. */
  out: (p: Product) => boolean;
  /** Set when they said what they can't have: true for an item whose own page prints that it's fine. */
  printed?: (p: Product) => boolean;
  /** Is every one of these words something these items are? */
  accounts: (items: Product[], heard: string[]) => boolean;
}

/** Each part of an order, found on its own and shown together. Nothing when no part of it is on the list. */
function order(parts: string[], typed: string, { out, printed, accounts }: Limits): Found | undefined {
  // "vanilla and caramel syrup" is two syrups, and "sugar free vanilla and hazelnut" is two sugar free ones.
  const kind = /\s(syrups?|sauces?|powders?|teas?|coffees?|beans?|purees?|smoothies?|frappes?)$/i.exec((parts.at(-1) ?? "").replace(/\bvanilla beans?$/i, ""))?.[0] ?? "";
  const says = (part: string) => part.search(SUGAR_FREE) >= 0;
  let sugarless = says(parts.at(-1) ?? "") && /(?:free|sugar)(?: syrups?)?[?.! ]*$/i.test(parts.at(-1) ?? "") && !parts.some((part) => COUNTED.test(part));
  const each = parts.map((words) => {
    const part = thing(words);
    const ways = [...(kind && !tidy(words).some((w) => kindOf(w)) ? [`${part}${kind}`] : []), part];
    const get = (before = "") => ways.map((way) => find(before + way, typed)).find((found) => found.items.length > 0);
    sugarless ||= says(words);
    if (sugarless && !says(words) && !REGULAR.test(words)) {
      const found = get("sugar free ");
      if (found) return { words, found };
      const plain = get();
      if (plain && !COUNTED.test(words)) return { words, found: { ...plain, items: [], related: plain.items, relatedTitle: NOT_SUGARLESS, understood: false } };
    }
    return { words, found: get() ?? find(part, typed) };
  });
  if (!each.some(({ found }) => found.items.length > 0)) return undefined;
  const pick = (from: Product[]) => {
    const set = new Set(from);
    const all = PRODUCTS.filter((p) => set.has(p) && !out(p));
    return [...all.filter((p) => !otherwise(p)), ...all.filter(otherwise)];
  };
  let items = pick(each.flatMap(({ found }) => found.items));
  let related = pick(each.flatMap(({ found }) => found.related));
  if (printed) {
    related = pick([...items, ...related].filter((p) => !printed(p)));
    items = items.filter(printed);
  }
  related = related.filter((p) => !items.includes(p));
  // "What frappes are safe" isn't asking about 23 of them.
  if (printed && related.length > 12) related = [];
  // One message takes the whole order, whichever item they pick.
  const leads = [own(typed), ...each.flatMap(({ found }) => found.leads.filter((lead) => lead.to))].filter((lead, i, all) => all.findIndex((other) => other.to === lead.to) === i);
  const missing = each.filter(({ words, found }) => found.items.length + found.related.length === 0 && !found.leads.some((lead) => lead.to) && !found.heading && !describes(words)).map(({ words }) => words);
  return {
    items,
    related,
    leads,
    missing,
    understood: !printed && missing.length === 0 && each.every(({ words, found }) => accounts(found.items, read(words).all)),
    heading: printed && items.length === 0 ? CANT_TELL : undefined,
    relatedTitle: printed ? ASKED : each.find(({ found }) => found.relatedTitle)?.found.relatedTitle,
    named: new Set(each.flatMap(({ found }) => [...(found.named ?? [])])),
    first: each.find(({ found }) => found.items.length > 0)?.found.items[0]?.layer,
  };
}

/** `typed` is what the message will say. It's the whole search, even when this is one part of it. */
export function find(query: string, typed = query.trim()): Found {
  const said = visible(query).replace(/[^\S\n]+/g, " ").trim();
  // "Jan 15" and "12/31" are days, never a size or a count.
  const body = listing(said);
  const undated = body.replace(DATES, " ").replace(PRICED, " ").replace(/[^\S\n]+/g, " ").trim() || body;
  // A pasted order keeps its lines until it's cut into parts.
  const { text: lines, out } = ruledOut(undated);
  const raw = lines.replace(/\s+/g, " ");
  if (!said) return { items: PRODUCTS, related: [], leads: [], understood: true };
  // They only said what they don't want. Their words go as they are, about nothing in particular.
  if (!raw) return { items: [], related: [], leads: [], understood: false };
  if (!/[\p{L}\p{N}]/u.test(raw)) return { items: [], related: [], leads: [], understood: false, unread: true };
  if (ALL_OF_IT.test(raw.toLowerCase().replace(/[?.!]+$/, ""))) return { items: PRODUCTS, related: [], leads: [], understood: true };

  // "The" is in a coffee's name, and nobody types it to find that.
  if (/^(?:a|an|the|and|hello|hi)[.!? ]*$/i.test(raw)) return { items: [], related: [], leads: [], understood: false, unread: true };

  const { all, forms } = read(raw);
  const priced = all.some((w) => PRICE.has(w));
  const stripped = thing(raw);
  const leads: Lead[] = [];

  // "syrup without coconut" must never list the coconut one.
  const naming = NAMES.filter((name) => raw.toLowerCase().includes(name.toLowerCase()));
  const isFood = (w: string) => w === "fruit" || (w !== "decaf" && FLAVOR_WORDS.has(w));
  const asked = dietRequest(raw, { names: naming }) ?? dietRequest(raw, { names: naming, isFood });
  // "No nuts, and no tarro": each part is read again with the flavors here, however they're spelled.
  const ruled = raw.split(/[,.;:!?()]|\b(?:and|but|just|only|with)\b/i).flatMap((part) => {
    const one = dietRequest(part, { names: naming, isFood: (w) => isFood(w) || misspelt(w).some(isFood) });
    // "Whey protein dairy free" rules out dairy, not whey.
    const freeOf = (w: string) => !/\bfree\b/i.test(part) || new RegExp(`\\b${w}\\w*[- ]free\\b`, "i").test(part);
    return one?.kind === "avoid" ? one.foods.filter(freeOf).flatMap((w) => (isFood(w) ? [w] : [w, ...misspelt(w)])) : [];
  });
  const avoiding = asked ? { ...asked, foods: [...new Set([...asked.foods, ...ruled])] } : ruled.length > 0 ? { kind: "avoid" as const, foods: ruled } : null;
  // Any other "no" is one we can't read, whatever it was meant to rule out. Nothing is listed then, so it's never the thing they said no to.
  const unreadNo = raw.split(/[,.;:!?()]|\bbut\b/i).some((part) => {
    const left = part.replace(NO_DIET, " ");
    return (saysNo(left, NAMES) || REFUSED.test(left)) && !dietRequest(part, { names: naming, isFood: (w) => isFood(w) || misspelt(w).some(isFood) });
  });
  const banned = (p: Product) => out(p) || (avoiding !== null && avoiding.foods.some((food) => hit(tokens(p).own, food, true) || (food === "chocolate" && hit(tokens(p).own, "mocha"))));
  /** Its own page lists the food they can't have, or says it's made around it. */
  const risky = (p: Product) => avoiding !== null && avoiding.foods.some((food) => p.warns.foods.includes(FOOD[food] ?? food) || (/nut|egg|soy|wheat/.test(food) && p.warns.facility !== undefined));
  const diets = all.filter((w) => w in DIET);
  const facts = all.filter((w) => DIET_FACTS.has(w));
  const diabetic = all.some((w) => LESS_SUGAR.has(w));
  const meaning = (list: string[]) => list.filter((w) => !FILLER.has(w) && !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !LESS_SUGAR.has(w));

  // What it's for only counts when it helps: "ground coffee for a drip machine" is ground coffee.
  let scope = all;
  let use = false;
  const [, before = "", after = ""] = USE.exec(stripped) ?? [];
  if (before) {
    const head = read(before).all;
    const main = meaning(head);
    const about = main.some((w) => SERVICE.has(w) || PARTS.has(w) || DELIVERY.has(w) || MACHINES.has(w) || w === "machine") || FAULT.test(before) || makerIn(head);
    // "water filter for Wilbur Curtis" is still about the Curtis.
    const theirs = makerIn(all) !== undefined && match(main, forms).items.length === 0;
    const named = !theirs && main.some((w) => !BREAKS.has(w) && !TOPICS.has(w) && !ORDERING.has(w) && !CONTACT.has(w) && !SOFT.has(w) && !measures(w));
    if (named && !about && match(meaning(all), forms).items.length === 0) {
      const tail = read(after).all.filter((w) => w in DIET || DIET_FACTS.has(w) || LESS_SUGAR.has(w) || PLACES.has(w) || VILLAGES.has(w) || FAR.has(w) || DELIVERY.has(w));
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
  // Work on a machine, a part for one, or a price: nothing on the item list is the answer.
  const needs = !installing && (wantsPart || faulty || (fixing && !wholeTopicOnly) || (machine && (scope.some((w) => /^quotes?$/.test(w)) || (priced && maker !== undefined))));

  const place = (w: string) => PLACES.has(w) || VILLAGES.has(w) || FAR.has(w);
  const free = /\$ ?50\b|\bfree (?:delivery|shipping)\b/i.test(raw);
  const delivery = !machine && !needs && (has(DELIVERY) || scope.some(place) || free);
  const meant = scope.filter((w) => !FILLER.has(w) && !LESS_SUGAR.has(w));
  const asking = meant.length > 0 ? meant : scope;

  // What's left once the price, the place, the diet and the business of it are taken out.
  let core = asking.filter((w) => !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !(delivery && (DELIVERY.has(w) || place(w) || (free && /^(?:50|free|orders?|dollars?)$/.test(w)))));
  const far = delivery ? tidy(farPlace(raw) ?? "") : [];
  if (far.length > 0) core = core.filter((w) => !far.includes(w));
  const hours = /\b(?:what time|open|opened|close|closed|closes|hours?|there|come|call|visit|pick ?up)\b/i.test(raw) || core.every((w) => HOURS.has(w));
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

  const machineOnly = (machine || needs) && !(!needs && !installing && core.length > 0 && core.every((w) => kindOf(w)));
  const goodsKey = core.some((w) => GOODS.has(w)) || has(PRINT);
  const goodsOnly = goodsKey && core.every((w) => GOODS_WORDS.has(w) || GOODS_WORDS.has(single(w)) || isSize(w));

  const partners = PARTNERS.filter((name) => all.includes(tidy(name).join("")));
  let { items, related } = machineOnly && !(goodsKey && !needs) ? { items: [] as Product[], related: [] as Product[] } : look(core);
  const packaging = items.length === 0 && core.some((w) => /^(bags?|box(es)?)$/.test(w)) && core.every((w) => PACKAGING_WORDS.has(w)) && !core.every((w) => measures(w) || kindOf(w));

  if (machineOnly && !(items.length > 0 && !needs)) leads.push(...machineLeads(typed, all, needs));
  else if ((goodsKey && (items.length === 0 || goodsOnly)) || packaging) leads.push(...goodsLeads(typed, scope, partners));

  const inside = core.some((w) => INGREDIENTS.has(w));
  // Any flavor that isn't listed is one the business offers to source, whether or not anyone here has heard of it.
  const flavor = (w: string) => FLAVORS.has(w) || !(REAL.has(w) || REAL.has(single(w)) || EVERYDAY.has(w) || EVERYDAY.has(single(w)) || measures(w) || /\d/.test(w) || !/\p{L}{3}/u.test(w));
  const flavoring = core.length > 1 && /^(syrup|sauce|flavor)$/.test(kindOf(core.at(-1) ?? "") ?? "") && !core.some(measures);
  const source =
    items.length === 0 && (!inside || (flavoring && single(core.at(-1)!) === "flavor")) && !avoiding && diets.length === 0 && !diabetic && !machineOnly && !goodsKey &&
    (flavoring || (core.some((w) => flavor(w) && !hit(ITEM_WORDS, w, true)) && core.every((w) => flavor(w) || measures(w) || kindOf(w) !== undefined || SOFT.has(w) || SUGARLESS.has(w) || hit(ITEM_WORDS, w, true))));

  const isNamed = (p: Product) => tokens(p).name.every((w) => scope.includes(w) || w === "syrup" || w === "tea" || /^\d+$/.test(w));
  const fits = (p: Product, word: string) => {
    const { own, near, pack } = tokens(p);
    return forms(word).some((f) => hit(own, f) || hit(near, f, true) || (kindOf(f) !== undefined && KINDS[kindOf(f)!]!(p, false) > 0) || (measures(f) && sizeGrade(p, f) === 2) || (f === "ground" && pack.includes(f)));
  };
  // Is every word they typed something these are? How many they want is part of an order. A day, a price or an emoji is something more.
  const accounts = (list: Product[], heard = all) => body === undated && !/[^\p{L}\p{M}\p{N}\s'’‘"“”.,;?!&%()/-]/u.test(said) && heard.every((w) => POLITE.has(w) || w in DIET || list.some((p) => fits(p, w)));

  const byName = (p: Product) => isNamed(p) || core.some((w) => !kindOf(w) && !WEAK.has(w) && hit(tokens(p).name, w));
  // "3 cases of taro, 2 cases of matcha and straws" is three searches.
  const listed = cut(lines);
  // "taro matcha vanilla" is too, when nothing here is two of them at once.
  const names = (w: string) => !kindOf(w) && !measures(w) && !WEAK.has(w) && !MACHINES.has(w) && !GOODS.has(w) && PRODUCTS.some((p) => hit(tokens(p).name, w, true));
  const spaced = listed.length === 1 && core.length > 1 && core.every(names) && !PRODUCTS.some((p) => core.filter((w) => hit(tokens(p).own, w, true)).length > 1);
  // "strawberry puree or syrup" is the puree and the syrup, both strawberry.
  const [, ofIt = "", one = "", another = ""] = /^(.*\S)\s+(\S+)\s+(?:or|and)\s+(\S+)$/i.exec(thing(raw, false)) ?? [];
  const either = kindOf(tidy(one)[0] ?? "") !== undefined && kindOf(tidy(another)[0] ?? "") !== undefined && !kindOf(tidy(ofIt).at(-1) ?? "");
  const parts = either ? [`${ofIt} ${one}`, `${ofIt} ${another}`] : spaced ? core : listed;
  // Two amounts are two things, whatever else is said. Otherwise a list is one only when the whole of it finds nothing, or commas keep its parts apart.
  const counted = parts.filter((part) => COUNTED.test(part)).length > 1;
  const list = core.length > 1 && !goodsOnly && !machineOnly && !wholeTopic && !delivery && !use && (items.length === 0 || /[,;\n]/.test(lines));
  if (parts.length > 1 && (counted || list) && !unreadNo) {
    const cannot = avoiding !== null || diets.length > 0 || facts.length > 0 || diabetic;
    const whole = order(parts, typed, {
      out: (p) => out(p) || banned(p) || (risky(p) && !byName(p)),
      printed: cannot ? (p) => !avoiding && !diabetic && facts.length === 0 && diets.every((w) => DIET[w]!.includes(p.id)) : undefined,
      accounts,
    });
    if (whole) return whole;
  }

  let heading: string | undefined;
  let relatedTitle: string | undefined;
  if (diabetic) {
    // Show the ones sold as sugar free, under the name they're sold by, and pass the question on.
    const light = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar");
    const wanted = core.filter((w) => w !== "sugarfree" && w !== "zerosugar" && !FILLER.has(w) && !LESS_SUGAR.has(w));
    const same = wanted.length > 0 ? light.filter((p) => match(wanted, forms).items.includes(p)) : [];
    const syrups = wanted.length === 0 || wanted.some((w) => kindOf(w) === "syrup") || same.length > 0;
    related = same.length > 0 ? same : syrups ? light : [...items, ...related];
    items = [];
    if (syrups) relatedTitle = "Sugar-free syrups";
    heading = CANT_TELL;
  } else if (avoiding && diets.length === 0 && facts.length === 0 && !machineOnly) {
    const rest = core.filter((w) => w.length > 1 && !BREAKS.has(w) && !/^(?:allerg|intoleran|free$|contain|includ)/.test(w) && !avoiding.foods.includes(w) && !avoiding.foods.includes(single(w)));
    const near = look(rest);
    // One whose page lists that food is only here when they asked about it by name, with what the page says beside it.
    related = [...near.items, ...near.related].filter((p) => !banned(p) && (byName(p) || !risky(p)));
    if (related.length > 6) related = [];
    relatedTitle = ASKED;
    items = [];
    leads.length = 0;
    heading = CANT_TELL;
  } else if (diets.length > 0 || facts.length > 0) {
    // Only what an item's own page prints comes first. Everything else is a question.
    const sourced = (p: Product) => facts.length === 0 && diets.every((w) => DIET[w]!.includes(p.id));
    const clear = (p: Product) => byName(p) || !diets.some((w) => HAS[w]?.(p));
    const wide = core.length > 0 ? [...items, ...related, ...(items.length + related.length === 0 ? nearest(loose(core), forms) : [])] : [];
    items = (core.length > 0 ? items : PRODUCTS).filter((p) => sourced(p) && !banned(p));
    related = wide.filter((p) => !items.includes(p) && !banned(p) && clear(p) && (items.length === 0 || sourced(p)));
    if (items.length === 0 && related.length > 6) related = [];
    relatedTitle = ASKED;
    if (items.length === 0) heading = CANT_TELL;
  } else if (items.length === 0 && related.length === 0 && core.length > 0) {
    const goodsOrMachine = leads.length > 0;
    const named = core.filter((w) => !GOODS.has(w) && !MACHINES.has(w) && !kindOf(w));
    if (!wholeTopic && !(goodsOrMachine && (goodsOnly || machineOnly || named.length === 0))) related = nearest(loose(core).length > 0 ? loose(core) : core, forms, source);
    // "milk white chocolate sauce" may be an allergy or an order. "Closest" is no word for something that lists milk.
    if (inside) relatedTitle = ASKED;
  }
  // "sugar free chai": nothing calls itself that, so say so before showing the chai there is.
  if (items.length === 0 && !diabetic && !avoiding && diets.length === 0 && core.some((w) => SUGARLESS.has(w))) {
    const without = look(core.filter((w) => !SUGARLESS.has(w))).items;
    if (without.length > 0) {
      related = without;
      relatedTitle = NOT_SUGARLESS;
      const rest = thing(raw.replace(SUGAR_FREE, " ").replace(/\s+/g, " "));
      heading = `${rest.length < 30 && raw.includes(rest) ? `Nothing for “${rest}” here` : "Nothing like that here"} is listed as sugar-free. Ask us.`;
    }
  }
  items = items.filter((p) => !out(p));
  related = related.filter((p) => !items.includes(p) && !out(p));

  // Everything with the word in its name counts. The sugar free and decaf ones come last, unless that's what they asked for.
  if (!scope.some((w) => OTHERWISE.has(w))) items = [...items.filter((p) => !otherwise(p)), ...items.filter(otherwise)];

  if (unreadNo) {
    items = [];
    related = [];
    relatedTitle = undefined;
    if (!machineOnly) leads.length = 0;
  }

  if (delivery) leads.push(...deliveryLeads(raw, typed, all));

  const contactOnly = topical.length > 0 && topical.every(isContact);
  const visiting = /\b(?:you|u|store|shop)\b.*\b(?:open|closed?)\b|\bopen (?:on|during|till|until|late|early)\b/i.test(raw) && items.length === 0 && leads.length === 0;
  if (meant.length === 0 && /\bwhere\b.*\b(?:you|u|store|shop|place|office)\b/i.test(raw)) leads.push(contactLead(typed), own(typed));
  else if (/\b(?:have|got) an? (?:store|shop|office|location|storefront)\b/i.test(raw) && items.length === 0 && leads.length === 0) leads.push(contactLead(typed), own(typed));
  else if (/\b(?:come|stop|drop|swing) by\b/i.test(raw) && items.length === 0 && leads.length === 0) leads.push(hoursLead(typed), own(typed));
  else if (contactOnly && !machineOnly && (beyond.length === 0 || visiting)) {
    if (visiting) related = [];
    leads.push(topical.some((w) => HOURS.has(w) || /^(?:hours?|open|opening|clos\w+|saturday|sunday)$/.test(w)) ? hoursLead(typed) : contactLead(typed));
    leads.push(own(typed));
  } else if (topical.length > 0 && !delivery && !diabetic && !needs) {
    leads.push(own(typed));
  }
  if (priced && beyond.length === 0 && leads.length === 0 && diets.length === 0 && !diabetic) leads.push(own(typed));
  else if (priced && items.length > 1 && leads.length === 0) leads.push(own(typed));

  // "hello" isn't a thing to carry.
  if (meant.length === 0 && !diabetic && diets.length === 0 && items.length + related.length + leads.length === 0 && /^(?:hi|hello|hey|hafa adai|håfa adai|thanks?|thank you|ok(?:ay)?|yes|test(?:ing)?|a|the)[.! ]*$/i.test(raw)) return { items, related, leads, understood: false, unread: true };
  // What they named in full comes first: "100% crushed strawberry" before the strawberry banana.
  const exact = items.filter(isNamed);
  if (exact.length > 0 && exact.length < items.length) items = [...exact, ...items.filter((p) => !exact.includes(p))];

  // A page can still answer "why aren't you open Saturday". Otherwise it's a question for them.
  if (unreadNo && !leads.some((lead) => lead.to)) {
    leads.length = 0;
    heading = CANT_TELL;
  }

  // One search, one message.
  const sent = new Set<string>();
  const once = leads.filter((lead) => {
    const same = lead.ask ? (lead.ask.question === typed ? typed : JSON.stringify(lead.ask)) : `${lead.to}`;
    return !sent.has(same) && sent.add(same);
  });

  // The size they typed is the item's, or it isn't quite the item.
  const sized = scope.filter((w) => isSize(w) && /\d[a-z]/.test(w));
  return {
    items,
    related,
    leads: once,
    understood: accounts(items),
    heading,
    source: source && !unreadNo && related.length === 0 && !once.some((lead) => lead.to),
    first: exact[0]?.layer ?? first,
    top: exact[0],
    relatedTitle,
    unlisted: core.length > 0 && !delivery && !wholeTopic && !machineOnly,
    partners: items.length === 0 && !unreadNo ? partners : [],
    named: new Set([...items, ...related].filter((p) => isNamed(p) && sized.every((w) => sizeGrade(p, w) === 2))),
  };
}
