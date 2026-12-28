import { dietRequest, FOODS, putOff, saysNo, signature, spellNo } from "../../kit/diet";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { canLookUp, foodOf, holds, inEnglish, LABEL_WORDS, mentions, noInEnglish, onLabel, printedFact, printsAll, tastes, onlyDescribed } from "./contents";
import { passing, passLine, plainOnes } from "./asides";
import { ASKED, askThis, makerId, type Ask } from "./ask";
import { LAYERS, MACHINE_BRANDS, NOT_SURE, PARTNERS, PRODUCTS, type LayerId, type Product } from "./data";
import { EVERYDAY } from "./everyday";
import { lastCheck, notThese, refuses } from "./last";
import { comesIn, packed, packsRefused, reworded, type Refused } from "./packs";
import { PRINTABLE } from "./print";
import { casesOf, isRealWord, withoutTheirs } from "./asked";
import { amountsApart, countsOf, goesTo, oneNotTheOther, withoutNa, withoutOwnWhy, withoutSans, withoutSmall, withoutWhy } from "./order-words";
import { bestSellers, saidPlainly, spelled } from "./spelled";
import { fold } from "../../kit/search";
import { closest, isSize, mannerly, SAME, single, slips, table, thing, tidy, unit, visible } from "./words";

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
  /** Everything they named was found, whatever else they said around it: "how much is kona fancy". */
  sure?: boolean;
  /** Said when nothing here can answer it. It never says what an item is or isn't. */
  heading?: string;
  /** "Jar", "box": these print no size, so nobody can say from here whether they come in one. */
  unsized?: Product[];
  /** A syrup, powder or tea flavor that isn't listed, which the business offers to source. */
  source?: boolean;
  /** The leads are for something that isn't on the item list, not for a page or a service. */
  unlisted?: boolean;
  /** What they ruled out of the list, to say back to them. */
  left?: string[];
  /** What they ruled out that nothing here was: said back too, since "we left out" would be untrue. */
  none?: string[];
  /** Some items aren't here only because their pages don't print what's in them. */
  careful?: boolean;
  /** Or don't print a roast. */
  unroasted?: boolean;
  /** Coffee or tea was left out by what the items are, and some that are left don't print what's in them. */
  byName?: boolean;
  /** Said about one part of an order: "We can’t confirm a sugar-free chai." */
  notes?: string[];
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
  /** Words that aren't plain searching or ordering, so what matched may be what they don't want. The page shows none of it until they ask. */
  unsure?: string[];
  /** Words we read as another spelling, and what we read them as. */
  respelled?: [typed: string, as: string][];
  /** With `unsure`: what the parts of it that read plainly on their own match, when any do. The rest may be what they don't want, so it's never shown. */
  shown?: Found;
  /** Items they named whose pages only mention what they'd rather not have, as a flavor or a tasting note. Never listed, but each has its own way to ask. */
  described?: [Product, line: string][];
  /** With `unsure`: they named what's in `shown`, so it's listed without a tap. */
  clear?: boolean;
  /** The heading is a caution about what's listed, so it's there from the first letter. */
  caution?: boolean;
  /** A list after a no that may be wanted or not: what it is, and their words said each way. */
  twoWays?: { said: string; want: string; not: string };
  /** Offers the whole list: there's no part of it to point to. */
  whole?: boolean;
  /** Each part of the order has had its own last check. A no about one item isn't about the others. */
  checked?: boolean;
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
  "black-label": "organic dark roast",
  "kona-fancy": "arabica allarabica medium roast",
  "jamaican-blue-mountain": "arabica allarabica medium roast",
  "decaf-colombian-supremo": "arabica allarabica medium roast",
  "colombian-supremo": "arabica allarabica medium roast",
  "french-roast-dark-italian": "arabica allarabica",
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
  taro: "milktea",
});

const TOKENS = new Map(
  PRODUCTS.map((p) => {
    const family = `${/(straw|rasp|blue)berry/i.test(p.name) ? "berry" : ""} ${/hazelnut|pistachio|peanut/i.test(p.name) ? "nut" : ""} ${p.group === "Puremade Zero Sugar" ? "sugarfree" : ""} ${/berry|mango|peach|melon|pineapple|banana|passion fruit|honeydew/i.test(p.name) ? "fruit" : ""}`;
    return [
      p,
      {
        name: tidy(p.name),
        own: tidy(`${p.name} ${p.brand} ${p.group.replace(/ Syrups$| Sauces$/, "")} ${ALSO[p.id] ?? ""} ${p.layer === "coffee" ? "allcoffee" : ""} ${family}`),
        near: tidy(`${NEAR[p.id] ?? ""} ${/raspberry/i.test(p.name) ? "blueraspberry" : ""} ${p.group === "Sugar Free Syrups" ? "zerosugar" : ""}`),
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

/** Every maker they name. The second has to be there in full: "Turbo Chef oven and an air fryer" is one maker. */
const makersIn = (all: string[]): string[] => {
  const first = makerIn(all);
  const said = ` ${all.join(" ")} `;
  const at = (name: string) => (said.includes(` ${tidy(name)[0]!} `) ? said.indexOf(tidy(name).join(" ")) : said.length);
  return first === undefined ? [] : [...new Set([first, ...MACHINE_BRANDS.filter((name) => said.includes(` ${tidy(name).join(" ")} `)), ...all.flatMap((w) => MAKER_ALIAS[w] ?? [])])].sort((a, b) => at(a) - at(b));
};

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
const LESS_SUGAR = words("diabetic");
const CANT_TELL = "We can’t check that from here. Ask us.";
/** They ruled out something in a word nobody here can look up. */
const UNKNOWN_FOOD = "We can’t tell from here. Ask us.";
const ADD_ITEM = "Add an item or a brand, or ask us.";
/** What it is we can't say, so they know what to ask. */
const cantCheck = (what: string) => `We can’t check ${what} from here. Ask us.`;
const NOT_READ = NOT_SURE;
const NOTHING_LEFT = "That leaves nothing on this list. Ask us.";
const COUNTS = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** The same words the page has for a sentence it can't be sure of. */
const MISREAD = NOT_SURE;
const ONLY_NO = "Now add what you do want, or ask us.";
const DIET_FACTS = words("allergen allergens allergy allergies ingredient ingredients nutrition nutritional calorie calories caffeine sugarcontent");

/* ---------- Things to ask about ---------- */

const PLACES = words("saipan tinian rota cnmi palau koror fsm micronesia chuuk pohnpei yap kosrae");
const VILLAGES = words("maite toto mongmong maina ordot tamuning dededo yigo mangilao barrigada hagatna agana tumon hagat agat santarita talofofo inarajan merizo umatac yona sinajana piti asan chalanpago harmon");

/** Places people here order from that the business doesn't say it delivers to. */
const FAR = words("marshalls majuro kwajalein honolulu oahu maui philippines manila cebu japan okinawa korea taiwan samoa nauru kiribati fiji");
/** Places further off. "Coffee from Hawaii" is a coffee, so these are only a place when they say something goes to it, or that they're in it. */
const AWAY = words("hawaii tokyo osaka okinawa kyoto seoul busan taipei hongkong china shanghai singapore malaysia thailand bangkok vietnam india indonesia bali australia sydney zealand canada mexico california nevada vegas texas florida oregon washington seattle portland alaska arizona colorado utah york chicago boston angeles francisco diego states mainland usa america europe england london uk germany france italy spain papua");
const awayIn = (raw: string) => [...AWAY].some((w) => new RegExp(`\\b(?:to|into|in|near|outside|for) (?:the |new |los |las |san |hong )*${w}\\b(?! (?:style|blend|coffee|roast))|\\b${w} (?:delivery|shipping)\\b`, "i").test(raw));
const DELIVERY = words("delivery deliver delivers delivered deliveries delivering shipping ship ships shipped freight");
const PRICE = words("price prices pricing cost costs");
/** Said about a machine that has stopped working. None of them is a misspelling. */
const FAULTS = words("leaking leaks leak leaky broken broke clogged clog jammed jam stuck noise noises noisy loud error errors fault faulty overheating overheats burning burnt smoke smoking spark sparking tripping dead died dripping cracked blocked pressure problem problems issue issues heating heats cooling cools warming grinding brewing steaming turning starting spinning pumping dispensing blending freezing power sound weird strange acting order malfunctioning");
const SERVICE = words("service services servicing serviced repair repairs repaired repairing fix fixed fixing broken broke maintenance technician technicians install installed installer installation installing descale descaling descaled tech techs");
const PARTS = words("part parts gasket gaskets wand wands portafilter portafilters grouphead seal seals blade blades burr burrs hopper hoppers knob knobs pitcher pitchers thermostat thermostats compressor compressors motor motors valve valves hose hoses solenoid magnetron");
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
const HOURS = words("thanksgiving easter christmas lunch break lunchtime noon 12pm midday weekend weekends weekday weekdays today tonight holiday holidays");
/** Questions about doing business, not about an item. */
const TOPICS = words(
  "wholesale training jobs job career careers hiring hire employment internship class classes course courses workshop workshops consulting consultation catalog catalogue brochure samples sample tasting tastings discount discounts promo promotion promotions sale sales deal deals payment payments invoice invoices creditcard credit terms account accounts refund refunds return returns exchange warranty warranties rental rent lease leasing financing menu menus recipe recipes pickup partnership partner distributor distributors franchise sponsorship donation donations fundraiser appointment showroom demo minimum minimums moq quote quotes giftcard event events catering resale business barista staff rewards loyalty subscription newsletter tax owner manager history expiration expiry",
);

/* ---------- Words that aren't a misspelling of anything here ---------- */

/** Said along with the thing, not the thing. */
const FILLER = words(
  "meron mayroon kayo kayong kayang sana naman nga magkano mga yung nalang " +
  "carrying stocking selling place prefer preferably preferred rather sum add adding instead strictly solely exclusively sup po pabili ng ang isang a an and or of the for with some any do does did you your u have has carry sell stock got need needs want wants would like im i am we us our my me looking look get buy buying find please thanks thank in on by per to is are there can could best cheap good guam bulk size sizes sized each supplier suppliers supply supplies cafe cafes shop store restaurant hotel blend blends hi hello hey much many how what whats which who where when it its this that these those if so also just really over under about than then there here into onto through until during while before after since without within around anything something nothing everything someone somebody anyone anybody everyone thing things one ones going come comes coming make makes making made use uses using used work works working worked ask asking tell know think time times way maybe please kindly currently regularly usually always still already again too very more most less other another same different both every all only not dont doesnt cant wont im ive id weve wed were was been being start starting business new brand people customers customer guests kids serving servings yield yields portion portions couple pair few several handful bunch dozen stuff month months monthly weekly daily year yearly out small smaller bigger biggest large little lot lots bit good ok okay safe suitable right fit fits better great nice decent high low quick friday monday tuesday wednesday thursday today tomorrow asap week next available show give send list lists ur r cheapest cheaper selection kind kinds type types brand brands product products item items from at be yall guys free rush hurry worries sure son daughter wife husband mom mother dad father kid child children baby friend regular normal hafa adai thx ty tysm buenas gracias morning afternoon evening lineup lineups range assortment roster qty quantity",
);
/** Fine to leave out when nothing says it: "hot tea" is tea. */
const SOFT = words("hot fresh premium quality gourmet drink drinks beverage beverages mix commercial real authentic instock pure restock cafe style tasting fancy favorite popular organicc recommend recommended suggest else");

/** Drinks they'd make, and what's on the list for making them. */
const MADE_WITH = table<string>({
  cappuccino: "espresso", americano: "espresso", macchiato: "espresso", cortado: "espresso", flatwhite: "espresso", ristretto: "espresso", affogato: "espresso",
  coldbrew: "coffee", drip: "coffee", ethiopian: "coffee", ethiopia: "coffee", sumatra: "coffee", guatemala: "coffee", guatemalan: "coffee", brazilian: "coffee", brazil: "coffee", kenya: "coffee",
  oolong: "tea", rooibos: "tea", darjeeling: "tea", italiansoda: "syrup", milkshake: "frappe",
});

/** Flavors that aren't on the list. The business does source those. */
const FLAVORS = words(
  "blueraspberry lavender rose pumpkin pumpkinspice gingerbread ginger peppermint almond amaretto irishcream cookiescream butterscotch maple cherry lychee guava pinacolada lemon lime orange grape apple pomegranate cranberry blackberry elderflower dragonfruit papaya kiwi ube pandan durian macapuno buko flan tiramisu toffee marshmallow smores eggnog cardamom turmeric tumeric sesame acai yuzu calamansi kalamansi cucumber basil mochi wintermelon brownie chamoy sangria speculoos horchata jackfruit mangosteen praline chestnut walnut pecan oreo cheesecake custard tres",
);
/** Other things a café buys or has, listed or not. */
const NOUNS = words(
  "milktea energydrink milk creamer creamers dairy oat soy halfandhalf whippedcream icecream whip honey water soda sodas juice juices lemonade kombucha beer wine cola coke sprite pepsi redbull monster bull food snacks snack cookies cookie cake cakes muffins donuts croissants bagels bread sandwich sandwiches pastry pastries chips nuts butter cheese eggs spoons spoon forks fork knives cutlery utensils plates plate bowls bowl trays tray carriers holders racks glasses mugs mug glassware gloves towels towel soap cleaner cleaners cleaning descaler detergent tablets sanitizer brush brushes pump pumps shaker shakers pitcher pitchers tamper tampers scoop scoops thermometer timer timers whisk whisks apron aprons sign signs register receipt receipts frenchpress looseleaf chargers nitro instant medium light monin davinci ghirardelli starbucks hershey nescafe folgers illy peets lipton tazo twinings bigelow oatly nutella simple jobs salted unsweetened rice noodles spam treet chicken beef pork fish shrimp sugar salt pepper ketchup mayo mustard sauce oil flour yeast corn tortilla tacos pizza fries candy gum mints ice tape bleach paper towels tissue foam foil wrap diapers shampoo charcoal marshmallows sprinkles whey collagen creatine vitamins matches batteries furniture tables chairs truck car boat house power energy hibachi",
);
const REAL = new Set(
  [
  ...FAULTS, ...FLAVORS, ...Object.keys(MADE_WITH), ...Object.keys(DIET), ...DIET_FACTS, ...PLACES, ...VILLAGES, ...DELIVERY, ...PRICE, ...SERVICE, ...PARTS, ...MACHINES, ...MACHINE_WORDS, ...GOODS_WORDS, ...PRINT,
  ...PACKAGING_WORDS, ...ORDERING, ...CONTACT, ...TOPICS, ...FILLER, ...SOFT, ...Object.keys(KINDS), ...LABEL_WORDS,
  ...words(
    "chamorro chamoru chamoro guamanian guahan javanese konga icee vanillin",
  ),
  ...NOUNS,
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
/** Is it a size of something poured, or weighed? Nothing when it isn't a size. */
const poursOf = (word: string) => (/^\d.*(?:oz|gal|ml|\dl)$/.test(word) ? true : /^\d.*(?:lb|kg|\dg)$/.test(word) ? false : undefined);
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
    if (top.length < 16) return top;
    // "Torani matcha": there's no matcha of theirs, and the matchas that are here come closest.
    const rest = names.filter((w) => !brandsIn([w]).length);
    return rest.length > 0 && rest.length < names.length ? PRODUCTS.filter((p) => count(p, rest) === rest.length) : [];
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
  /\b(?:not|isn['’]?t|aren['’]?t|won['’]?t|will not|wont|doesn['’]?t|does not|can['’]?t|cannot|stopped|stops|quit|quits|keeps?|no longer|barely)\s+(?:\w+ing|turn|work|heat|cool|start|brew|grind|steam|run|power|make|spin|blend|pump|freeze|get|go|dispense|hold|close|drain|fill|light|cold|hot|on)\b|\b(?:broken?|broke|leak(?:s|ing|y)?|clog(?:s|ged|ging)?|jam(?:med|ming)|stuck|nois(?:e|y|es)|loud|grinding sound|errors?|fault(?:y)?|overheat(?:s|ing)?|burn(?:ing|t)|smok(?:e|es|ing)|spark(?:s|ing)?|tripp(?:ed|ing)|dead|died|dripping|down|crack(?:ed)?|blocked|low pressure|no (?:pressure|steam|power|heat|hot water|water)|too (?:hot|cold|slow|weak)|look at|check (?:out|on)|problems?|issues?|acting up|icing up|beep(?:s|ing)|out of order|malfunction\w*)\b/i;
/** Their own search, sent as it is. */
const own = (typed: string): Lead => ({ title: `“${typed}”`, action: "Ask us about this", ask: askThis(typed) });

/** `typed` is the whole search, for the message. The page it goes to carries it along. */
const along = (to: string, typed: string, { item, hash = "", not = [] }: { item?: string; hash?: string; not?: string[] } = {}) => `${to}?${new URLSearchParams({ ...(item ? { item } : {}), ...(not.length > 0 ? { not: not.join(" ") } : {}), for: typed })}${hash}`;

/** A machine that needs something is a question first. A maker's name on its own is the page first. */
function machineLeads(typed: string, all: string[], needs: boolean): Lead[] {
  // What they said no to isn't a place to go, and its row isn't on the page they go to.
  const refused = notThese(typed, MACHINE_BRANDS);
  const makers = makersIn(all).filter((maker) => !refused.includes(maker));
  const pages = (makers.length > 0 ? makers : [undefined]).map((maker): Lead => ({
    title: maker ?? "Machines & service",
    action: maker ? "Quote, service or parts" : "The six makers we sell and service",
    to: along("/archway/machines", typed, { hash: maker && `#${makerId(maker)}`, not: refused.map(makerId) }),
  }));
  return needs ? [own(typed), ...pages] : [...pages, own(typed)];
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
  const printable = all.some((w) => CUPS.has(w) && (w === last || w !== single(w))) || (all.some((w) => PRINT.has(w)) && all.some((w) => PACKAGING_WORDS.has(w))) || all.includes("packaging") || (all.some((w) => /^(?:bags?|box(?:es)?)$/.test(w)) && all.some((w) => /^(?:paper|kraft|takeout|takeaway|togo|gift|bakery|pastry)$/.test(w)));
  const refused = PRINTABLE.filter(({ label }) => notThese(typed, [label]).length > 0).map(({ item }): string => item);
  const print: Lead = {
    title: "Cups & printing",
    action: all.some((w) => /^(?:packaging|bags?|box(?:es)?)$/.test(w)) ? "Print your logo on packaging too" : "Print your logo on cups and more",
    to: along("/archway/printing", typed, { item: PRINTED.find(([names, item]) => !refused.includes(item) && all.some((w) => names.has(w)))?.[1], not: refused }),
  };
  // A partner brand has its own line and its own way to ask.
  return [...(printable && refused.length < PRINTABLE.length ? [print] : []), ...(partners.length > 0 ? [] : [own(typed)])];
}

/** "to Hawaii", when it isn't somewhere on the list of places above. */
const farPlace = (raw: string) => {
  const far = raw.split(/[?.!,;\n]/).map((part) => /\bto (?!you\b|us\b|me\b|guam\b)(?:the )?(\p{L}[\p{L}'’ -]*)$/iu.exec(part.trim().replace(/ (?:for )?free$/i, ""))?.[1]).find(Boolean);
  return far && !/guam|caf[eé]|shop|store|restaurant|hotel|door|home|house|office|customer|airport|mall|base|navy|school|church|andersen|anderson|marina|site|location|place/i.test(far) && far.split(" ").length < 4 ? far : undefined;
};

/** The published offer first, then a way to ask under it. */
function deliveryLeads(raw: string, typed: string, all: string[]): Lead[] {
  const listed = all.some((w) => PLACES.has(w));
  const village = all.some((w) => VILLAGES.has(w));
  const far = all.some((w) => FAR.has(w)) || awayIn(raw) || (!listed && !village && farPlace(raw) !== undefined);
  const beyond = listed || far;
  const answer: Lead = !beyond
    ? { title: GUAM_OFFER, action: "Delivery and hours", to: along("/archway/contact", typed) }
    : far && !listed
      ? { title: "We deliver on Guam and distribute to the CNMI, Palau and the FSM", action: "Delivery and hours", to: along("/archway/contact", typed) }
    : /\bfree\b|\$ ?50\b|\b50 dollars\b/i.test(raw)
      ? { title: "We distribute to the CNMI, Palau and the FSM", action: "The free delivery is on Guam", to: along("/archway/contact", typed) }
      : { title: "We distribute to the CNMI, Palau and the FSM", action: "Delivery and hours", to: along("/archway/contact", typed) };
  return [answer, own(typed)];
}

const hoursLead = (typed: string): Lead => ({ title: "Open Monday to Friday, 8am to 4pm", action: "Closed for lunch, 12pm to 1pm", to: along("/archway/contact", typed) });
const contactLead = (typed: string): Lead => ({ title: "Contact", action: "Phone, address and hours", to: along("/archway/contact", typed) });

/* ---------- The search ---------- */

const ALL_OF_IT = /^(?:(?:show me |see )?(?:everything|all|all (?:items|products)|products|items|full list|list)|any ?thing|what (?:do|can) (?:you|i|we) (?:sell|have|carry|stock|offer|buy|get))(?: here)?$/;
/** "Do you have anything with" is what's left of "anything with no yellow 5". */
const anyOf = (raw: string) => {
  const text = raw.toLowerCase().replace(/[?.!]+$/, "");
  return ALL_OF_IT.test(text) ? text : thing(text).replace(/ (?:with|that|which|has|have|without)$/, "").replace(/^(any ?thing|everything) (?:else|you (?:have|sell|carry)|on (?:the|your) (?:list|menu))$/, "$1");
};
/** "coffee for a hotel breakfast": what comes after "for" is why they want it. */
const USE = /^(.*?\S)\s+(?:for|to use (?:in|with|for)|to go with|that works? (?:in|with|for)|to serve (?:at|for|with))\s+(.+)$/i;
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const DATES = new RegExp(`(?:\\b(?:by|on|before|after|for|until)\\s+)?(?:\\bthe\\s+)?(?:\\b(?:${MONTH})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!\\s*(?:lb|oz|kg|gal|case|box|bag|bottle))|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTH})\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b(?!\\s*(?:lb|oz|kg|gal|pound|ounce))|\\b\\d{1,2}(?:st|nd|rd|th)\\b)`, "gi");

/** "@ $20", "$20 each": what they'd pay isn't a size either. */
const PRICED = /@\s*\$?\d+(?:[.,]\d+)*|\$\s?\d+(?:[.,]\d+)* ?(?:each|ea|per|a)\b(?: (?:case|box|bag|bottle|jug|lb|pound)\b)?/gi;

const FLAVOR_WORDS = new Set(PRODUCTS.flatMap((p) => tokens(p).name).filter((w) => (w.length > 3 || w === "dek") && w !== "teabag" && !kindOf(w) && !WEAK.has(w) && !/\d/.test(w)));
const NAMES = PRODUCTS.flatMap((p) => (/[“”]/.test(p.name) ? [p.name, p.name.replace(/[“”]/g, "")] : [p.name]));

const RULING =
  /\b(?:hates?|dislikes?|sick of|tired of|can(?:no|['’]?)t stand|(?:do|does)n['’]?t (?:like|want|need)|not (?:a )?(?:big )?fans? of|(?:but )?not|(?:are|is)n['’]?t|no|except(?:ing)?(?: for)?|exc\.?|excl\.?|['’]?cept(?: for)?|no thanks (?:on|to)|no thank you (?:on|to)|but for|barring|without|minus|besides|other than|apart from|aside from|rather than|(?:anything|everything|all) but|instead of(?! (?:our|my|the) (?:usual|regular|normal)\b)|none of|omit|avoid(?:ing)?|skip|nix|sans|ditch|pass on|hold|exclud(?:e|ing)|leave(?: out| off)?(?! [^,.;]*\b(?:at|by|with|on|in|outside|near|behind|for)\b)|nothing (?:from|with|by)|never|scratch|sin|not feeling|cancel(?:l?ing)?|remove|delete|strike|take (?:off|out)(?= (?:the|my|our|that)\b)|complain(?:s|ed|ing)? about|(?:i['’]?m|we['’]?re|so) over|save for|ixnay on|not (?:really )?into|(?:bump|kill|axe|scrap|toss|pull|lose|drop|86|eighty-six)(?= (?:the|my|our)\b)(?![^,.;:!?\n]*\b(?:to|up|by|off|at|on) (?!my\b|our\b|the (?:order|list)\b)))(?:\s*[:=]\s*|\s+[-–—]+\s*|\s+)(?:(?:the|any|from|your|my|our|all|of|that|those|this|these|more)\s+)*(?:(?:anything|everything|the ones|ones|those|stuff|things)\s+(?:with|containing|that (?:has|have|contains?|uses?))\s+(?:any\s+)?)?/gi;
/** The full stop in "2.2 lb" doesn't end anything. */
const UP_TO_COLON = /^(?:\d+\.\d+|[^.;:?!()\n])*/;
const UP_TO_COMMA = /^(?:\d+\.\d+|[^,.;:?!()\n])*/;
const A_SIZE = /\b\d+(?:\.\d+)?[ -]?(?:lbs?|pounds?|gal(?:lon)?s?|oz|ounces?|kgs?|g|grams?|ml)\b/gi;
/** "No vanilla, caramel or hazelnut" is three things they don't want. "No taro, just matcha" is one. */
function carried(text: string): string {
  let out = text;
  for (const { 0: no, index } of text.matchAll(RULING)) {
    const from = index + no.length;
    const rest = UP_TO_COLON.exec(text.slice(from))![0];
    const parts = rest.split(",");
    // The last of them has "or", "and" or "nor" before it. Until then it's names and nothing else.
    const joined = parts.findIndex((part, k) => (k > 0 && /^\s*(?:or|and|nor)\s/i.test(part)) || /\S\s+(?:or|and|nor)\s/i.test(part));
    // "Syrup, no: vanilla, caramel" and "syrup, no vanilla, caramel" are lists without one. "Kona, no decaf, taro" isn't.
    const sort = tidy(text.slice(0, index).split(/[;\n]/).at(-1)!);
    const plain = parts.every((part) => tidy(part).length > 0 && tidy(part).length < 5 && tidy(part).every((w) => FLAVOR_WORDS.has(w) || LABEL_WORDS.has(w) || w === "decaf" || kindOf(w) !== undefined));
    const last = joined < 0 && parts.length > 1 && plain && (/[:=]\s*$/.test(no) || (sort.length > 0 && sort.every((w) => kindOf(w) !== undefined || FILLER.has(w)) && sort.some((w) => kindOf(w)))) ? parts.length - 1 : joined;
    if (last < 1 || parts.slice(0, last + 1).some((part) => /\d(?!\d*%)|\b(?:just|only|but|please|send|give|other|any|some|we|i|prefer|preferably|want|need|rather|instead)\b/i.test(part.replace(/\bplease\s*$/i, "").replace(A_SIZE, "")))) continue;
    const list = parts.slice(0, last + 1).join(",");
    // The same length, so the matches after it still line up.
    out = out.slice(0, from) + list.replace(/,/g, "\u0000") + out.slice(from + list.length);
  }
  return out.replace(/\0\s*(?:(?:or|and|nor|no)\s+)?/gi, " or ");
}
/** An allergy, not a choice of flavor. */
const ALLERGIC = /allerg|intoleran|sensitiv|reaction|\bhives\b|anaphyla|epipen|\bsick\b(?! of)|co?eliac|\bsafe\b/i;
const BRANDS = [...new Set([...PRODUCTS.map((p) => p.brand), ...PARTNERS, ...MACHINE_BRANDS])];
const BRAND_STARTS = BRANDS.map((name) => [name, tidy(name).join(" ")] as const);
/** Enough of a brand to rule it out by: "Dr. Smoothie" by both words, "Lavazza" or "Curtis" by the one. */
const SHORT = words("lavazza torani mountanos harney lotus shangri aiya mocafe cappuccine curtis wilbur rancilio egro karat teazone drsmoothie frozenbean pb2 mighty devil rio");

const BRAND_FREE = new RegExp(`\\b(${BRANDS.join("|").replace(/[.]/g, "\\.")})[- ]free\\b`, "gi");

/** Names of more than one word, longest first: "no red velvet" isn't no velvet. */
const PHRASE_NAMES = [
  ...new Set(
    PRODUCTS.flatMap((p) => {
      const name = tidy(p.name.replace(/[“”,()%]/g, " ")).filter((w) => !/^(?:puremade|syrup|sauce|creme|100pct|crushed|sugarfree|zerosugar|concentrate|the)$/.test(w));
      return name.length > 1 ? [name.join(" "), ...name.slice(1).map((w, i) => `${name[i]} ${w}`)] : [];
    }),
  ),
].filter((phrase) => !phrase.split(" ").every((w) => kindOf(w) || WEAK.has(w) || vesselOf(w)) || /^(?:black label|white chocolate|brown sugar|green tea|black tea|hot chocolate|hot cocoa|french roast|dark italian)$/.test(phrase)).sort((a, b) => b.length - a.length);
/** Brands people name that aren't on the list. "No Starbucks" is easily kept, and said so. */
const RIVALS = words("starbucks monin davinci ghirardelli hershey hersheys nescafe folgers illy peets lipton tazo twinings bigelow dunkin maxwell nestle swiss oregon smucker smuckers bacardi keurig nespresso kirkland");
const PROPER = /^(?:starbucks|monin|ghirardelli|nescafe|folgers|illy|peets|lipton|tazo|twinings|bigelow|thai|kona|jamaican|colombian|english|lavazza|torani|lotus|aiya|harney|mocafe|japanese|italian|french)$/;
const proper = (text: string) => text.split(" ").map((w) => (PROPER.test(w) ? w[0]!.toUpperCase() + w.slice(1) : w)).join(" ");

/** Whole names of more than one word, longest first, so "no honeydew crème" doesn't stop at the honeydew. */
const WHOLE = [...new Set(PRODUCTS.map((p) => p.name))].map((name) => [fold(name), name.split(" ").length] as const).filter(([, n]) => n > 1).sort((a, b) => b[0].length - a[0].length);
/** "Dr. Smoothie" and "Dek (Decaf)" have marks that would end a sentence. */
const MARKED = [...new Set([...PRODUCTS.map((p) => p.name), ...BRANDS])]
  .filter((name) => /[.()]/.test(name))
  .map((name) => [new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), name.replace(/[.()]/g, "")] as const);

/** Names of an item, not of something in one: leaving out the taro leaves out Taro. Everything else on a label is an ingredient. */
const ITEM_ONLY = words("belgian taro matcha chai honeydew sencha pekoe earl grey velvet cotton candy chip java kona colombian jamaican crema gran filtro classico dek culture tart lotus fusion chamomile mojito decaf breakfast english french italian strongest world blue mountain");
/** "Matcha no blorp": one word after the "no", and nobody here knows it. */
const refusedWord = (raw: string) => {
  const [, word = ""] = /\b(?:no|without|sin|walang|minus|except|not)\s+(?:any\s+)?([\p{L}'’-]{3,})[\s.!?]*$/iu.exec(raw) ?? [];
  return word !== "" && !known(fold(word)) && !canLookUp(fold(word));
};
/** "The original line" is the fifteen that aren't Puremade or sugar free. */
const ORIGINALS = /^originals?(?: (?:line|syrups?|ones?|range|torani))?(?=\s|$)/i;
/** Two words for one ingredient. Any other pair is an item's name. */
const ONE_FOOD = /^(?:brown sugar|passion fruit|peanut butter)$/;
/** "No toffee coffee" is coffee without the toffee. "No green tea" is the green tea. */
const endsInKind = (name: string) => kindOf(name.split(" ").at(-1)!) !== undefined && !/^(?:green|black) tea$/.test(name) && !WHOLE.some(([whole]) => whole === name);
/** Said between what they ruled out and the kind of thing it is: "not the green iced tea". */
const BETWEEN = words("iced hot cold fresh bagged powdered liquid");
/** "The bean one", "the hazelnut flavor". */
const ONE_OF = words("one ones flavor flavors flavour flavours kind kinds type types version versions stuff variety varieties");
/** Only a page that prints it can say these. */
const CLAIMS = words("gluten lactose caffeine fat fats carb carbs calorie calories gmo gmos");
/** "Honeydew, meh" turns it down as plainly as "no honeydew". */
const TURNED_DOWN = /(^|[.;:!?\n]\s*|,\s*)([^.,;:!?\n]{3,60}?)(?:\s*[,:;=]\s*(?:no|nope|nah|never)|(?:\s+|\s*[,:;=–-]+\s*)(?:meh+|eww*|yuck|yuk|gross|blech|bleh|blah|hard pass|no thanks|no thank you|no way|nah|nope))[\s.!]*(?=$|\n)/giu;

/** Something in an item, and never the name of one here: sucralose, red dye, milk. */
const isIngredient = ({ food }: { food?: string }) => food !== undefined && (/^(?:nut|milk|soy|peanut)$/.test(foodOf(food))) || food !== undefined && !food.split(" ").some((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w))) && !FLAVORS.has(food) || /\bcolou?r(?:ing)?s?$|\bjuices?$/.test(food ?? "");

const BARE_COLOR = /^(?:red|blue|yellow)$/;
/** A flavor, and not a food people can't have: coconut, chocolate, mango. Nuts, milk, dyes and sweeteners keep the strict answer. */
const FLAVORED = words("fruit berry mint citrus melon chocolate caramel spice flower cinnamon cocoa mocha");
const isFlavor = (food: string) =>
  NUT_FLAVOR.test(food) ||
  food !== "sugar" &&
  !/^(?:nut|milk|soy|peanut|egg|wheat|gluten)$/.test(foodOf(food)) && !/^(?!coco)\w*nuts?$|pistachio|macadamia|almond|pecan|cashew|praline|colou?r|dye|sweet|juice|syrup|extract|\d/.test(food) &&
  food.split(" ").every((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || FLAVORS.has(w) || FLAVORED.has(w) || FLAVORED.has(single(w)) || w === "sugar");
/** "Coconut-free", "free of coconut", "contains no coconut": how someone who can't have it says it. "Sugar free" is a kind of syrup. */
/** "No hazelnut" is a flavor. "No nuts" isn't. */
const NUT_FLAVOR = /^(?:hazelnut|macadamia|pistachio|almond|pecan|praline|walnut|chestnut)s?$|^nut(?:ty)?(?: flavor)?$/;
const saysNuts = (text: string) => /\b(?:tree ?)?nuts?\b/i.test(text.replace(/\b(?:macadamia|hazel) nuts?\b/gi, " "));
const STRICT = /\b(?!sugar|fat|caffeine|feel|for|are|be|dye|duty|tax|a\b)\p{L}+[- ]free\b|\bfree (?:of|from)\b|\bcontain|\bingredient/iu;

interface Refusal {
  label: string;
  brand?: string;
  /** What sort of one: decaf, a roast, whole bean. */
  trait?: boolean;
  /** Set for a roast: these don't print one, so nobody can say from here what it is. */
  unsaid?: (p: Product) => boolean;
  /** Set when it's something that may be in an item, not an item, a brand or a kind. Then an item whose page lists nothing goes out too. */
  food?: string;
  /** With `food`: a flavor, said with no allergy and no "free". An item whose page lists nothing stays, and it's said that it lists nothing. */
  mild?: boolean;
  /** "Red", with no "dye" after it: nobody can say which they mean. */
  color?: boolean;
  /** Set for a size: "5lb". */
  size?: string;
  /** They have it, or passed on it: only the item, and there's nothing to say when it wasn't on the list anyway. */
  item?: boolean;
  is: (p: Product) => boolean;
}
interface Ruled {
  /** The sizes they ruled out. */
  sizes: string[];
  /** The search without what they ruled out. */
  text: string;
  /**
   * What they ruled out. "2 cases super crema and 1 matcha without milk" is about the matcha, so that "no" stays in the text as a mark beside it.
   * Given that part of the order, these are about it. Another part still never lists what's known to have it.
   */
  out: (p: Product, part?: string) => boolean;
  /** What that was, to say back to them. */
  left: (part?: string) => string[];
  /** The part of it that may be in an item. */
  foods: (part?: string) => string[];
  /** Out only because its page doesn't print what's in it. */
  unknown: (p: Product, part?: string) => boolean;
  /** Out only because its page doesn't print a roast. */
  unroasted: (p: Product, part?: string) => boolean;
  /** They named this one, and then said no to it. */
  itself: (p: Product) => boolean;
  /** Of what they ruled out, what's really in one of these, and what isn't in any. */
  split: (list: Product[], part?: string) => { left: string[]; none: string[] };
  /** The flavors that a page with no ingredients can't answer for. */
  mild: string[];
  /** Items they named that are out only because their pages mention a flavor they'd rather not have. */
  described: () => Product[];
  /** The colors that may be a dye. */
  colors: string[];
  /** "No hazelnut vanilla syrup" may be one or two things they don't want. */
  unclear: boolean;
}

/** Does it name anything, or only say please? */
const wants = (text: string) => read(text).all.some((w) => w.length > 1 && !FILLER.has(w) && !BREAKS.has(w) && !POLITE.has(w) && !BETWEEN.has(w) && !/^\d+$/.test(w)) || ALL_OF_IT.test(text.trim().toLowerCase());

/** Something here by name, and nothing a machine has: "replace the gasket" is a repair. */
const isOurs = (text: string) => {
  const heard = read(text).all.filter((w) => !FILLER.has(w) && !/^\d+$/.test(w));
  return heard.length > 0 && heard.some((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || kindOf(w) || listable(w)) && !heard.some((w) => MACHINES.has(w) || PARTS.has(w) || SERVICE.has(w)) && makerIn(heard) === undefined;
};
const AMOUNT = /^(?:(?:the|my|our|that|those|all)\s+)*(?:(?:\d+|one|two|three|four|five|six)\s+)?(?:(?:cases?|cs|bags?|boxe?s?|bottles?)\s+(?:of\s+)?)?(?:(?:the|my|our)\s+)?/i;
/** "Swap the taro for honeydew" is no taro, and honeydew. "Substitute honeydew for the taro" is the same. */
const traded = (text: string) =>
  text
    .replace(/\b(?:swap|swapping|exchange|trade|switch|change|replace|replacing|substitute|sub)\s+(?:out\s+)?([^,.;:!?\n]{3,60}?)\s+(for|with|to|by|into)\s+([^,.;:!?\n]{3,60})/gi, (all, one: string, word: string, other: string) => {
      // "Swap in honeydew for the taro" is the other way round too.
      const [gone, wanted] = /^for$/i.test(word) && (/^sub/i.test(all) || /^in\s|\sin$/i.test(one)) ? [other, one.replace(/^in\s+|\s+in$/gi, "")] : [one, other];
      return isOurs(gone) && isOurs(wanted) && !/\b(?:and|or)\b/i.test(gone) ? ` no ${ITEM}${gone.replace(AMOUNT, "")}; ${wanted.replace(/^(?:the|some|a|an)\s+/i, "")}` : all;
    })
    .trimStart();
/** "Already got matcha, need chai" and "we have enough caramel, send hazelnut": the first is what they don't need. */
const HAVE_IT =
  /\b(?:(?:(?:we|i)(?:['’]ve| have)? )?(?:already|still) (?:got|have|has|stocked|bought|ordered)|(?:(?:we|i)(?:['’]ve)? )?(?:have|got) (?:already |more than )?(?:enough|plenty|lots|tons|too much)|(?:(?:we|i)(?:['’]re| are) )?(?:all )?(?:good|set|stocked(?: up)?|full) (?:on|with)|(?:enough|plenty|too much))\s+(?:(?:enough|plenty|lots|the|of|our|some)\s+)*([^,.;:!?\n]{3,50}?)(?: (?:already|left|here|now))?\s*(?:[,.;!–—-]+|\bbut\b|\band\b|\bso\b)\s*(?:(?:but|so|and|just|now|only|i|we|please|pls)\s+)*((?:need|want|send|give|get|looking for|order|ship|bring)\b)/gi;
/** "Not taro but honeydew". */
const NOT_THIS_BUT = /\bnot (?!just\b|only\b)((?:[\p{L}\d]+ ){1,4}?)but (?=\p{L})([^,.;:!?\n]{3,50})/giu;
/** "Taro? Pass. How about honeydew?" */
const PASSED = /([^,.;:!?\n]{3,50})\?+\s*(?:hard )?(?:pass|nah|nope|no|no thanks|no thank you|not today|not this time|skip(?: it)?)\s*[.!,;–—-]+\s*(?:(?:how|what) about|maybe|lets do|let['’]s do|give me|send|just|instead)?\s*(?=\p{L})/giu;
/** "Only caffeinated coffee" is coffee, no decaf. A question about it isn't. */
const caffeinated = (text: string) =>
  /^\s*(?:is|are|does|do|which|how)\b|\?\s*$|\b(?:non|not|no|un|de)[- ]?caffeinated\b/i.test(text) || !CAFFEINATED.test(text) ? text : `${text.replace(new RegExp(CAFFEINATED.source, "gi"), " ").trim()}, no uncaffeinated`;
const CAFFEINATED = /\b(?:(?:fully |only )?caffeinated|with (?:the )?caffeine)\b(?: ones?\b)?/i;
/** In front of an item they have or swapped: the caramel on their shelf is a syrup, not the caramel color in another one. */
const ITEM = "\u0001";
/** "Taro, matcha and chai are a no go": every name before it, back to a word that asks for something. */
const JOINED = /([^.;:!?\n]{3,160}?)\s+(?:(?:is|are|r|was|were)(?: all| both)? (?:(?:a )?(?:hard |big |firm |definite |total )?(?:pass|no|nope|no[- ]?go|nogo)|off (?:the |our |my )?(?:list|menu|order|table)|not (?:happening|needed|wanted|for us))|(?:did ?n['’]?t|did not|do ?n['’]?t|do not|are ?n['’]?t|are not|never) sell(?:ing)?(?: (?:well|here|at all))?)(?: (?:for|from) (?:us|me|now|today))?(?=\s*(?:$|[,.;!?\n]|\bbut\b|\bso\b|\band\b))/giu;
const ASKS = /\b(?:need|want|send|get|give|bring|order|add|please|just|only|have|\d+(?! ?%))\b/i;
const everyOne = (text: string) =>
  text.replace(JOINED, (all, before: string) => {
    const names = before.split(/(\s*(?:,\s*(?:and|or|&)\b|[,/&+]|\b(?:and|or|n|y)\b)\s*)/i);
    // "Smoothie mix, strawberry is a nope" is about the strawberry.
    const single = /^\s+(?:is|was|isn)\b/i.test(all.slice(before.length));
    let from = names.length;
    while (from > 0 && isOurs(names[from - 1]!) && !ASKS.test(names[from - 1]!) && !(single && from < names.length && /^\s*,\s*$/.test(names[from] ?? ""))) from -= 2;
    const no = names.slice(Math.max(from + 1, 0)).filter((_, i) => i % 2 === 0);
    // One name is read below.
    return no.length > 1 || (no.length === 1 && /\bsell/i.test(all.slice(before.length))) ? `${names.slice(0, Math.max(from, 0)).join("")}${from > 0 ? ", " : ""}no ${no.join(" or ")}` : all;
  });
/** The rest of the ways round 13's fresh searches said no. Each one only when the name is ours. */
const TURNED_AWAY: RegExp[] = [
  // "Neither taro nor honeydew, just matcha", "not interested in whey protein, just PB2", "don't bother with decaf".
  /(?:^|(?<at>[,;.!?\n]\s*))(?:neither|(?:(?:we|i)['’]?(?:re|m| are| am) )?not (?:interested in|a fan of|after|looking for)|(?:please )?do ?n['’]?t bother with|(?:(?:we|i)['’]?(?:re|m| are| am) )?(?:over|done with|(?:no longer )(?:carrying|selling|using|buying)))\s+(?:the |any |our )?(?<what>[^,;.!?\n]{3,50}?)(?:\s*[,;.!?\n]+|\s+(?=(?:just|only|but)\b)|$)(?:\s*(?:just|only|but)\s+)?/giu,
  // "Leave jasmine at the warehouse", "leave off the pineapple", "hold off on super crema until we finish what we have".
  /(?:^|(?<at>[,;.!?\n]\s*))(?:(?:please|pls|can (?:you|u)) )*(?:leave (?:the )?(?<what>[^,;.!?\n]{3,40}?) (?:at|in) (?:the|your) (?:warehouse|shop|store|truck|shelf)|leave off (?:the )?(?<what2>[^,;.!?\n]{3,40}?)|hold off on (?:the )?(?<what3>[^,;.!?\n]{3,40}?)(?: (?:until|till|for)\b[^,;.!?\n]*)?)(?:\s*[,;.!?\n]+\s*|$)/giu,
  // "Iced tea but the green one isn't for us".
  /(?<at>[,;.!?\n]\s*|\s+but )(?:the )?(?<what>[^,;.!?\n]{3,40}?)(?: ones?)? (?:is ?n['’]?t|are ?n['’]?t|is not|are not) (?:for (?:us|me)|our thing)(?:\s*[,;.!?\n]+|$)/giu,
  // "Torani yes, sauces no".
  /(?<at>[,;.!\n]\s*)(?<what>[^,;.!?\n]{3,40}?) no(?: (?:please|pls|thanks|thank you|thx|tnx|hi))?\s*(?:[,;.!\n]+\s*|$)/giu,
  // "Taro no, honeydew".
  /^(?<at>)(?:the )?(?<what>[^,;.!?\n]{3,40}?) no\s*[,;.!\n]+\s*(?=\p{L}{3}|\d+ (?!per\b|each\b|only\b)\p{L}{2})/giu,
  // "Taro? nah. java chip yes".
  /(?:^|(?<at>[,;.!\n]\s*))(?:the )?(?<what>[^,;.!?\n]{3,40}?)\? ?(?:nah|nope|no thanks?|no|pass)\b\s*(?:[,;.!\n]+\s*|$)/giu,
];
const turnedAway = (text: string) =>
  TURNED_AWAY.reduce(
    (all, way) =>
      all.replace(way, (...args) => {
        const { at = "", what, what2, what3 } = args.at(-1) as { at?: string; what?: string; what2?: string; what3?: string };
        const names = (what ?? what2 ?? what3 ?? "").replace(/\s+ones?$/i, "").split(/\s*(?:,|\/|&|\bnor\b|\band\b|\bor\b)\s*/i);
        return names.every((name) => isOurs(name) && !ASKS.test(name)) ? `${/\bbut $/.test(at) ? ", " : at}no ${ITEM}${names.join(` or ${ITEM}`)}; ` : (args[0] as string);
      }),
    text.replace(/\bpero\b/gi, "but"),
  ).replace(new RegExp(`^(no ${ITEM}[^;]+; [^,;.!?\\n]{3,40}?),? (?:yes|yeah|ok|please yes)[.! ]*$`, "i"), "$1").replace(new RegExp(`^([^,;.!?\\n]{3,40}?) yes(?=[,;.] ?(?:but )?no ${ITEM})`, "i"), "$1");
const sooner = (text: string) =>
  everyOne(turnedAway(caffeinated(text)))
    .replace(/(^|[,;.!?\n]\s*)([^,;.!?()\n]{3,50}?)\s*\(\s*(?:skip(?: it| this)?|no|nope|pass|out|none|cancel(?:led)?|not (?:today|this time|needed|now))\s*\)/gi, (all, before: string, what: string) => (isOurs(what) ? `${before}no ${what}` : all))
    // "2 honeydew, never mind the taro", "forget the taro, just matcha".
    .replace(/(^|[,;.!?\n]\s*|\b(?:and|but) )(?:(?:actually|oh|and|but|so) )?(?:(?:never ?mind|nevermind|nvm|forget)(?: about)?|(?:please )?(?:get|getting) rid of)(?: (?:the|that|those|our|my|any))? ([^,;.!?()\n]{3,60})/gi, (all, before: string, what: string) => (what.split(/\s*(?:&|\/|\band\b|\bor\b)\s*/i).every((name) => isOurs(name) && !ASKS.test(name)) ? `${before}no ${ITEM}${what}` : all))
    // "Taro is too expensive, matcha instead".
    .replace(/(^|[.;!?\n]\s*)([^,;.!?()\n]{3,60}?)(?:['’]?s| is| are|['’]?re) (?:way |just |a bit |a little |kind of )*(?:too|so) \p{L}+(?: (?:for|to) [^,;.!?\n]{2,20})?\s*(?:[,;.!–—-]+\s*|\s(?=so\b))(?:(?:so|can|could|we|i|you|we['’]?ll|i['’]?ll|let['’]?s|just|do|get|take|have|send|please|pls|go with|try)\s+)*([^,;.!?\n]{3,60}?) instead\b/giu, (all, before: string, no: string, yes: string) => (isOurs(no) && isOurs(yes) ? `${before}no ${ITEM}${no}; ${yes}` : all))
    // "Taro I don't need", "taro isn't what I want".
    .replace(/(^|[.!?;\n]\s*|\bbut )([^.!?;()\n]{3,80}?),? (?:(?:that |which )?(?:i|we) (?:do ?n['’]?t|do not|never|no longer) (?:need|want|like|use|sell)(?: any ?more)?|(?:is ?n['’]?t|are ?n['’]?t|is not|are not|was ?n['’]?t|not) (?:what|the ones?|the thing) (?:i|we)(?:['’]?re| are|['’]?m| am)? ?(?:want(?:ed)?|need(?:ed)?|after|looking for|meant|asked for|ordered))(?=\s*(?:$|[.,;!?\n]|\bbut\b|\bso\b))/gi, (all, before: string, what: string) => {
      const names = what.split(/\s*(?:,|\/|&|\+|\band\b|\bor\b)\s*/i);
      return names.every((name) => isOurs(name) && !ASKS.test(name)) ? `${before}no ${names.join(" or ")}` : all;
    })
    .replace(/(^|[,;.!?\n]\s*|\bbut )([^,;.!?()\n]{3,60}?) (?:is|are) (?:the|what|those|that|not) ?(?:ones?|flavou?rs?|thing|items?)?(?: that| which)? ?(?:i|we) (?:do ?n['’]?t|do not|never) (?:want|need|like)\b/gi, (all, before: string, what: string) => (isOurs(what) ? `${before}no ${what.replace(/\s*(?:,|\band\b|&)\s*/gi, " or ")}` : all))
    .replace(HAVE_IT, (all, had: string, ask: string) => (isOurs(had) ? ` no ${ITEM}${had}; ${ask}` : all))
    .replace(NOT_THIS_BUT, (all, no: string, yes: string) => (isOurs(no) && isOurs(yes) ? ` no ${ITEM}${no.trim()}; ${yes}` : all))
    // "Earl grey is fine but not chamomile", "white chocolate is a hard pass", "nobody wants the dark italian".
    .replace(/ (?:is|are) (?:fine|ok(?:ay)?|good|great|cool),? but not\b/gi, " but not")
    .replace(/(^|[,;.!?\n]|\bbut\b|\band\b)\s*((?:(?!\b(?:but|and)\b)[^,.;:!?\n]){3,40}?)(?:['’]?s| is| are| can)(?: a)?(?: (?:hard|big|firm|definite|total))? (?:pass|no|nope|no[- ]go|stay home|stay behind)(?: (?:for|from) (?:us|me|now|today))?(?=\s*(?:$|[,.;!\n]))/gi, (all, before: string, what: string) => (isOurs(what) ? `${/^[a-z]/i.test(before) ? "" : before} no ${what}` : all))
    .replace(/\b(?:nobody|no[- ]?one)(?: here)? (?:wants?|likes?|drinks?|buys?|orders?) (?=\p{L}|100)/giu, " no ")
    .replace(/\b(?:made by anyone but|not made by|not (?=from (?:aiya|torani|lavazza|big train|cappuccine))from) /gi, "no ")
    .replace(/\b(?:we|i) (?:don['’]?t|do not|dont) do ([^,.;:!?\n]{3,40})/gi, (all, what: string) => (canLookUp(foodOf(fold(what))) && !isOurs(what) ? ` no ${what}` : isOurs(what) ? ` no ${ITEM}${what}` : all))
    .replace(/\b(?:(?:fresh|fell|fallen|falling|feeling) )?out of love (?:for|with) /gi, ` no ${ITEM}`)
    .replace(/\blose the ([^,.;:!?\n]{3,40}?)(?: (?:from|on|off|in) (?:the|my|our|last|this) [^,.;!?\n]{3,20})?(?:[,.;!]+(?: but| and)?(?: (?:just )?keep(?: the)?)?|\n|$)/gi, (all, what: string) => (isOurs(what) ? ` no ${ITEM}${what};` : all))
    .replace(/\bno more ([^,.;:!?\n]{3,30}?)(?: (?:for|at|in|here|now)(?: [^,.;!?\n]{2,15})?)?,\s*([^,.;:!?\n]{3,40}?) instead\b/gi, (all, what: string, other: string) => (isOurs(what) && isOurs(other) ? ` no ${ITEM}${what}; ${other}` : all))
    .replace(/(^|[,;.!?\n])\s*([\p{L} ]{3,30}?) ayaw(?: ko| namin| na namin)?\s*(?:$|[,.;!?\n])((?:[^,.;!?\n]{3,40}(?= na ?lang\b))?)(?:\s+na ?lang\b)?/giu, (all, before: string, what: string, other: string) => (isOurs(what) ? `${before} no ${ITEM}${what}; ${other}` : all))
    .replace(PASSED, (all, no: string) => (isOurs(thing(no)) ? ` no ${ITEM}${thing(no)}; ` : all));

/** Not sending it is not wanting it. "Don't forget the taro" isn't here. */
const NOT_SENT = /\b(?:(?:do|does)n['’]?t|dnt|do not|does not|never|no need (?:to|for you to)|(?:(?:do|does)n['’]?t|do not|does not) (?:have|need) to|stop|quit|cancel)\s+(?:please\s+)?(?:include|including|send|sending|add|adding|bring|bringing|put|putting|give|giving|ship|shipping|pack|packing|want|order|ordering|get|getting)(?: (?:me|us|in|on))?\s+(?=\S)(?!(?:it|them|this|that|to|until|till|before|on|in|at|a|an|by|more than|less than)\b)/gi;

/** Every way of saying no, as the one word the rest of this reads. */
function asNo(asked: string): string {
  const typed = noInEnglish(asked);
  const said = spellNo(typed.toLowerCase()) === typed.toLowerCase() ? typed : spellNo(typed.toLowerCase());
  return traded(sooner(MARKED.reduce((all, [name, bare]) => all.replace(name, bare), eachDye(said))))
    // "Don't include decaf", "no need to send the taro", "stop sending kona".
    .replace(NOT_SENT, "no ")
    .replace(/\btake\s+(?:the\s+)?((?:\p{L}+\s+){1,4}?)off\b(?: (?:the|my|our) (?:list|order))?/giu, "no $1,")
    // "FD&C Red No. 40" has a "no" in it, and a full stop.
    .replace(/\b(red|yellow|blue)( dye)? (?:no|num|number)\b\.? ?#?(?=\d)/gi, "$1$2 ")
    // "Not ground" is whole bean, and "no whole bean" is ground. Both are how one bag is sold.
    .replace(/\b(?:no|not|without) (?:pre-?)?ground(?: coffee)?\b/gi, "whole bean")
    .replace(/\b(?:no|not|without) whole[- ]?beans?\b(?! or\b| and\b)/gi, "ground")
    .replace(BRAND_FREE, "no $1,")
    // "Dye-free torani" and "nothing artificial".
    .replace(/\b(?:that['’]?s |that is |that are )?(dye|colou?r|colou?ring|preservative|sweetener|stevia|sucralose|corn syrup|additive)s?[- ]free\b/gi, "no $1")
    .replace(/\b(coffee|tea|espresso)[- ]free\b/gi, "no $1")
    .replace(/\b(chocolate|caramel|vanilla)[- ]free\b/gi, "no $1,")
    .replace(/\bnothing (?=artificial\b)/gi, "no ")
    // "Coffee and tea, nothing decaf". Not "nothing else" or "nothing special".
    .replace(/\bnothing (?!(?:but|else|left|special|fancy|wrong|like|too|more|yet|much|in|on|at|from|with|by)\b)((?:\p{L}+[ -]?){1,3})/giu, (all, what: string) => (isOurs(what) || canLookUp(foodOf(fold(what))) || tidy(what)[0]! in DIET ? `no ${what}` : all))
    // "No need for raspberry", "we never use Lavazza", "we don't use sugar free". "We don't use Taro yet" may be about to.
    .replace(/\b(?:(?:we|i)(?:['’]?ve| have)? )?(?:have )?no (?:need|use) (?:for|of) /gi, "no ")
    .replace(/\b(?:we|i|they|my \p{L}+|our \p{L}+) (?:really |just )?(?:do ?n['’]?t|do not|never|no longer|stopped|quit) (?:ever |really )?(?:use|using|drink|drinking|serve|serving|buy|buying|sell|selling|carry|carrying|stock|touch|do) (?:any ?more |any |the )?([^,.;:!?\n]{3,40}?)(?= *(?:$|[,.;:!?\n]|\b(?:so|but|and|here|any ?more|just|only)\b))/giu, (all, what: string) => (isOurs(what) && !/\b(?:yet|enough|much|right now|today|often)\b/i.test(what) ? `no ${what}` : all))
    .replace(/\b(any|every)thing but (?=\p{L}{3})(?!(?:the best|good|great)\b)/giu, "$1thing except ")
    // "Lavender? If not, vanilla is fine" wants either.
    .replace(/[,.?!]*\s+if not,?\s+(?=\p{L})/giu, ", ")
    .replace(/\bw\/ ?o(?:ut)?\b/gi, "without")
    // "Smoothie -banana". A dash at the start of a line is a list.
    .replace(/(\S[^\S\n]+)-(?=\p{L}[\p{L}\d]|100 ?%)/gu, "$1no ")
    .replace(/\b(?:free (?:of|from)|with no|with zero|that (?:do|does)(?:n['’]?t| not) (?:have|contain|include|list|use)|(?:do|does)n['’]?t contain)\s+(?:any\s+)?(?!charge)/gi, "no ")
    .replace(/\bzero (?!sug|added|fat|cal|carb|caffeine)(?=\p{L}{3})/giu, "no ")
    .replace(/\bnon[- ](?!dairy|gmo|fat|alcohol|caffein|sweeten|profit|stop|slip|stick)(?=\p{L}{3})/giu, "no ")
    .replace(/\b((?:any|every|all)\b[^,.;:!?\n]{0,30}?)\s+but\s+(?!(?:not?|with|without|never|i|we|you|it|they|them|just|only|please|can|do|is|are)\b)/gi, "$1 except ")
    .replace(/\b(?:leave|keep)\s+(?:the\s+)?((?:\S+\s+){1,3}?)(?:out|off)\b/gi, "no $1")
    .replace(TURNED_DOWN, (all, before: string, what: string) => (/\b(?:no|not|without|don['’]?t)\b/i.test(what) ? all : `${before}no ${what} `));
}

/** "Sugar free" is one word by now, so sugar isn't in it. */
const inOwn = (p: Product, what: string) => hit(tokens(p).own, what, true);

/** Both, the way the pages print them. We leave out either for the other, and never say they're the same. */
const RED = "FD&C Red #4 and Red #40";
/** "3 gallon size", "5lb bags", "2.2 lb", "box of 50": a size at the start of these words, and how many of them it takes. */
function sizeAt(typed: string[]): { label: string; size: string; trait: true; long: number } | undefined {
  for (let long = 1; long < 4 && long <= typed.length; long += 1) {
    const [size = "", ...more] = tidy(typed.slice(0, long).join(" ").replace(/^box(?:es)? of (?=\d+$)/i, "")).filter((w) => w !== "teabag" && w !== "tea");
    const [, amount = "", measure = ""] = /^(\d+(?:p\d+)?)(gal|lb|oz|kg|g|ml|l|ct)$/.exec(size) ?? (/^box(?:es)? of \d+$/i.test(typed.slice(0, long).join(" ")) ? [size, size, "ct"] : []);
    if (!amount || more.some((w) => !vesselOf(w))) continue;
    while (/^(?:sized?|sizes|bags?|boxe?s?|jugs?|bottles?|jars?|pouch(?:es)?|cases?|packs?|packages?|versions?|kinds?|ones?)$/i.test(typed[long] ?? "")) long += 1;
    const said = amount.replace("p", ".");
    return { label: measure === "ct" ? `the ${said}-count size` : `the ${said} ${measure === "gal" ? "gallon" : measure} size`, size: `${amount}${measure}`, trait: true, long };
  }
  return undefined;
}
/** What a flavor turns into when it's said before one of these. None of them is a thing on the list. */
const ANOTHER = words("water juice soda cake pie bread jam jelly cookie donut doughnut muffin icecream gelato sorbet boba pearl popping cobbler lemonade beer wine liquor cocktail candle lotion soap shampoo cracker cereal granola yogurt popsicle brownie cupcake pancake waffle toast bagel pudding salad shave shaveice gummy lollipop candies kombucha seltzer");
/** Named for a flavor. The coffees, the plain teas, the matcha and the plain peanut butter aren't. */
const flavored = (p: Product) =>
  p.layer === "coffee" ? false : p.layer === "tea" ? /earl grey|tropical|passion|berry|citrus|jasmine|hibiscus|chamomile/i.test(p.name) : p.id !== "aiya-matcha-zen-cafe-blend" && p.id !== "pb2-original-powdered-peanut-butter";
/** The thing right at the start of these words, and how many of them it takes. */
function refusal(typed: string[], raw: string, allergic: boolean, strict = allergic): (Refusal & { long: number; whole?: string }) | undefined {
  if (typed[0]?.startsWith(ITEM)) {
    const it = refusal([typed[0].slice(1), ...typed.slice(1)], raw, allergic, strict);
    const said = it?.food && tidy(it.food);
    return it && { ...it, item: true, food: undefined, mild: undefined, ...(said ? { label: it.food!, is: (p: Product) => said.every((w) => hit(tokens(p).name, w, true)) } : {}) };
  }
  const text = typed.join(" ");
  const folded = `${fold(text)} `;
  const rest = `${tidy(text).join(" ")} `;
  const starts = (name: string) => rest.startsWith(`${name} `);
  const named = allergic ? undefined : WHOLE.find(([name]) => folded.startsWith(`${name} `));
  const itself = (p: Product) => named !== undefined && fold(p.name) === named[0];
  const exactly = named && /%/.test(raw) ? PRODUCTS.find((p) => /%/.test(p.name) && fold(p.name) === named[0])?.name : undefined;
  // "No Vanilla Whey Protein" is that one, and not everything with vanilla. "No vanilla syrup" is the sugar free one as well.
  const itsWords = named ? tidy(named[0]) : [];
  const found = (one: Refusal, long: number): Refusal & { long: number; whole?: string } =>
    named && long <= named[1]
      ? { label: exactly ?? PRODUCTS.find(itself)!.name, is: (p) => itself(p) || (itsWords.length < 3 && itsWords.every((w) => tokens(p).name.includes(w))), long: named[1], whole: named[0] }
      : { ...one, label: exactly ?? one.label, is: (p: Product) => itself(p) || one.is(p), long, whole: named?.[0] };

  // "Coconut syrup, no coconut water": the water isn't here, and the syrup isn't it.
  const made = allergic ? 0 : [1, 2, 3, 4].find((at) => typed.length > at && (ANOTHER.has(single(tidy(typed[at]!)[0] ?? "")) || /^ice cream$/i.test(typed.slice(at, at + 2).join(" ")))) ?? 0;
  const taste = typed.slice(0, made);
  // White grape juice is on some labels, so that one is an ingredient.
  if (made > 0 && (onLabel(typed)?.long ?? 0) <= made && taste.some((w) => FLAVOR_WORDS.has(single(tidy(w)[0] ?? "")) || FLAVOR_WORDS.has(tidy(w)[0] ?? "") || FLAVORS.has(tidy(w)[0] ?? "")) && taste.every((w) => ((one) => !kindOf(one) && (hit(ITEM_WORDS, one, true) || hit(ITEM_WORDS, single(one), true) || FLAVORS.has(one) || /^(?:de|sugar)$/.test(one)))(tidy(w)[0] ?? "de"))) {
    const long = made + (/^ice$/i.test(typed[made]!) ? 2 : 1);
    const both = tidy(typed.slice(0, long).join(" ")).map(single);
    return { label: typed.slice(0, long).join(" ").toLowerCase(), is: (p) => both.every((w) => tokens(p).own.some((own) => single(own) === w)), long };
  }
  if (/^flavou?red$/i.test(typed[0] ?? "")) {
    const of = kindOf(read(typed[1] ?? "").all[0] ?? "");
    return { label: "anything flavored", is: (p) => flavored(p) && (!of || KINDS[of]!(p, false) > 0 || hit(tokens(p).own, of, true)), long: of ? 2 : 1 };
  }
  if (/^blue ?raspberr(?:y|ies)$/i.test(typed.slice(0, 2).join(" ").trim())) return { label: "blue raspberry", is: () => false, long: 2 };
  const brand = BRAND_STARTS.find(([, start]) => starts(start))?.[0];
  if (brand) return found({ label: brand, brand, is: (p) => p.brand === brand }, brand.split(" ").length);
  const originals = ORIGINALS.exec(text)?.[0];
  if (originals) return found({ label: "the original syrups", trait: true, is: (p) => p.group === "Original Syrups" }, originals.split(" ").length);
  const size = allergic ? undefined : sizeAt(typed);
  if (size) {
    const inSize = (p: Product) => tokens(p).pack.includes(size.size) || tokens(p).name.includes(size.size);
    // "No 5 lb colombian" is that one, in that size. "No 24 oz taro" is no taro: it doesn't come in one.
    const it = size.long < typed.length && !/^(?:or|and|nor|but)$/i.test(typed[size.long]!) ? refusal(typed.slice(size.long).filter((w, i) => i > 0 || !/^of$/i.test(w)), raw, allergic, strict) : undefined;
    if (!it || it.size) return { ...size, is: inSize };
    const both = PRODUCTS.some((p) => inSize(p) && it.is(p));
    return { label: `${size.label.replace(/^the | size$/g, "")} ${it.label}`, trait: true, long: size.long + it.long + (/^of$/i.test(typed[size.long]!) ? 1 : 0), is: (p) => (both ? inSize(p) && it.is(p) : tokens(p).own.some((w) => tidy(it.label).includes(w)) && it.is(p)) };
  }
  const [word = ""] = read(typed[0] ?? "").all;
  if (word === "caffeinefree") return found({ label: "decaf", trait: true, is: (p) => hit(tokens(p).own, "decaf", true) || DIET.caffeinefree!.includes(p.id) }, 1);
  if (SHORT.has(word)) {
    const maker = BRANDS.find((name) => tidy(name).includes(word));
    let long = 1;
    // "Mighty Leaf" is two of the brand's own words.
    while (maker && typed[long] && tidy(maker).includes(tidy(typed[long]!)[0] ?? "")) long += 1;
    return found({ label: maker ?? proper(word), brand: maker, is: (p) => hit(tidy(p.brand), word, true) }, long);
  }
  const pair = tidy(typed.slice(0, 2).join(" "))[0] ?? "";
  if (SUGARLESS.has(word) || SUGARLESS.has(pair)) {
    // "Sugar free vanilla, not zero sugar" tells our two lines apart.
    const line = (SUGARLESS.has(word) ? word : pair) === "zerosugar" ? "Puremade Zero Sugar" : "Sugar Free Syrups";
    const other = line === "Sugar Free Syrups" ? /\bzero[- ]sugar\b/i : /\bsugar[- ]?free\b/i;
    const long = SUGARLESS.has(word) ? 1 : 2;
    // How far it reaches is up to what comes next: "no sugar free vanilla syrup" is only that vanilla.
    return ((one: Refusal, size: number) => ({ ...one, long: size }))(other.test(raw) ? { label: line === "Sugar Free Syrups" ? "sugar-free" : "zero sugar", trait: true, is: (p) => p.group === line } : { label: "sugar-free", trait: true, is: (p) => hit(tokens(p).own, "sugarfree") }, long);
  }
  const food = (what: string, long: number) => found({ label: /^berry$/.test(what) ? "berries" : what === "flavor" ? "flavorings" : what === "caramel" ? "caramel and caramel color" : /^(?:pepper|spear)mint$/.test(what) ? "mint" : /^red 40?$/.test(what) ? RED : /^(?:nut|tree nut|peanut|egg|dye|additive|preservative)$/.test(what) ? `${what}s` : proper(what), food: what, ...(!strict && isFlavor(what) ? { mild: true, is: (p) => tastes(p, what) || inOwn(p, what) } : { is: (p) => holds(p, what) || inOwn(p, what) || !printsAll(p) }) }, long);
  // With an allergy, a flavor is a food. The diet words read those.
  // "Dark roast" is one thing.
  const roast = allergic ? null : (/^(dark|medium|light|italian)(?:[- ]roast(?:ed|s)?\b| (?:one|ones)\b)/i.exec(text) ?? (/\b(?:coffees?|espresso|beans?)\b/i.test(raw) ? /^(dark|medium|light)\b(?! (?:choc|cocoa|ital))/i.exec(text) : null));
  if (roast) {
    const how = roast[1]!.toLowerCase();
    const prints = (p: Product) => hit(tokens(p).own, "roast", true);
    const is = (p: Product) => prints(p) && (hit(tokens(p).own, how, true) || (how !== "medium" && how !== "light" && p.id === "french-roast-dark-italian"));
    return found({ label: `${how === "italian" ? "Italian" : how} roast`, trait: true, is, unsaid: (p) => KINDS.coffee!(p, true) > 0 && !prints(p) }, roast[0].split(" ").length);
  }
  if (/^whole ?beans?\b/i.test(text)) return found({ label: "whole bean only", trait: true, is: onlyBeans }, /^whole /i.test(text) ? 2 : 1);
  if (/^(?:iced|hot) teas?\b/i.test(text)) return found({ label: `${typed[0]!.toLowerCase()} tea`, is: (p) => p.layer === "tea" && hit(tokens(p).own, "iced", true) === /^iced/i.test(text) }, 2);
  if (RIVALS.has(word) && !SHORT.has(word)) return found({ label: proper(word), is: () => false }, 1);
  const phrase = allergic ? undefined : PHRASE_NAMES.find((name) => starts(name) && !endsInKind(name));
  const printed = allergic ? undefined : onLabel(typed);
  const label = printed && printed.long > 1 && /^coffee$/i.test(typed[printed.long - 1] ?? "") ? onLabel(typed.slice(0, 1)) : printed;
  if (phrase && ONE_FOOD.test(phrase)) return food(phrase, 2);
  if (phrase && phrase.split(" ").length >= (label?.long ?? 0)) return found({ label: proper(phrase), is: (p) => tidy(p.name).join(" ").includes(phrase) || holds(p, phrase) }, phrase.split(" ").length);
  if (label && label.long > 1) return food(label.food, label.long);
  if (!allergic && BARE_COLOR.test(word)) return /\b(?:coffees?|beans?|espresso)\b/i.test(raw) && word === "blue" ? found({ label: "Blue Mountain", is: (p) => p.id === "jamaican-blue-mountain" }, 1) : found({ label: word, color: true, is: () => false }, 1);
  if (word === "decaf") return found({ label: "decaf", trait: true, is: (p) => hit(tokens(p).own, "decaf", true) }, 1);
  const flavor = FLAVOR_WORDS.has(word) ? word : single(word);
  const inName = (p: Product) => hit(tokens(p).own, flavor, true);
  const kind = kindOf(word);
  if (kind) {
    // "Frappe, no coffee" means the coffee frappes too. "Vanilla but not the bean one" is about the name.
    const drink = kind === "coffee" || kind === "tea" || kind === "espresso" || kind === "flavor";
    const theirs = typed[0]!.toLowerCase();
    return found({ label: kind === "addin" ? "add-ins" : kind === "bean" && /\bvanilla\b/i.test(raw) ? "vanilla bean" : tidy(theirs).some((w) => kindOf(w) === kind) && single(theirs) in KINDS ? theirs : kind, is: (p) => (kind === "espresso" ? KINDS.espresso!(p, true) > 0 || mentions(p, "espresso") : drink ? KINDS[kind]!(p, true) > 0 || holds(p, kind) : KINDS[kind]!(p, true) === 2) || (kind === "bean" && hit(tokens(p).name, "bean", true)) }, 1);
  }
  if (allergic || CLAIMS.has(word) || /^colou?r/i.test(typed[1] ?? "")) return undefined;
  if (ITEM_ONLY.has(flavor) || /^(?:tropical|wild|crushed|original|roast|puremade|iced|hot|spring|medium|ground)$/.test(flavor)) return PRODUCTS.some(inName) ? found({ label: proper(flavor), is: (p) => inName(p) || (word !== "blue" && holds(p, flavor)) }, 1) : undefined;
  if (/^(?:black|green|white|dark|red|blue|organic|natural|breakfast|dutch|pure|whole)$/.test(flavor)) return PRODUCTS.some(inName) ? found({ label: flavor, is: (p) => inName(p) || (/^(?:black|green)$/.test(flavor) && holds(p, `${flavor} tea`)) || (flavor === "natural" && holds(p, "natural")) }, 1) : undefined;
  // Spelled any way at all: "no hazlenut".
  const spelled = label?.food ?? (word === typed[0]?.toLowerCase() ? undefined : onLabel([word])?.food) ?? (FLAVOR_WORDS.has(flavor) || FLAVORS.has(flavor) ? flavor : undefined);
  if (spelled) return food(FLAVOR_WORDS.has(flavor) ? flavor : /^sweet/.test(spelled) ? "sweetener" : spelled, 1);
  return named ? found({ label: proper(named[0]), is: () => false }, named[1]) : undefined;
}

/** Two names for one kind of thing. */
const alike = (kind: string) => (/^(?:frappe|powder|mix)$/.test(kind) ? "frappe" : /^(?:coffee|bean|wholebean)$/.test(kind) ? "coffee" : kind);
/** "Mango syrup, not mango smoothie": the smoothie goes, and the mango stays. "Frappe, no coconut powder" is every frappe with coconut in it. */
function narrow(one: Refusal, said: string, wanted: string): void {
  const kind = read(said).all.flatMap((w) => kindOf(w) ?? []).at(-1);
  if (!kind || kind === "flavor" || one.unsaid || one.size || one.color || (one.trait && one.label !== "decaf")) return;
  if (read(wanted).all.some((w) => alike(kindOf(w) ?? "") === alike(kind))) return;
  const theirs = PRODUCTS.filter((p) => has(one, p) && (KINDS[kind]!(p, true) > 0 || hit(tokens(p).own, kind, true)));
  const iced = /\biced\b/.test(said) ? theirs.filter((p) => hit(tokens(p).own, "iced", true)) : [];
  const these = new Set(iced.length > 0 ? iced : theirs);
  const last = single(said.split(" ").at(-1)!);
  Object.assign(one, { label: `${one.food ?? one.label} ${[...said.split(" ").slice(0, -1), /^(?:coffee|tea|espresso|decaf)$/.test(last) ? last : `${last}s`].join(" ")}`, food: undefined, mild: undefined, brand: undefined, trait: undefined, is: (p: Product) => these.has(p) });
}

/** "Coffee, no Lavazza" and "syrup but not hazelnut": what they ruled out is never the answer, however they put it. */
/** It's this, or its page says so. */
const has = (one: Refusal, p: Product) => (one.food ? (one.mild ? tastes : holds)(p, one.food) || inOwn(p, one.food) : one.is(p));
/** "Taro, no vanilla" names Taro. "Matcha, no coconut" names neither of the two. */
const isNamedIn = (p: Product, heard: string[]) => ((name) => name.length > 0 && name.every((w) => heard.includes(w)))(tokens(p).name.filter((w) => !FILLER.has(w) && !/^(?:syrup|sauce|creme|concentrate)$/.test(w)));
const MARKS = /[\ue000-\uf8ff]/g;
const MARK = (n: number) => String.fromCharCode(0xe000 + (n % 6000));
const ruledBefore = new Map<string, Ruled>();
/** A long order asks this about the same words many times over. */
function ruledOut(said: string): Ruled {
  const before = ruledBefore.get(said) ?? ruling(said);
  if (ruledBefore.size > 500) ruledBefore.clear();
  ruledBefore.set(said, before);
  return before;
}
function ruling(said: string): Ruled {
  const refused: Refusal[] = [];
  // With an allergy, a flavor is a food. The diet words read those.
  const allergic = ALLERGIC.test(said);
  const strict = allergic || STRICT.test(said) || saysNuts(said);
  const raw = carried(asNo(said));
  // In a list, "no sugar" belongs to the thing it's beside. Alone, sugar is an ingredient like any other.
  const several = raw.replace(/\b(?:no|without|not|minus|except)\b[^,;\n]*/gi, "").split(/[,;\n&+]|\b(?:and|plus)\b/i).filter(wants).length > 1;
  let text = "";
  let past = 0;
  let meant = "";
  let unclear = false;
  const beside: Refusal[] = [];
  const kinds = new Map<Refusal, string>();
  for (const { 0: no, index } of raw.matchAll(RULING)) {
    if (index < past) continue;
    const from = index + no.length;
    const names = UP_TO_COMMA.exec(raw.slice(from))![0].split(" ");
    const already = refused.length;
    let last = 0;
    let after = "";
    let instead = "";
    // "No hazelnut syrup" is about the hazelnut, not all syrup.
    let named = false;
    let kind = "";
    let end = "";
    for (let i = 0; i < names.length; ) {
      const one = names[i]!;
      if (!one || /^(?:or|and|nor|any|the|&|no|not)$/i.test(one)) {
        after = one.toLowerCase();
        named = false;
        i += 1;
        continue;
      }
      if (named) {
        const next = names.slice(i).findIndex((w) => !BETWEEN.has(w.toLowerCase()));
        const what = next < 0 ? "" : (read(names[i + next]!).all[0] ?? "");
        const plain = ONE_OF.has((names[i + next] ?? "").toLowerCase());
        if (plain || kindOf(what)) {
          if (!plain) kind = `${kind} ${names.slice(i, i + next + 1).join(" ")}`.trim();
          if (!plain && !strict && refused.length > already) kinds.set(refused.at(-1)!, names.slice(i, i + next + 1).join(" ").toLowerCase());
          i += next + 1;
          last = i;
          continue;
        }
      }
      if (/^sugar$/i.test(one) && !allergic) {
        if (/^added$/i.test(names[i + 1] ?? "")) break;
        if (several && !/^free$/i.test(names[i + 1] ?? "")) {
          instead += " no sugar ";
          i += 1;
          last = i;
          named = true;
          after = "";
          continue;
        }
      }
      const it = refusal(names.slice(i), raw, allergic, strict);
      if (!it) break;
      const before = refused.at(-1);
      if (named && before && !allergic) {
        // "No sucralose vanilla syrup" and "no dark roast kona" want the vanilla and the Kona.
        const both = (p: Product) => before.is(p) && (it.food ? inOwn(p, it.food) : it.is(p));
        if ((before.brand || before.label === "sugar-free" || before.label === "zero sugar") && PRODUCTS.some(both)) {
          // "No Lavazza Super Crema" is one of theirs, not all of them. "No sugar free vanilla" is only that vanilla.
          refused.pop();
          refused.push({ label: `${before.label} ${it.food ? it.food : it.label}`, is: both });
          i += it.long;
          last = i;
          continue;
        }
        // "No sucralose vanilla syrup" and "no dark roast kona" want the vanilla and the Kona.
        if (!isIngredient(it) && (isIngredient(before) || before.trait)) break;
        const list = names.slice(i).some((w) => /^(?:or|and|nor)$/i.test(w)) || wants(`${text}${raw.slice(past, index)}`);
        if (!list && before.food && PRODUCTS.some((p) => tokens(p).name.some((w) => FLAVOR_WORDS.has(w) && names.slice(i, i + it.long).some((n) => single(n.toLowerCase()) === w)) && holds(p, before.food!) && !inOwn(p, before.food!))) break;
        unclear ||= !list && !isIngredient(it);
      }
      refused.push(it);
      const closing = /^(?:coffee|tea|syrup|sauce|powder|frappe|smoothie|chocolate|latte)s?$/i.exec(names[i + it.long - 1] ?? "")?.[0];
      if (closing && it.long > 1) end = closing;
      i += it.long;
      last = i;
      named = true;
      after = "";
    }
    if (last === 0) continue;
    meant = kind || end || meant;
    // "No banana or milk": what comes after the "or" is still a no.
    const more = after === "or" || after === "nor" || (after === "and" && names.slice(last).some((w) => LABEL_WORDS.has(fold(w)))) ? "no" : "";
    const skip = more ? names.slice(last).findIndex((w) => w && !/^(?:or|and|nor|any|the|&)$/i.test(w)) : 0;
    const [others, about = ""] = /^([\s\S]*(?:[,;\n.]|\b(?:and|plus)\b|[&+]))?([^,;\n]*)$/i.exec(`${text}${raw.slice(past, index)}`)?.slice(1) ?? [];
    const rest = /^[^,;\n]*?(?:[,;\n]|\b(?:and|plus)\b|[&+])(.*)$/is.exec(raw.slice(from + names.slice(0, last).join(" ").length))?.[1];
    const mark = wants(about) && !remark(about) && COUNTED.test(raw) && (wants(others ?? "") || wants(rest ?? "")) ? refused.slice(already).map((one) => MARK(beside.push(one) - 1)).join("") : "";
    text += `${raw.slice(past, index)}${instead}${mark} ${more} `;
    past = from + names.slice(0, last + Math.max(skip, 0)).join(" ").length;
  }
  text += raw.slice(past);
  // "Teas but I [can't stand earl grey]" is teas.
  if (past > 0) text = text.replace(/\s+(?:(?:but|and|or|just|only|please|pls|plz|thanks|thank you|thx|tnx|kindly|if possible|i|we|you|that|which|is|are|that['’]?s|it['’]?s|definitely|really|my \w+)\b\s*|[\ue000-\uf8ff]\s*)+(?=\s*(?:[,.;?!\n]|$))/gi, (all) => ` ${(all.match(MARKS) ?? []).join("")} `);
  text = text.replace(/[^\S\n]+/g, " ").replace(/^[\s,.;]+|[\s,;]+$/g, "");
  // "No decaf coffee" is coffee, and "not green iced tea" is iced tea, when that's all they say they want.
  if (refused.length > 0 && !wants(text)) {
    const sugar = refused.length === 1 && refused[0]!.food === "sugar" && !meant;
    if (sugar) return { sizes: [], text: "sugar free syrup", out: () => false, left: () => [], foods: () => [], itself: () => false, described: () => [], mild: [], colors: [], unknown: () => false, unroasted: () => false, split: () => ({ left: [], none: [] }), unclear: false };
    if (meant) text = `${meant} ${text}`.trim();
  }
  for (const [one, kind] of kinds) narrow(one, kind, text);
  const about = (part?: string) => [...new Map((part === undefined ? refused : refused.filter((one) => !beside.includes(one) || part.includes(MARK(beside.indexOf(one))))).map((one) => [one.label, one])).values()];
  const foods = (part?: string) => about(part).flatMap((one) => one.food ?? []);
  return {
    sizes: refused.flatMap((one) => one.size ?? []),
    text,
    out: (p, part) => (part === undefined ? refused : about(part)).some((one) => one.is(p) || one.unsaid?.(p)) || refused.some((one) => has(one, p)),
    left: (part) => about(part).map((one) => one.label),
    foods,
    itself: (p) => refused.some((one) => !one.brand && (one.food ? inOwn(p, one.food) : one.is(p))),
    mild: [...new Set(refused.flatMap((one) => (one.mild ? [one.food!] : [])))],
    described: () => {
      const theirs = read(text).all;
      return PRODUCTS.filter((p) => isNamedIn(p, theirs) && refused.some((one) => has(one, p)) && refused.every((one) => !(one.is(p) || one.unsaid?.(p) || has(one, p)) || (one.mild && !inOwn(p, one.food!) && onlyDescribed(p, one.food!) !== undefined)));
    },
    colors: refused.flatMap((one) => (one.color ? [one.label] : [])),
    unknown: (p, part) => about(part).some((one) => one.food && !one.mild) && !printsAll(p) && !refused.some((one) => has(one, p)),
    unroasted: (p, part) => about(part).some((one) => one.unsaid?.(p)) && !refused.some((one) => has(one, p)),
    split: (list, part) => {
      const [left, none] = [true, false].map((is) => about(part).filter((one) => list.some((p) => has(one, p)) === is && (is || !(one.item || (one.mild && !list.every(printsAll)))))) as [Refusal[], Refusal[]];
      const names = (some: Refusal[]) => some.map((one) => one.label).join(", ").replace(/, (?=[^,]*$)/, " or ");
      const [foods, sized, things] = [none.filter((one) => one.food), none.filter((one) => one.size), none.filter((one) => !one.food && !one.size)];
      return {
        left: left.map((one) => one.label),
        none: [...(foods.length > 0 ? [`None of these pages list ${names(foods).replace(/ and (?=caramel color|Red #40)/g, " or ")}.`] : []), ...(sized.length > 0 ? [`None of these pages list ${names(sized).replace(/\bthe (?=[\d.]+(?:-count| \w+) size)/g, "a ").replace(/\ba (?=8|11 |18 )/g, "an ")}.`] : []), ...(things.length > 0 ? [`None of these are ${names(things).replace("anything flavored", "flavored")}.`] : [])],
      };
    },
    unclear,
  };
}

/** A word in an item's name that makes it another item. Asked for without it, that item is close and no more. */
const OTHERWISE = words("decaf sugarfree zerosugar");
const otherwise = (p: Product) => tokens(p).name.some((w) => OTHERWISE.has(w));
/** The words around a name when they ask for it. Anything else they add changes the question. */
const POLITE = words("a an all in the and or of any some i im we need want like would looking do does you u have has got carry sell can get me is are there please thanks thank hi hello hey");
/** Asked along with an item, these are about what's in it. */
const INGREDIENTS = words("milk dairy nut nuts peanut peanuts soy gluten wheat egg eggs lactose");

const SUGARLESS = words("sugarfree zerosugar");
const SUGAR_FREE = /\b(?:sugar[- ]?free|zero[- ]sugar|no sugar(?! added)|without (?:any )?sugar|sugarless|skinny|s\/?f)\b/gi;
/** Said of one item in a list, so the "sugar free" before it isn't about this one. */
const REGULAR = /\b(?:regular|normal|full[- ]sugar|with sugar)\b/i;
/** The flavors of our original syrups: "hazelnut", "passion fruit". */
const ORIGINAL_NAMES = PRODUCTS.filter((p) => p.group === "Original Syrups").map((p) => fold(p.name).replace(/ syrup$/, "")).flatMap((name) => (name === "creme de banana" ? [name, "banana"] : name === "macadamia nut" ? [name, "macadamia"] : name === "mojito mint" ? [name, "mojito"] : [name])).sort((a, b) => b.length - a.length);
const SAID_PLAIN = "(?:reg\\.?|regular|original|normal|full[- ]sugar)";
const NOT_SYRUP = "(?! *(?:sauce|latte|frappe|powder|mix|coffee|tea|smoothie|puree|sugar|s\\/?f\\b|puremade|protein|whey|cr[eè]me|bean|banana|mocha|chai|iced|crushed|peach|mango))";
/** "Reg caramel" and "caramel syrup regular" are the original Caramel Syrup. */
const PLAIN_FIRST = new RegExp(`(^|[^\\p{L}])${SAID_PLAIN} +(?:torani +)?(${ORIGINAL_NAMES.join("|")})((?:(?:, *(?:and +)?| +(?:and|&) +)(?:${ORIGINAL_NAMES.join("|")}))+(?= +syrups?(?!\\p{L})))?(?: +(?:flavou?r(?:ed)? +)?syrups?)?(?!\\p{L})${NOT_SYRUP}`, "giu");
const PLAIN_LAST = new RegExp(`(^|[^\\p{L}])(${ORIGINAL_NAMES.join("|")})(?: +syrups?)? *(?:[(-] *)?${SAID_PLAIN}(?:\\))?(?= *(?:$|[,;.!?\\n&+]|\\d|x ?\\d|qty|and\\b|please\\b))`, "giu");
const NOT_PLAIN = /(?:sugar[- ]?free|zero[- ]sugar|\bs\/?f|puremade|crushed|100 ?%|\b(?:or|our|my|the|usual))\s*$/i;
const plainOriginal = (text: string) => {
  // "Regular" stays in: it's still about whatever else is in the list.
  const swap = (all: string, before: string, name: string, at: number, whole: string) => (NOT_PLAIN.test(whole.slice(0, at + before.length)) ? all : `${before}regular original ${name} syrup`);
  return text.replace(PLAIN_FIRST, (all: string, before: string, name: string, others: string | undefined, at: number, whole: string) => swap(all, before, name, at, whole) + (others && !NOT_PLAIN.test(whole.slice(0, at + before.length)) ? others.replace(/((?:, *(?:and +)?| +(?:and|&) +))([^,&]+?)(?=,| +and +| +&|$)/giu, "$1original $2 syrup") : "")).replace(PLAIN_LAST, (all: string, before: string, name: string, at: number, whole: string) => (/\boriginal +$/i.test(whole.slice(0, at + before.length)) ? all : swap(all, before, name, at, whole)));
};
/** How a need reads before the thing: "a gluten-free taro". */
const NEED = table({
  vegan: "vegan", glutenfree: "gluten-free", caffeinefree: "caffeine-free", lactosefree: "lactose-free", fatfree: "fat-free", noaddedsugar: "no-sugar-added", dairyfree: "dairy-free", nutfree: "nut-free", soyfree: "soy-free", halal: "halal", kosher: "kosher",
  keto: "keto", paleo: "paleo", vegetarian: "vegetarian", plantbased: "plant-based", nongmo: "non-GMO", unsweetened: "unsweetened", lowfat: "low-fat", lowcarb: "low-carb", lowcalorie: "low-calorie", lowsugar: "low-sugar", sugarfree: "sugar-free", zerosugar: "sugar-free",
});
/** The food each one is about, to look for on the label. */
const NEED_FOODS = table<string[]>({ vegan: ["milk"], plantbased: ["milk"], glutenfree: ["gluten"], lactosefree: ["milk"], dairyfree: ["milk"], nutfree: ["nut"], soyfree: ["soy"], sugarfree: ["sugar"], zerosugar: ["sugar"] });
/** "Dairy, milk or nuts" said once each: dairy and milk are one food. */
const listOf = (foods: string[]) =>
  foods.filter((food, i) => foods.findIndex((other) => foodOf(other) === foodOf(food)) === i).map((food) => (COUNTABLE.test(food) ? `${food}s` : food)).join(", ").replace(/, (?=[^,]*$)/, " or ");
const COUNTABLE = /^(?:nut|tree nut|peanut|egg|hazelnut|almond|walnut|pecan|pistachio|dye)$/;

/**
 * What to say when nobody can promise the item is without something. The printed fact when the page has one, and never the item to tap:
 * "Our Green Tea Matcha lists milk and coconut. Ask us for one without milk."
 */
function cannotSay(named: Product[], noun: string, needs: string[], foods: string[]): string {
  // "Dairy" and "milk" are one food.
  const once = foods.filter((food, i) => foods.findIndex((other) => foodOf(other) === foodOf(food)) === i);
  const without = listOf(foods);
  const adjective = needs.length === 1 && foods.length === 0 ? NEED[needs[0]!] : undefined;
  const looked = foods.length > 0 ? foods : needs.flatMap((need) => NEED_FOODS[need] ?? []);
  const facts = named.map((p) => [p.name, printedFact(p, looked)] as const).filter((fact): fact is [string, string] => fact[1] !== undefined);
  if (facts.length > 0 && facts.length < 3 && named.length < 7) {
    const told = facts.map(([name, fact]) => `Our ${name} ${fact}.`).join(" ");
    return `${told} ${without ? `Ask us for one without ${without}.` : `Ask us for ${/^[aeiou]/.test(adjective ?? "") ? "an" : "a"} ${adjective ?? "different"} one.`}`;
  }
  const what = adjective ?? (once.length === 1 && !once[0]!.includes(" ") ? `${once[0]}-free` : undefined);
  if (!noun || (!what && !without)) return without ? cantCheck(`for ${without}`) : adjective ? cantCheck(`what’s ${adjective}`) : CANT_TELL;
  const thingy = what ? `${what} ${noun}` : `${noun} without ${without}`;
  return `We can’t confirm ${/^[aeiou]/.test(thingy) ? "an" : "a"} ${thingy}. Ask us to check.`;
}

/** The thing they want, in their own words: "matcha". Nothing when it isn't plainly one thing. */
function nounFor(raw: string, rest: string[], items: Product[]): string {
  if (rest.length === 0 || items.length === 0 || !rest.every((w) => kindOf(w) !== undefined || items.some((p) => hit(tokens(p).own, w)))) return "";
  const kept = raw.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter((w) => w && read(w).all.some((one) => rest.includes(one) || rest.includes(single(one))));
  if (kept.length === 0 || kept.length > 4) return "";
  // "Taro and chai" isn't a taro chai.
  if (!items.some((p) => rest.every((w) => kindOf(w) !== undefined || hit(tokens(p).own, w)))) return "";
  const last = single(kept.at(-1)!.toLowerCase());
  return proper([...kept.slice(0, -1).map((w) => w.toLowerCase()), last].join(" "));
}
/** "Just checking prices on Kona Fancy" is Kona Fancy: what's said before a name isn't part of it. */
const fromName = (part: string) => {
  const low = part.toLowerCase();
  const at = Math.min(...WHOLE.map(([name]) => ` ${low}`.indexOf(` ${name}`)).filter((i) => i > 0));
  return Number.isFinite(at) && !/\d/.test(part.slice(0, at)) && idle(part.slice(0, at)) ? part.slice(at) : part;
};
const TWO_WORDS = table({ blueraspberry: "blue raspberry", pinacolada: "piña colada", pumpkinspice: "pumpkin spice", irishcream: "Irish cream", cookiescream: "cookies and cream", dragonfruit: "dragon fruit", tumeric: "turmeric" });

/* ---------- A whole order ---------- */

/** "3 cases", "a dozen", "2x". */
const COUNTED = /(?:^|[^\p{L}\p{N}/.])(?:\d+|an?|one|two|three|four|five|six|ten|half an?|dozen|couple(?: of)?|few)\s*(?:more\s+)?(?:cases?|cs|ctns?|cartons?|boxe?s?|bags?|bottles?|btls?|jugs?|jars?|packs?|pouches|dozen|pcs|units?|x)(?![\p{L}\p{N}])/iu;
/** Only says more about what's beside it: "ground", "3 lb", "gluten free". */
const phraseIn = (heard: string[]) => PHRASE_NAMES.find((name) => ` ${heard.join(" ")} `.includes(` ${name} `));
const describes = (part: string) => phraseIn(read(part).all) === undefined && read(part).all.every((w) => FILLER.has(w) || BREAKS.has(w) || WEAK.has(w) || measures(w) || w === "wholebean" || w in DIET || SOFT.has(w));

/** "Whole order:" */
const LEAD_IN = /^([^:\d]{1,60}):\s*(?=\S)/;
/** "In Hawaii we used to get Kona coffee, need some": where they bought it before isn't where it's going. */
const USED_TO = /^\s*(?:(?:when|while) (?:we|i) (?:lived|were|was|worked) )?(?:(?:back |over |out )?in [\p{L} ]{3,24}?,? )?(?:we|i)(?: always)? (?:used to (?:get|buy|order|have|carry|drink|use|sell|serve)|bought|got|had|ordered) ([^,.;!?\n]{3,50}?)(?: (?:back |over |out )?in [\p{L} ]{3,24}?)?(?:[,.;!]+| and| but) *(?:now )?(?:(?:we|i)(?:['’]d)? )?(?:(?:can|could) (?:you|i|we) (?:get|send)(?: (?:us|me))?|need|want|looking for|miss|like) (?:some(?: more)?|it|that|more|the same)(?: (?:here|now|again|too|on guam|in guam))*(?=\s*(?:$|[.,!?]))/iu;
const usedTo = (text: string) => text.replace(USED_TO, (all, what: string) => (isOurs(what) ? what : all));
/** "Coffee (-decaf)", "hard no on taro" and "nothing but taro" are said more plainly as no decaf, no taro and only taro. */
const plainer = (text: string) => usedTo(text).replace(/\s*\(\s*[-–−]\s*(\p{L}[^()\n]{1,40})\)/gu, ", no $1").replace(/[\s,]*\bif (?:it['’]?s |its )?not too late\b/gi, "").replace(/,\s*[-–−](?=100 ?%)/g, ", no ").replace(/\b(?:(?:it['’]?s|that['’]?s) )?(?:a )?hard no (?:on|to|for)\b/gi, "no").replace(/\bnothing but (?!(?:trouble|problems?|good|great|the best|issues|complaints|bad)\b)(?=\p{L})/giu, "only ");
/** Only when it says nothing but that a list is coming: "Sizes for taro:" is part of the question. */
const listing = (text: string) => plainer(text).replace(/^[^:,\n]{0,30}\b\d+ ?(?:cs|cases?|bags?|boxe?s?|bottles?|btls?) (?:of )?ea(?:ch)?(?: of)?:?\s+(?=\p{L}[^\n]*[,&]|\p{L}[^\n]* and )/iu, (all) => (isOurs(all) ? all : "")).replace(LEAD_IN, (lead, says: string) => (tidy(says).every((w) => FILLER.has(w) || BREAKS.has(w) || ORDERING.has(w) || POLITE.has(w) || /^(?:whole|full|list|following|items?|putting|placing|heres|week|month|today)$/.test(w)) && !(ONLY.test(says) && REGULAR.test(says)) ? "" : lead));

/** A "no" the diet words above already answer. */
const NO_DIET = /\b(?:no|without|with no|zero|non|free of|free from)[- ]+(?:any |added )?(?:caffeine|sugar|fat|carbs?|calories|gmo)(?: added)?\b|\b(?:caffeine|gluten|dairy|lactose|soy|gmo|carb)[- ]free\b|\b(?:non|un)[- ]?(?:gmo|sweetened|dairy)\b/gi;

/** Ways to say no that the kit's check doesn't list. */
const REFUSED = /\b(?:nobody|no[- ]?one|pass on|sin|hold (?:the|off)|(?:keep|leave|hold)\b.*\boff)\b/i;

/** The flavors here that a word nobody spells that way was meant to be. */
const misspelt = (word: string): string[] => {
  if (word.length < 4 || known(word)) return [];
  const close = closest(ITEM_WORDS, word);
  return close.filter((w) => slips(word, w) === slips(word, close[0]!)).slice(0, 3);
};

const flavorful = (word: string) => read(word).all.every((w) => FLAVOR_WORDS.has(single(w)) || FLAVORS.has(w));

const listable = (word: string) => !isSize(word) && PRODUCTS.some((p) => hit(tokens(p).own, word.toLowerCase(), true));

/** Nothing in it is a thing, a place or a job, so it's only how the sentence starts. */
const idle = (text: string) => !/[\ue000-\uf8ff]|\b(?:no|not|never|\p{L}+n['’]?t|cannot|stop|cancel|without|except|but|minus|skip|hold|against|hate|returns?|used|old)\b/iu.test(text) && tidy(text).every((w) => !hit(ITEM_WORDS, w, true) && !ITEM_ONLY.has(w) && !kindOf(w) && !isSize(w) && !(w in DIET) && ![GOODS, MACHINES, MACHINE_WORDS, SERVICE, FAULTS, PARTS, PRINT, PLACES, VILLAGES, FAR, DELIVERY, FLAVORS, CONTACT].some((set) => w !== "opening" && set.has(w)));

/** Only about delivery, the price or the day, and nothing they'd put in the box: "Free delivery right?", "How much total?" */
const asksOnly = (text: string) => !/[\ue000-\uf8ff]|\b(?:no|not|never|\p{L}+n['’]?t|cannot|stop|cancel|without|except|only|instead)\b/iu.test(text) && tidy(text).every((w) => (around(w) || AWAY.has(w) || FAR.has(w) || /^(?:creditcard|cash|total|altogether|discount|pickup|price)$/.test(w)) && !kindOf(w) && !FLAVOR_WORDS.has(w) && !(isSize(w) && /\d[a-z]/.test(w)) && !(w in DIET));
/** Their order, without the question at the end of it. "2 taro and 1 matcha. Can you bring Saturday?" is taro and matcha. */
function withoutClosing(text: string): string {
  let out = text;
  for (let before = ""; before !== out; ) {
    before = out;
    const at = /^([\s\S]*\S[.!?])\s+([^.!?\n]{2,90})[.!?\s]*$/.exec(out) ?? /^([\s\S]*[\p{L}\p{N})])\s+((?:can|could|do|does|will|would|when|how much|how soon|how long|how fast|is|are|what time|whats|what['’]s)\s+[^,.!?\n]{3,80})[?\s]*$/iu.exec(out);
    if (at && asksOnly(at[2]!) && wants(at[1]!)) out = at[1]!.replace(/[.!?\s]+$/, "");
  }
  return out;
}

/** A whole sentence with nothing in it to look for: "It's our grand opening next Friday!!" */
const talk = (text: string) => /\p{L}/u.test(text) && !/\d/.test(text) && idle(text) && tidy(text).every((w) => around(w) || CHAT.has(w) || w === "grand" || w === "opening");

/** "Wait, actually": said to us, and nothing to ask for. */
const remark = (words: string) => talk(words) && !tidy(words).some((w) => NOUNS.has(w));

/** What they typed, cut into its items. A part that only describes stays with the one before it. */
function cut(lines: string): string[] {
  const parts: string[] = [];
  let lead = "";
  const ors = withoutClosing(lines)
    // "Tapos" and "saka" are "then".
    .replace(/\s+(?:tapos|at saka|saka|tsaka)\s+/gi, ", ")
    // One sentence is never the end of another's item. "Dr." and "lb." don't end one.
    .replace(/(\p{L}{3,}|\d)([.!?]+)[^\S\n]+(?=[\p{L}\d])/gu, (all, last: string) => (/^(?:lbs|approx|pcs|gal|case|btl|mrs)$/i.test(last) ? all : `${last}\n`))
    .split("\n").filter((line, _, all) => all.length < 2 || !talk(line)).join("\n")
    .replace(/\bharney (?:and|&|n) sons\b/gi, "harney sons")
    // "4 taro 2 red velvet" is two, with nothing between them but how many.
    .replace(/(\d{1,3} (?:\p{L}{3,} ){1,4})(?=\d{1,3} (\p{L}{3,}))/gu, (all, one: string, next: string) => (listable(next) && tidy(one.replace(/^\d+ /, "")).every(listable) ? `${one.trimEnd()}, ` : all))
    .replace(/ n (?=(?:\d{1,3}|sum|some) \p{L}{3})/giu, ", ")
    // "Vanilla or hazelnut syrup" is two. "Strawberry puree or syrup" is one thing two ways.
    .replace(/(\p{L}{3,}) (?:or|n) (?=(\p{L}{3,}))/giu, (all, one: string, other: string) => (flavorful(one) && flavorful(other) ? `${one}, ` : all))
    .replace(/(^|[,;]\s*)(\p{L}{3,}) or (?=(\p{L}{3,}))/giu, (all, start: string, one: string, other: string) => (kindOf(one.toLowerCase()) && kindOf(other.toLowerCase()) ? `${start}${one}, ` : all));
    // "PB2 or whey protein" is both of them, like "and".
  const namesKind = (side: string) => ((said) => said.length > 1 && said.length < 5 && kindOf(said.at(-1)!) !== undefined && !kindOf(said.at(-2)!))(tidy(thing(side)));
  const nameable = (side: string) => namesKind(side) || (tidy(side).length > 0 && tidy(side).every((w) => kindOf(w) !== undefined)) || read(side).all.some((w) => FLAVORS.has(w) || NOUNS.has(w) || FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || SHORT.has(w) || GOODS.has(w) || MACHINES.has(w) || w === "whey" || w === "protein");
  const text = ors.split(/([,;\n&+]|\band\b)/i).map((run) => {
    const sides = run.split(/\s+or\s+/i);
    return sides.length > 1 && sides.every(nameable) ? sides.join(", ") : run;
  }).join("");
  // "It's our grand opening next Friday!! Kona and taro" and "gonna need like 3 honeydew" start with nothing to look for.
  const begin = (part: string) => fromName(part).replace(/^\D{2,60}\s(?=\d{1,3} \p{L}{3})/u, (says) => (idle(says) ? "" : says));
  for (const one of splitOrder(text.replace(/^[^!\n]{3,80}!+\s+(?=\p{L})/u, (says) => (idle(says) ? "" : says)), { names: NAMES }).map(begin)) {
    // "6 honeydew, 6 taro": in a list, a bare number is how many.
    const part = one.replace(/^(?:\d+|one|two|three|four|five|six|ten)\s+(?=\p{L}{3})/iu, (count) => (COUNTED.test(one) || isSize(tidy(one.slice(count.length))[0] ?? "") ? count : ""));
    // "The kids love blueberry, how much for the syrup": the syrup is the blueberry.
    const back = parts.length > 0 && /\b(?:the|that|those|this) (?:syrup|sauce|powder|tea|coffee|frappe|mix|puree)s?\b/i.test(part) && read(part).all.every((w) => kindOf(w) !== undefined || around(w)) && read(parts.at(-1)!).all.some((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)));
    if (back) parts[parts.length - 1] += ` ${single(/\b(?:the|that|those|this) (\p{L}+)/iu.exec(part)?.[1] ?? "")}`;
    else if (!describes(part)) {
      parts.push(`${lead}${part}`);
      lead = "";
    } else if (parts.length > 0) parts[parts.length - 1] += ` ${part}`;
    else lead += `${part} `;
  }
  return parts;
}

/** A part of theirs, as it reads in a sentence of ours: no "and" or "but" left hanging, and no stop before our own. */
const ownWords = (part: string) => part.replace(/[^\S\n]+/g, " ").replace(/^(?:[\s,.;:!?&+/-]+|(?:and|or|but|plus|also|then|with|please|pls|hi|hello|hey|can (?:i|we|you|u) (?:get|have|send|order)(?: (?:me|us))?|(?:i|we) (?:need|want)|need|want|send)\b(?=\s))+/i, "").replace(/(?:[\s,.;:!?&+/-]+|\s(?:and|or|but|plus|also|then|with|without|for|the|a|an|of|to|no|not|please|pls|thanks|thx|tnx))+$/i, "");

/** With the count that "100 cups" was cut without. */
const counting = (part: string, lines: string) => new RegExp(`\\d+\\s+${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).exec(lines)?.[0] ?? part;

/** As much of it as they typed: a kind we carried over from another part isn't theirs. */
const asTyped = (words: string, typed: string): string => {
  const all = typed.replace(/\s+/g, " ").toLowerCase();
  const parts = words.split(" ");
  while (parts.length > 1 && !all.includes(parts.join(" ").toLowerCase())) parts.pop();
  return parts.length > 1 ? parts.join(" ") : words;
};

interface Limits {
  /** Why none of these could be listed, when a page says why. */
  why: (items: Product[], part: string) => string;
  /** Are any of these out only because their pages don't say what's in them? */
  careful: (items: Product[], part: string) => boolean;
  /** What they ruled out of this part, or of all of it. */
  left: (part: string) => string[];
  /** Which of those was in one of these, and which wasn't. */
  split: Ruled["split"];
  /** Are any of these out only because their pages don't print a roast? */
  unroasted: (items: Product[], part: string) => boolean;
  /** A part as they typed it. */
  shown: (part: string) => string;
  /** Never listed for this search. */
  out: (p: Product, part: string) => boolean;
  /** Set when they said what they can't have: true for an item whose own page prints that it's fine. */
  printed?: (p: Product) => boolean;
  /** Is every one of these words something these items are? */
  accounts: (items: Product[], heard: string[]) => boolean;
  /** Is there a comma or a "plus" before this part? */
  apart: boolean[];
  /** They asked for it and then took it back: "1 decaf, wait, no decaf". */
  tookBack: (p: Product) => boolean;
  /** One of these has to name an item outright, not just a kind: there's a machine or a delivery in it too. */
  exactly: boolean;
}

/** "Frappe no coffee" takes out everything that is coffee or says it is. A powder whose page prints no ingredients can't be cleared past that. */
const byName = (left: string[], shown: Product[]) => left.some((label) => /^(?:coffee|tea|espresso)s?$/.test(label)) && shown.some((p) => p.layer !== "coffee" && p.layer !== "tea" && !printsAll(p));

/** One line for each page, however many things in the order it's for. */
const page = ({ to, title }: Lead) => (to?.startsWith("/archway/printing") ? title : to);

/** Each part of an order, found on its own and shown together. Nothing when no part of it is on the list. */
function order(marked: string[], typed: string, { out, printed, accounts, exactly, why, careful, left, split, unroasted, shown, apart, tookBack }: Limits): Found | undefined {
  const parts = marked.map((part) => part.replace(MARKS, " ").trim());
  // "vanilla and caramel syrup" is two syrups, and "sugar free vanilla and hazelnut" is two sugar free ones.
  const kind = /\s(syrups?|sauces?|powders?|teas?|coffees?|beans?|purees?|smoothies?|frappes?)$/i.exec((parts.at(-1) ?? "").replace(/\s+(?:for|in|at|to|by)\s.*$/i, "").replace(/\bvanilla beans?$/i, ""))?.[0] ?? "";
  const says = (part: string) => part.search(SUGAR_FREE) >= 0;
  // At the end it's about all of them. At the front it carries on until something with its own amount.
  const ending = /(?:^|\s)(?:sugar[- ]?free|zero[- ]sugar|no sugar|without (?:any )?sugar|s\/?f)(?: syrups?)?[?.! ]*$/i.test(parts.at(-1) ?? "");
  const throughout = (/^[^,;\n]*:/.test(parts[0] ?? "") && says(parts[0]!.split(":")[0]!)) || ending && (!parts.some((part) => COUNTED.test(part)) || /(?:no|without(?: any)?) sugar[?.! ]*$/i.test(parts.at(-1) ?? ""));
  // "Sugar free vanilla, caramel and hazelnut syrups" is one list, with its kind said once at the end.
  const flavors = (part: string) => tidy(part).filter((w) => !kindOf(w) && !(w in DIET) && !SUGARLESS.has(w) && !/^(?:sugar|free|zero|and|or)$/.test(w));
  const oneList = kind !== "" && parts.length > 2 && says(parts[0]!) && !parts.some((part) => COUNTED.test(part)) && /\b(?:and|or|&)\s+\S+(?:\s+\S+)?\W*$/i.test(typed) &&
    parts.every((part, i) => (i === parts.length - 1 || !tidy(part).some((w) => kindOf(w))) && flavors(part).length > 0 && flavors(part).every((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || FLAVORS.has(w)));
  let sugarless = throughout;
  const notes: string[] = [];
  const look = (words: string, i: number): Found => {
    // "Sugar free vanilla and caramel syrup, plus decaf espresso": the espresso isn't sugar free.
    // Neither is the second syrup in "sugar free caramel syrup or strawberry syrup". In "sugar free vanilla and caramel syrup" it is.
    if (!oneList && (apart[i] || (i > 0 && tidy(parts[i - 1]!).some((w) => kindOf(w)))) && !throughout) sugarless = false;
    const part = thing(words);
    const ways = [...(kind && !tidy(words).some((w) => kindOf(w)) ? [`${part}${kind}`] : []), part];
    const get = (before = "") => ways.map((way) => search(before + way, typed)).find((found) => found.items.length > 0);
    sugarless ||= says(words);
    if (sugarless && !says(words) && !REGULAR.test(words)) {
      const found = get("sugar free ");
      if (found) return found;
      const plain = get();
      if (plain && (throughout || !COUNTED.test(words))) return search(`sugar free ${part.replace(/^(?:\d+|an?)\s+(?:cases?|boxe?s?|bags?|bottles?|jugs?|jars?|cs|btls?)\s+(?:of\s+)?/i, "")}`, typed);
    }
    return get() ?? full(part, search(part, typed));
  };
  const each = parts.map((words, i) => {
    const found = look(words, i);
    const part = marked[i]!;
    if (found.items.length > 0 && found.items.every(tookBack)) return { words, part, found: { ...found, related: [], notes: [] }, kept: [], close: [], back: true };
    return { words, part, found, kept: found.items.filter((p) => !out(p, part) && (!printed || printed(p))), close: printed ? [] : found.related.filter((p) => !out(p, part)), back: false };
  });
  // "Espresso machine, beans, syrups and printed cups" names two kinds of thing outright.
  const machine = parts.some((words) => read(words).all.some((w) => MACHINES.has(w)));
  const outright = (words: string) => (parts.length > 2 || machine) && !parts.some((words) => FAULT.test(words)) && read(thing(words)).all.every((w) => kindOf(w) !== undefined || POLITE.has(w));
  if (!each.some(({ words, found }) => found.items.length > 0 && (!exactly || found.items.length < 7 || outright(words)))) return undefined;
  for (const { found } of each) if (found.heading && found.items.length === 0 && !notes.includes(found.heading)) notes.push(found.heading);
  const pick = (from: Product[]) => {
    const set = new Set(from);
    const all = PRODUCTS.filter((p) => set.has(p));
    return [...all.filter((p) => !otherwise(p)), ...all.filter(otherwise)];
  };
  const items = pick(each.flatMap(({ kept }) => kept));
  const related = pick(each.flatMap(({ close }) => close)).filter((p) => !items.includes(p));
  // A part they named that can't be listed is still said.
  const dropped = each.filter(({ found, kept, back }) => found.items.length > 0 && kept.length === 0 && !back);
  const gone: string[] = [];
  for (const { words, part, found } of dropped) {
    const note = printed ? NOTHING_LEFT : why(found.items, part).replace(/for (?:this one|these)\./, `for “${asTyped(shown(words), typed)}”.`);
    if (note === NOTHING_LEFT) gone.push(words);
    else if (!notes.includes(note)) notes.push(note);
  }
  // One message takes the whole order, whichever item they pick.
  const leads = [own(typed), ...each.flatMap(({ found }) => found.leads.filter((lead) => lead.to))].filter((lead, i, all) => all.findIndex((other) => page(other) === page(lead)) === i);
  const missing = each.filter(({ words, found }) => found.items.length + found.related.length === 0 && !found.leads.some((lead) => lead.to) && !(found.heading && found.items.length === 0 && notes.includes(found.heading)) && !describes(words) && !remark(words)).map(({ words }) => words);
  missing.push(...gone.filter((words) => !missing.includes(words)));
  const all = left("");
  const before = each.flatMap(({ found }) => [...found.items, ...found.related]);
  const told = split(before, "");
  const understood = !printed && notes.length === 0 && missing.length === 0 && each.every(({ words, found }) => accounts(found.items, read(words).all));
  const said = notes.length;
  // What they said about one part of it is said back about that part.
  for (const { words, part, found, kept } of each) {
    const mine = split(found.items, part).left.filter((label) => !all.includes(label));
    // Nothing on the whole list has it any more, so it needs no "for".
    const still = split([...items, ...related], part).left;
    if (!careful(found.items, part)) told.left.push(...mine.filter((label) => !still.includes(label) && !told.left.includes(label)));
    const only = mine.filter((label) => !told.left.includes(label));
    if (only.length > 0 && kept.length > 0) notes.push(`For “${asTyped(shown(words), typed)}” we left out ${only.join(", ").replace(/, (?=[^,]*$)/, " and ")}${careful(found.items, part) ? ", and items whose pages don’t print ingredients" : ""}.`);
  }
  return {
    items,
    related,
    leads,
    missing: [...new Set(missing.map(shown))].filter(Boolean),
    left: told.left,
    none: told.none,
    unroasted: unroasted(before, ""),
    byName: byName(told.left, [...items, ...related]),
    careful: careful(each.flatMap(({ found, part }) => (left(part).length > all.length ? [] : found.items)), ""),
    notes,
    understood,
    sure: !printed && missing.length === 0 && said === 0 && each.every(({ found, kept }) => (kept.length > 0 && (found.understood || found.sure)) || (kept.length === 0 && found.leads.some((lead) => lead.to))),
    heading: undefined,
    relatedTitle: each.find(({ found }) => found.relatedTitle)?.found.relatedTitle,
    named: new Set(each.flatMap(({ found }) => [...(found.named ?? [])])),
    first: each.find(({ found }) => found.items.length > 0)?.found.items[0]?.layer,
  };
}

/* ---------- A sentence that may mean anything ---------- */

/** Not about a product, but plain all the same: printing, the account, the shop. Nothing here can turn a sentence around. */
const OFFICE = words(
  "lineup lineups range assortment roster artwork art design designs designer proof proofs mockup mockups ink inks vector pdf png jpg file files pantone font fonts layout turnaround setup sided side sides wrap wraparound print prints preprinted blank emboss embossed sticker stickers label labels po purchase receipt receipts statement w9 net tax exempt gsa bid bids schedule standing recurring refill refills menu signature opening grand launch setup install model serial warranty manual voltage volt volts amp amps watt watts plumbed countertop portable tablet tablets btl btls brew percent mt rost ceremonial ok okay wife husband son daughter that fit fits added seat seats seater bazaar try trying combo giveaway giveaways hyatt hilton nikko dusit westin locked unlocked door doors gate gates entrance knock honk ring bell doorbell park loading dock unload guard security building floor suite apt upstairs downstairs",
);
const SAYABLE = new Set(
  [
    ...PRODUCTS.flatMap((p) => [...tokens(p).own, ...tokens(p).near, ...tokens(p).pack, ...tidy(p.id.replaceAll("-", " "))]),
    ...LAYERS.flatMap((l) => tidy(`${l.name} ${l.short} ${l.noun} ${l.line}`)),
    ...[...PARTNERS, ...MACHINE_BRANDS].flatMap((name) => [...tidy(name), ...fold(name).split(" ")]),
    ...PRODUCTS.flatMap((p) => fold(`${p.name} ${p.brand} ${p.group}`).split(" ")),
    ...[KINDS, MADE_WITH, DIET, SAME, MAKER_ALIAS].flatMap((list) => Object.keys(list)), ...Object.values(SAME),
    ...LESS_SUGAR, ...DIET_FACTS, ...LABEL_WORDS, ...FLAVORS, ...PLACES, ...VILLAGES, ...FAR, ...AWAY, ...DELIVERY, ...PRICE, ...PARTS, ...MACHINES, ...MACHINE_WORDS, ...GOODS_WORDS, ...PACKAGING_WORDS, ...PRINT, ...ORDERING, ...CONTACT, ...HOURS, ...TOPICS, ...NOUNS, ...OFFICE,
  ].flatMap((w) => [w, single(w)]),
);
/** These say something about a thing as easily as they name one: "taro is history", "return the taro". */
for (const w of words("history return returns refund refunds exchange used second double spare lease leasing")) SAYABLE.delete(w);
/** Plain only of a machine: "the grinder is dead" asks for a repair, and "the java chip is dead to us" doesn't. */
const ABOUT_MACHINES = new Set([...SERVICE, ...FAULTS, ...words("replace replaced replacing replacement used second double spare lease leasing clean yesterday screen touch says bottom top emergency preventive coup f breaker breakers circuit fuse past degrees temperature gauge display button buttons hose valve pedal squeal squeals squeaking vibrating vibrates funny been since dull like tech techs technician coming weird noise noises making sound sounds")]);
const MAKER_LETTERS = MACHINE_BRANDS.flatMap((name) => tidy(name).concat(fold(name).split(" "))).filter((w) => w.length > 3);
/** "Rancillo" and "Turbo Cheff" are makers here, one slip away. */
const nearlyMaker = (word: string) => word.length > 4 && !EVERYDAY.has(word) && MAKER_LETTERS.some((w) => w[0] === word[0] && slips(word, w) === 1);
/** Plain only when the sentence was read as what someone can't have. */
const ABOUT_DIET = words("no not non without any contain contains containing free allergy allergies allergic allergen intolerant intolerance sensitive sensitivity celiac coeliac safe avoid ok okay anything something added");

/** One slip away from a name here: "lavaza", "taroo". A word people really use is never that. */
const nearlyOurs = (word: string) => word.length > 4 && !EVERYDAY.has(word) && !FILLER.has(word) && !BREAKS.has(word) && ITEM_WORDS.some((w) => w[0] === word[0] && slips(word, w) === 1);

/** How people text. None of these says anything about the thing itself. */
const CHAT = words("pure bud buddy current tapos saka tsaka doing smh tmrw haha hahaha ngl tbh fr idk btw fyi prep omg lol yo hi hii hey hello heyy sup aight bet kiddo kiddos bridal her his yesterday morning gonna wanna gotta thx surprise wassup finally opened talked yay isang lets whichever chance rn dunno lil mascot excited ppl tooth availability swing strong stronger strongest bold");
/** Safe whole, though a word in them isn't. */
const CHATTY = [
  /\bair force base\b/gi, /\b(?:my|our) \p{L}+ used to (?:love|like|eat|drink|get|buy) (?:those|them|that|it|these)(?=\s*(?:$|[.!]))/giu,
  /^sorry[, ]+(?:that was the )?wrong (?:list|number|order|one)\b[^.,!?\n]{0,20}[.,!?]+/gi, /\bi was (?:just )?wondering (?:if|whether) you(?: guys)? (?=have|carry|sell|stock|got|get)/gi,
  /\b(?:strictly|solely|exclusively)\b/gi,
  /\binstead of (?:our|my|the) (?:usual|regular|normal)(?: \d+)?\b|\brunning on fumes\b|\b(?:ever )?c(?:a|o)mes? back in(?: stock)?\b|\b(?:machines? )you did(?:n['’]?t)? sell\b/gi,
  /\b(?:it['’]?s|this is|i['’]?m) (?!(?:awful|gross|nasty|terrible|horrible|disgusting|garbage|trash|bad|bitter|worse|worst|wrong|stale|sour|weird)\b)\p{L}+ (?=(?:from|with|at|over at)\b)|^(?:hi|hey|hello) (?:it['’]?s|this is) \p{L}+(?=,)/giu,
  /\bwe only (?:use|carry|sell|buy|get|want|need|serve)\b/gi,
  /\bput (?:me|us) down for\b|\bput(?:ting)? together\b|\b(?:can|could|will) (?:someone|somebody|you|u) drop (?:it |them )?off\b/gi,
  /\bhook (?:me|us) up\b|\bcall (?:me|us) back\b|\bhow fast\b|\bhow(?:['’]?s| is) it going\b|\bset aside (?=\d)|\bswears? by\b|\bgo(?:es|ing)? thr(?:u|ough) (?=(?:about |around )?\d)|\bturn(?:ed|ing) (?:it )?off and on\b/gi,
  /\b(?:running|getting) (?:\w+ )?low (?=on\b)|\bafter work\b|\boff and on\b/gi,
  /\b(?:do|does|are) (?:you|u|ya|y['’]?all) (?:guys )?still (?=have|carry|sell|stock|got|get)\b/gi,
  /\b(?:at|by|to|in|through) (?:the |our )?(?:front|back|side|rear)\b/gi,
];

/** The drinks here, amounts, and please. */
const ASKED_IN_JAPANESE = /抹茶|珈琲|コーヒー|紅茶|緑茶|お茶|煎茶|チャイ|タロ|シロップ|バニラ|キャラメル|ココア|パウダー|スムージー|マンゴー|ください|下さい|お願いします|おねがいします|ありますか|欲しい(?:です)?|ほしい(?:です)?|注文(?:したい(?:です)?)?|値段|価格|いくら(?:ですか)?|在庫|配達|ケース|グラム|キロ|[個箱袋本杯をとのがはー、。]/gu;

/** "It's Marie at the snack shack, " and "Hi this is Tumon Bay Cafe, " say who's asking. */
const WHO = /^(?:(?:hi|hey|hello)[,!.]? )\p{Lu}\p{L}+ (?:from|with|at) (?:[\p{L}'’-]+ ){0,3}[\p{L}'’-]+\s*(?=[,.!])|^(?:(?:hi|hey|hello|good (?:morning|afternoon|evening))[,!.]? )?(?:it['’]?s|this is|i['’]?m|we['’]?re) (?:\p{L}+ (?:here )?(?:from|with|at|over at) (?:the )?(?:[\p{L}'’-]+ ){0,3}[\p{L}'’-]+|(?:the )?(?:[\p{L}'’]+ ){1,3}(?:caf[eé]|restaurant|hotel|shop|stand|kiosk|bakery|grill|kitchen|market|store|truck))\s*(?=[,.!])/iu;
const plainly = (text: string) => !/\b(?:no|not|never|\p{L}+n['’]?t|sick|done|tired|over|against|wrong|worst|last|old|other|mess|trash|garbage)\b/iu.test(text.replace(/\bover at\b/i, "")) && tidy(text).every((w) => around(w) || w === "cafe" || !PRODUCTS.some((p) => hit(tokens(p).name, w, true)))
  // A name has a capital, or "here" after it. "It's awful with milk" isn't who they are.
  && (/\s(?:from|with|at)\s/i.test(text) ? /(?:^|[\s,!.])\p{Lu}\p{Ll}+ (?:here )?(?:from|with|at|over at)\b|\bhere (?:from|with|at)\b/u.test(text) : true);

const GRIPE = /\b(?:awful|terrible|horrible|gross|nasty|disgusting|garbage(?! bags?\b)|wrong|mess)\b/i;
/** However many words are in its name, it's one item: "can you hold 3 cases of vanilla syrup" is said of any of them. */
const asItems = (text: string) => text.replace(/\b100 ?%/g, " ").replace(/\p{L}+(?:\s+\p{L}+)*/gu, (run) =>
  run.split(/\s+/).map((w) => (FLAVOR_WORDS.has(w.toLowerCase()) || FLAVOR_WORDS.has(single(w.toLowerCase())) || w.toLowerCase() in KINDS || /^(?:crushed|earl|grey|java|super|gran)$/i.test(w) ? "item" : w)).join(" ").replace(/\bitem(?: items?)+\b/g, "item")).replace(/ {2,}/g, " ");

/** Some only turn it down as a whole: "taro is all good, just need milk". */
function asAWhole(text: string): string[] {
  const whole = asItems(text.slice(0, 5000));
  const heard = read(text.slice(0, 5000)).all;
  // An allergy, a diet and a broken machine all have a "no" in them, and each is read elsewhere.
  const told = heard.some((w) => w in DIET || LESS_SUGAR.has(w) || DIET_FACTS.has(w) || MACHINES.has(w) || SERVICE.has(w)) || makerIn(heard) !== undefined || FAULT.test(text) || dietRequest(text, { names: NAMES }) !== null;
  if (!told && /\bitem\b/.test(whole) && saysNo(whole)) return ["no"];
  return unsureWords(whole, () => true, splitOrder(whole), (part) => /\bitem\b/.test(part));
}

/** "Cold" is a drink here as well, so "please keep cold" looks like keeping one. */
const KEEP_COLD = /\b(?:please |pls )?keep (?:it |them |everything )?(?:cold|cool|chilled)(?=\s*(?:$|[.,!?;\n]|please\b|pls\b|thanks?\b))/gi;

/** The words of a search that aren't plain searching or ordering, part by part. */
function doubtful(query: string): string[] {
  const lines = ruledOut(listing(visible(query).replace(/[a-z]{25,}/gi, "qz").replace(/[^\S\n]+/g, " ").trim()).replace(DATES, " ").replace(PRICED, " ")).text.replace(MARKS, "").replace(KEEP_COLD, " ");
  const said = CHATTY.reduce((left, safe) => left.replace(safe, " "), lines.slice(0, 5000).replace(WHO, (us) => (plainly(us) ? " " : us)).replace(/\b(honey) (?=dew\b)|\b(pure) (?=made\b)/gi, "$1$2"));
  const turned = asAWhole(lines);
  if (turned.length > 0) return turned;
  const whole = asItems(lines.slice(0, 5000));
  const strange = splitOrder(said, { names: NAMES }).flatMap((part) => {
    const heard = read(part).all;
    // "Taro 0" and "0 taro".
    if (/(?:^|\s)0(?=\s|$)/.test(part)) return ["0"];
    // The kit's word list is Latin letters. Japanese that isn't plain asking may be a "no": "taro なし".
    const japanese = part.replace(ASKED_IN_JAPANESE, "").match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/u);
    if (japanese) return [japanese[0]];
    if (/\btake a hike\b/i.test(part)) return ["hike"];
    const gripe = GRIPE.exec(part);
    if (gripe) return [gripe[0].toLowerCase()];
    const item = heard.some((w) => kindOf(w) || hit(ITEM_WORDS, w, true));
    const machine = !heard.some((w) => FLAVOR_WORDS.has(w)) && (makerIn(heard) !== undefined || heard.some((w) => MACHINES.has(w) || PARTS.has(w) || SERVICE.has(w)));
    const diet = dietRequest(part, { names: NAMES.filter((name) => part.toLowerCase().includes(name.toLowerCase())), isFood: (w) => FLAVOR_WORDS.has(w) || LABEL_WORDS.has(w) }) !== null || heard.some((w) => w in DIET || LESS_SUGAR.has(w));
    const faulty = machine && FAULT.test(part);
    const typed = new Set(part.toLowerCase().match(/[a-z]+/g));
    const knows = (word: string) => word === "item" || CHAT.has(word) || (machine && (ABOUT_MACHINES.has(word) || nearlyMaker(word))) || (faulty && (BREAKS.has(word) || word === "up" || (word === "down" && /\b(?:is|are|went|goes|been) down\b/i.test(part)))) || (diet && ABOUT_DIET.has(word)) || tidy(word).every((w) => SAYABLE.has(w) || SAYABLE.has(single(w))) || (typed.has(word) && nearlyOurs(word));
    const goods = heard.some((w) => GOODS.has(w) || PRINT.has(w));
    // Nothing here is 25 letters long, and trying every spelling of it would hold up the page.
    const short = part.replace(/[a-z]{25,}/gi, "qz").replace(SUGAR_FREE, " ").replace(/\bloose (?=tea|leaf|or\b)/gi, "").replace(/(\p{L})\1{2,}/gu, "$1");
    const plain = asItems(short);
    // A few strange words with an amount are an item that isn't listed. Without one they're a remark: "taro, meh".
    return unsureWords(plain, knows, [plain], () => item || machine || goods || !/\d/.test(part)).filter((word) => !(faulty && / makes?\b/.test(word)));
  });
  // "Pay by gcash, 3 taro": an order with an amount in it, whatever's beside it.
  const inIt = (part: string) => /\bitem\b/.test(part);
  const sayable = (word: string) => word === "item" || CHAT.has(word) || tidy(word).every((w) => SAYABLE.has(w) || SAYABLE.has(single(w)));
  if (strange.length > 0 && inIt(whole) && /\d (?:\p{L}+ (?:of )?)?item\b/u.test(whole) && !GRIPE.test(whole) && unsureWords(whole, sayable, splitOrder(whole), inIt).length === 0) return [];
  return strange;
}

const MAKER_NAMES = words("lavazza mountanos harney shangri mighty aiya mocafe cappuccine drsmoothie frozenbean pb2");
/**
 * Items named somewhere in a long, plain message: "pls send 2 dek and 3 gran espresso to the usual address".
 * They're only ever "closest", and only when the search itself found nothing and no "no" was read in it.
 */
function named(query: string, { heading, leads, left = [], unread, partners = [] }: Found): Product[] {
  if (query.trim().split(/\s+/).length < 5 || heading || unread || left.length > 0 || partners.length > 0 || leads.some((lead) => /machines|printing/.test(lead.to ?? ""))) return [];
  const each = splitOrder(visible(query), { names: NAMES }).map((part) => read(part).all.filter((w) => kindOf(w) || FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || MAKER_NAMES.has(w) || (WEAK.has(w) && hit(ITEM_WORDS, w, true)) || (isSize(w) && /\d[a-z]/.test(w))));
  const items = new Set(each.filter((list) => list.some((w) => !kindOf(w) && !isSize(w))).flatMap((list) => search(list.join(" ")).items));
  return items.size > 0 && items.size < 13 && doubtful(query).length === 0 ? PRODUCTS.filter((p) => items.has(p)) : [];
}

/** A word people use around a thing, which says nothing of what it is. */
const around = (word: string): boolean => (word.endsWith("s") && word.length > 4 && around(word.slice(0, -1))) || EVERYDAY.has(word) || FILLER.has(word) || BREAKS.has(word) || CHAT.has(word) || POLITE.has(word) || PRICE.has(word) || PLACES.has(word) || VILLAGES.has(word) || DELIVERY.has(word) || HOURS.has(word) || CONTACT.has(word) || ORDERING.has(word) || /^\d+$/.test(word);

/** "Asdfghjkl" isn't a flavor nobody here has heard of. */
const pronounceable = (word: string) => /[aeiouy]/.test(word) && !/[^aeiouy]{4}/.test(word) && !/(.)\1\1/.test(word);

const brandsIn = (all: string[]) => BRAND_STARTS.filter(([, start]) => ` ${all.join(" ")} `.includes(` ${start} `)).map(([name]) => name);

/** "How much is kona fancy" and "yo you got that blueberry syrup" name the item, whatever else they say. Then it's found, and not only the closest. */
function full(query: string, found: Found, typed = query.trim()): Found {
  if (found.items.length > 0 || found.related.length === 0 || found.related.length > 6 || found.relatedTitle || found.heading || found.source) return found;
  const { all } = read(query);
  const naming = all.filter((w) => !kindOf(w) && !measures(w) && !around(w));
  const others = naming.filter((w) => PRODUCTS.some((p) => hit(tokens(p).name, w, true)));
  // A tea in bags isn't one whose page doesn't say so.
  if (/\b(?:tea ?bags?|box(?:es)?)\b/i.test(query) && !found.related.every((p) => /bag|box/i.test(p.pack))) return found;
  const isIt = (p: Product) => {
    const { name, own } = tokens(p);
    const theirs = (w: string) => hit(own, w, true);
    const kind = (w: string) => kindOf(w) !== undefined && KINDS[kindOf(w)!]!(p, false) === 2;
    const last = Math.max(-1, ...all.map((w, i) => (theirs(w) && !kindOf(w) ? i : -1)));
    const next = all[last + 1];
    // Red velvet cake isn't Red Velvet.
    if (last < 0 || (next !== undefined && !theirs(next) && !kind(next) && kindOf(next) !== "powder" && (kindOf(next) !== undefined || NOUNS.has(next) || FLAVORS.has(next)))) return false;
    if (!all.every((w) => !isSize(w) || !/\d[a-z]/.test(w) || sizeGrade(p, w) === 2)) return false;
    return name.filter((w) => w !== "syrup" && w !== "tea").every((w) => all.includes(w)) || (naming.length > 0 && naming.every(theirs) && all.every((w) => kindOf(w) === undefined || theirs(w) || kind(w)));
  };
  // "Big Train vanilla": none of the vanillas here is theirs, so they're only close.
  if (brandsIn(all).some((name) => !found.related.some((p) => p.brand === name))) return found;
  const ofOne = (w: string) => found.related.some((p) => hit(tokens(p).own, w, true));
  // Every name in it has to be one of these, or the list would leave one out without a word.
  if (/\b(?:lists?|contains?)\b/i.test(query) || !others.every(ofOne) || !found.related.every(isIt)) return found;
  // The same list as the name alone gives.
  const alone = search(all.filter((w) => ofOne(w) || !around(w)).join(" "), typed).items;
  const items = found.related.every((p) => alone.includes(p)) ? alone : found.related;
  return { ...found, items, related: [], named: new Set(items), sure: true };
}

/** Every item they named is on the screen, or it's said that it isn't. */
function dropped(query: string, { items, related, heading, missing = [], notes = [], unread, leads }: Found): string[] {
  const all = [...items, ...related];
  if (all.length === 0 || heading || unread || leads.some((lead) => /machines/.test(lead.to ?? ""))) return [];
  const text = visible(query).slice(0, 5000);
  const refused = ruledOut(plainer(text));
  return cut(listing(refused.text)).map((part) => part.replace(MARKS, "").trim()).filter((part) => {
    const heard = read(part).all;
    const phrase = phraseIn(heard);
    const names = phrase ? phrase.split(" ") : heard.filter((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)));
    // "Syrups, matcha and cups": a whole kind of thing is something they asked for too.
    const kinds = heard.flatMap((w) => kindOf(w) ?? []);
    if (names.length === 0 && kinds.length > 0 && heard.every((w) => kindOf(w) !== undefined || around(w)) && !missing.some((one) => one.includes(part) || part.includes(one))) return !all.some((p) => kinds.some((kind) => KINDS[kind]!(p, true) > 0));
    // They took it back, and it's said that it's left out.
    if (names.length > 0 && PRODUCTS.filter((p) => names.every((w) => hit(tokens(p).own, w, true))).every((p) => refused.itself(p)) && !/\d/.test(phrase ?? "")) return false;
    if (names.length === 0 || missing.some((one) => one.includes(part) || part.includes(one)) || notes.some((note) => note.includes(part) || (/“([^”]+)”/.exec(note)?.[1] !== undefined && part.startsWith(/“([^”]+)”/.exec(note)![1]!)) || PRODUCTS.some((p) => note.includes(`Our ${p.name} `) && names.every((w) => hit(tokens(p).own, w, true))))) return false;
    return !all.some((p) => (phrase ? names.every((w) => hit(tokens(p).own, w, true)) : names.some((w) => hit(tokens(p).own, w, true) || holds(p, w))));
  });
}

const COMPARED = /([^,.;:!?\n]{3,50}?),? (?:the )?(?:same (?:thing )?as|versus|vs\.?|or is it|compared (?:to|with)) (?!last\b)([^,.;:!?\n]{3,50})/gi;
/** "Which is more like coconut, the powder or syrup": both of them, and both coconut. */
const POWDER_OR = /([^,.;:!?\n]{3,60}), (?:the |a |in |as a )?(powder|syrup|sauce|puree)s? or (?:the |a )?(powder|syrup|sauce|puree)s?(?=\s*(?:$|[.!?]))/i;
/** What the rest of this reads, from what they typed: the same thing in fewer words. The message keeps theirs. */
const inFull = (text: string) => text.replace(/\breg\b\.?(?= +\p{L})/giu, "regular");
const shorter = (text: string) =>
  plainOnes(freeOf(eachNo(restock(inJapanese(inFull(COMMAS.reduce((all, [name, bare]) => all.replace(name, bare), text)))))))
    // "No coffee in my frappe" is "in the frappe".
    .replace(/\b(no [^,.;:!?\n]{3,40}?) (?:in|for|with) (?:my|our|your|this|that|these|those|his|her|their|an?|any|the) (?=\p{L}{3})/giu, (all, no: string, at: number, whole: string) => (/^(?:\p{L}+ )?(?:frappes?|lattes?|powders?|mix|mixes|syrups?|sauces?|teas?|coffees?|smoothies?|drinks?|chai|matcha|taro)\b/iu.test(whole.slice(at + all.length)) ? `${no} in the ` : all))
    // "Our house coffee is Kona Fancy, need 2"
    .replace(/\b(?:our|my) house (?:coffee|blend|roast|espresso) is (?:the )?/gi, "")
    // "What coffee do you have" is coffee.
    .replace(/\b(?:what|which) ((?:\p{L}+ )?(?:coffees?|teas?|espressos?|syrups?|sauces?|frappes?|powders?|smoothies?|purees?)) (?:do|can|could|does) (?:you|u|yall|we|i)(?: guys)? (?:have|carry|sell|stock|got|get|order|offer)\b/giu, "$1")
    // "Tea but no caffeine"
    .replace(/(\p{L}),? but (?=(?:no|without|not) (?:any )?(?:caffeine|caffeinated|decaf|sugar|dairy|milk|gluten|lactose|soy|fat|carbs?)\b)/giu, "$1 ")
    .replace(/\bhazel nuts?\b/gi, "hazelnut")
    .replace(/\bthai (?:tee|te|teh)\b/gi, "thai tea")
    // "Wholesale coffee beans and syrups for a new restaurant": it's how they buy it, not what.
    .replace(/\b(?:(?:at|in) )?whole ?sale(?: (?:prices?|pricing|rates?))?(?: (?:on|for|of))?(?= )/gi, (all, at: number, whole: string) => (/account|list|catalog|terms|price list|applicat|program|sign|customer/i.test(whole) || !isOurs(whole.slice(0, at) + whole.slice(at + all.length)) ? all : ""))
    .replace(/ for (?:a|my|our|the) (?:new |small |little |soon to open )*(?:restaurant|caf[eé]|coffee shop|hotel|shop|store|business|food truck|bakery)(?=\s*(?:$|[?.!]))/gi, (all, at: number, whole: string) => (isOurs(whole.slice(0, at)) ? "" : all))
    .replace(/^sorry (?:for|about) (?:the |my |this |such a )?(?:late|long|short|slow) (?:msg|message|text|notice|reply|order|email)s?\b[\s,.!]*/i, "")
    .replace(/\b(?:(?:we['’]?re|we are|i['’]?m|i am) )?(?:switching|moving|changing|coming)(?: over| away)? from ([^,.;!?\n]{3,40})[,.;!?]\s*/gi, (all, from: string) => (tidy(from).some((w) => RIVALS.has(w)) ? " " : all))
    .replace(/^(?:(?:do you |u |you )?(?:got|have|get) )?any (?:new |other |good |fun )?flavou?rs?(?: for [\p{L} ]{3,15})?\?+\s*(?:(?:we['’]?re |i['’]?m )?thinking )?/iu, (all, at: number, whole: string) => (isOurs(whole.slice(at + all.length)) ? "" : all))
    .replace(/\b(1\.1|2\.2|3\.5)\b(?! ?(?:-|–|to\b|lbs?\b|pounds?|kgs?\b|oz|ounces?|gal|g\b|grams?|ml|%|x\b))/gi, "$1 lb")
    .replace(/\b(?:sin|no|walang) (?:az[uú]car|asukal)\b/giu, "sugar free")
    .replace(/\bpuremade zero\b(?![- ]?sugar)/gi, "puremade zero sugar")
    .replace(COMPARED, (all, one: string, other: string) => (isOurs(one) && isOurs(other) ? `${one}, ${other}` : all))
    .replace(POWDER_OR, (all, of: string, one: string, other: string) => (isOurs(of) ? `${of} ${one}, ${of} ${other}` : all));
const DRINKS_IN_JAPANESE = table({ 抹茶: "matcha", 珈琲: "coffee", コーヒー: "coffee", 紅茶: "black tea", 緑茶: "green tea", 煎茶: "sencha", お茶: "tea", チャイ: "chai", タロ: "taro", シロップ: "syrup", バニラ: "vanilla", キャラメル: "caramel", ココア: "cocoa", パウダー: "powder", スムージー: "smoothie", マンゴー: "mango" });
const DRINK = Object.keys(DRINKS_IN_JAPANESE).join("|");
/** The drinks here by their Japanese names, with the no that goes with one of them. */
const inJapanese = (text: string) =>
  text
    .replace(new RegExp(`(${DRINK})(?:は|を|が)?\\s?(?:なし|無し|抜き|ぬき|以外|不要|いらない|いりません|要りません)`, "gu"), (_, drink: string) => ` no ${DRINKS_IN_JAPANESE[drink]} `)
    .replace(new RegExp(`不要\\s?(${DRINK})`, "gu"), (_, drink: string) => ` no ${DRINKS_IN_JAPANESE[drink]} `)
    .replace(new RegExp(DRINK, "gu"), (drink) => ` ${DRINKS_IN_JAPANESE[drink]} `)
    .replace(/ {2,}/g, " ")
    .trim();
/** "French Roast, Dark Italian" is one coffee, so its comma isn't the end of anything. */
const COMMAS = [...new Set(PRODUCTS.map((p) => p.name))].filter((name) => name.includes(",")).map((name) => [new RegExp(name.replace(/[“”"]/g, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+[“\"]?").replace(/['’]/g, "['’]") + "[”\"]?", "gi"), name.replace(/[“”",]/g, "")] as const);
/** Is any of this something to sell, print or fix? Then it isn't who's asking. */
const ofAnything = (name: string) => isOurs(name) || tidy(name).some((w) => FLAVORS.has(w) || GOODS.has(w) || MACHINES.has(w) || listable(w)) || makerIn(read(name).all) !== undefined || fold(name).split(" ").some((w) => canLookUp(foodOf(single(w)))) || (!name.includes(" ") && (EVERYDAY.has(fold(name)) || EVERYDAY.has(single(fold(name)))));
const AT_VILLAGE = new RegExp(`^\\s*((?:[\\p{L}'’&-]+ ){1,4}?)(?:${[...VILLAGES].join("|")}) (?=[^,;.!?\\n]{3,}$)`, "iu");
/** "Opening Jan 15. Thanks! - Ben": who it's from isn't part of the order. */
const signedOff = (all: string) => unsigned(all.replace(/([-–~]\s?\p{Lu}\p{Ll}+)[\s,.!]+(?:please|pls|plz|thanks?|thank you|thx|tnx|hi)[\s.!]*$/u, "$1"));
const unsigned = (text: string) =>
  // "Hot chocolate not belgian -Vic"
  (/[-–~]\s?\p{Lu}\p{Ll}+[\s.!]*$/u.test(text) && signature(text) && !ofAnything(/(\p{L}+)[\s.!]*$/u.exec(text)![1]!) ? text.slice(0, text.length - signature(text).length) : text)
  // "5 cs taro. Invoice to Joe's Diner": who pays isn't something to look for.
  .replace(/(\S)\s*[.,;!\n]+\s*(?:please |pls |and )?(?:send (?:the )?)?(?:invoice|bill|charge)(?: it| this)? (?:to |goes to )?(?!me\b|us\b|for\b|by\b)[^.,;!?\n\d]{3,40}[\s.!]*$/iu, (all, before: string, at: number) => (at > 2 ? before : all))
  // "Im a private chef need 2 taro"
  .replace(/^(\s*(?:(?:hi|hey|hello)[,!.]? )?)(?:i['’]?m|we['’]?re|i am|we are) (?:an?|the) ([^,;.!?\n\d]{3,40}?),? (?:and )?(?:(?:i|we) )?(?=(?:need|want)\b)/iu, (all, hi: string, who: string) => (isOurs(who) ? all : hi))
  // "Circle K Tamuning french roast 2 cs"
  .replace(AT_VILLAGE, (all, store: string, _at: number, whole: string) => ((/^circle k /i.test(store) || !ofAnything(store.trim())) && !ASKS.test(store) && !/\b(?:to|in|at|from|no|not|we|i|do|can|is|are)\b/i.test(store) && isOurs(whole.slice(all.length)) ? "" : all))
  // "Tumon Bay Mall - 12 taro, 6 honeydew"
  .replace(/^\s*(\p{Lu}[\p{L}'’&.]*(?: [\p{L}'’&.]+){0,5})\s+[-–—]\s+(?=\d|(?:(?:[Ww]e|[Ii]|[Pp]lease|[Pp]ls) )?(?:[Nn]eed|[Ww]ant|[Oo]rder|[Ss]end)\b)/u, (all, name: string) => (ofAnything(name) || /\b(?:no|not|skip|hold|without|except|never|cancel|stop|over ?stock\w*|surplus|returns?|refund|extras?|expired|damaged|wrong|recall\w*)\b/i.test(name) ? all : ""))
  // "Running out of taro, nothing left in back"
  .replace(/(\b(?:running|ran|almost|nearly|all) (?:out of|low on) [^,;.!?\n]{3,40}),? (?:and )?(?:there(?:['’]s| is) )?nothing left(?: (?:in|on|at) (?:the )?(?:back|shelf|store|shop|cooler|fridge|freezer|stockroom))?(?=\s*(?:$|[,;.!?\n]))/giu, "$1")
  // "Does the taro need to be refrigerated"
  .replace(/\b(?:need|needs|have|has) to be (?:refrigerated|kept (?:cold|cool|frozen)|frozen)\b/gi, "storage")
  // "Hi sorry quick question, is super crema in stock"
  .replace(/^\s*(?:(?:hi|hey|hello)[,!.]? )?(?:sorry[,.]? )?(?:(?:just )?(?:a |one )?quick (?:question|q|one)|sorry to bother(?: you)?)\s*[,:;.!?-]+\s*(?=\S)/iu, "")
  // "Hi Ben, need taro"
  .replace(/^(\s*(?:hi|hey|hello|thanks|thank you|hafa adai|good (?:morning|afternoon|evening))) (\p{Lu}\p{Ll}{1,14})(?=[,.!:\n])/iu, (all, hi: string, name: string) => (/^\p{Lu}/u.test(name) && !ofAnything(name) ? hi : all))
  // "Thanks! Ben from Jeff's"
  .replace(/([.!?\n,]\s*|\s+)(?:[Mm]any )?([Tt]hanks|[Tt]hank you|[Tt]hx|[Tt]nx|[Ss]alamat)[\s,.!]*[-~]?\s*(\p{Lu}\p{Ll}{1,14}) (?:from|at|with|@) (?:the )?\p{Lu}[^,.;:!?\n]{1,30}$/u, (all, before: string, _thanks: string, name: string) => (isOurs(name) ? all : before.replace(/[,;]\s*$/, ""))).replace(/((?:^|[.!?,;\n])\s*|\s+(?=[Tt]h))((?:[Mm]any )?(?:[Tt]hanks|[Tt]hank you|[Tt]hx|[Tt]nx|[Tt]y|[Cc]heers|[Bb]est|[Rr]egards|[Ss]alamat|[Ss]incerely)(?: (?:so much|a lot|again|in advance))?)?[\s,.!]*[-~]?\s*(\p{Lu}\p{Ll}{1,14}(?: \p{Lu}\p{Ll}{0,14}\.?)?)[\s.!]*$/u, (all, before: string, thanks: string | undefined, name: string, at: number) => (at > 0 && (thanks || /[-~]\s*\p{Lu}/u.test(all)) && !ofAnything(name) && !/^(?:no|not|skip|hold|without|just|only|yes|cancel|except|never|leave|also|need|send|and|but|or)\b/i.test(name) ? before.replace(/[,;]\s*$/, "") : all));
const RAN_OUT = [
  /^(?:the |our |my )?([^,.;:!?\n]{3,40}?) (?:is|are) (?:all |completely |totally |now )?(?:out(?: again)?|gone|finished)(?=\s*(?:[,.;!]\s*|and |so )+(?:(?:we|i|so|please|pls|can|could|you|u|now)\s+)*(?:need|want|send|get|order|restock|\d))/iu,
  /^(?:(?:hi|hey|hello)[,!.]? )?(?:(?:we|i) (?:have|got|['’]ve got) |there['’]?s |there is )?no more ((?:(?! (?:on|in|at|to|for|from|with|of|please|pls)\b)[^,.;:!?\n]){3,40}?)(?: (?:on|in|at) (?:the|my|our) (?:shelf|shelves|shop|store|back|stock ?room|kitchen|bar|caf[eé]|truck|cooler|fridge|freezer|walk-?in|pantry))?(?=\s*(?:[,.;!]\s*|and |so )+(?:(?:we|i|so|please|pls|can|could|you|u|now)\s+)*(?:need|send|get|restock)(?: (?:me|us))?\s+(?:some|\d+|two|three|four|five|six|ten|a (?:few|case|bag|couple))\b)/iu,
  /^(?:we|i) (?:do ?n['’]?t|do not) have (?:any |much )?(?:more )?([^,.;:!?\n]{3,40}?) left(?=\s*(?:$|[,.;!]| and | so ))/iu,
  /^(?:we|i) (?:usually|normally|always) (?:get|buy|order) (?:our |the )?([^,.;:!?\n]{3,40}?) (?:from|at) [^,.;:!?\n]{2,30}? but (?:they['’]?re|they are|it['’]?s|theyre) (?:all |sold )?out/iu,
  /^double (?:our|my|the) ([^,.;:!?\n]{3,40}?) order\b/iu,
];
/** "Taro is out, need 3 cases": taro is what they need, when nothing after it is a thing. "Taro is out, need matcha" or "need eggs" isn't asking for taro. */
function restock(text: string): string {
  const short = text
    .replace(/^(?:the |our )?([^,.;:!?\n]{3,40}?) (?:is|are) (?:totally |completely |just )?out of the question\b/iu, (all, what: string) => (isOurs(what) ? `no ${what}` : all))
    .replace(/^([^\d,.;:!?\n]{3,40}?),? not (?:today|now|right now|this time|this week)[\s.!]*$/iu, (all, what: string) => (isOurs(what) ? `no ${what}` : all))
    .replace(/[,.?!]?\s*\bnot (?:(?:today|tonight)(?=,? (?:but )?(?:tomorrow|on |next |(?:mon|tues|wednes|thurs|fri|satur|sun)day))|(?:after|before|until) (?:the )?(?:\d{1,2}(?:st|nd|rd|th)|(?:mon|tues|wednes|thurs|fri|satur|sun)day|noon|lunch)(?=\s*(?:$|[,.;!])))/giu, "")
    .replace(/\b(?:can|could) (?:you|u) (?:please )?hold (?=\d+ (?:cases?|cs|bags?|boxe?s?|bottles?|jugs?|jars?)\b[^,.;!?\n]* for (?:me|us)\b)/giu, "send ");
  for (const form of RAN_OUT) {
    const said = form.exec(short);
    const after = said ? short.slice(said[0].length) : "";
    if (said && isOurs(said[1]!) && !NEGATIVE.test(short.slice(said[0].length)) && tidy(after).every((w) => (around(w) && !kindOf(w)) || measures(w) || /^(?:cs|cse|ctn|btl|pack|pk|pallet|plt|skid|dozen|dz|unit|pc|restock|refill|reorder|asap|weekend|event|party|rush)s?$/.test(w))) return said[1]! + after;
  }
  return short;
}
const NEGATIVE = /\b(?:god|goodness|finally|yay|riddance|relief|no|not|never|\p{L}+n['’]?t|without|stop|cancel|skip|good|fine|ok|okay|instead|else|other|different)\b/iu;
/** "NO: celery, java chip. YES: taro": the no goes with each one, to the end of its sentence. */
const NO_LIST = /(^|[.,;/!?|\n\r]\s*)(?:please |pls )?(?:(?:do ?n['’]?t|do not) (?:need|want|send|include|add|give (?:me|us))|no|not (?:needed|wanted)|no need|skip|leave out|without|avoid|exclude|omit|hold|out|remove)(?:\s*:\s*|\s+[-–—]\s+)(?=\S)([^.;/!?|:\n\r]+?)(?=\s*(?:$|[.;/!?|\n\r]|,?\s*\b(?:yes|yeah|need|want|send|only|ok)\s*:))/giu;
const eachNo = (text: string) =>
  text
    .replace(NO_LIST, (_, before: string, list: string) => before + list.split(/\s*,\s*(?:(?:and|or)\s+)?/).filter(Boolean).map((one) => (/^(?:no|not|need|want|send|only|just|please|pls|thanks?|thx|tnx|but|i|we)\b/i.test(one) ? one : `no ${one.replace(/^\d+ (?=\p{L})(?!(?:lbs?|oz|kgs?|gal|ml|g|cs|cases?|bags?)\b)/iu, "")}`)).join(", "))
    .replace(/(^|[.,;/!?|\n\r]\s*)(?:yes|yeah|ok|need|want)\s*:\s*(?=\S)/giu, "$1");
/** "Free of peanuts" is "peanut free", and "sugar free or regular vanilla" is every vanilla. */
const freeOf = (text: string) => text.replace(/\b(?:(?:sugar[- ]?free|zero[- ]sugar) (?:or|and) (?:regular|original|normal)|(?:regular|original|normal) (?:or|and) (?:sugar[- ]?free|zero[- ]sugar))\b(?= \p{L})/giu, " ").replace(/\bfree (?:of|from) (?:any |all )?(tree nuts?|\p{L}+)(?![\p{L}'’])/giu, (all, food: string) => (/^tree/i.test(food) || FOODS.has(single(food.toLowerCase())) || FOODS.has(food.toLowerCase()) ? `${food.replace(/s$/i, "")}-free` : all));

const ROASTING = words("dark medium light roast roasted roasts coffee coffees bean beans espresso drip whole ground house blend decaf lavazza");
const NO_ROAST = "Lavazza’s pages don’t print a roast. Ask us which fits.";
/** "Dark roast coffee": four of the ten might be, and their pages don't say. */
function unroastedToo(text: string, found: Found, out: (p: Product) => boolean): boolean {
  if (!PRODUCTS.some((p) => p.brand === "Lavazza" && !out(p)) || (found.heading && found.items.length > 0)) return false;
  return text.split(/[,;\n&+?.!]|\b(?:and|or|plus)\b/i).some((part) => {
    const heard = tidy(part).filter((w) => ROASTING.has(w) || !(around(w) || measures(w)));
    return heard.some((w) => /^roast/.test(w)) && heard.every((w) => ROASTING.has(w)) && !/\broasted (?!coffee|bean|espresso)\p{L}/iu.test(part);
  });
}

/* ---------- A no and a yes in one line ---------- */

const TAKEN_OFF = "(?:hold|cancel|drop|lose|nix|scratch)";
const PUT_ON = "(?:keep|double(?: up on)?|send|add|just|need|want|get|give)";
/** "Im good on taro", "we're loaded with taro": they have it. */
const HAS_IT = /^(?:(?:(?:i|we)(?:['’]?m|['’]?re| am| are)?) )?(?:(?:all|already|still|pretty|really) )*(?:(?:good|set) on|loaded (?:up )?(?:with|on)) (?=\S)/i;
const STARTS = "^(?:(?:please|pls|can|could|you|u|and|but|then|so|ok|okay|actually|also|lets|let['’]s|go ahead and|we|i) )*";
const OFF = new RegExp(`${STARTS}(${TAKEN_OFF}) (?:the |my |our |that |those |all )*(?=\\S)`, "i");
const ON = new RegExp(`${STARTS}((?:just |only )*${PUT_ON}) (?=\\S)`, "i");
const VERB = new RegExp(`(\\S+) +(?=(?:${TAKEN_OFF}|${PUT_ON}) (?:(?:my|our|me|us|a) |\\d|\\p{L}{3}))`, "giu");
/** A verb after one of these isn't the start of anything: "don't cancel the taro", "please drop", "just send". */
const LEADS_ON = new RegExp(`^(?:.*n['’]?t|not|never|no|to|and|but|then|so|ok|okay|also|actually|please|pls|can|could|you|u|we|i|lets|let['’]s|will|would|only|the|my|our|${TAKEN_OFF}|${PUT_ON})$`, "i");
const SOON = /(?: (?:until|till|for) (?:now|later|next \w+|further notice)| (?:for )?(?:now|today|this (?:time|week|month|order))| (?:from|off|on) (?:the|my|our|this) (?:order|list)| (?:please|pls|thanks|rn|atm|already|here|cold))+$/i;
const PUT_OFF = /(?: maybe)? (?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))(?: maybe| instead| please| pls| thanks?)?$/i;
/** Every word in a name or a brand: the "red" of Red Velvet, the "de" of Crème de Banana. */
const IN_NAMES = new Set(PRODUCTS.flatMap((p) => [...tidy(p.name), ...tidy(p.brand), ...tidy(p.group)]));
/** Only things that are here: "taro", "2 cases matcha", and not "off 2 taro" or "check the taro". */
const things = (text: string): string[] | undefined => {
  const names = text.trim().replace(SOON, "").split(/\s*(?:,|\/|&|\+|\bor\b|\band\b)\s*/i).map((name) => name.replace(AMOUNT, "").trim()).filter(Boolean);
  const inName = (w: string) => IN_NAMES.has(w) || hit(ITEM_WORDS, w, true) || hit(ITEM_WORDS, single(w), true) || kindOf(w) !== undefined || w in DIET || isSize(w) || SHORT.has(w) || /^(?:the|of|any|all|ones?|syrups?|flavou?rs?)$/.test(w);
  return names.length > 0 && names.every((name) => isOurs(name) && read(name).all.every(inName)) ? names : undefined;
};
const KEPT = /(^|[,;.!\n]\s*|\s)(?:keep|double(?: up on)?) (?:the |my |our )?([^,;.!?\n]{3,60})/gi;
/** How we say what we left out: "Taro" when it's the whole name of one, or their own words. */
const calledHere = (name: string) => PRODUCTS.find((p) => fold(p.name) === fold(name))?.name ?? BRANDS.find((brand) => fold(brand) === fold(name)) ?? name.toLowerCase();
const alikeSaid = (one: string, other: string) => tidy(one).map(single).join(" ") === tidy(other).map(single).join(" ");
/**
 * "Hold the taro, double the honeydew" is honeydew and no taro, whichever comes first and with or without the comma.
 * "Im good on taro just the matcha" and "taro next month, matcha now" are the same. What was turned down comes back as well, to be said.
 */
function settled(text: string): { text: string; gone: string[]; sure?: boolean } {
  // "No taro, keep the honeydew": the no is read further on, and to keep it is to send it.
  const as = { text: /\b(?:no|skip|without|not|minus|remove|ditch|except|leave)\b/i.test(text) ? text.replace(KEPT, (all, before: string, what: string) => (things(what) ? `${/^\s$/.test(before) ? ", " : before}send ${what}` : all)) : text, gone: [] };
  let rest = text;
  const gone: string[] = [];
  // Something for later isn't for this order.
  for (const piece of putOff(visible(text))) {
    const names = things(piece.replace(/^(?:the |maybe |we can do |i['’]?ll do |we['’]?ll do )+/i, "").replace(PUT_OFF, ""));
    const at = rest.toLowerCase().indexOf(piece);
    if (!names || at < 0) return as;
    gone.push(...names);
    rest = `${rest.slice(0, at)},${rest.slice(at + piece.length)}`;
  }
  if (gone.length > 0) rest = rest.replace(/\s*(?:(?:\b(?:and|but|then)\b|[,;&])\s*)+(?=[,;.!?&\n]|$)/gi, "").replace(/^(?:[\s,;.&]|(?:and|but|then)\b)+/i, "");
  const clauses = rest.replace(VERB, (all, word: string) => (LEADS_ON.test(word) ? all : `${word.replace(/[,;]$/, "")}, `)).split(/(\s*[,;.!\n]+\s*|\s+(?:and|but|then)\s+(?=(?:please |pls |just )*(?:hold|cancel|drop|lose|nix|scratch|keep|double|send|add|just)\b))/i);
  const wanted: string[] = [];
  let off = false;
  let told = gone.length > 0;
  let asks = false;
  for (let i = 0; i < clauses.length; i += 2) {
    const said = clauses[i]!.trim();
    if (!said) continue;
    const no = OFF.exec(said) ?? HAS_IT.exec(said);
    const yes = no ? null : ON.exec(said);
    if (no) {
      const what = said.slice(no[0].length);
      const names = /^(?:hold|drop)$/i.test(no[1] ?? "") && /^\d+(?![\d%])/.test(what) ? undefined : things(what);
      if (!names) return as;
      gone.push(...names);
      off = told = true;
      if (!no[1]) asks = true;
    } else if (off && !yes && !/\d/.test(said) && things(said)) gone.push(...things(said)!);
    else {
      off = false;
      const verb = yes?.[1]?.toLowerCase() ?? "";
      const what = yes ? said.slice(yes[0].length) : said;
      if (yes && isOurs(what)) asks = true;
      wanted.push(/^(?:keep|double|send|add)/.test(verb.replace(/^(?:just |only )+/, "")) && isOurs(what) ? `${/^(?:just|only) /.test(verb) ? "just " : ""}${what.replace(/^(?:me|us|the|my|our|some|in|on)\s+/gi, "")}` : said);
    }
  }
  if (!told || gone.length === 0 || (!asks && gone.length > 0 && rest === text)) return as;
  const list = wanted.map((one) => one.replace(/ (?:(?:(?:for|right) )?now|cold)$/i, "")).join(", ");
  const theirs = list ? search(list) : undefined;
  const kept = theirs?.items ?? [];
  const sure = theirs && (theirs.understood || theirs.sure);
  const isOne = (p: Product, name: string) => read(name).all.every((w) => ((kind) => (kind ? KINDS[kind]!(p, true) === 2 : FILLER.has(w) || hit(tokens(p).own, w, true)))(kindOf(w)));
  const both = kept.filter((p) => gone.some((name) => isOne(p, name)));
  // "Cancel the vanilla, keep the sugar free vanilla": it's the other vanillas that go.
  if (kept.length > 0 && both.length === kept.length) {
    const others = gone.filter((name) => PRODUCTS.some((p) => isOne(p, name) && !kept.includes(p)));
    return others.length === gone.length ? { text: list, gone: others.map((name) => `the other ${name.toLowerCase()}`), sure } : as;
  }
  // "Hold the coconut, send thai tea": there's coconut on that tea's label, so that no is about what's in it.
  const inside = gone.filter((name) => kept.some((p) => holds(p, name.toLowerCase())));
  const item = gone.filter((name) => !inside.includes(name));
  return { text: [list, item.length > 0 ? `no ${ITEM}${item.join(` or ${ITEM}`)}` : "", ...inside.map((name) => `no ${name}`)].filter(Boolean).join(", "), gone: [...new Set(item.map(calledHere))], sure: sure && inside.length === 0 };
}
/** Without who's writing or what it's for: "Hi this is Maria from Hyatt, 3 taro" is 3 taro. "Puremade list: vanilla" keeps its first word. */
const unheaded = (text: string) => {
  const rest = withoutHeading(text);
  return rest !== text && !isOurs(text.slice(0, text.length - rest.length)) ? rest : text;
};

/** "100% Kona coffee" asks where all of it grows, and none of these pages says. */
const ORIGIN = /\b(?:100 ?(?:%|percent) ?(?:pure |real )?|pure )(kona|hawaiian|colombian|columbian|jamaican|blue mountain|robusta)\b/i;
const FROM = table<string>({ kona: "kona-fancy", hawaiian: "kona-fancy", colombian: "colombian-supremo", columbian: "colombian-supremo", jamaican: "jamaican-blue-mountain", "blue mountain": "jamaican-blue-mountain", robusta: "lavazza-filtro-classico" });
const OUR_HOUSE = /\b(?:our|my|in)[- ]house\b/i;
const HOUSE = /\b(?:the |your |a )?house (?:coffees?|blends?|roasts?|espressos?|brews?|beans?)(?: (?:coffees?|beans?))?\b/i;

/** What our partner brands are for. Neither has an item on the list, so nothing here says what they have. */
const FOR_KARAT = words("straw straws lid lids cup cups");
const FOR_TEA_ZONE = words("boba bobas tapioca pearl pearls popping bubble");
const partnersFor = (text: string): string[] => {
  const pieces = text.split(/[,;&+\n]|\b(?:and|or|plus)\b/i).filter((piece) => /\p{L}{2}/u.test(piece));
  if (pieces.length > 1) {
    const each = pieces.map(partnersFor);
    return each.every((names) => names.length > 0) ? [...new Set(each.flat())].sort() : [];
  }
  const heard = read(text).all.filter((w) => FOR_KARAT.has(w) || FOR_TEA_ZONE.has(w) || (!around(w) && !isSize(w)));
  const theirs = [FOR_KARAT, FOR_TEA_ZONE].map((set) => heard.some((w) => set.has(w)));
  const others = heard.some((w) => !GOODS_WORDS.has(w) && !GOODS_WORDS.has(single(w)) && !vesselOf(w));
  if (others || heard.some((w) => PRINT.has(w) || /^(?:name|kcups)$/.test(w)) || read(text).all.some((w) => /^(?:sleeves?|jackets?|carriers?|holders?|tumblers?|napkins?)$/.test(w))) return [];
  // A boba straw is a straw, and a cup for bubble tea is a cup.
  return theirs[0] ? ["Karat"] : theirs[1] ? ["Tea Zone"] : [];
};
const NOT_LISTED = (names: string[]) => `Not on this list. Ask what we carry from ${names.join(" and ")}.`;

const CALLED: Record<LayerId, string> = { coffee: "coffees", tea: "teas", frappe: "frappe powders", smoothie: "smoothie bases", syrup: "syrups and sauces" };
/** "Frappe no blorp": the kind they named is here, and what they ruled out isn't a thing we can look up. Never a kind they didn't name. */
function stillToCheck(query: string): string | undefined {
  const [, before = "", what = "", after = ""] = /^([^,;.!?\n]*?)[\s,;]*\b(?:with(?:out| no)|no|sans|minus)\s+(?:any\s+)?((?:[\p{L}'’-]+\s+){0,1}[\p{L}'’-]{3,})(?:\s+(?:in|for)\s+(?:my|our|the|a|this)\s+([\p{L} ]{3,30}))?[\s.!?]*$/iu.exec(query) ?? [];
  const thingy = thing((before.trim() || after).trim());
  if (!what || !thingy || isOurs(what) && !after || /^(?:one|need|thanks|idea|problem|clue|way|matter|longer|more|worries|rush|hurry)\b/i.test(what)) return undefined;
  const { items } = search(thingy);
  if (items.length === 0 || !isOurs(thingy)) return undefined;
  const only = LAYERS.find((l) => items.every((p) => p.layer === l.id));
  if (items.length === 1) return `We found ${items[0]!.name}. Ask us if it contains ${what.toLowerCase()}.`;
  const kind = only && tidy(thingy).every((w) => kindOf(w) !== undefined) ? CALLED[only.id] : undefined;
  return `We found ${kind ?? `${items.length} matches for “${thingy}”`}. Ask us which contain ${what.toLowerCase()}.`;
}

/** A thing they named that isn't here, in their word: "We don't see boba here. Ask us." */
function notHere(text: string): string {
  const said = ownWords(thing(mannerly(text.replace(/[?!.]+$/, ""))).replace(/^\d+ (?:(?:cases?|cs|boxe?s?|bags?|packs?) (?:of )?)?/i, ""));
  return /^[\p{L}][\p{L}'’& -]{1,30}$/u.test(said) && said.split(/\s+/).length < 4 && !saysNo(said) && !tidy(said).every((w) => FILLER.has(w) || BREAKS.has(w) || POLITE.has(w) || /^(?:lbs?|pounds?|oz|ounces?|ml|gal(?:lons?)?)$/.test(w)) ? `We don’t see ${/^[\p{Lu} ]+$/u.test(said) ? said : said.split(" ").map((w) => (RIVALS.has(w.toLowerCase()) ? proper(w.toLowerCase()) : w)).join(" ")} here. Ask us.` : isOurs(text) || /^(?!(?:do|can|does|are) (?:you|u|ya|y['’]?all|we|i)(?: guys)? (?:have|got|carry|sell|stock|get|order|buy)\b)(?:what|wat|how|can|do|does|is|are|when|where|why|who)(?:['’]?s)?\b/i.test(mannerly(text).trim()) ? "We can’t check that from here. Ask us." : "We don’t see that here. Ask us.";
}
/** Starts with a no and names nothing here: "not urgent", "no straws needed". */
const isPassed = (part: string) => /^(?:(?:and|but|also) )?(?:it['’]?s |its )?(?:no|not|without|never|nothing|skip|hold|do ?n['’]?t|do not)\b/i.test(part.trim()) && !isOurs(part) && !read(part).all.some((w) => canLookUp(foodOf(w)) && !around(w));

const WHEN = "(?:time|week|month|order|delivery)";
const THEN = `last ${WHEN}(?:['’]s order)?`;
const HI = "(?:(?:hi|hello|hey|so|but|and|good (?:morning|afternoon|evening|day))[\\s,.!]+)*";
/** "Last time taro, this time honeydew". */
const LAST_FIRST = new RegExp(`^(\\s*${HI})(?:(?:we|i) )?${THEN}\\b(?!['’])[\\s,:]*(?:(?:it )?was |(?:we|i|you) (?:got|had|ordered|bought|took|sent|did) )?([^;.!?\\n]{3,80}?)[\\s,;.]+(?:but |and |so )?this ${WHEN}\\b[\\s,:]*(?=\\S)`, "iu");
/** "Taro last time, honeydew this time". */
const LAST_AFTER = new RegExp(`^(\\s*${HI})(?:(?:we|i|you) (?:got|had|ordered|bought|took|sent) )?([^;.!?\\n]{3,80}?) ${THEN}\\b(?!['’])[\\s,;.]+(?:but |and |so )?(?=(?:[^;!?\\n]*\\S )?this ${WHEN}\\b)`, "iu");
/** "This time honeydew, last time taro". */
const LAST_LAST = new RegExp(`(?=.*\\bthis ${WHEN}\\b)(.*?)[\\s,;.]+(?:but |and )?${THEN}\\b(?!['’])[\\s,:]*(?:(?:it )?was |(?:we|i|you) (?:got|had|ordered|bought|took|sent|did) )?([^;.!?\\n]{3,80}?)[\\s.!]*$`, "iu");
const BESIDES = new RegExp(`^(\\s*${HI})(?:besides|aside from|other than|on top of)(?: the)? ([^;.!?\\n]{3,60}?),? (?=(?:we|i)(?:['’]?d| would)? (?:also )?(?:need|want|like|have to get)\\b)`, "iu");
/** "Got taro, wanted honeydew", "switch from taro to honeydew": only the second. */
const MIXED_UP = new RegExp(`^(\\s*${HI})(?:(?:we|i|you|they|u)(?:['’]?(?:re|m)| are| am)? )?(?:just |only )?(?:returning|sending back|got|received|sent|delivered|gave|brought|shipped) (?:me |us )?(?:the )?([^,;.!?\\n]{3,60}?)[\\s,;.]+(?:but |and |when )?(?:(?:we|i) )?(?:had |actually |really )*(?:wanted|ordered|asked for|needed|need|want) (?=\\p{L}|\\d)`, "iu");
const SWITCHED = new RegExp(`^(\\s*${HI})(?:(?:we|i)(?:['’]?(?:re|m|d|ll)| are| am| want to| need to| would like to)? |please |can we |can i )*(?:switch|chang|mov|swapp?)(?:e|ing)? (?:over )?from (?:the )?([^,;.!?\\n]{3,60}?) to (?=\\p{L}|\\d)`, "iu");
/** "Not taro but honeydew". */
const NOT_BUT = new RegExp(`^(\\s*${HI})not (?:the )?([^,;.!?\\n]{3,60}?),? but (?:the )?(?=\\p{L}|\\d)`, "iu");
/** "No milk this week": something to buy, not something that's in it. */
const NOT_BUYING = /[\s,;.]+(?:and |but )?((?:no|skip|hold) (?:the )?((?:\p{L}+ )?\p{L}+) (?:today|this (?:time|week|month|order)))(?=\s*(?:[,;.!\n]|$))/iu;
/** "Don't be late", "fresh, never frozen": for a person to read, and no reason to list nothing. */
const FOR_THEM = /[\s,;.]+(?:please |but )?((?:do ?n['’]?t|do not) be late|(?:(?:must be |only )?fresh,? )?(?:never|not) frozen)(?=\s*(?:[,;.!\n]|$))/iu;
/** "Taro, no longer needed", "honeydew later". */
const NOT_NEEDED = /(^|[,;.!\n]\s*)(?:and |but )?(?:the )?([^,;.!?\n]{3,60}?),? (?:(?:is |are |was |were )?(?:no longer|not) |(?:is|are)n['’]?t )(?:needed|wanted|necessary|required)(?=\s*(?:[,;.!\n]|$))/giu;
/** "Decaf not today, 2 cs espresso", "taro is a no this week". */
const NOT_TODAY = /(^|[,;.!\n]\s*)(?:and |but )?(?:the )?([^,;.!?\n:]{3,60}?),? (?:(?:is |are )?not (?:today|this (?:time|week|month|order))|(?:is |are )a no(?: (?:today|this (?:time|week|month|order)))?)(?=\s*(?:[,;.!\n]|$))/giu;
/** "Sugar packets - 2, creamer - 0, stirrers - 3": none of the ones with a 0. */
const EACH_COUNT = /^\s*(?:[^,;\n\d]{2,60}? ?[-–=:] ?\d{1,3}\s*(?:[,;\n]+\s*|$)){2,}$/u;
/** "Not this week: tea", "86 list: taro, java chip". What's under it isn't an order, so a person reads it. */
const PUT_ASIDE = /(?:^|[;.\n])\s*(?:(?:hi|hello|hey)[\s,.!]+)?(?:not (?:today|tomorrow|this (?:time|week|month|order))|86(?:['’]?d|ed)?(?: (?:list|items?))?|(?:cancel+ed|cancellations?|removed|returns?|returned|banned|out(?=\s*:[^.;\n]*[.!\s]*$))(?: (?:items?|list))?)\s*:\s*\S/iu;
const NOTHING_READ: Partial<Found> = { items: [], related: [], heading: NOT_READ, relatedTitle: undefined, first: undefined, top: undefined, named: undefined, unsure: undefined, shown: undefined, missing: [], notes: [], left: [], none: [], unsized: [], described: [], source: false, understood: false, sure: false };
const ONLY_KIND = new RegExp(`^\\s*${HI}(?:no|not) (?:the )?([^,;.!?\\n]{3,60}?),? (?:just|only) (?:the )?([^;.!?\\n]{3,60}?)[\\s.!]*$`, "iu");
/** "Frappe no gluten free": not the ones labeled that. */
const NOT_LABELED = /[\s,;(]*(?:\b(?:and|but|all|both|everything|that['’]?s|is|are)\s+)*\b(?:no|not|non|without|except)[\s-]+(?:any |labell?ed )*gluten[\s-]*free\b\)?(?!.*\?)/iu;
const FOR_LATER = /([,;.!\n]\s*)(?:and |but |then )?(?:the )?([^,;.!?\n]{3,60}?) (?:later|next (?:time|week|month|order)|another time)(?=[\s.!]*$)/giu;
/** "Vanilla or caramel syrup in 20 oz": the size is for both. */
const EITHER = /^([^,;.!?\n]{3,40}?) or ([^,;.!?\n]{3,40}?) in (?:the |a )?(\d+(?:\.\d+)? ?(?:oz|lbs?|gallons?|gal|kg|ml))[\s?.!]*$/iu;
const UNIT = "(?:lbs?|pounds?|oz|ounces?|gallons?|gal|kg)";
/** "1 and 5 lb coffee", "1 3 and 5 lb bags", "1 lb or 5 lb". */
const SIZES = new RegExp(`(?:^|\\s)((?:\\d+(?:\\.\\d+)?(?: ?${UNIT})?(?: ?, ?(?:and |or )?| (?:and|or) | ?& ?| ))+\\d+(?:\\.\\d+)?) ?(${UNIT})(?![\\p{L}\\p{N}])`, "iu");
function bothSizes(text: string, typed: string): Found | undefined {
  const [all = "", list = "", unit = ""] = SIZES.exec(text) ?? [];
  if (!/and|or|&/i.test(list) || saysNo(text) || cut(text).length > 1 && !/,/.test(list)) return undefined;
  const sizes = [...new Set(list.match(/\d+(?:\.\d+)?/g))];
  const each = sizes.map((size) => ({ size, found: answer(text.replace(all, ` ${size} ${unit}`).trim(), typed) }));
  const had = each.filter(({ found }) => found.items.length > 0);
  if (had.length < 2) return undefined;
  const items = PRODUCTS.filter((p) => had.some(({ found }) => found.items.includes(p)));
  return { ...had[0]!.found, items, related: [], notes: [...new Set(had.flatMap(({ found }) => found.notes ?? []))], missing: each.filter((one) => !had.includes(one)).map(({ size }) => `${size} ${unit}`), heading: undefined, top: undefined, named: undefined, understood: had.length === each.length && had.every(({ found }) => found.understood), sure: false };
}
function either(text: string, typed: string): Found | undefined {
  const [, one = "", other = "", size = ""] = EITHER.exec(text) ?? [];
  if (!size || !things(one) || !things(other)) return undefined;
  const kind = /\b(?:syrups?|sauces?|teas?|coffees?|frappes?)$/i.exec(other)?.[0];
  const each = [`${one}${kind && !tidy(one).some((w) => kindOf(w) !== undefined) ? ` ${kind}` : ""} ${size}`, `${other} ${size}`].map((part) => answer(part, typed));
  if (!each.every((found) => found.items.length + found.related.length > 0)) return undefined;
  const items = [...new Set(each.flatMap((found) => found.items))];
  const all = each.every((found) => found.items.length > 0);
  return { ...each[0]!, items, related: [...new Set(each.flatMap((found) => found.related))].filter((p) => !items.includes(p)), notes: [...new Set(each.flatMap((found) => found.notes ?? []))], missing: [], heading: undefined, top: undefined, named: undefined, understood: all && each.every((found) => found.understood), sure: false };
}
/** What's about another order goes, and "besides", "if no" and "with my" are read for which of the two they want. */
function lately(typed: string): { text: string; gone: string[]; strict?: boolean; none?: string[] } {
  // A name with a comma in it is still one name.
  const text = COMMAS.reduce((left, [name, whole]) => left.replace(name, whole), mannerly(typed));
  const same = { text: typed, gone: [] };
  if (/\blast\b/i.test(text)) {
    if (/\b(?:same|again|repeat|more|another|usual)\b|\b(?:like|as|from|since|than) last\b/i.test(text)) return same;
    for (const [one, was, rest] of [[LAST_FIRST, 2, "$1"], [LAST_AFTER, 2, "$1"], [LAST_LAST, 2, "$1"]] as const) {
      const names = things(one.exec(text)?.[was] ?? "");
      if (!names) continue;
      const left = text.replace(one, rest).replace(new RegExp(`[\\s,]*\\bthis ${WHEN}\\b[\\s,:]*`, "giu"), " ").trim();
      if (isOurs(left)) return { text: left.replace(/^(?:only|just) /i, ""), gone: names };
    }
    return same;
  }
  for (const swap of [MIXED_UP, SWITCHED, NOT_BUT]) {
    const other = swap.exec(text)?.[2] ?? "";
    // "Switching from starbucks to lavazza": the first isn't ours to leave out.
    const names = things(other) ?? (swap === SWITCHED && other && !isOurs(other) ? [] : undefined);
    const left = text.replace(swap, "$1");
    if (names && isOurs(left)) return { text: left, gone: names };
  }
  if (EACH_COUNT.test(text) && /[-–=:] ?0+\s*(?:[,;\n]|$)/.test(text)) {
    const lines = text.split(/[,;\n]+/).map((line) => /^\s*(.*?) ?[-–=:] ?(\d+)\s*$/.exec(line)).filter((line) => line !== null).map(([, name = "", count = ""]) => ({ name, count: Number(count) }));
    const [some, zero] = [lines.filter((line) => line.count > 0), lines.filter((line) => line.count === 0)];
    if (some.some((line) => things(line.name))) return { text: some.map((line) => `${line.count} ${line.name}`).join(", "), gone: zero.flatMap((line) => things(line.name) ?? []), strict: true, none: zero.filter((line) => !things(line.name)).map((line) => `no ${line.name}`) };
  }
  const off: string[] = [];
  const cleared = [NOT_NEEDED, NOT_TODAY, FOR_LATER].reduce((left, one) => left.replace(one, (all, before: string, name: string, at: number) => {
    const names = things(name);
    // "Taro, matcha and java chip aren't needed" is all three. "5 cs taro, matcha not needed" is one.
    if (!names || (before.trim() === "," && one !== FOR_LATER && !/(?:^|[\s,;])\d{1,3}(?![\d%.])/.test(left.slice(0, at)))) return all;
    off.push(...names);
    return before.trim() && ";";
  }), text).replace(/^[\s,;.!]+|[\s,;.!]+$/g, "");
  if (off.length > 0 && isOurs(cleared)) return { text: cleared, gone: off, strict: true };
  // "Besides taro we also need honeydew" wants both. "Besides taro, what do you have" doesn't.
  const also = BESIDES.exec(text);
  if (also && things(also[2]!) && /\b(?:also|too|as well)\b/i.test(text) && !/\b(?:what|which|any|anything|else|no|not|never|don['’]?t|without)\b/i.test(text)) return { text: text.replace(BESIDES, `$1${also[2]!.replaceAll("$", "$$$$")}, `), gone: [] };
  const said: string[] = [];
  const pass = (all: string, what: string, name?: string) => {
    // "Thai tea, no milk this week": there's milk in that one.
    if (name !== undefined && (answer(name, name).items.length > 0 || answer(text.replace(all, ""), text).items.some((p) => tidy(name).some((w) => mentions(p, foodOf(w)))))) return all;
    said.push(what);
    return "";
  };
  const read = text
      .replace(NOT_BUYING, (all, what: string, name: string) => pass(all, what, name))
      .replace(FOR_THEM, (all, what: string) => pass(all, what))
      // "Need sum taro n honeydew 4 da weekend".
      .replace(/^(?=.*\b(?:need|want|get|send) sum\b|.*\b4 (?:da|the)\b).*$/isu, (all) => all.replace(/\bsum\b/gi, "some").replace(/ n (?=\S)/gi, " and ").replace(/\b4 (?=(?:da|the)\b)/gi, "for ").replace(/\bda\b/gi, "the"))
      // "Why is there no taro" asks for it.
      .replace(/^(?:why (?:is|are) there|how come(?: (?:there(?:['’]?s| is| are)|you have|you got))?) no (?:more )?([^;.!?\n]{3,60}?)[\s?.!]*$/iu, (all, name: string) => (things(name) ? `do you have ${name}?` : all))
      // "Honeydew if no taro", "taro if you have it, if not honeydew": the second choice is one they'd take.
      .replace(/^([^;.!?\n]{3,60}?),? if (?:there['’]?s |there is |you have |you['’]?re out of |u have )?(?:no |out of )?(?:more )?([^;.!?\n]{3,60}?)(?: left| in stock)?[\s.!]*$/iu, (all, one: string, other: string) => (/ if (?:there['’]?s |there is |you have |u have )?no | if you['’]?re out of /i.test(all) && things(one) && things(other) ? `${other}, ${one}` : all))
      .replace(/^([^;.!?\n]{3,60}?),? if (?:you|u|y['’]?all) (?:have|got|carry) (?:it|them|any|some)[\s,;.]+(?:and |or )?(?:if not|otherwise|or else)[\s,:]+(?:then )?([^;.!?\n]{3,60}?)[\s.!]*$/iu, (all, one: string, other: string) => (things(one) && things(other) ? `${one}, ${other}` : all))
      // "Do not include blueberry syrup with my taro".
      .replace(/\b(?:do ?n['’]?t|do not) (?:include|send|put|add|bring) (?:the |any )?([^,;.!?\n]{3,60}?) with (?:my|our|this) (?!order\b)([^;.!?\n]{3,60})/giu, (all, no: string, yes: string) => (things(no) && things(yes) ? `no ${no}; ${yes}` : all))
      // "Torani but just the vanilla".
      .replace(/^([^,;.!?\n]{3,30}?),? but (?:just|only) (?:the )?(?=\p{L})/iu, (all, name: string) => (BRANDS.some((brand) => fold(brand) === fold(name)) ? `${name} ` : all))
      // "Yes to honeydew, no to taro".
      .replace(/^(?=.*\byes to\b)(?=.*\bno to\b).*$/isu, (all) => all.replace(/\byes to (?:the )?/gi, "").replace(/\bno to (?:the )?/gi, "no "))
      // "We don't have any taro left for the weekend" asks for it.
      .replace(/(^|[,;.!\n]\s*)(?:(?:we|i) )?(?:do ?n['’]?t|do not) have (?:any |enough |much )([^,;.!?\n]{3,60}?) left(?: (?:for|in|at|on) [^,;.!?\n]{2,30})?(?=\s*(?:[,;.!\n]|$))/giu, (all, before: string, name: string) => (things(name) ? `${before}${name}` : all))
      // "Taro, no honeydew, plus java chip and thai tea": the no is about the honeydew.
      .replace(/(\b(?:no|not|without) [^,;.!?\n]{3,60}?),? plus (?=\p{L}|\d)/giu, "$1; ")
      // "Anything but caramel sauce" is the sauces.
      .replace(/^((?:(?:do )?you (?:have|got|carry) )?)any(?:thing)? but (?:the )?([\p{L} ]{3,30}?) (syrups?|sauces?|coffees?|teas?|frappes?|smoothies?)[\s?.!]*$/iu, (all, lead: string, flavor: string, kind: string) => (things(flavor) ? `${lead}${kind}, no ${flavor}` : all))
      // "20z" is 20 oz.
      .replace(/(\d)z\b/gi, "$1 oz");
  return read === text ? same : { text: read, gone: [], none: said };
}

/** Does the order name anything whose page prints water? */
const hasWater = (text: string, typed: string) => { const { items, related } = answer(text, typed); return [...items, ...related].some((p) => mentions(p, "water")); };
const NO_CAFFEINE = /[\s,;(]*\b(?:(?:with )?(?:no|without|zero)(?: any)? caffeine|caffeine[\s-]*free)\b\)?/i;
const PRINTED_SIZES = new Set(PRODUCTS.flatMap((p) => [...p.pack.matchAll(/(\d+\.\d+)[^\p{L}\d]*(gal|lb)/gu)].flatMap(([, size = "", unit = ""]) => [size, `${size}${unit}`])));
const HOW_PACKED = "Ask us how this comes packed.";
/** "Powder, no jars": the ones that come in jars go, and the ones that don't say are apart, with the question to ask. */
function unpacked({ rest, packs, said, line }: Refused, typed: string): Found | undefined {
  const found = looked(rest, typed);
  if (found.unsure) return { ...found, shown: undefined };
  const all = [...found.items, ...found.related];
  if (all.length === 0) return undefined;
  const isIn = (p: Product) => comesIn(p, packs);
  const gone = all.filter(isIn);
  const stay = (list: Product[]) => list.filter((p) => isIn(p) === false);
  const unsaid = (list: Product[]) => list.filter((p) => isIn(p) === undefined);
  const items = stay(found.items);
  const apart = unsaid(found.items);
  const kept = { ...found, items, top: found.top && items.includes(found.top) ? found.top : undefined, unsized: undefined, described: found.described?.filter(([p]) => !isIn(p)), left: [...(found.left ?? []), ...(gone.length > 0 ? [said] : [])] };
  const notes = [...(found.notes ?? [])];
  if (items.length > 0) {
    const how = new Set(items.map((p) => packed(p, items.length === 1)));
    const [one] = how;
    if (gone.length > 0 && how.size === 1 && one && apart.length === 0) notes.push(`${items.length === 1 ? "This comes" : "These come"} in ${one}.`);
    if (gone.length + apart.length === 0) notes.unshift(passLine([line]));
    return { ...kept, notes, ...(apart.length > 0 ? { related: [...apart, ...unsaid(found.related)], relatedTitle: HOW_PACKED, understood: false, sure: true } : { related: stay(found.related) }) };
  }
  if (apart.length > 0) return { ...kept, notes, related: apart, relatedTitle: "No pack printed", heading: HOW_PACKED, understood: false, sure: false };
  const related = stay(found.related);
  const theirs = found.items.length > 0 ? found.items : gone;
  const how = theirs.length === 1 ? packed(theirs[0]!, true) : said;
  const heading = theirs.length < 4 ? `Our ${theirs.map((p) => p.name).join(", ").replace(/, (?=[^,]*$)/, " and ")} ${theirs.length === 1 ? "comes" : "come"} in ${how ?? said}. Ask us about another pack.` : `Everything that matches comes in ${said}. Ask us about another pack.`;
  return { ...kept, notes, related, relatedTitle: undefined, heading: found.items.length + gone.length > 0 ? heading : found.heading, understood: false, sure: false };
}

const DOSE = "\\d{1,3} ?(?:(?:x|cs|cases?|bags?|boxe?s?|bottles?|jugs?|jars?|cartons?|packs?) (?:of )?)?";
const ATTACHED = new RegExp(`^((?:[^\\d,;.\\n]{0,40}\\s)?${DOSE}(?=\\p{L})([^,;.()\\n]{3,60}?)) \\(?((?:no|not|without|minus) (?:the |any )?([^,;.()\\d\\n]{3,40}?))\\)?(?:\\s*(?:,|;|&|\\band\\b|\\bplus\\b))* (?=${DOSE}\\p{L}{3})(?!\\d{1,3} ?${UNIT}\\b)(.+)$`, "isu");
/** "4 hazelnut syrup no Puremade and 2 caramel sauce": the no is about the hazelnut. An allergy is about all of it. */
function attached(text: string, typed: string): Found | undefined {
  const [, , item = "", no = "", what = "", more = ""] = ATTACHED.exec(text) ?? [];
  if (!item || ALLERGIC.test(text) || !(BRANDS.some((brand) => fold(brand) === fold(what)) || fold(what) === "puremade" || (things(what) && !FOODS.has(single(fold(what)))))) return undefined;
  const one = lastCheck(`${item} ${no}`, sought(`${item} ${no}`, typed));
  // "2 taro (no raspberry), 3 syrup": there's no raspberry taro, so it's about the syrup too.
  const only = sought(item, typed).items.length > one.items.length;
  const others = only ? more : `${more.replace(/[\s.!,;]+$/, "")}, ${no}`;
  const rest = lastCheck(others, sought(others, typed));
  if (one.unsure || rest.unsure || one.items.length === 0 || rest.items.length === 0) return undefined;
  const items = PRODUCTS.filter((p) => one.items.includes(p) || rest.items.includes(p));
  // Said as theirs alone: something of that name may well be in the rest of the order.
  return { ...one, items, related: [], top: undefined, named: undefined, heading: undefined, relatedTitle: undefined, left: rest.left, none: rest.none, missing: [...(one.missing ?? []), ...(rest.missing ?? [])], notes: [...(only ? [`We read “${no}” as only about the ${item.trim()}.`] : []), ...(one.notes ?? []), ...(rest.notes ?? [])], understood: one.understood && rest.understood, sure: true, careful: one.careful || rest.careful, checked: true };
}
const ITS_OWN = /^([^;.\n]{3,80}?)[\s,(]+(?:but )?((?:not|no|without|minus) (?:the |any )?([^,;.()\n]{3,30}?))\)?(\s*[,;.]\s*(?:(?:and|plus|also|then|&) )?|\s+(?:and|plus|&) )(?!(?:not|no|or|nor|and|without|just|only)\b)(?=\S)([\s\S]{3,})$/iu;
const A_NO = /\b(?:not|no|without|minus)\b/i;
/** "Taro, not matcha, and coffee, not decaf": each no is about the item before it. One that takes nothing from its own item is about the rest too. */
function apiece(text: string, typed: string): Found | undefined {
  const [, item = "", no = "", what = "", join = "", more = ""] = ITS_OWN.exec(text) ?? [];
  if (!item || ALLERGIC.test(text) || A_NO.test(item) || !things(item) || FOODS.has(single(fold(what)))) return undefined;
  const [next = ""] = more.split(/[,;.\n]|\b(?:not|no|without|minus|and|plus)\b/i);
  if (!things(next)) return undefined;
  const own = sought(item, typed);
  const there = sought(next.trim(), typed).items;
  // "Frappe, no taro, and matcha": that may be two they don't want. "Taro, not matcha, and coffee" isn't.
  const each = A_NO.test(more) && new RegExp(`^${next.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s,(]*(?:but )?${A_NO.source}`, "i").test(more);
  if (there.length === 0 || (!each && (!/[,;.]/.test(join) || !/\b(?:and|plus|also|then)\b|&/i.test(join) || (there.some((p) => own.items.includes(p)) && !own.items.every((p) => there.includes(p)))))) return undefined;
  const one = lastCheck(`${item}, ${no}`, sought(`${item}, ${no}`, typed));
  const only = own.items.length > one.items.length;
  const others = only ? more : `${more.replace(/[\s.!,;]+$/, "")}, ${no}`;
  const said = sought(others, typed);
  const rest = said.checked ? said : lastCheck(others, said);
  if (one.unsure || rest.unsure || one.items.length === 0 || rest.items.length === 0) return undefined;
  const all = <T,>(...lists: (T[] | undefined)[]) => [...new Set(lists.flatMap((list) => list ?? []))];
  const items = PRODUCTS.filter((p) => one.items.includes(p) || rest.items.includes(p));
  return { ...one, items, related: [], top: undefined, named: undefined, heading: undefined, relatedTitle: undefined, left: all(one.left, rest.left), none: [], missing: all(one.missing, rest.missing), notes: all(one.notes, rest.notes), respelled: all(one.respelled, rest.respelled), described: [...(one.described ?? []), ...(rest.described ?? [])].filter(([p]) => !items.includes(p)), understood: one.understood && rest.understood, sure: true, careful: one.careful || rest.careful, unroasted: one.unroasted || rest.unroasted, checked: true };
}
const NO_BUTTER = /\b(?:no|not|without|minus|except(?: for)?|hold the|skip the) (?:any |the )?(?:powdered )?peanut ?butters?\b(?! ?(?:cups?|cookies?|crackers?))/gi;
/** "Frappe powder, no peanut butter": not that powder. It's no allergy, and the rest say nothing either way about peanuts. */
function butter(text: string, typed: string): Found | undefined {
  if (!NO_BUTTER.test(text)) return undefined;
  NO_BUTTER.lastIndex = 0;
  if (ALLERGIC.test(text) || /\bfree\b|\bnuts?\b|\bpeanuts?\b(?! ?butter)|safe\b|contain/i.test(text)) return undefined;
  const found = sought(text.replace(NO_BUTTER, "no PB2"), typed);
  if (found.unsure || found.items.length + found.related.length === 0) return undefined;
  const say = (line: string) => line.replace(/\bPB2\b/gi, "peanut butter");
  return { ...found, left: found.left?.map(say), none: found.none?.map(say), notes: [...(found.notes ?? []).map(say), "If it has to be free of peanuts, ask us to check."] };
}

const NO_ROBUSTA = /[\s,;(]*\b(?:(?:that|which) )?(?:(?:is|are)(?:n['’]?t| not)|with(?: no|out)|no|not|minus|except(?: for)?|zero) (?:any |the )?robustas?(?: (?:beans?|coffees?|blends?))?\b\)?|\brobusta[\s-]free\b/gi;
/** Two Lavazza pages say there's robusta in them. The rest don't say either way. */
function robusta(text: string, typed: string): Found | undefined {
  const rest = text.replace(NO_ROBUSTA, " ").trim();
  if (rest === text.trim()) return undefined;
  const found = sought(rest || "coffee", typed);
  if (found.unsure || found.items.length + found.related.length === 0) return undefined;
  const has = (p: Product) => /robusta/.test(ALSO[p.id] ?? "");
  const [items, related] = [found.items, found.related].map((list) => list.filter((p) => !has(p))) as [Product[], Product[]];
  const gone = [...found.items, ...found.related].filter(has);
  if (items.length + related.length === 0) return { ...found, items, related, top: undefined, heading: `Our ${gone.map((p) => p.name).join(" and ")} ${gone.length === 1 ? "has" : "have"} robusta in ${gone.length === 1 ? "it" : "them"}. Ask us for one without.`, understood: false, sure: false };
  const silent = [...items, ...related].some((p) => p.layer === "coffee" && !/allarabica/.test(ALSO[p.id] ?? ""));
  return { ...found, items, related, top: found.top && !has(found.top) ? found.top : undefined, left: [...(found.left ?? []), ...(gone.length > 0 ? ["robusta"] : [])], notes: [...(found.notes ?? []), ...(silent ? ["Some of these pages don’t say if there’s robusta. Ask us to check."] : [])] };
}

/** What the page shows for a search. Nothing gets past the last check, however the rest of this read them. */
export function find(asked: string, typing = false): Found {
  const two = eitherWay(asked);
  if (!two) return reading(asked, asked.trim(), typing);
  // Until they choose, nothing from the list that can be read two ways is on the page.
  const [found, theirs] = [reading(two.base, asked.trim(), typing), reading(two.said, two.said, typing)];
  const stays = (p: Product) => !theirs.items.includes(p) && !theirs.related.includes(p);
  const items = found.items.filter(stays);
  return { ...found, items, related: found.related.filter(stays), understood: false, sure: items.length > 0 && !found.unsure, twoWays: { said: two.said, want: two.want, not: two.not } };
}
/** "Vanilla syrup, no caramel, hazelnut and almond": the last two may be wanted or turned down. An amount, "also" or "plus" says they're wanted, and "or" that they aren't. */
const EITHER_WAY = /^([^.;:!?\n]*[^\s,.;:!?\n][,\s]+(?:no|not|without|minus|skip(?: the)?|hold the)\s+(?:any |the )?(?!(?:more|need|longer|other)\b)([^,.;:!?\n]{3,40}?))(\s*,\s*)((?:[\p{L}'’ -]{3,40}?\s*,\s*)*[\p{L}'’ -]{3,40}?\s*(?:,\s*)?(?:\band\b|&)\s*[\p{L}'’ -]{3,40}?)((?:[\s,]+(?:please|pls|plz|thanks|thank you|thx))*[\s.!?]*)$/iu;
function eitherWay(asked: string): { base: string; said: string; want: string; not: string } | undefined {
  const [, start = "", refused = "", , list = "", end = ""] = EITHER_WAY.exec(asked) ?? [];
  if (!list || /\b(?:and|or)\b|&/i.test(refused) || /\b(?:also|plus|add|need|want|send|get|give|no|not|without|or|but|only|just|instead|then|with|for|to|i|we|you|u|can|do|is|are|have|please|two|three|four|five|six|some|a|an|one|more|extra)\b/i.test(list)) return undefined;
  const parts = list.split(/\s*(?:,\s*and\b|,|\band\b|&)\s*/i).map((part) => part.trim()).filter(Boolean);
  // "No caramel, please and thank you"
  if (parts.length < 2 || !parts.every((part) => ofAnything(part)) || !isOurs(refused) || !isOurs(start.slice(0, start.length - refused.length))) return undefined;
  const said = list.trim().replace(/\s+/g, " ");
  return { base: `${start}${end}`, said, want: `${start}, also ${said}${end}`, not: `${start}, ${parts.map((part) => `no ${part}`).join(", ")}${end}` };
}
/** Boxes whose pages say how many are in them. */
const inBoxes = (p: Product) => /^Box of \d/.test(p.pack);
/** Is "50 pouches" a size, or how many they want? It's a size beside a tea that comes boxed by the count, or with nothing else named. */
function boxed(before: string, after: string, said: string): boolean {
  const clauses = (text: string) => text.split(/[,;.!?\n]|\b(?:and|plus|no|not)\b/i).map((part) => part.replace(/\b(?:tea ?)?bags?\b/gi, " ").trim());
  const [left, right] = [clauses(before), clauses(after)];
  const own = `${left.pop() ?? ""} ${right.shift() ?? ""}`;
  const about = isOurs(own) ? own : ([...left.reverse(), ...right].find((part) => isOurs(part)) ?? "");
  // Alone, "50 pouches" and "50 tea bags" are read as they are. A tea bag isn't an iced tea pouch unless they say iced.
  if (about === "") return !/pouch|tea ?bag/i.test(said);
  if (/tea ?bag/i.test(said) && !/\bice/i.test(about)) return false;
  return search(about).items.some(inBoxes);
}
/** Their words, without whose they are, where they go and why. What they typed is still what's sent. */
const inTheirWords = (text: string) => {
  const why = withoutWhy(withoutNa(withoutTheirs(text, isOurs)), isOurs);
  return oneSize(countsOf(amountsApart(goesTo(oneNotTheOther(withoutSmall(saidPlainly(why)), isOurs), isOurs)), boxed));
};
const NOT_LB = "[\\s,(]+(?:and |but )?(?:not|no|never)(?: the| in| in the)? (\\d(?:\\.\\d)?) ?-?(?:lbs?|pounds?)(?: (?:bags?|ones?|size))?\\)?(?![\\p{L}])";
const LB = "\\b(\\d(?:\\.\\d)?) ?-?(?:lbs?|pounds?)(?: (?:bags?|ones?|size))?";
/** "Black label 5 lb not 1 lb": it comes in both, so the 5 lb is all there is to look for. "No 1 lb" on its own leaves the 5 lb too. */
function oneSize(text: string): string {
  const refused = new RegExp(NOT_LB, "iu").exec(text);
  if (!refused) return text;
  const [before, after] = [text.slice(0, refused.index), text.slice(refused.index + refused[0].length)];
  const near = before.split(/[;.!?\n]/).at(-1) ?? "";
  const want = [...near.matchAll(new RegExp(LB, "giu"))].at(-1)?.[1] ?? new RegExp(`^[\\s,]*(?:(?:but|just|only|the|want|need) )*${LB}`, "iu").exec(after)?.[1];
  if (want === refused[1]) return text;
  const has = (p: Product, size: string) => new RegExp(`(?:^|[^\\d.])${size.replace(".", "\\.")}[\\s\\u00a0]lb`).test(p.pack);
  const rest = want ? `${before}${after}` : `${before} ${refused[1] === "1" ? "5" : "1"} lb${after}`;
  const found = search(rest);
  return found.items.length > 0 && [...found.items, ...found.related].every((p) => (want ? has(p, want) : has(p, "1") && has(p, "5"))) ? rest : text;
}
const deliveryTo = (text: string, typed: string): Lead[] => {
  const { all } = read(visible(text));
  return all.some((w) => VILLAGES.has(w)) ? deliveryLeads(visible(text), typed, all).filter((lead) => lead.to) : [];
};
const reading = (asked: string, typed: string, typing: boolean): Found => {
  const plain = withoutSans(asked);
  const first = spelled(plain, (word) => EVERYDAY.has(word));
  const second = respelt(first.text);
  const [text, read] = [second.text, [...first.read, ...second.read]];
  const all = ownTraits(casesOf(inTheirWords(text)));
  // "Forget the whipped cream chargers, need cocoa": a thing for the counter isn't in any drink here, so the rest is the order.
  const [, gear = "", after = ""] = /^\s*no ([^,;.!?\n]{3,40})[,;]\s*([^\n]+)$/i.exec(all) ?? [];
  const words = /\b(?:chargers?|canisters?|whippers?|dispensers?)\s*$/i.test(gear) && isOurs(after) ? after : all;
  const best = bestSellers(words);
  // "Earl grey, nothing else" is looked up as earl grey, and then nothing goes beside it.
  const bare = words.replace(NOTHING_ELSE, " ").trim();
  let found = best ? sellers(best, typed) : comesGround(words, typed, typing) ?? strictly(words, inParts(words, listed(bare !== words && isOurs(bare) ? bare : words, typed, typing), typed, typing));
  // A reason nobody could have on a list: the items and the no read plainly without it, so they're listed and asking stays on top.
  let explained = withoutWhy(plain, isOurs) !== plain;
  if (!best && (found.unsure || found.items.length === 0)) {
    const short = withoutOwnWhy(words, isOurs);
    const clear = short === words ? undefined : strictly(short, listed(short, typed, typing));
    if (clear && !clear.unsure && clear.items.length > 0 && !clear.missing?.length) [found, explained] = [clear, true];
  }
  // "No need peach, lychee lang": nothing is here to have left it out of, and it's still said.
  const put = /^\s*no ([^,;.!?\n]{3,40})[,;]/i.exec(all)?.[1];
  if (words !== all && !found.unsure) found.notes = [`We left out ${gear.trim()}.`, ...(found.notes ?? [])];
  else if (put && !found.unsure && found.items.length + found.related.length === 0 && /^We don’t see /.test(found.heading ?? "")) found.notes = [`We left out ${put.trim()}.`, ...(found.notes ?? [])];
  // They've said more than the list can answer, so asking stays on top of what they named.
  if (!found.unsure && found.items.length > 0 && !found.leads.some((lead) => lead.ask) && explained) found.leads = [own(typed), ...found.leads];
  // Where it goes is taken off to read the order, and still gets its answer about delivery.
  if (!found.unsure && found.items.length > 0 && !found.leads.some((lead) => lead.to) && goesTo(plain, isOurs) !== plain) found.leads = [...deliveryTo(plain, typed), ...found.leads];
  // "Ask us about 2 taro" is no use when Taro is on the list, or under a line that says none of it was read.
  const onPage = [...found.items, ...(found.shown?.items ?? [])];
  if (found.missing?.length) found.missing = found.missing.filter((part) => {
    const theirs = isOurs(part) ? search(part).items : [];
    return theirs.length === 0 || (found.heading !== NOT_READ && !theirs.some((p) => onPage.includes(p)));
  });
  if (read.length > 0) {
    const say = (one: Found): Found => (one.items.length + one.related.length > 0 || !one.unsure ? { ...one, respelled: [...read, ...(one.respelled ?? [])] } : one);
    return { ...say(found), shown: found.shown && say(found.shown) };
  }
  return found;
};
/** Sold only as beans: "espresso beans" on a Lavazza page are whole ones too. */
const onlyBeans = (p: Product) => p.layer === "coffee" && /beans?\b/i.test(p.pack) && !/ground/i.test(p.pack);
const NO_BEANS = /[\s,;(]*\b(?:(?:and|but|that(?:['’]?s| is| are)?|which(?: is| are)?) )*(?:no|not|non|without|minus|except(?: for)?|skip(?: the)?|hold the|(?:do ?n['’]?t|do not) (?:want|need|send))[\s-]+(?:any |the |in |as )?(?:whole[\s-]*beans?|espresso[\s-]*beans?|beans)\b(?: (?:ones?|kind|coffees?))?\)?/iu;
const GROUND = /[\s,;(]*\b(?:(?:only|just|strictly) )?(?:pre[\s-]?)?ground\b(?! (?:floor|level|beef|rules))(?: (?:only|kind|ones?))?\)?/iu;
/** "Lavazza, no whole bean" and "Lavazza, ground only" ask for the same thing. */
function comesGround(words: string, typed: string, typing: boolean): Found | undefined {
  const no = NO_BEANS.test(words);
  if (!no && (!GROUND.test(words) || /\b(?:no|not|never|without|or)\b|n['’]t\b|whole[\s-]*bean/iu.test(words))) return undefined;
  const rest = words.replace(NO_BEANS, " ").replace(GROUND, " ").replace(/^[\s,;]+|[\s,;]+$/g, "");
  if (!isOurs(rest) || cut(visible(rest)).length > 1) return undefined;
  const found = strictly(words, listed(rest, typed, typing));
  if (found.unsure || found.items.length === 0 || found.items.some((p) => p.layer !== "coffee") || (!no && !found.items.some(onlyBeans))) return undefined;
  const items = found.items.filter((p) => !onlyBeans(p));
  if (items.length > 0) return { ...found, items, related: [], top: undefined, notes: items.length < found.items.length ? [...(found.notes ?? []), "We left out the coffees that only come as beans."] : found.notes };
  const brand = found.items[0]!.brand;
  const heading = found.items.length === 1 ? `Our ${found.items[0]!.name} comes as beans. Ask us.` : found.items.every((p) => p.brand === brand) ? `All the ${brand} coffee we list comes as beans. Ask us.` : "These all come as beans. Ask us.";
  return { items: [], related: [], leads: [own(typed)], understood: false, heading };
}
const KIND_OF = "(?: (?:kinds?|ones?|items?|products?|things?|flavou?rs?|brands?|sizes?|syrups?|sauces?|coffees?|teas?|powders?|frappes?|purees?|stuff))?";
const NOTHING_ELSE = new RegExp(`[\\s,;.(–—-]*\\b(?:and |but |n )?(?:(?:(?:do ?n['’]?t|do not) (?:send|include|add|want|need|give(?: us| me)?|show(?: us| me)?) any ?(?:thing)?|nothing|no(?:thing)?|not any(?:thing)?) (?:else|other)${KIND_OF}(?: (?:than|but)(?= )|(?! (?!(?:please|pls|thanks?|thx|for|today|this|now|and|just|only)\\b)\\p{L}))|no others|(?:and )?that['’]?s (?:it|all)|none of the others?)\\b\\)?`, "iu");
/** Said of the asking, not of the item: "just checking if you have", "we just opened", "only if it's in stock". */
const SOFT_JUST = /\b(?:just|only) (?:check|wonder|ask|curious|look|browsing|open|start|ran|run|got|found|saw|heard|moved|if\b|when\b|have\b|had\b|in case|\$|\d+ (?:left|more)|a (?:quick|question|heads))\p{L}*/giu;
const limits = (text: string) => ONLY.test(text.replace(SOFT_JUST, " ")) || NOTHING_ELSE.test(text);
/** A misspelled flavor or maker, put right by the reading it gets on its own: "vannila syrup" is read as "vannila" is. */
function respelt(text: string): { text: string; read: [string, string][] } {
  const said: [string, string][] = [];
  const out = text.slice(0, 5000).replace(/\p{L}{4,24}/gu, (word, at: number, whole: string) => {
    const low = word.toLowerCase();
    if (!/^[a-z]+$/.test(low) || known(low) || RIVALS.has(low) || isRealWord(word, whole.slice(0, at)) || tidy(low).length !== 1 || tidy(low)[0] !== low || /['’]\p{L}/u.test(whole.slice(at + word.length, at + word.length + 2))) return word;
    const near = read(low).all[0]!;
    const partner = PARTNERS.map((name) => tidy(name)[0]!).find((name) => name.length > 4 && name[0] === low[0] && slips(low, name) === 1);
    const as = near === low && partner ? partner : near;
    const maker = MACHINE_BRANDS.find((name) => tidy(name).includes(as));
    const label = respellings(low, PRODUCTS)[0]?.[1] ?? ((as === partner || (maker && MAKER_WORDS.includes(as))) && as !== low ? as[0]!.toUpperCase() + as.slice(1) : undefined);
    if (!label || !/^\p{L}+$/u.test(as)) return word;
    said.push([word, label]);
    return as;
  });
  return { text: out + text.slice(5000), read: said };
}
/** Turning something down, putting it off or taking it back. With no item beside it, nobody can say what it's about. */
const TAKES_BACK = /\b(?:no|not|none|nobody|never|nothing|without|except|dont|cant|wont|doesnt|\p{L}+n['’]t|cancel|forget|nvm|scratch|skip|stop|hold|wait|actually|instead|remove|return\p{L}*|refund|wrong|mistake|hate|sick of|done with|too (?:much|many)|plenty|enough|already|pause|leave|drop|minus|but|walang|wala|wag|huwag|hindi|ayaw)\b/iu;
/** About before, or about how it was. */
const ABOUT_BEFORE = /\b(?:(?:we|i|they)(?:['’]ve)? (?:have|love|like|use|carry|sell)|in stock|last|was|were|did|didnt|had|got|sent|came|arrived|received|ordered|sold|used|still|old|said|says|bad|stale|expired|if|might|maybe later|next)\b/iu;
/** A long message, a sentence at a time. What a sentence plainly asks for is listed, unless any other sentence names it too. */
function inParts(words: string, whole: Found, typed: string, typing: boolean): Found {
  if (typing || words.length > 3000 || (!whole.unsure && whole.items.length > 0) || (whole.partners ?? []).length > 0) return whole;
  const parts = words.replace(/\b(dr|approx|lbs?|oz|pcs|mr|mrs|ms|st)\.(?=\s)/giu, "$1").split(/[.!?;]+(?=\s|$)|\n+/).map((part) => part.trim()).filter((part) => /\p{L}{2}/u.test(part));
  if (parts.length < 2 || parts.length > 40) return whole;
  const wanted = new Set<Product>();
  const others: string[] = [];
  let asked = false;
  for (const part of parts) {
    const names = isOurs(part);
    // "Super crema? Yuck.", "taro. it has to go": a few words more can take it all back.
    if (!names && !(asked ? /^(?:(?:ok(?:ay)?|many|much|thanks?|thank you|thx|tnx|tysm|salamat|si yu'?os ma'?[aå]se'?|please|pls|po|bye|cheers|regards|so much|a lot|again)\b[\s,]*)+$/iu.test(part) : talk(part)) && !(asksOnly(part) && tidy(part).some((w) => [DELIVERY, PRICE, HOURS, CONTACT, PLACES, VILLAGES].some((set) => set.has(w)))) && (part.split(/\s+/).length < 6 || /\b(?:it|that|them|those|these|this|one|ones|all|everything)\b/iu.test(part.replace(/^(?:hi |hey |hello )?(?:this is|it['’]?s) (?=\p{L}+ (?:from|at|with)\b)|\bif (?:you|u|ya) (?:have|got|carry) (?:it|them|that|any)\b/giu, "")))) return whole;
    asked ||= names;
    if (names && /^\W*not\b/i.test(part)) return whole;
    if (TAKES_BACK.test(part)) {
      if (!names) return whole;
      others.push(part);
    } else if (names) {
      const found = ABOUT_BEFORE.test(part) ? undefined : listed(part.replace(/^(?:(?:hi|hey|hello|good (?:morning|afternoon|evening|day)|morning|hafa adai)\b[\s,!]*)+(?:(?:po|guys|there|everyone|team|mam|maam|sir)\b[\s,!]*)*/iu, ""), part);
      if (found && !found.unsure && found.items.length > 0 && (found.understood || found.sure) && !found.missing?.length) for (const p of found.items) wanted.add(p);
      else others.push(part);
    }
  }
  const named = others.map((part) => read(part).all.filter((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || kindOf(w) !== undefined || SHORT.has(w)));
  const elsewhere = (p: Product) => named.some((heard) => {
    const flavors = heard.filter((w) => kindOf(w) === undefined);
    return flavors.length > 0 ? flavors.some((w) => hit(tokens(p).own, w, true)) : heard.some((w) => KINDS[kindOf(w)!]!(p, true) > 0);
  });
  // "No hazelnut" is about Super Crema too: its page prints it. It's said why, with a way to ask.
  const refusals = ruledOut(visible(words));
  const items = PRODUCTS.filter((p) => wanted.has(p) && !elsewhere(p) && !refuses(words, p) && !refusals.out(p, ""));
  if (items.length === 0) return whole;
  const found: Found = { items, related: [], leads: [own(typed), ...whole.leads.filter((lead) => lead.to)], understood: false, sure: true, notes: ["These are the parts we could read. Ask us about the rest."], respelled: whole.respelled };
  describedToo(refusals, { is: (p) => wanted.has(p) }, found);
  return found;
}
/** "Only" is about every row. Nothing goes beside what they named, and a row that's only close has to be what they named too. */
function strictly(words: string, found: Found): Found {
  if (!limits(words) || found.unsure || found.items.length + found.related.length === 0) return found;
  const parts = (within(listing(ruledOut(visible(words)).text.replace(MARKS, "")), words)) ? [] : cut(visible(words.replace(NOTHING_ELSE, " ").replace(new RegExp(ONLY.source, "gi"), ", ").replace(/^[\s,]+|[\s,]+$/g, "")));
  const sure = found.items.length > 0 && (found.understood || found.sure === true);
  if (parts.length === 0) return found.items.length > 0 ? { ...found, related: [] } : found;
  const fits = (part: string) => (p: Product) => {
    const { all, forms } = read(howMany(part));
    // "Strictly Monin": nothing here is.
    if (parts.length < 2 && ANOTHERS.test(fold(words))) return false;
    const said = all.filter((w) => !FILLER.has(w) && !BREAKS.has(w) && !POLITE.has(w) && !SOFT.has(w) && (listable(w) || FLAVORS.has(w) || kindOf(w) !== undefined || w in DIET));
    const { own, near, pack } = tokens(p);
    return said.length > 0 && said.every((w) => (kindOf(w) !== undefined ? KINDS[kindOf(w)!]!(p, true) > (sure ? 1 : 0) : [w, ...forms(w)].some((one) => hit(own, one, true) || hit(near, one, true) || hit(pack, one, true))));
  };
  // "4 watermelon, 4 passion fruit, that's it": the passion fruit is only close, and it's still one of the two.
  if (sure) {
    const unmet = parts.filter((part) => !found.items.some(fits(part)));
    const related = parts.length > 1 ? found.related.filter((p) => unmet.some((part) => fits(part)(p))) : [];
    return { ...found, related, relatedTitle: related.length > 0 ? found.relatedTitle : undefined };
  }
  const isIt = (p: Product) => parts.some((part) => fits(part)(p));
  const [items, related] = [found.items.filter(isIt), found.items.length > 0 ? [] : found.related.filter(isIt)];
  if (items.length + related.length > 0) return { ...found, items, related, relatedTitle: undefined };
  return { ...found, items, related, relatedTitle: undefined, top: undefined, heading: found.heading ?? "Nothing here is just that. Ask us.", understood: false, sure: false, notes: undefined, none: undefined };
}

/** Words that only ever say which one: a brand, a line, a roast, how it's packed. */
const WHICH = words("decaf organic sugarfree zerosugar regular reg original puremade wholebean teabag teabags roast roasted dark medium light ground bagged bottled only just please pls the in from");
const FORMS = words("syrup sauce powder frappe smoothie puree concentrate protein creme");
/** "Coffee, regular only" and "syrup, vanilla" are one item with a mark in it. "Taro, vanilla" is two. */
function ownTraits(text: string): string {
  // "Regular only: coffee" is regular coffee. The Original syrups are the "regular" of a syrup.
  const turned = text.replace(/^\s*(reg(?:ular)?) only[\s,:;-]+((?:\p{L}+ )?(?:coffees?|espressos?|teas?))(?=[\s.!]*$|,? (?:please|pls)\b)/iu, "$2 $1 only").replace(/^(\s*(?:\p{L}+ )?(?:coffees?|espressos?|teas?))[\s,.:;(–—-]+(reg(?:ular)?) only\)?/iu, "$1 $2 only");
  if (turned !== text) return turned;
  if (!/[,;\n]|\s[-–—]\s|\/\s*\p{L}{3}/u.test(text) || text.length > 2000) return text;
  const join = (all: string): string => {
    const pieces = all.split(/\s*[,;\n]+\s*|\s+[-–—]\s+|\s*\/\s*(?=\p{L}{3})/u).map((piece) => piece.trim()).filter(Boolean);
    if (pieces.length < 2 || pieces.length > 4 || /\b(?:no|not|without|except|minus|or|and|plus|but|instead|\p{L}+n['’]t|dont)\b|&/iu.test(all)) return all;
    const heard = pieces.map((piece) => ((all) => all.filter((w) => !WHICH.has(w) && !(w === "tea" && all.includes("teabag"))))(read(piece).all));
    const brandless = pieces.map((piece) => BRANDS.reduce((left, brand) => left.replace(new RegExp(`(^|\\s)${fold(brand).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s|$)`), " "), fold(piece)).trim());
    const isBrand = (i: number) => !/[a-z]/.test(brandless[i]!) || tidy(brandless[i]!).every((w) => SHORT.has(w));
    const isTrait = (i: number) => heard[i]!.length === 0 || isBrand(i) || tidy(brandless[i]!).every((w) => SHORT.has(w) || WHICH.has(w) || measures(w));
    let named = pieces.map((_, i) => i).filter((i) => !isTrait(i));
    // "Lavazza, decaf"
    if (named.length === 0 && pieces.some((_, i) => isBrand(i))) named = pieces.map((_, i) => i).filter((i) => !isBrand(i)).slice(0, 1);
    const form = named.length === 2 ? named.find((i) => heard[i]!.every((w) => FORMS.has(kindOf(w) ?? w))) : undefined;
    if (form === undefined ? named.length !== 1 : !named.every((i) => i === form || heard[i]!.every((w) => FLAVOR_WORDS.has(w) || FLAVORS.has(w)))) return all;
    if (form !== undefined && pieces.some((piece) => COUNTED.test(piece) || /^\d+ (?!\p{L}{2,3}\b)/u.test(piece))) return all;
    const head = form === undefined ? named[0]! : named.find((i) => i !== form)!;
    const rest = pieces.filter((_, i) => i !== head);
    const one = [pieces[head]!, ...rest].join(" ");
    const [both, alone] = [search(one), search(pieces[form ?? head]!)];
    if (both.missing?.length) return all;
    const theirs = [...alone.items, ...alone.related];
    if (both.items.length > 0) return both.items.every((p) => theirs.includes(p)) ? one : all;
    // "Tea, decaf": nothing is just that, and "decaf tea" says so.
    const drink = heard[head]!.length > 0 && heard[head]!.every((w) => /^(?:tea|coffee|espresso)$/.test(w));
    const leaf = rest.every((piece) => read(piece).all.includes("teabag")) && alone.items.length > 0 && alone.items.every((p) => p.layer === "tea");
    return both.related.length > 0 && (drink || leaf || alone.items.length === 0) && both.related.every((p) => theirs.includes(p)) ? one : all;
  };
  const whole = join(text);
  return whole !== text || !text.includes("\n") ? whole : text.split("\n").map(join).join("\n");
}

/** The search, and then the last check on what it found. */
function listed(words: string, typed: string, typing = false): Found {
  const said = sought(words, typed);
  const found = said.checked ? said : lastCheck(words, said, typing);
  if (found.unsure) {
    const heard = read(visible(words)).all;
    return found.shown && found.shown.items.some((p) => isNamedIn(p, heard)) ? { ...found, clear: true } : found;
  }
  // "Monin caramel syrup": Torani's is the closest here, and isn't that.
  return found.items.length > 0 && ANOTHERS.test(fold(words)) ? { ...found, understood: false, sure: false } : found;
}
const ANOTHERS = new RegExp(`^(?!.*\\b(?:not|no|instead of|rather than|without|except|from|like|replac\\w+|used to \\w+|use|using|out of) (?:\\w+ )?(?:${[...RIVALS].join("|")}|da vinci)\\b).*\\b(?:${[...RIVALS].filter((one) => one !== "swiss").join("|")}|da vinci)\\b`);
const NO_SELLERS = "Our site features Lavazza, Torani original syrups, tea and drink mixes. Ask us what’s selling now.";
/** What their own home page puts under best sellers. What sells now isn't on any page. What else they asked is still answered. */
function sellers({ rest, asks }: { rest: string; asks: boolean }, typed: string): Found {
  const found = isOurs(rest) ? listed(rest, typed) : undefined;
  if (found && !asks) return found;
  if (found && !found.unsure && found.items.length + found.related.length > 0) return { ...found, notes: [NO_SELLERS, ...(found.notes ?? [])], understood: false };
  return { items: [], related: [], leads: [], understood: false, heading: NO_SELLERS, whole: true };
}
export { refuses };
const NOT_THIS = /\bnot (?:this|that|these|those)(?: (?:one|ones|item|product|kind))?(?=\s*(?:$|[,.;!?\n]|(?:but|please|pls|any ?more|now)\b))|\b(?:wrong (?:one|item|product)|(?:do ?n['’]?t|do not|no longer) (?:want|need) (?:this|that|it|these|those|them)(?: one)?|(?:changed my mind|forget (?:it|this|that)|never ?mind(?: (?:this|that|it))?(?=\s*(?:$|[,.;!?\n]))))\b/iu;
const NEVER_MIND = /\b(?:(?:please |pls )?(?:forget|never ?mind|nvm|skip|scratch|leave (?:out|off)|no need for|pass on|changed my mind (?:about|on))(?: about)?|(?:(?:i|we) )?(?:really )?(?:do ?n['’]?t|do not|dont|no longer) (?:want|need|like)) (?:the |any |that |my |our )*/giu;
const INSTEAD = /\b(?:instead(?! of\b)|rather (?:have|get)|swap(?:ped)? (?:it|this|that) (?:for|with|to)|(?:change|switch) (?:it|this|that) to)\b/iu;
/** True when what they wrote turns down the thing they tapped: an item, a maker, a brand or something we print. */
export function turnsDown(text: string, name: string, p?: Product): boolean {
  // "Don't forget the taro" is asking for it.
  const plain = respelt(spelled(withoutSans(text), (word) => EVERYDAY.has(word)).text).text.replace(/\b(?:please |pls )?(?:do ?n['’]?t|do not|dont) forget(?: about)?\b/giu, "need").replace(/\s+any ?more\b/giu, "");
  const words = inTheirWords(plain);
  if (p ? refuses(words, p) : notThese(words, [name]).length > 0) return true;
  // "Not this one", "I don't want it anymore": the one they tapped.
  if (NOT_THIS.test(words)) return true;
  const named = p ? isNamedIn(p, read(words).all) : fold(words).includes(fold(name));
  if (named) return p ? refuses(words.replace(NEVER_MIND, "no "), p) : notThese(words.replace(NEVER_MIND, "no "), [name]).length > 0;
  // "I want the matcha instead" names another, and not this one.
  return INSTEAD.test(words) && isOurs(words.replace(INSTEAD, " "));
}
/** `typed` is what the message will say. It's the whole search, even when this is one part of it. */
function sought(asked: string, typed = asked.trim()): Found {
  // "Thanks, please remove…" is worded the same without the thanks.
  const polite = mannerly(asked);
  const read = reworded(polite, (size) => PRINTED_SIZES.has(size), isOurs);
  const own = attached(read, typed) ?? apiece(read, typed) ?? butter(read, typed) ?? robusta(read, typed);
  if (own) return own;
  const refused = packsRefused(read);
  return (refused && isOurs(refused.rest) ? unpacked(refused, typed) : undefined) ?? looked(read === polite ? asked : read, typed);
}
function looked(asked: string, typed: string): Found {
  if (PUT_ASIDE.test(mannerly(asked))) {
    const read = answer(asked, typed);
    return read.unsure ? read : { ...read, ...NOTHING_READ, leads: read.leads.filter((lead) => !lead.to) };
  }
  // "No tea, just earl grey" is that one tea. "No dek, just decaf espresso" is one coffee by two names, and nobody can say which they mean.
  const [, whole = "", one = ""] = ONLY_KIND.exec(mannerly(asked)) ?? [];
  if (one && things(whole) && things(one)) {
    const [all, some] = [answer(whole, whole).items, answer(one, one).items];
    if (some.length > 0 && some.every((p) => all.includes(p))) {
      const read = answer(one, typed);
      return some.length < all.length ? { ...read, related: [], understood: true } : { ...read, ...NOTHING_READ, leads: read.leads.filter((lead) => !lead.to) };
    }
  }
  const labeled = NOT_LABELED.exec(asked);
  if (labeled && isOurs(asked.replace(NOT_LABELED, " "))) {
    const found = sought(asked.replace(NOT_LABELED, " ").trim(), typed);
    const theirs = answer("gluten free", "gluten free").items;
    if (!found.unsure && [...found.items, ...found.related].some((p) => theirs.includes(p))) {
      Object.assign(found, { items: found.items.filter((p) => !theirs.includes(p)), related: found.related.filter((p) => !theirs.includes(p)), top: undefined, left: [...(found.left ?? []), "gluten free"] });
      if (found.items.length + found.related.length === 0) Object.assign(found, { heading: "That leaves nothing on this list. Ask us.", understood: false, sure: false });
    }
    return found;
  }
  const { text: now, gone, strict, none: zero = [] } = lately(asked);
  const aside = passing(now);
  // Water isn't sold here, but the syrups are made with it.
  const wet = aside.passed.some((one) => /\bwater\b/i.test(one) && !/\b(?:bottled|sparkling|drinking|water bottles?)\b/i.test(one)) && hasWater(aside.text, typed);
  const { text: said, passed } = wet ? { text: now, passed: [] } : aside;
  passed.push(...zero);
  const origin = ORIGIN.exec(visible(said));
  const text = origin ? said.replace(/\b(?:100 ?(?:%|percent) ?(?:pure |real )?|pure )(?=(?:kona|hawaiian|colombian|columbian|jamaican|blue mountain|robusta)\b)/gi, "") : said;
  const found = either(text, typed) ?? bothSizes(text, typed) ?? answer(text, typed);
  if (origin && !found.unsure) whereFrom(origin[1]!.toLowerCase(), text, found);
  const none = () => found.items.length + found.related.length === 0;
  if (HOUSE.test(text) && !OUR_HOUSE.test(text) && !(found.partners ?? []).length && !found.leads.some((lead) => lead.to)) {
    const what = (/\bhouse \p{L}+/iu.exec(text)?.[0] ?? "").toLowerCase();
    const coffees = PRODUCTS.filter((p) => p.layer === "coffee" && !ruledOut(visible(text)).out(p, ""));
    if (none() || (!found.items.length && !found.heading)) Object.assign(found, { heading: `We don’t see a ${what} here. Ask us.`, related: coffees, relatedTitle: undefined, notes: [], items: [], missing: [], unsure: undefined, understood: false, sure: false });
    else if (![...(found.missing ?? []), ...(found.notes ?? [])].some((one) => /\bhouse\b/i.test(one))) found.missing = [...(found.missing ?? []), what];
  }
  // "No 1 gallon or 3 gallon": both are said.
  const sized = new RegExp(`\\b(?:no|not|without|except) (\\d+(?:\\.\\d+)? ?${UNIT})(?:(?:,| or| and|,? or| nor)* (\\d+(?:\\.\\d+)? ?${UNIT}))`, "iu").exec(visible(text))?.slice(1).flatMap((size) => sizeAt([size])?.label ?? []) ?? [];
  if (sized.some((label) => found.left?.includes(label))) found.left = [...new Set(found.left!.flatMap((label) => (sized.includes(label) ? sized : [label])))];
  // "Gallon jug of lotus": theirs is a half gallon.
  if (/(?:^|[\s,;])(?:gallons?|gal)\b/i.test(now) && !/(?:\d|half|½|two|three)[\s-]*(?:a )?(?:gallons?|gal)\b/i.test(now)) {
    const halves = found.items.filter((p) => /half gallon/i.test(p.pack ?? ""));
    if (halves.length > 0) Object.assign(found, { items: found.items.filter((p) => !halves.includes(p)), related: [...halves, ...found.related], understood: false, sure: false });
  }
  if (gone.length > 0 && !none()) {
    // "Vanilla syrup not needed": none of those, unless what they do want is one of them.
    const theirs = strict ? gone.flatMap((name) => answer(name, name).items) : [];
    if (found.items.some((p) => !theirs.includes(p))) Object.assign(found, { items: found.items.filter((p) => !theirs.includes(p)), related: found.related.filter((p) => !theirs.includes(p)) });
    const away = gone.filter((name) => !answer(name, name).items.some((p) => found.items.includes(p) || found.related.includes(p)));
    found.left = [...new Set(away.map(calledHere)), ...(found.left ?? [])];
  }
  // "Tea, no caffeine": two pages say they have none. The rest say they have some, or don't say.
  if (found.items.length > 0 && found.items.every((p) => DIET.caffeinefree!.includes(p.id)) && NO_CAFFEINE.test(text)) {
    const all = answer(text.replace(NO_CAFFEINE, " ").trim(), typed).items;
    const layer = LAYERS.find((l) => all.every((p) => p.layer === l.id));
    if (all.length > found.items.length) found.notes = [`The other ${layer ? CALLED[layer.id] : "items"} print caffeine, or no level at all. Ask us to check.`, ...(found.notes ?? [])];
  }
  const parts = found.missing ?? [];
  passed.push(...parts.filter(isPassed));
  found.missing = parts.filter((part) => !isPassed(part) && partnersFor(part).length === 0);
  const elsewhereToo = none() ? [] : parts.filter((part) => partnersFor(part).length > 0).map((part) => `“${part.replace(/^.*\b(?:out of|low on|need|want|get|some|any)\s+(?=\p{L})/iu, "")}”: not on this list. Ask what we carry from ${partnersFor(part).join(" and ")}.`);
  if (elsewhereToo.length > 0) found.notes = [...(found.notes ?? []), ...elsewhereToo];
  if (none() && !found.unsure && !found.unread) {
    // "No straws left, need 3 boxes" is asking for straws.
    const low = found.heading === NOT_READ && /\b(?:no|out of|low on)\b[^,;.!?]*\b(?:left|out|low)\b|\b(?:out of|low on)\b/i.test(text) && !/\b(?:skip|cancel|hold)\b/i.test(text);
    // "Print our logo on 12 oz hot cups" already goes to printing.
    const printed = /\b(?:logos?|print\p{L}*|custom\p{L}*|branded)\b/iu.test(text) && found.leads.some((lead) => lead.to?.includes("/printing"));
    const elsewhere = !printed && (found.partners ?? []).length === 0 && (!found.heading || low) ? partnersFor(low ? text.replace(/[,;.]?\s*\b(?:we|i|please|pls)?\s*(?:need|send|get)\b[\s\S]*$/i, "") : mannerly(text)) : [];
    const fancy = /\bflavou?red\b/i.test(text) ? kindOf(read(text).all.find((w) => kindOf(w) && kindOf(w) !== "flavor") ?? "") : undefined;
    if (elsewhere.length > 0) Object.assign(found, { partners: elsewhere, heading: NOT_LISTED(elsewhere), missing: [], source: false, understood: false, leads: found.leads.filter((lead) => lead.to) });
    else if (!found.heading && fancy) found.related = PRODUCTS.filter((p) => flavored(p) && KINDS[fancy]!(p, true) > 0);
    else if ([ONLY_NO, NOT_READ, UNKNOWN_FOOD, ADD_ITEM].includes(found.heading ?? "")) found.heading = stillToCheck(mannerly(visible(text))) ?? found.heading;
    else if (!found.heading && (found.partners ?? []).length === 0 && !found.leads.some((lead) => lead.to) && (found.leads.length === 0 || (found.unlisted && !read(text).all.some((w) => TOPICS.has(w) || ORDERING.has(w) || PRICE.has(w))))) found.heading = notHere(visible(text));
  }
  if (passed.length > 0) {
    found.notes = [passLine(passed), ...(found.notes ?? [])];
    if (found.shown) found.shown = { ...found.shown, notes: [passLine(passed), ...(found.shown.notes ?? [])] };
  }
  return found;
}

/** It's the one with the name, only close, and it's said that its page doesn't say all of it is. */
function whereFrom(place: string, text: string, found: Found): void {
  const p = PRODUCTS.find((one) => one.id === FROM[place])!;
  const rest = found.items.filter((one) => one.layer !== "coffee" && !(one.group === "Blended Coffee" && hit(tokens(one).name, place)));
  const other = found.items.filter((one) => one.layer === "coffee" && one !== p && rest.length > 0);
  const line = `${p.name}’s page doesn’t say it’s 100% ${place.replace(/^\p{L}| \p{L}/gu, (w) => w.toUpperCase()).replace("Columbian", "Colombian")}. Ask us.`;
  const more = cut(text).length > 1;
  Object.assign(found, { items: more ? [...rest, ...other] : [], related: [p], top: undefined, understood: false, sure: more && rest.length + other.length > 0, named: undefined, missing: (found.missing ?? []).filter((part) => !new RegExp(place, "i").test(part)) });
  if (more && found.items.length > 0) found.notes = [line, ...(found.notes ?? [])];
  else found.heading = line;
}

/** "Taro(no) matcha(yes)", "taro: no matcha: yes", "taro no matcha yes": each belongs to the name before it. */
const EACH = /\s*(?:[,;.\n]\s*)?((?:(?!\b(?:yes|no)\b)[^=:;.!?()\n]){3,70}?)\s*(?:\(\s*(yes|no)\s*\)|[:=]\s*(yes|no)(?!\p{L})|\s(yes|no)(?!\p{L}))/iuy;
function yesAndNo(whole: string): string {
  const text = mannerly(whole);
  const [wanted, not]: [string[], string[]] = [[], []];
  EACH.lastIndex = 0;
  for (let at = 0; ; at = EACH.lastIndex) {
    const found = EACH.exec(text);
    if (!found) return wanted.length > 0 && not.length > 0 && /^[\s,;.!]*(?:(?:please|pls|thanks?|thank you|thx|tnx)[\s,.!]*)*$/i.test(text.slice(at)) ? `${not.map((name) => `no ${ITEM}${name}`).join("; ")}; ${wanted.join(", ")}` : whole;
    const name = found[1]!.trim();
    if (!isOurs(name)) return whole;
    (/yes/i.test(found[2] ?? found[3] ?? found[4]!) ? wanted : not).push(name);
  }
}

const EXACT = /\b(?:no (?:subs?|substitut\p{L}*|alternatives?|alternates?|replacements?|swaps)|(?:do ?n['’]?t|do not) (?:sub|substitute|swap))(?!\p{L}| (?:with|for|like|such)\b)/iu;

/** The search itself, once what isn't about an item here is out of the way. */
function answer(whole: string, typed: string): Found {
  const asked = yesAndNo(whole);
  const order = unheaded(asked);
  const { text: meant, gone, sure } = settled(WHO.test(order) ? order : mannerly(signedOff(order)));
  const query = countedAfter(plainOriginal(shorter(meant)));
  const first = search(query, typed);
  const near = first.items.length + first.related.length > 0 ? first : { ...first, related: named(query, first) };
  const said = full(query, near, typed);
  // The last word before anything is drawn: nothing they ruled out is on the list, however it got there.
  const refusals = ruledOut(visible(query));
  if (refusals.colors.length > 0 && wants(refusals.text)) return orDye(refusals.colors, typed);
  const limited = within(listing(refusals.text.replace(MARKS, "")), typed);
  const kept = (p: Product) => !refusals.out(p, "") && (!limited || limited.is(p));
  const found = { ...said, items: said.items.filter(kept), related: said.related.filter(kept), top: said.top && kept(said.top) ? said.top : undefined };
  if (gone.length > 0 && found.items.length + found.related.length > 0) found.left = [...gone, ...(found.left ?? []).filter((one) => !gone.some((name) => alikeSaid(name, one)))];
  if (gone.length > 0 && sure && found.items.length > 0) found.sure = true;
  if (found.items.length === 0) found.sure = false;
  if (found.items.length + found.related.length === 0) onlyOnThePage(refusals, found);
  // "Unflavored coffee powder" leaves no powder. The bagged coffees aren't flavored.
  if (found.items.length + found.related.length === 0 && refusals.left().includes("anything flavored") && read(refusals.text).all.some((w) => /^(?:coffee|espresso|bean|wholebean)$/.test(kindOf(w) ?? ""))) {
    found.related = PRODUCTS.filter((p) => p.layer === "coffee" && kept(p));
    found.heading = "Nothing here is quite that. These coffees aren’t flavored.";
    found.left = [];
    found.missing = [];
  }
  onlyThat(refusals.text, found, limited !== undefined);
  // "2 Kona Fancy" isn't the other Kona, on its own or in an order, unless something else there is.
  if (/\bkona fancy\b/i.test(refusals.text) && !/\bmocha\b|\bkona\b(?! fancy\b)/i.test(refusals.text)) {
    const other = (p: Product) => p.id !== "kona-mocha";
    const rest = cut(visible(query)).length < 2 ? "" : refusals.text.replace(MARKS, "").replace(/\bkona fancy\b/gi, " ").trim();
    if (found.items.some((p) => p.id === "kona-fancy") && !(isOurs(rest) && search(rest).items.some((p) => !other(p)))) [found.items, found.related] = [found.items.filter(other), found.related.filter(other)];
  }
  // "No substitutes": only what they named.
  if (found.items.length > 0 && EXACT.test(asked)) found.related = [];
  onTheWay(visible(asked), typed, found);
  if (found.items.length + found.related.length + found.leads.length === 0 && !found.heading && (found.left ?? []).length > 0) found.heading = NOTHING_LEFT;
  // Something is left after all, only not quite what they named.
  if (found.heading === NOTHING_LEFT && found.related.length > 0) found.heading = `Nothing here is quite that. ${found.related.length === 1 ? "This one" : `These ${COUNTS[found.related.length] ?? found.related.length}`} may help.`;
  // Nothing to show, and nothing said yet. "None of these pages" would be about no pages.
  if (found.items.length + found.related.length === 0 && (found.none ?? []).length > 0) {
    found.none = undefined;
    if (!found.heading && !found.leads.some((lead) => lead.to)) found.heading = UNKNOWN_FOOD;
  }
  if (found.items.length + found.related.length === 1) found.none = found.none?.map((line) => line.replace(/^None of these pages list /, `${[...found.items, ...found.related][0]!.name.split(",")[0]}’s page doesn’t list `).replace(/^None of these are (.*?)\.$/, (_, what: string) => `This one isn’t ${/^(?!.* or ).*(?:syrup|sauce|powder|smoothie|frappe|latte|puree|concentrate|mixe?|base|bean|tea|coffee)s$/.test(what) ? `a ${what.replace(/e?s$/, (end) => (end === "es" && !/mixes$/.test(what) ? "e" : ""))}` : what}.`));
  // It's said that it's left out, and that's enough.
  if (gone.length > 0 && found.left) found.none = found.none?.filter((line) => !(/(?:isn’t|None of these are) (?:an? )?(.*)\.$/.exec(line)?.[1] ?? "?").split(/, | or /).every((one) => gone.some((name) => alikeSaid(name, one))));
  found.missing = [...(found.missing ?? []), ...dropped(query, found)];
  // "Kona fancy and kona mocha" is both of them.
  const fancy = PRODUCTS.find((p) => p.id === "kona-fancy")!;
  if (/\bkona fancy\b/i.test(refusals.text) && found.items.length > 0 && !found.items.includes(fancy) && kept(fancy) && found.missing.some((part) => /^\W*(?:\d+ |one |two |three )?kona fancy\W*$/i.test(part))) {
    found.items = PRODUCTS.filter((p) => p === fancy || found.items.includes(p));
    found.related = found.related.filter((p) => p !== fancy);
    found.missing = found.missing.filter((part) => !/\bkona fancy\b/i.test(part));
  }
  describedToo(refusals, limited, found);
  const celiac = CELIAC.test(visible(asked));
  if (celiac) forCeliac(refusals.text, found);
  // Some teas are good over ice, and their pages say so. The packs sold as iced tea are what's gone.
  const icedToo = found.none?.filter((line) => /^(?:None of these are|This one isn’t) (?:an? )?iced teas?\.$/.test(line)) ?? [];
  if (icedToo.length > 0 && [...found.items, ...found.related].some((p) => p.layer === "tea")) {
    found.none = found.none!.filter((line) => !icedToo.includes(line));
    found.left = [...(found.left ?? []), "iced tea"];
  }
  if (refusals.mild.length > 0) found.notes = [...(found.notes ?? []), ...unlistedNote(refusals.mild, [...found.items, ...found.related])];
  found.respelled = respellings(refusals.text, [...found.items, ...found.related]);
  // Black Label comes in 1 lb and 5 lb bags. Its row says both, so it goes out with the 5 lb ones, and it's said that there's a 1 lb.
  if (refusals.sizes.length > 0) found.notes = [...(found.notes ?? []), ...otherSize(refusals)];
  if (unroastedToo(refusals.text, found, (p) => refusals.out(p, ""))) found.notes = [...(found.notes ?? []), NO_ROAST];
  const matched = found.items.length + found.related.length > 0 || (found.partners ?? []).length > 0 || found.leads.some((lead) => /machines|printing/.test(lead.to ?? "")) || (found.heading !== undefined && /^(?:Our|We can’t confirm|The supplier) /.test(found.heading));
  // A part, a repair or a fault on its own lists nothing they could be turning down.
  const repair = found.items.length + found.related.length === 0 && found.leads.some((lead) => /machines/.test(lead.to ?? "")) && !(found.partners ?? []).length && !/\b(?:cancel|no need|(?:do ?n['’]?t|do not|did ?n['’]?t) (?:need|want|order|like)|not need|never ?mind|skip|hold off|hate|over|ripped|ripping|ditch\w*|dump\w*|toss\w*|let (?:us|me) down|done with|sick of|tired of|rid of|history|returns?|refund)\b/i.test(query);
  // Said once, in the heading: "Also in your question: we're allergic to nuts" says it again.
  if (found.items.length + found.related.length === 0 && /^We can’t (?:check|confirm)/.test(found.heading ?? "")) found.missing = found.missing?.filter((part) => !/\ballerg/i.test(part) && !/^(?:what|which)\b/i.test(part));
  const unclear = matched && refusals.unclear;
  const unsure = unclear ? ["no"] : matched && !repair && found.items.length < PRODUCTS.length ? doubtful(query).filter((word) => (word !== "instead" || refusals.text === query) && !(celiac && WHO_FOR.has(word))) : [];
  return unsure.length > 0 ? { ...found, understood: false, unsure, shown: unclear ? undefined : onItsOwn(query, typed) } : found;
}

/** Said about the person, not the order. */
const WHO_FOR = words("disease diagnosed use eat drink someone daughter son wife husband friend friends guest guests suitable suits");
const CELIAC = /(?:^|[^\p{L}])co?eliacs?(?!\p{L})/iu;
/** "Gluten free" on a page is what the maker says. Whether it suits celiac isn't something these pages answer. */
function forCeliac(text: string, found: Found): void {
  const labeled = [...found.items, ...found.related].filter((p) => DIET.glutenfree!.includes(p.id));
  const heard = read(text).all;
  const others = PRODUCTS.filter((p) => !DIET.glutenfree!.includes(p.id) && isNamedIn(p, heard)).slice(0, 4).map((p) => p.name.split(",")[0]!);
  const notes = others.length > 0 ? [others.length === 1 ? `${others[0]}’s page doesn’t say gluten free.` : `${others.slice(0, -1).join(", ")} and ${others.at(-1)}: these pages don’t say gluten free.`] : undefined;
  Object.assign(found, { items: [], related: labeled, relatedTitle: labeled.length > 0 ? "Labeled gluten free" : undefined, top: undefined, understood: false, sure: false, heading: cantCheck("what suits celiac"), none: undefined, notes, careful: undefined, missing: [] });
}

/** "Super crema, taro, no hazelnut": Super Crema isn't listed, and it's said why, with a way to ask for it all the same. */
function describedToo(refusals: Ruled, limited: { is: (p: Product) => boolean } | undefined, found: Found): void {
  if (refusals.mild.length === 0) return;
  const theirs = refusals.described().filter((p) => !limited || limited.is(p));
  if (theirs.length === 0) return;
  found.described = theirs.map((p) => [p, `Our ${p.name} ${printedFact(p, refusals.mild)}.`]);
  // Said once: beside its own way to ask, and not in a note as well.
  const told = (text: string) => found.described!.reduce((left, [, line]) => left.replace(line, ""), text).replace(/^\s*Ask us for one without [^.]*\.\s*$/, "").trim();
  found.notes = found.notes?.map(told).filter(Boolean);
  // Everything else they named is here, so what's listed is what they asked for.
  if (found.items.length > 0 && found.related.length === 0 && !(found.missing ?? []).length) found.sure = true;
}

/** "Dr Smoothie mango no bananas" leaves nothing: that puree lists banana. We say so, and it's never the one put forward. */
function onlyOnThePage({ mild, text, itself }: Ruled, found: Found): void {
  if (mild.length === 0 || !wants(text)) return;
  const near = search(text).items.filter((p) => !itself(p) && mild.some((food) => tastes(p, food)));
  const told = near.flatMap((p) => printedFact(p, mild) ?? []);
  if (near.length === 0 || near.length > 2 || told.length < near.length) return;
  found.left = found.none = found.notes = undefined;
  found.heading = `${near.map((p, i) => `Our ${p.name} ${told[i]}.`).join(" ")} Ask us for one without ${listOf(mild)}.`;
}

/** A taste in a name. Two of them is another item than one of them. */
const TASTES = words("strawberry banana mango peach raspberry blueberry watermelon pineapple passion honeydew coconut hazelnut macadamia caramel vanilla chocolate mocha cinnamon toffee pistachio hibiscus jasmine citrus chai matcha taro");
/** "Strawberry only" isn't strawberry banana, and hot tea isn't the gallon packs for iced. */
function onlyThat(text: string, found: Found, limited: boolean): void {
  const heard = read(text).all;
  // "Only syrup, taro, matcha" asks for the syrups as well, whatever's in their names.
  const kinds = text.replace(new RegExp(ONLY.source, "gi"), " ").split(/[,;\n&+]|\b(?:and|or|plus)\b/i);
  const only = ONLY.test(text) && !limited && !(kinds.length > 2 && kinds.some((part) => tidy(part).length > 0 && tidy(part).every((w) => kindOf(w) !== undefined)));
  const more = (p: Product) => tokens(p).name.some((w) => TASTES.has(w) && !heard.includes(w));
  if (only && heard.some((w) => TASTES.has(w)) && found.items.some((p) => !more(p))) {
    found.items = found.items.filter((p) => !more(p));
    found.related = found.related.filter((p) => !more(p));
  }
  if (!/\bhot\b[^,.;\n]{0,12}\bteas?\b/i.test(text) || /\biced?\b/i.test(text)) return;
  const iced = (p: Product) => p.layer === "tea" && hit(tokens(p).own, "iced", true);
  const hot = found.items.filter((p) => !iced(p));
  if (hot.length === 0) return;
  found.items = only ? hot : [...hot, ...found.items.filter(iced)];
  found.top = hot.find((p) => p.layer === "tea");
}

const GUAM_OFFER = "Spend over $50 and delivery on Guam is free";
/** Where it's going is read from the whole question, so "do you ship it?" beside "to Saipan" never gets the offer for Guam. */
function onTheWay(text: string, typed: string, found: Found): void {
  const { all } = read(text);
  const listed = all.some((w) => PLACES.has(w));
  const answers = /^(?:Spend over \$50|We (?:deliver on Guam and )?distribute to|Free delivery)/;
  if (!listed && !found.leads.some((lead) => answers.test(lead.title))) return;
  if (found.leads.some((lead) => /machines/.test(lead.to ?? ""))) return;
  const [answer] = deliveryLeads(text.replace(/\s+/g, " "), typed, all);
  const rest = found.leads.filter((lead) => !answers.test(lead.title) && lead.to !== answer!.to);
  found.leads = [answer!, ...(rest.some((lead) => lead.ask?.question === typed) ? [] : [own(typed)]), ...rest];
}

/** "Torani, no red" may be about the dye or how it looks. We ask which, and say nothing of any syrup. */
function orDye(colors: string[], typed: string): Found {
  const dyes = [...new Set(colors)];
  const q = typed.replace(BARE, (color) => (dyes.includes(color.toLowerCase()) ? `${color} dye` : color));
  const leads: Lead[] = [
    ...(q === typed ? [] : [{ title: `Leave out ${dyes.join(" and ")} dye`, action: "Show what’s left", to: `/archway/range?${new URLSearchParams({ q })}` }]),
    { title: "Ask about the color", action: "Ask us about this", ask: askThis(typed) },
  ];
  return { items: [], related: [], leads, understood: false, heading: "Do you mean the color or the dye?" };
}

/** They passed on a flavor, and these pages don't say what's in the item. */
function unlistedNote(foods: string[], list: Product[]): string[] {
  const silent = list.filter((p) => !printsAll(p));
  if (silent.length === 0) return [];
  const which = list.length === 1 ? `${list[0]!.name}’s page doesn’t` : `${silent.length === list.length ? "These" : silent.length * 2 > list.length ? "Most of these" : "Some of these"} pages don’t`;
  return [`${which} print ingredients. Ask us to check for ${foods.map((food) => (food === "berry" ? "berries" : food === "nutty" ? "a nutty flavor" : food)).join(", ").replace(/, (?=[^,]*$)/, " or ")}.`];
}

/** "We read “hazlenut” as hazelnut": only what changed what's listed. */
function respellings(text: string, list: Product[]): [string, string][] {
  const { forms } = read(text);
  return [...new Set(tidy(text))].flatMap((word): [string, string][] => {
    const own = (form: string) => list.some((p) => hit(tokens(p).own, form, true));
    const as = known(word) ? undefined : read(word).all.map((w) => forms(w)[0]!).find(own);
    if (!as || as === word || word in SAME || single(as) === single(word) || as.startsWith(word)) return [];
    return [[word, BRANDS.find((name) => tidy(name).join("") === as) ?? (as === "creme" ? "crème" : BRANDS.some((name) => tidy(name).includes(as)) ? as[0]!.toUpperCase() + as.slice(1) : proper(as))]];
  });
}
const otherSize = ({ sizes, text }: Ruled) => {
  const both = PRODUCTS.filter((p) => / or \d/.test(p.pack) && sizes.some((size) => tokens(p).pack.includes(size)));
  const asked = both.length > 0 ? search(text).items : [];
  return both.filter((p) => asked.includes(p)).flatMap((p) => {
    const others = tokens(p).pack.filter((w) => isSize(w) && /\d(?:lb|gal|oz|kg)$/.test(w) && !sizes.includes(w));
    return others.length > 0 ? [`${p.name.split(",")[0]} also comes in ${others.map((w) => w.replace("p", ".").replace(/(\d)(\D+)$/, "$1 $2")).join(" and ")}. Ask us about it.`] : [];
  });
};

/** "Taro only, java chip can wait" is held back, and "Show what we matched" has the taro. */
function onItsOwn(query: string, typed: string): Found | undefined {
  const text = visible(query).slice(0, 5000);
  // "Taro? Really?" is about the taro before it.
  if (/\?\s*(?:really|seriously|in this economy|are you (?:serious|kidding))\b[\s?!.]*$/i.test(text)) return undefined;
  const holds = ({ items, related, partners = [], leads }: Found) => items.length + related.length + partners.length > 0 || leads.some((lead) => /machines|printing/.test(lead.to ?? ""));
  const cutUp = splitOrder(text, { names: NAMES });
  const matched = (part: string) => holds(search(part));
  // "The taro has to go" reads as plain to the kit, so a part also has to pass the check that held the whole of it back. One that names nothing here could be about any of them.
  if (cutUp.some((part) => !matched(part) && doubtful(part).length > 0)) return undefined;
  const parts = partsToShow(cutUp, matched).filter((part) => doubtful(part).length === 0);
  if (parts.length === 0) return undefined;
  const { text: kept, out } = ruledOut(listing(text));
  // Only when it's the whole that turns something down. "Java chip can wait" does it on its own, and that part is already gone.
  const whole = asAWhole(kept.replace(MARKS, ""));
  if (whole.length > 0 && !whole.every((word) => word !== "no" && cutUp.some((part) => doubtful(part).includes(word)))) return undefined;
  const found = search(parts.join(", "), typed);
  const items = found.items.filter((p) => !out(p));
  const related = found.related.filter((p) => !out(p));
  if (!holds({ ...found, items, related })) return undefined;
  // What isn't shown is said, in their words.
  const hidden = cutUp.filter((part) => !parts.some((shown) => part.includes(shown) || shown.includes(part)) && matched(part)).map((part) => part.trim());
  const rest = { ...found, items, related, understood: false, sure: false };
  return { ...rest, missing: [...new Set([...(found.missing ?? []), ...dropped(parts.join(", "), rest), ...hidden])], respelled: respellings(parts.join(", "), [...items, ...related]) };
}

const COLOR = "red|blue|yellow";
const DYE = "(?:food )?(?:dyes?|colou?rings?|colou?rs?)";
const AND = "\\s*(?:,\\s*(?:or|and|nor)\\b|,|\\/|&|\\+|\\b(?:or|and|nor)\\b)\\s*(?:(?:no|any)\\s+)?";
const DYED = new RegExp(`\\b((?:${COLOR})(?: ${DYE})?(?:${AND}(?:${COLOR})(?: ${DYE})?)+)(?![\\p{L}\\d])(?! ?#?\\d| velvet| mountain)`, "giu");
/** "No red, blue or yellow dye": the dye goes with every color in the list. */
const eachDye = (text: string) => text.replace(DYED, (all) => (new RegExp(DYE, "i").test(all) ? (all.match(new RegExp(`\\b(?:${COLOR})\\b`, "gi")) ?? []).map((color) => `${color} dye`).join(" or ") : all));
/** A color with nothing after it. It may be the dye, or how the thing looks. */
const BARE = new RegExp(`\\b(${COLOR})\\b(?! ?(?:#|\\d|no\\.? ?\\d|num|dyes?\\b|food\\b|colou?r|velvet|mountain|mtn?\\b|raspberry))`, "gi");
const DYES = /\b(?:red|yellow|blue)\b(?: dye)? ?#?(?:4\d?|[1-6])\b/i;
const ONLY = /\b(?:only|just|strictly|solely|exclusively)\b/i;

/** "We're a food truck in Dededo, looking for iced tea bags" */
const OPENING_UP = /^(?:(?:hi|hey|hello|hafa adai)[,!.]? )?(?:(?:we['’]?re|we are|i['’]?m|i am|just|finally|soon) )*(?:opening|starting|launching|setting up|running)(?: up)? (?:a|an|my|our|the)? ?(?:[\p{L}'’-]+ ){0,3}(?:truck|caf[eé]|restaurant|hotel|shop|stand|kiosk|bar|bakery|store|place|business)\b[^,.!?\n]{0,40}?(?:[,.!]\s+(?=\p{L})|\s+(?:and|so)\s+(?=(?:(?:we|i)(?:['’]ll| will| would|['’]d)? )?(?:need|want|looking|like)\b))/iu;
const WHO_WE_ARE = /^(?:(?:hi|hey|hello)[,!.]? )?(?:we['’]?re|we are|i['’]?m|i am|i run|we run|i own|we own|i have|we have) an? (?:[\p{L}'’]+ ){0,3}(?:truck|caf[eé]|restaurant|hotel|shop|stand|kiosk|bar|school|church|gym|office|bakery|store)\b[^,.!?\n]{0,30}?(?:[,.!]\s+(?=\p{L})|\s+(?:and|so)\s+(?=(?:(?:we|i)(?:['’]ll| will| would|['’]d)? )?(?:need|want|looking|like)\b))/iu;

/** "We deliver coffee to customers in Tamuning, need Super Crema": the first half is their own business. */
const OUR_TRADE = /^(?:(?:hi|hey|hello|hafa adai)[,!.]? )?(?:we|i) (?:sell|serve|deliver|offer)\b(?:(?!\b(?:no|not|without|only)\b)[^,.;!?\n]){1,60}[,.;!]\s+(?=(?:(?:and|so) )?(?:(?:we|i) )?(?:need|want|looking for)\b)/iu;
const pastTrade = (text: string) => {
  const rest = text.replace(OUR_TRADE, "");
  return rest !== text && isOurs(rest) ? rest : text;
};

const VESSEL = "(?:cases?|cs|boxe?s?|bags?|bottles?|btls?|jugs?|jars?|packs?|pcs|ctns?|cartons?|units?|pouches|pouch|qty)";
const NOT_A_COUNT = "(?![\\p{L}\\p{N}%./-]| ?(?:lbs?|pounds?|oz|ounces?|kgs?|gal|gallons?|g|grams?|ml|liters?|litres?|l|ct|count|inch|inches|in|%)(?![\\p{L}\\p{N}]))";
/** "Chamomile 1 box", "hazelnut syrup qty 6 sugar free": how many they want, after the name of it, with the word that says it's a count. */
const AFTER = new RegExp(`(\\p{L}+)[ ,]+(?:(?:x ?|qty[.:]? ?|quantity:? ?)\\d{1,3}${NOT_A_COUNT}(?: ?${VESSEL}(?![\\p{L}\\p{N}]))?|\\d{1,3} ?(?:x|${VESSEL})(?![\\p{L}\\p{N}]))(?! of \\d| ?\\d)`, "giu");
const isItem = (word: string) => ((w) => hit(ITEM_WORDS, w, true) || hit(ITEM_WORDS, single(w), true) || kindOf(w) !== undefined || FLAVORS.has(w) || SUGARLESS.has(w) || w === "free")(tidy(word)[0] ?? "");
/** Without how many. A box of something is no size of it. */
const howMany = (text: string) =>
  text.replace(/^(?:qty|quantity)[.:]? ?(?=\d)/i, "").replace(AFTER, (all, word: string) => (isItem(word) ? word : all))
    // "Kona fancy 2". The boxes of tea are 20, 24 and 50.
    .replace(/(\p{L}+) (\d{1,3})(?=[?.! ]*$)/iu, (all, word: string, count: string) => (isItem(word) && !/^(?:20|24|50)$/.test(count) && !/^(?:red|yellow|blue|size|pb)$/i.test(word) ? word : all));

const COUNT = "(?:(?:x ?|qty[.:]? ?|quantity:? ?)?\\d{1,3}(?: ?x)?|two|three|four|five|six|seven|eight|nine|ten|a dozen)";
const COUNT_AFTER = new RegExp(`([^\\d\\n,;&+]*?(?:\\d+(?:\\.\\d+)? ?(?:lbs?|pounds?|oz|ounces?|kgs?|gal|gallons?|%)(?: (?:${VESSEL}|size|crushed [\\p{L} ]+?))?|\\p{L})) +(${COUNT}${NOT_A_COUNT}(?: ${VESSEL})?)(?=[ .!?]|$)`, "giu");
const PREPOSITION = /\b(?:for|on|at|by|to|in|of|from|until|till|around|about|table|room|suite|unit|under|over|than|next|every|no|not|without|red|yellow|blue|number|size)$/i;
/** "Taro 3 honeydew 2 matcha 1" is three things, each with how many after it. Nothing between them says so but the numbers. */
const countedAfter = (asked: string) =>
  // "Kona fancy (4)", "2 cs ea"
  asked.replace(new RegExp(`(\\p{L}) *\\(((?:x ?|qty[.:]? ?)?\\d{1,3}(?: ?x| ?${VESSEL})?)\\)`, "giu"), "$1 $2").replace(new RegExp(`(\\d ?${VESSEL}?) ea(?=\\s*(?:$|[.,;!?\\n]))`, "gi"), "$1 each")
    // "A dozen caramel, half of them sugar free" is both kinds of caramel.
    .replace(/,? (?:and |with )?(?:half|some|a few|a couple|\d{1,3}|one|two|three|four|five|six) of (?:them|those|it|these) (?:in )?(?:sugar[- ]?free|zero[- ]sugar|decaf)(?=\s*(?:$|[.,;!?\n]))/gi, (all, at: number, whole: string) => (isOurs(whole.slice(0, at)) ? "" : all))
    .split(/([,;\n&+]|\s(?:and|plus|tapos)\s)/i).map((run) => {
    const found = [...run.matchAll(COUNT_AFTER)];
    if (found.length < 2 || found[0]!.index !== 0) return run;
    let end = 0;
    for (const one of found) {
      if (one.index !== end) return run;
      end = one.index + one[0].length;
    }
    const names = found.map((one, i) => (i === 0 ? one[1]!.replace(/^\s*(?:(?:hi|hello|hey|please|pls|can|could|we|i|you|u|need|want|get|send|order|me|us|have|like|would|gonna|also|just)\b[ ,]*)+/i, "") : one[1]!).trim());
    const ours = names.filter((name) => read(name).all.some(isItem) || isOurs(name)).length;
    const rest = run.slice(end);
    if (ours < 2 || ours < names.length - 1 || names.some((name) => !/\p{L}{3}/u.test(name) || PREPOSITION.test(name) || name.split(/\s+/).length > 6)) return run;
    // "Caramel 3 vanilla 2 syrups"
    if (/\p{L}/u.test(rest) && isOurs(rest) && !tidy(rest).every((w) => kindOf(w) !== undefined) && !/^\s*(?:no|not|without|w\/o|except|sugar|decaf|whole|ground|all)\b/i.test(rest)) return run;
    return found.map((one) => one[0]).join(",") + rest;
  }).join("");

/** "1 lb or 2.2 lb": either will do. */
const EITHER_SIZE = /(\d+(?:\.\d+)?[ -]?(?:lbs?|pounds?|oz|ounces?|kgs?|gal(?:lon)?s?))?\s+or\s+(\d+(?:\.\d+)?[ -]?(?:lbs?|pounds?|oz|ounces?|kgs?|gal(?:lon)?s?))\b/i;

/* ---------- "Puremade only: vanilla, mango" ---------- */

type Is = (p: Product) => boolean;
interface Only { is: Is; long: number; said: string; near?: Is }
/** What an "only" can be about: a maker, a line, a kind or a size. The longest name first. */
const ONLY_NAMES = ([
  ...BRAND_STARTS.flatMap(([brand, start]): [string, Is][] => {
    const is = (p: Product) => p.brand === brand;
    if (!PRODUCTS.some(is)) return [];
    const short = brand.split(/[\s-]+/)[0]!.toLowerCase();
    return [...new Set([start, fold(brand), fold(brand).replace(/ tea$/, ""), brand.toLowerCase(), ...(/^(?:harney|lotus|shangri|aiya|mighty|devil)$/.test(short) ? [short] : []), ...(/^dr/i.test(brand) ? ["dr. smoothie", "dr smoothie", "drsmoothie"] : []), ...(short === "harney" ? ["harney and sons", "harney & sons", "harney n sons"] : [])])].map((name) => [name, is]);
  }),
  ...["puremade zero sugar", "puremade sugar free"].map((name): [string, Is] => [name, (p) => p.group === "Puremade Zero Sugar"]),
  ["puremade", (p) => p.group.startsWith("Puremade")],
  ...["sugar free", "sugar-free", "sugarfree", "zero sugar", "zero-sugar", "no sugar", "skinny", "sf", "s/f"].map((name): [string, Is] => [name, (p) => hit(tokens(p).own, "sugarfree", true)]),
  ...["original", "originals", "classic"].map((name): [string, Is] => [name, (p) => p.group === "Original Syrups"]),
  // There's no original vanilla. The regular one is Puremade.
  ...["regular", "reg"].map((name): [string, Is, Is] => [name, (p) => p.group === "Original Syrups", (p) => p.layer === "syrup" && !otherwise(p)]),
  ["decaf", (p) => hit(tokens(p).name, "decaf", true)],
  ["organic", (p) => hit(tokens(p).name, "organic", true)],
  ...["blended coffee", "blended tea", "blended creme", "blended crème"].map((name): [string, Is] => [name, (p) => fold(p.group) === fold(name)]),
  ...["iced tea", "iced teas"].map((name): [string, Is] => [name, (p) => p.layer === "tea" && hit(tokens(p).own, "iced", true)]),
  ...["hot tea", "hot teas"].map((name): [string, Is] => [name, (p) => p.layer === "tea" && !hit(tokens(p).own, "iced", true)]),
  ...["whole bean", "whole beans"].map((name): [string, Is] => [name, (p) => hit(tokens(p).pack, "wholebean", true) || /espresso beans|whole bean/i.test(p.pack)]),
  ...["add-in", "add-ins", "add ins"].map((name): [string, Is] => [name, (p) => p.group === "Add-ins"]),
  ...Object.keys(KINDS).filter((kind) => kind !== "wholebean" && kind !== "addin").flatMap((kind) =>
    [kind, `${kind}s`, `${kind}es`].map((name): [string, Is, Is] => [name, (p) => KINDS[kind]!(p, true) === 2, (p) => KINDS[kind]!(p, true) > 0])),
]as [string, Is, Is?][]).sort((a, b) => b[0].length - a[0].length);

/** The maker, line, kind or size these words start with, and how many letters it takes. "Puremade syrups" is both. */
function onlyAt(text: string): Only | undefined {
  let at = 0;
  const all: [(p: Product) => boolean, ((p: Product) => boolean)?][] = [];
  for (let more = true; more; ) {
    more = false;
    const rest = text.slice(at);
    const gap = /^ */.exec(rest)![0].length;
    const words = rest.slice(gap);
    const name = ONLY_NAMES.find(([name]) => words.toLowerCase().startsWith(name) && !/^[\p{L}\p{N}]/u.test(words.slice(name.length)));
    const typed = words.split(/[\s,:;()]+/).filter(Boolean);
    const size = name ? undefined : sizeAt(typed);
    const next: [(p: Product) => boolean, ((p: Product) => boolean)?, number?] | undefined = name ? [name[1], name[2], name[0].length] : size ? [(p) => tokens(p).pack.includes(size.size), undefined, lengthOf(words, size.long)] : undefined;
    if (!next || !PRODUCTS.some((p) => next[0](p) && all.every(([is, near]) => (near ?? is)(p)))) break;
    all.push([next[0], next[1]]);
    at += gap + next[2]!;
    more = true;
  }
  if (all.length === 0) return undefined;
  const near = all.some(([, near]) => near) ? (p: Product) => all.every(([is, near]) => (near ?? is)(p)) : undefined;
  return { is: (p) => all.every(([is]) => is(p)), near, long: at, said: text.slice(0, at).trim() };
}
/** How many letters the first few words take. */
const lengthOf = (text: string, long: number) => new RegExp(`^\\s*(?:[^\\s,:;()]+[\\s]*){${long}}`).exec(text)?.[0].trimEnd().length ?? text.length;
const ONLYS = "(?:only|just|strictly|solely|exclusively)";
const ONES = "(?: +(?:ones?|brand|line|range|stuff|products?|items?|kinds?|types?|size|sizes|bags?|bottles?|jugs?|boxes|flavou?rs?|please|pls))*";
const ONLY_FIRST = new RegExp(`^(\\D{0,40}?)\\b${ONLYS} +(?:(?:want|need|use|carry|the|your|from|in|get|do|buy|order|for) +)*`, "iu");
const ONLY_AFTER = new RegExp(`^${ONES}(?: *,)? *(?:\\( *)?${ONLYS}(?: +(?:please|pls))?(?: *\\))?`, "iu");
const LISTED = new RegExp(`^${ONES} *(?:([:=]|--?(?= ))|[,(\n]|(?= )) *`, "iu");

/** "Puremade only: vanilla, mango", "only puremade vanilla, mango" and "vanilla, mango, puremade only": what it's only, and the list. */
function onlyOf(text: string): { only: Only; list: string; sure: boolean; loose?: boolean } | undefined {
  if (!ONLY.test(text)) return undefined;
  // "Deliver Friday, puremade only: vanilla, mango"
  const said = text.trim().replace(/^(?:[^,.;:!\n]{3,60}[,.;!\n]+\s*)(?=\S)/, (first) => (!ONLY.test(first) && !read(first).all.some(isItem) && (asksOnly(first) || talk(first)) ? "" : first));
  const listed = (only: Only, rest: string, always: boolean) => {
    const gap = LISTED.exec(rest);
    const list = gap && rest.slice(gap[0].length).replace(/[)\s]+$/, "");
    // "Just regular vanilla" is one thing, and is read as that.
    if (!always && gap?.[0].trim() === "" && list && cut(list).length < 2 && tidy(list).filter((w) => FLAVOR_WORDS.has(w)).length < 2) return undefined;
    return list && /\p{L}{3}/u.test(list) && !new RegExp(`\\b${ONLYS}\\b`, "i").test(list) ? { only, list, sure: always || gap[1] !== undefined } : undefined;
  };
  const first = ONLY_FIRST.exec(said);
  if (first && (!first[1] || idle(first[1]))) {
    const rest = said.slice(first[0].length);
    const only = onlyAt(rest);
    const after = only && rest.slice(only.long);
    const found = only && listed(only, after!.replace(ONLY_AFTER, ""), ONLY_AFTER.test(after!));
    if (found) return found;
  }
  // "We use Torani only: vanilla, mango"
  const opening = /^(?:(?:hi|hello|hey|we|i|need|want|use|carry|looking|for|the|please|pls|can|get|do|order|buy|our|shop|cafe)[ ,!]+)*/i.exec(said)![0];
  const only = onlyAt(said.slice(opening.length));
  const after = only && said.slice(opening.length + only.long);
  if (only && ONLY_AFTER.test(after!)) {
    const found = listed(only, after!.replace(ONLY_AFTER, ""), true);
    if (found) return found;
  }
  // At the end of it, on either side of the "only".
  const whole = said.replace(/[) .!?]+$/, "");
  const at = Math.max(...[...whole.matchAll(/[,;\n(!]\s*(?:and +|but +)?|[.] +| --? +/gi)].map((mark) => mark.index + mark[0].length), 0);
  const [before, last] = [whole.slice(0, at).replace(/(?:[\s,;(!.-]|\b(?:and|but))+$/i, ""), whole.slice(at)];
  const sides = new RegExp(`^(.*?)(?:\\b${ONLYS} +(?:(?:the|your|in|from|do|want|need) +)*(.{2,40})|(.{2,40}?) +${ONLYS}(?: +(?:please|pls|thanks))?)$`, "iu").exec(last);
  if (!sides) return undefined;
  const words = sides[2] ? last.slice(0, last.length - sides[2].length) + sides[2] : (sides[1] ?? "") + sides[3]!;
  const from = sides[2] ? [last.length - sides[2].length] : [0, ...[...words.matchAll(/ +/g)].map((space) => space.index + space[0].length)];
  for (const start of from) {
    const only = onlyAt(words.slice(start));
    if (!only || !new RegExp(`^${ONES} *$`, "iu").test(words.slice(start + only.long))) continue;
    const own = sides[2] ? sides[1]!.trim() : words.slice(0, start).trim();
    // "Mango syrup only" says what the mango is. It's about a list when there's one before it.
    const list = [before, own.replace(/(?:[\s-]|\b(?:and|but))+$/i, "")].filter(Boolean).join(", ");
    if (own && !/[,;\n&]|\band\b/i.test(list)) return undefined;
    return /\p{L}{3}/u.test(list) && !new RegExp(`\\b${ONLYS}\\b`, "i").test(list) ? { only, list, sure: !own, loose: own !== "" } : undefined;
  }
  return undefined;
}

interface Kept { items: Product[]; near: Product[]; missing: string[]; is: (p: Product) => boolean }
/** Each of the list, and only what's in that brand, line, kind or size. Nothing when the "only" isn't about a list. */
function within(text: string, typed: string): Kept | undefined {
  const found = onlyOf(text);
  if (!found) return undefined;
  const { only, list, sure, loose } = found;
  // "Earl grey, green": within one brand, "green" is one of them and not more about the last.
  const parts = list.split(/[,;\n&+]|\s(?:and|or|plus)\s/i).flatMap((run) => (cut(run).length > 0 && !describes(run) ? cut(run) : [run])).map((part) => part.replace(MARKS, " ").trim()).filter((part) => /\p{L}{2}/u.test(part));
  const looked = parts.map((plain) => {
    const all = search(plain, typed);
    const named = (p: Product) => read(plain).all.some((w) => !FILLER.has(w) && !measures(w) && !kindOf(w) && (hit(tokens(p).own, w, true) || hit(tokens(p).near, w, true)));
    const from = [...all.items, ...[...search(`${only.said} ${howMany(plain.replace(/^\d{1,3} (?=\p{L}{3})/u, ""))}`, typed).items, ...all.related].filter(named)];
    const items = from.filter(only.is);
    // "Coffee only: java chip" is a coffee frappe.
    return { part: plain, any: all.items.length + all.related.length > 0, items: items.length > 0 || !only.near ? items : from.filter(only.near) };
  }).filter(({ part, any }) => any || !(talk(part) || idle(part)));
  if (looked.length === 0 || !looked.some(({ any }) => any) || (!sure && !looked.some(({ items }) => items.length > 0))) return undefined;
  // "Only coffee, tea and taro" is all three.
  if (!sure && looked.some(({ part, items }) => items.length === 0 && (loose || tidy(part).every((w) => kindOf(w) !== undefined)))) return undefined;
  const items = looked.flatMap(({ items }) => items);
  const is = (p: Product) => only.is(p) || (only.near !== undefined && items.includes(p));
  return { items, near: PRODUCTS.filter(only.is), missing: looked.filter(({ items }) => items.length === 0).map(({ part }) => ownWords(part)), is };
}

function search(query: string, typed = query.trim()): Found {
  const sizes = EITHER_SIZE.exec(query);
  if (sizes?.[1]) {
    const [one, other] = [sizes[1], sizes[2]!].map((size) => search(query.replace(sizes[0], size), typed)) as [Found, Found];
    const items = PRODUCTS.filter((p) => one.items.includes(p) || other.items.includes(p));
    if (items.length > 0) return { ...one, items, related: [], heading: undefined, understood: one.understood || other.understood, sure: one.sure || other.sure, named: undefined };
  }
  // Nothing here is 25 letters long, and reading one that is would hold up the page.
  const said = visible(query).replace(/[a-z]{25,}/gi, (word) => word.slice(0, 25)).replace(/[^\S\n]+/g, " ").trim();
  // "Jan 15" and "12/31" are days, never a size or a count.
  const body = listing(pastTrade(said).replace(/^(?:(?:hi|hey|hello)[,!. ]+)?(?:just )?(?:a |one |got a |i have a )?(?:quick|small|one|silly|dumb) (?:q|question|one)\b[\s,:.!-]+/i, "").replace(/([.!?])\s+(?:(?:a |my |our |the )?(?:customers?|guests?|boss|someone|wife|husband|friend) (?:is |was |keeps? |wants? to |are )?(?:asking|asked|wondering|know|knows?))[.!? ]*$/i, "$1").replace(/\b(?:dark|medium|light)(?: roast)? or (?:dark|medium|light) roasts?\b(?: coffees?| beans?)?/gi, "roast coffee").replace(OPENING_UP, "").replace(WHO_WE_ARE, "").replace(/\binstead of (?:our|my|the) (?:usual|regular|normal)(?: \d+)?\b/gi, " "));
  const undated = body.replace(DATES, " ").replace(PRICED, " ").replace(/[^\S\n]+/g, " ").trim() || body;
  // A pasted order keeps its lines until it's cut into parts.
  const { text: marked, ...refusals } = ruledOut(undated);
  const lines = marked.replace(MARKS, "");
  const left = refusals.left();
  const without = refusals.foods();
  // "Puremade only: vanilla, mango" is about every line of it. What they can't have is read further down, from the whole of it.
  const only = onlyOf(lines);
  const dieting = tidy(lines).some((w) => w in DIET && !SUGARLESS.has(w)) || ALLERGIC.test(lines) || dietRequest(lines.replace(SUGAR_FREE, " "), { names: NAMES }) !== null;
  if (only?.sure && dieting) {
    const one = search(only.list, typed);
    const items = one.items.filter((p) => only.only.is(p) && !refusals.out(p));
    const related = one.related.filter((p) => only.only.is(p) && !refusals.out(p));
    return { ...one, items, related, sure: false, understood: false, ...(items.length + related.length === 0 && !one.heading ? { heading: CANT_TELL } : {}) };
  }
  const limited = only && !dieting ? within(lines, typed) : undefined;
  if (limited) {
    const keep = (list: Product[]) => ((set) => ((all) => [...all.filter((p) => !otherwise(p)), ...all.filter(otherwise)])(PRODUCTS.filter((p) => set.has(p) && !refusals.out(p))))(new Set(list));
    const items = keep(limited.items);
    return { items, related: items.length > 0 ? [] : keep(limited.near), leads: [own(typed)], understood: false, sure: items.length > 0 && limited.missing.length === 0, missing: limited.missing, ...refusals.split(items.length > 0 ? limited.items : limited.near), careful: limited.items.some((p) => refusals.out(p) && refusals.unknown(p)) };
  }
  // "Coffee, decaf only" is the decaf coffee. "Only" is about all of it, whichever side of the comma it's on.
  // "Only coffee, tea and taro" is all three.
  const three = new RegExp(`^\\s*${ONLYS} +(?=\\p{L})`, "iu").exec(lines);
  if (three && !only?.sure && /[,;]/.test(lines) && !ONLY.test(lines.slice(three[0].length)) && !dieting && cut(lines.slice(three[0].length)).length > 1) {
    const one = search(marked.replace(new RegExp(`${ONLYS} +`, "i"), ""), typed);
    const items = one.items.filter((p) => !refusals.out(p));
    if (items.length > 0) return { ...one, items, related: one.related.filter((p) => !refusals.out(p)), ...refusals.split([...one.items, ...one.related]) };
  }
  if (ONLY.test(undated) && /[,;]/.test(lines) && (lines.match(new RegExp(COUNTED.source, "giu"))?.length ?? 0) < 2) {
    // "Syrup only, vanilla or caramel" is "vanilla or caramel syrup".
    const pieces = lines.replace(new RegExp(ONLY.source, "gi"), " ").split(/[,;]/);
    const isKind = (piece: string) => tidy(piece).length > 0 && tidy(piece).every((w) => kindOf(w));
    const one = search([...pieces.filter((piece) => !isKind(piece)), ...pieces.filter(isKind)].join(" "), typed);
    const items = one.items.filter((p) => !refusals.out(p));
    if (items.length > 0 && !one.missing?.length && !one.notes?.length) return { ...one, items, related: [], ...refusals.split(one.items), careful: items.length < one.items.length && one.items.some((p) => refusals.unknown(p)), sure: true };
  }
  // Said only when something isn't here because its page doesn't print what's in it.
  const careful = (list: Product[], part?: string) => list.some((p) => refusals.unknown(p, part));
  const unroasted = (list: Product[], part?: string) => list.some((p) => refusals.unroasted(p, part));
  // "Vanilla syrup, regular only" is neither the sugar free one nor the decaf.
  const regular = REGULAR.test(lines) && lines.search(SUGAR_FREE) < 0 && !/\bdecaf/i.test(lines);
  const out = (p: Product, part?: string) => refusals.out(p, part) || (regular && otherwise(p));
  const raw = howMany(lines.replace(/\s+/g, " "));
  if (!said) return { items: PRODUCTS, related: [], leads: [], understood: true };
  // They only said what they don't want. Their words go as they are, about nothing in particular.
  if (!raw || (left.length > 0 && tidy(raw).every((w) => FILLER.has(w) || BREAKS.has(w) || ORDERING.has(w) || POLITE.has(w)) && !ALL_OF_IT.test(anyOf(raw)))) return { items: [], related: [], leads: [], understood: false, heading: left.length > 0 ? ONLY_NO : ADD_ITEM };
  if (!/[\p{L}\p{N}]/u.test(raw)) return { items: [], related: [], leads: [], understood: false, unread: true };
  if (ALL_OF_IT.test(anyOf(raw))) {
    const items = PRODUCTS.filter((p) => !out(p));
    return { items, related: [], leads: [], understood: true, ...refusals.split(PRODUCTS), careful: careful(PRODUCTS), unroasted: unroasted(PRODUCTS) };
  }

  // "Restaurant" and "coffee shop" say who's asking, and nothing of what for.
  if (tidy(raw).some((w) => w === "restaurant") && tidy(raw).every((w) => FILLER.has(w) || POLITE.has(w) || BREAKS.has(w))) return { items: [], related: [], leads: [], understood: false, heading: ADD_ITEM };
  // "The" is in a coffee's name, and nobody types it to find that.
  if (/^(?:a|an|the|and|hello|hi)[.!? ]*$/i.test(raw)) return { items: [], related: [], leads: [], understood: false, unread: true };

  const { all, forms } = read(raw);
  const priced = all.some((w) => PRICE.has(w));
  const stripped = thing(raw);
  const leads: Lead[] = [];

  // "syrup without coconut" must never list the coconut one.
  const naming = NAMES.filter((name) => raw.toLowerCase().includes(name.toLowerCase()));
  const isFood = (w: string) => w === "fruit" || (w !== "decaf" && FLAVOR_WORDS.has(w)) || (LABEL_WORDS.has(w) && !/^(?:sugar|fat|fatty|caffeinated|teas?|coffee|black|green|leaves|blue|red|white)$/.test(w));
  // "Is there red 40 in the taro" is a question about the label too.
  const about = /^(?:is|are|does|do|has|have|any)\b/i.test(raw.trim()) || /\?\s*$/.test(raw) || /\bcontains?\b/i.test(raw);
  const asked = dietRequest(raw, { names: naming }) ?? dietRequest(raw, { names: naming, isFood }) ?? (about && left.length === 0 && DYES.test(raw) ? { kind: "contents" as const, foods: ["dye"] } : null);
  // "No nuts, and no tarro": each part is read again with the flavors here, however they're spelled.
  const ruled = raw.split(/[,.;:!?()]|\b(?:and|but|just|only|with)\b/i).flatMap((part) => {
    const one = dietRequest(part, { names: naming, isFood: (w) => isFood(w) || misspelt(w).some(isFood) });
    // "Whey protein dairy free" rules out dairy, not whey.
    const freeOf = (w: string) => !/\bfree\b/i.test(part) || new RegExp(`\\b${w}\\w*[- ]free\\b`, "i").test(part);
    return one?.kind === "avoid" ? one.foods.filter(freeOf).flatMap((w) => (isFood(w) ? [w] : [w, ...misspelt(w)])) : [];
  });
  const inOurs = (one: { kind: "avoid" | "suitable" | "contents"; foods: string[] } | null) => one && { ...one, foods: [...new Set(one.foods.map(inEnglish))] };
  const avoiding = inOurs(asked ? { kind: asked.kind === "contents" && ruled.length > 0 ? ("avoid" as const) : asked.kind, foods: [...new Set([...asked.foods, ...ruled])] } : ruled.length > 0 ? { kind: "avoid" as const, foods: ruled } : null);
  // Any other "no" is one we can't read, whatever it was meant to rule out. Nothing is listed then, so it's never the thing they said no to.
  const unreadNo = raw.split(/[,.;:!?()]|\bbut\b/i).some((part) => {
    const left = part.replace(NO_DIET, " ");
    return (saysNo(left, NAMES) || REFUSED.test(left)) && !dietRequest(part, { names: naming, isFood: (w) => isFood(w) || misspelt(w).some(isFood) });
  });
  const banned = (p: Product, part?: string) => out(p, part) || (avoiding !== null && avoiding.kind !== "contents" && avoiding.foods.some((food) => holds(p, food) || hit(tokens(p).own, food, true)));
  const diets = all.filter((w) => w in DIET);
  const facts = all.filter((w) => DIET_FACTS.has(w));
  const diabetic = all.some((w) => LESS_SUGAR.has(w));
  const meaning = (list: string[]) => list.filter((w) => !FILLER.has(w) && !PRICE.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !LESS_SUGAR.has(w));

  // What it's for only counts when it helps: "ground coffee for a drip machine" is ground coffee.
  let scope = all;
  let use = false;
  const [, before = "", after = ""] = USE.exec(stripped) ?? [];
  // "Looking for" and "a price for" come before the thing itself.
  // "A wedding for 150, need printed napkins": nothing before the "for" is ours, and something after it is.
  const ofOurs = (text: string) => read(text).all.some((w) => FLAVOR_WORDS.has(w) || FLAVOR_WORDS.has(single(w)) || kindOf(w) !== undefined || GOODS.has(w) || MACHINES.has(w) || FLAVORS.has(w) || NOUNS.has(w) || single(w) in MADE_WITH || hit(ITEM_WORDS, w, true));
  if (before && (ofOurs(before) || !ofOurs(after)) && !/\b(?:looking|searching|shopping|hunting|asking|price|prices|pricing|quote|quotes|order|orders|need|except|thanks)$/i.test(before)) {
    const head = read(before).all;
    const main = meaning(head);
    const about = main.some((w) => SERVICE.has(w) || PARTS.has(w) || DELIVERY.has(w) || MACHINES.has(w) || w === "machine") || FAULT.test(before) || makerIn(head);
    // "water filter for Wilbur Curtis" is still about the Curtis.
    const theirs = makerIn(all) !== undefined && match(main, forms).items.length === 0;
    const named = !theirs && main.some((w) => !BREAKS.has(w) && !TOPICS.has(w) && !ORDERING.has(w) && !CONTACT.has(w) && !SOFT.has(w) && !measures(w));
    if (named && !about && match(meaning(all), forms).items.length === 0) {
      const tail = read(after).all.filter((w) => w in DIET || DIET_FACTS.has(w) || LESS_SUGAR.has(w) || PLACES.has(w) || VILLAGES.has(w) || FAR.has(w) || AWAY.has(w) || DELIVERY.has(w));
      // "Iced tea for 200 people, 3 gallon size"
      const sized = /[,;]\s*(?:the |in )?(\d+(?:\.\d+)?[ -]?(?:lbs?|pounds?|oz|ounces?|kgs?|gal(?:lon)?s?))(?: (?:sizes?|bags?|boxe?s?|jugs?|bottles?|packs?))*[.!? ]*$/i.exec(after)?.[1];
      scope = [...head, ...tail, ...(sized ? tidy(sized) : [])];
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

  const away = awayIn(raw);
  const place = (w: string) => PLACES.has(w) || VILLAGES.has(w) || FAR.has(w) || (away && (AWAY.has(w) || /^(?:new|los|las|san|hong)$/.test(w)));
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
    // "Torani blue" is on its way to blueberry.
    const last = list.at(-1)!;
    const whole = list.length > 1 && exact.related.length === 0 && last.length > 3 && EVERYDAY.has(last) && !FALSE_START[last] ? [...FLAVOR_WORDS].filter((w) => w.startsWith(last) && w !== last) : [];
    if (whole.length === 1) {
      const ended = match([...list.slice(0, -1), whole[0]!], forms);
      if (ended.items.length > 0) return ended;
    }
    const soft = loose(list);
    if (soft.length > 0 && soft.length < list.length) {
      const close = match(soft, forms);
      if (close.items.length > 0) return close;
    }
    // "One black label 5 lb": a bare number is how many.
    const bare = soft.filter((w) => !/^\d+$/.test(w));
    if (bare.length > 0 && bare.length < soft.length) {
      const close = match(bare, forms);
      if (close.items.length > 0) return close;
    }
    if (exact.related.length > 0) return exact;
    // Another size or grind of the same thing, or one nobody publishes for it.
    const naming = soft.filter((w) => !measures(w) && w !== "ground" && w !== "wholebean");
    // A powder is no answer to a size of bottle.
    const poured = soft.map(poursOf).find((is) => is !== undefined);
    const alike = (list: Product[]) => {
      const some = poured === undefined ? [] : list.filter((p) => tokens(p).pack.some((w) => poursOf(w) === poured));
      const sizes = soft.filter((w) => isSize(w) && /\d[a-z]/.test(w));
      const same = sizes.length > 0 ? some.filter((p) => sizes.every((w) => sizeGrade(p, w) === 2)) : [];
      return same.length > 0 ? [...same, ...list.filter((p) => !p.pack)] : some.length > 0 ? some : list;
    };
    if (naming.length > 0 && naming.length < soft.length) {
      const close = match(naming, forms);
      // "50 taro": a bare number is how many they want.
      if (close.items.length > 0 && soft.every((w) => naming.includes(w) || /^\d+$/.test(w))) return close;
      if (close.items.length + close.related.length > 0) return { items: [], related: alike(close.items.length > 0 ? close.items : close.related) };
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
  // "Salted egg flavor" says itself that it's a flavor.
  const saidFlavor = /\bflavou?rs?\s*\??$/i.test(raw) && core.length > 1 && core.every((w) => kindOf(w) !== undefined || (!measures(w) && !hit(ITEM_WORDS, w, true) && (REAL.has(w) || EVERYDAY.has(w) || pronounceable(w))));
  // "All your coffee" is missing no flavor.
  const ordinary = /\b(?:all|everything|your|you|us|me|my|we|our|i|give|send)\b/.test(fold(thing(raw))) && !core.some((w) => FLAVORS.has(w));
  const source =
    items.length === 0 && !ordinary && (!inside || /\bflavou?r\s*\??$/i.test(raw) || (flavoring && single(core.at(-1)!) === "flavor")) && !avoiding && diets.length === 0 && !diabetic && !machineOnly && !goodsKey &&
    (saidFlavor || core.some((w) => (FLAVORS.has(w) || (flavor(w) && pronounceable(w) && core.length > 1)) && !hit(ITEM_WORDS, w, true))) &&
    (saidFlavor || flavoring || (core.some((w) => flavor(w) && !hit(ITEM_WORDS, w, true)) && core.every((w) => flavor(w) || measures(w) || kindOf(w) !== undefined || SOFT.has(w) || SUGARLESS.has(w) || hit(ITEM_WORDS, w, true))));

  const isNamed = (p: Product) => tokens(p).name.every((w) => scope.includes(w) || w === "syrup" || w === "tea" || /^\d+$/.test(w));
  const fits = (p: Product, word: string) => {
    const { own, near, pack } = tokens(p);
    return forms(word).some((f) => hit(own, f) || hit(near, f, true) || (kindOf(f) !== undefined && KINDS[kindOf(f)!]!(p, false) > 0) || (measures(f) && sizeGrade(p, f) === 2) || (f === "ground" && pack.includes(f)));
  };
  // Is every word they typed something these are? How many they want is part of an order. A day, a price or an emoji is something more.
  const accounts = (list: Product[], heard = all) => body === undated && !/[^\p{L}\p{M}\p{N}\s'’‘"“”.,;?!&%()/-]/u.test(said) && heard.every((w) => POLITE.has(w) || /^(?:for|only|just)$/.test(w) || w in DIET || (regular && /^(?:regular|normal|only|just)$/.test(w)) || list.some((p) => fits(p, w)));

  // "3 cases of taro, 2 cases of matcha and straws" is three searches.
  const listed = cut(marked);
  const shown = (part: string) => ownWords(counting(part.replace(MARKS, "").replace(/\(\s*\)/g, "").trim(), lines));
  // "Sugar free vanilla, plus decaf espresso": what's between two parts, as they typed it.
  let end = 0;
  const apartFrom = (part: string) => {
    const at = marked.indexOf(part, end);
    const gap = at < 0 ? "," : marked.slice(end, at);
    if (at >= 0) end = at + part.length;
    return /[,;\n.]|\b(?:plus|also)\b/i.test(gap);
  };
  // "taro matcha vanilla" is too, when nothing here is two of them at once.
  const names = (w: string) => !kindOf(w) && !measures(w) && !WEAK.has(w) && !MACHINES.has(w) && !GOODS.has(w) && PRODUCTS.some((p) => hit(tokens(p).name, w, true));
  const run: string[] = [];
  for (let i = 0; listed.length === 1 && core.length < 40 && i < core.length; ) {
    const rest = core.slice(i, i + 8).join(" ");
    const one = PHRASE_NAMES.find((name) => `${rest} `.startsWith(`${name} `)) ?? core[i]!;
    run.push(one);
    i += one.split(" ").length;
  }
  const holdsAll = (p: Product, w: string) => w.split(" ").every((each) => hit(tokens(p).own, each, true));
  const spaced = listed.length === 1 && run.length > 1 && run.every((w) => w.includes(" ") || names(w)) && !PRODUCTS.some((p) => run.filter((w) => holdsAll(p, w)).length > 1);
  // "strawberry puree or syrup" is the puree and the syrup, both strawberry.
  const [, ofIt = "", one = "", another = ""] = /^(.*\S)\s+(\S+)\s+(?:or|and)\s+(\S+)$/i.exec(thing(raw, false)) ?? [];
  const either = kindOf(tidy(one)[0] ?? "") !== undefined && kindOf(tidy(another)[0] ?? "") !== undefined && !kindOf(tidy(ofIt).at(-1) ?? "") && match(read(`${ofIt} ${another}`).all.filter((w) => !FILLER.has(w)), forms).items.length > 0;
  const parts = either ? [`${ofIt} ${one}`, `${ofIt} ${another}`] : spaced ? run : listed;
  // Two amounts are two things, whatever else is said. Otherwise a list is one only when the whole of it finds nothing, or commas keep its parts apart.
  const amounts = lines.match(/(?:^|[\s,])\d{1,3} (?:of the )?(?!(?:gallon|gal|pound|ounce|count|people|person|guest|day|week|month|year|hour|minute|kilo)s?\b)(?=\p{L}{3})/giu)?.length ?? 0;
  const counted = parts.filter((part) => COUNTED.test(part)).length > 1 || (listed.length > 1 && amounts > 1);
  const mixed = machineOnly || wholeTopic || delivery || goodsOnly;
  const list = core.length > 1 && (!use || counted || cut(before).length > 1) && (mixed ? /[,;\n&+]|\b(?:and|plus|also|or)\b/i.test(lines) : items.length === 0 || /[,;\n]/.test(lines) || (listed.length > 1 && /\bor\b/i.test(lines)) || (listed.length > 1 && core.some((w) => FLAVORS.has(w) && !hit(ITEM_WORDS, w, true))));
  const contents = avoiding?.kind === "contents";
  // "Does it have red 40": the number is part of the question.
  const dyes = contents ? [...raw.matchAll(new RegExp(DYES.source, "gi"))].flatMap(([one]) => onLabel(one.split(/\s+/))?.food ?? []) : [];
  if (avoiding && dyes.length > 0) avoiding.foods = dyes;
  // They can't have something, or want it to be something no page may say. "No milk" covers all of an order.
  const restricted = diets.length > 0 || (avoiding !== null && !contents);
  const covered = (avoiding?.foods ?? []).every((food) => diets.some((w) => NEED_FOODS[w]?.includes(foodOf(food)) || w.startsWith(food)));
  /** Its own page prints that it's what they need. */
  const sourced = (p: Product) => diets.length > 0 && covered && facts.length === 0 && !out(p) && diets.every((w) => DIET[w]!.includes(p.id));
  /** "100% Crushed Mango = no" is about the item itself. There's nothing on its page to explain. */
  const itself = (gone: Product[], foods: string[]) => gone.length > 0 && gone.every((p) => foods.some((food) => p.name.toLowerCase().includes(food)));
  // "Peanut free" is how an allergy is said, and the powdered peanut butter doesn't change that.
  const ours = (foods: string[]) => !ALLERGIC.test(raw) && !(/\bfree\b/i.test(raw) && foods.some((food) => FOODS.has(single(food)) || /nut$/.test(single(food)))) && foods.some((food) => FLAVOR_WORDS.has(food) || FLAVOR_WORDS.has(single(food)) || !/^\p{L}{3}/u.test(food));
  /** Why nothing is left of these once what they ruled out is gone. */
  const unprinted = (gone: Product[], part?: string): string => {
    const without = refusals.foods(part);
    if (gone.length > 0 && gone.every((p) => refusals.unroasted(p, part))) return cantCheck("the roast");
    if (without.length === 0 || itself(gone, without)) return NOTHING_LEFT;
    const ask = listOf(without);
    const facts = gone.filter((p) => !refusals.unknown(p, part)).map((p) => [p.name, printedFact(p, without)] as const).filter((fact): fact is [string, string] => fact[1] !== undefined);
    if (facts.length > 0 && facts.length < 3) return `${facts.map(([name, fact]) => `Our ${name} ${fact}.`).join(" ")} Ask us for one without ${ask}.`;
    if (facts.length > 0) {
      const noun = nounFor(raw, core.filter((w) => !FILLER.has(w) && !BREAKS.has(w)), gone);
      return `We can’t confirm ${noun ? `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}` : "one"} without ${ask}. Ask us to check.`;
    }
    // Their pages do list what's in them. It's the name that says it, so nobody can promise it isn't.
    if (gone.some(printsAll)) {
      const noun = nounFor(raw, core.filter((w) => !FILLER.has(w) && !BREAKS.has(w)), gone);
      const free = without.length === 1 && !/ /.test(ask) ? `${foodOf(without[0]!)}-free` : "";
      return gone.length === 1 ? `We can’t confirm this ${noun || "one"} ${free ? `is ${free}` : `has no ${ask}`}. Ask us to check.` : `We can’t confirm these ${noun ? `${noun.replace(/y$/, "ie").replace(/(?:s|x|ch|sh)$/, "$&e")}s ` : ""}${free ? `are ${free}` : `have no ${ask}`}. Ask us to check.`;
    }
    return `The supplier doesn’t list ingredients for ${gone.length === 1 ? "this one" : "these"}. Ask us to check for ${ask}.`;
  };
  if (parts.length > 1 && (counted || list) && !unreadNo) {
    const whole = order(parts, typed, { out: restricted ? out : banned, printed: restricted || facts.length > 0 || diabetic || contents ? sourced : undefined, accounts, exactly: mixed, why: unprinted, careful, left: refusals.left, split: refusals.split, unroasted, shown, apart: parts.map(apartFrom), tookBack: refusals.itself });
    // "Do you deliver?" at the end of an order is answered too, and so is where it's going.
    if (whole && delivery) whole.leads.push(...deliveryLeads(raw, typed, all).filter((lead) => lead.to && !whole.leads.some((other) => other.to === lead.to)));
    if (whole && (whole.items.length > 0 || !(left.length > 0 || restricted || diabetic || facts.length > 0 || contents))) return whole;
  }

  let heading: string | undefined;
  let relatedTitle: string | undefined;
  let missing: string[] | undefined;
  let nearly = false;
  let decaf = false;
  if (diabetic) {
    // Show the ones sold as sugar free, under the name they're sold by, and pass the question on.
    const light = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar");
    const wanted = core.filter((w) => w !== "sugarfree" && w !== "zerosugar" && !FILLER.has(w) && !LESS_SUGAR.has(w));
    const same = wanted.length > 0 ? light.filter((p) => match(wanted, forms).items.includes(p)) : [];
    const syrups = wanted.length === 0 || wanted.some((w) => kindOf(w) === "syrup") || same.length > 0;
    related = same.length > 0 ? same : syrups ? light : [...items, ...related];
    items = [];
    if (syrups) relatedTitle = "Sugar-free syrups";
    heading = cantCheck("what suits diabetes");
  } else if (restricted && !machineOnly) {
    // Only an item whose own page prints that it's fine is listed. For the rest, say what's printed or that nobody can tell from here.
    const foods = [...new Set(avoiding?.foods ?? [])];
    const about = (list: string[]) => list.filter((w) => w.length > 1 && !FILLER.has(w) && !BREAKS.has(w) && !(w in DIET) && !DIET_FACTS.has(w) && !ALLERGIC.test(w) && !foods.some((food) => food === w || food === single(w) || (!FLAVOR_WORDS.has(w) && foodOf(food) === foodOf(single(w)))));
    const rest = about(core);
    const near = look(rest);
    const named = near.items.length > 0 ? near.items : listed.length > 1 ? [...new Set(listed.flatMap((part) => look(about(read(part).all)).items))] : [];
    items = (rest.length > 0 ? near.items : diets.length > 0 ? PRODUCTS : []).filter(sourced);
    // "Coffee without caffeine": no coffee here says it's free of it. These two say decaf in their names, which is as near as the list gets.
    if (items.length === 0 && diets.length === 1 && diets[0] === "caffeinefree" && foods.length === 0 && facts.length === 0) {
      items = near.items.filter((p) => p.layer === "coffee" && hit(tokens(p).name, "decaf", true) && !out(p));
      nearly = items.length > 0;
      decaf = nearly;
    }
    related = [];
    if (items.length === 0) {
      leads.length = 0;
      // Each thing in the order that the sentence says nothing about.
      if (listed.length > 1)
        missing = listed.filter((part) => {
          const theirs = about(read(part).all);
          return theirs.some((w) => w.length > 2) && !look(theirs).items.some((p) => printedFact(p, foods));
        }).map(shown);
      heading = itself(named, foods) ? NOTHING_LEFT : cannotSay(named, nounFor(raw, rest, named), diets.filter((w) => !foods.some((food) => w.startsWith(food) || NEED_FOODS[w]?.includes(foodOf(food)))), foods);
      // Nobody can say "we can't check for taro" about something on the list.
      if (/^We can’t check for /.test(heading) && ours(foods)) heading = MISREAD;
    }
  } else if (facts.length > 0 || contents) {
    // They asked what's in it, not to leave it out. The item is here, with what its page says.
    const rest = core.filter((w) => !BREAKS.has(w) && !/^(?:contain|include)/.test(w) && !(dyes.length > 0 && /^(?:red|yellow|blue|dyes?|\d+)$/.test(w)) && !(avoiding?.foods ?? []).some((food) => food === w || food === single(w)));
    const near = contents ? look(rest) : { items, related };
    related = [...(contents && near.items.length > 0 ? near.items : [...near.items, ...near.related]), ...(core.length > 0 && near.items.length + near.related.length === 0 && !contents ? nearest(loose(core), forms) : [])].filter((p) => !out(p));
    items = [];
    if (related.length > 6) related = [];
    if (contents) leads.length = 0;
    relatedTitle = ASKED;
    const told = contents && related.length < 3 ? related.map((p) => [p.name, printedFact(p, avoiding?.foods ?? [])] as const).filter(([, fact]) => fact) : [];
    heading = told.length > 0 ? `${told.map(([name, fact]) => `Our ${name} ${fact}.`).join(" ")} Ask us about ${told.length === 1 ? "it" : "them"}.` : cantCheck(contents ? `for ${listOf(avoiding?.foods ?? [])}` : /^(?:caffeine|calories?|nutrition\w*|allerg\w*|ingredients?)$/.test(facts[0]!) ? (/^caffeine/.test(facts[0]!) ? "the caffeine" : /^cal/.test(facts[0]!) ? "calories" : /^ing/.test(facts[0]!) ? "the ingredients" : /^all/.test(facts[0]!) ? "allergens" : "nutrition") : "the sugar");
  } else if (items.length === 0 && related.length === 0 && core.length > 0) {
    const goodsOrMachine = leads.length > 0;
    const named = core.filter((w) => !GOODS.has(w) && !MACHINES.has(w) && !kindOf(w));
    if (!wholeTopic && !(goodsOrMachine && (goodsOnly || machineOnly || named.length === 0))) related = nearest(loose(core).length > 0 ? loose(core) : core, forms, source);
    // "milk white chocolate sauce" may be an allergy or an order. "Closest" is no word for something that lists milk.
    if (inside && !/^(?:coconut|almond|oat|soy|rice|cashew|macadamia) ?milk\b/i.test(raw.trim())) relatedTitle = ASKED;
  }
  // "Sugar free chai": nothing is sold as that here, so there's nothing to show.
  if (items.length === 0 && !diabetic && !restricted && !contents && core.some((w) => SUGARLESS.has(w))) {
    const plain = core.filter((w) => !SUGARLESS.has(w));
    const without = look(plain).items;
    related = related.filter((p) => hit(tokens(p).own, "sugarfree"));
    if (related.length === 0 && without.length > 0) heading = cannotSay(without.length === 1 ? without : [], nounFor(raw, plain, without), ["sugarfree"], []);
  }
  // They left everything out: say why, when a page says why.
  const fitting = items;
  const near = related;
  items = items.filter((p) => !out(p));
  related = related.filter((p) => !items.includes(p) && !out(p));

  if (left.length > 0 && items.length === 0 && related.length > 0 && !heading && fitting.length > 0 && unprinted(fitting) === NOTHING_LEFT) {
    const few = related.length === 1 ? "This one" : `These ${COUNTS[related.length] ?? related.length}`;
    const kind = left.length === 1 && /^(?:coffee|bean)$/.test(kindOf(left[0]!) ?? "") && related.every((p) => p.layer === "frappe");
    heading = kind ? `No bagged coffee matches. ${few} ${related.length === 1 ? "powder" : "powders"} may help.` : `Nothing here is quite that. ${few} may help.`;
  }
  if (left.length > 0 && items.length === 0 && !heading) {
    const several = fitting.length === 0 && listed.length > 1;
    const gone = several ? listed.flatMap((part) => search(part, typed).items) : fitting.length > 0 ? fitting : near;
    if (gone.length > 0) heading = unprinted(gone);
    if (several && heading) missing = listed.filter((part) => !describes(part) && !search(part, typed).items.some((p) => printedFact(p, without))).map(shown);
  }
  // A flavor they know we might not have. Taro isn't ube.
  const absent = [...new Set(core.filter((w) => FLAVORS.has(w) && !hit(ITEM_WORDS, w, true)))];
  if (source && items.length + related.length === 0 && !heading && absent.length === 1) heading = `We don’t see ${TWO_WORDS[absent[0]!] ?? absent[0]!} here. Ask us.`;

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
    heading = refusedWord(raw) ? UNKNOWN_FOOD : NOT_READ;
  }

  // "Fridge repair and napkins": the machines page says nothing about the napkins.
  if (machineOnly && listed.length > 1 && !unreadNo)
    missing = listed
      .filter((part) => {
        const heard = read(part).all;
        return !makerIn(heard) && !heard.some((w) => MACHINES.has(w) || SERVICE.has(w) || PARTS.has(w) || FAULTS.has(w)) && heard.some((w) => GOODS.has(w) || hit(ITEM_WORDS, w, true));
      })
      .map(shown)
      .filter((one, i, all) => all.indexOf(one) === i);

  // "Jar": the ones that say so, and a line about the ones that don't say.
  const unsized = items.length > 0 && core.length > 0 && core.every((w) => vesselOf(w) !== undefined || /^\d+$/.test(w)) ? related.filter((p) => !p.pack) : [];
  if (unsized.length > 0) related = [];

  // One search, one message.
  const sent = new Set<string>();
  const once = leads.filter((lead) => {
    const same = lead.ask ? (lead.ask.question === typed ? typed : JSON.stringify(lead.ask)) : `${lead.to}`;
    return !sent.has(same) && sent.add(same);
  });

  const told = refusals.split([...fitting, ...near]);
  // The size they typed is the item's, or it isn't quite the item.
  const sized = scope.filter((w) => isSize(w) && /\d[a-z]/.test(w));
  return {
    items,
    related,
    leads: once,
    understood: !nearly && accounts(items),
    sure: items.length > 0 && !nearly && !heading && (exact.length > 0 || core.some(names)) && core.every((w) => around(w) || items.some((p) => fits(p, w))),
    heading: heading ?? (decaf && items.length > 0 ? (items.length === 1 ? "This is decaf. Its page doesn’t confirm zero caffeine." : `These are decaf. ${items.length === 2 ? "Neither page confirms" : "Their pages don’t confirm"} zero caffeine.`) : undefined),
    caution: (decaf && items.length > 0) || undefined,
    ...told,
    careful: careful([...fitting, ...near]),
    unroasted: unroasted([...fitting, ...near]),
    byName: byName(told.left, [...items, ...related]),
    missing,
    source: source && !unreadNo && related.length === 0 && !once.some((lead) => lead.to),
    first: exact[0]?.layer ?? first,
    top: exact[0],
    relatedTitle,
    unsized: unsized.length > 0 ? unsized : undefined,
    unlisted: core.length > 0 && !delivery && !wholeTopic && !machineOnly,
    partners: items.length === 0 && !unreadNo ? partners : [],
    named: new Set([...items, ...related].filter((p) => isNamed(p) && sized.every((w) => sizeGrade(p, w) === 2))),
  };
}

/** Every word on an item's row, and what its kind is called. */
const WORDS_OF = PRODUCTS.map((p) => {
  const layer = LAYERS.find((l) => l.id === p.layer)!;
  return [p, fold(`${p.brand} ${p.name} ${p.group} ${layer.name} ${layer.short} ${layer.noun} ${p.pack} ${p.layer === "frappe" ? "frappe powders" : p.layer === "smoothie" ? "smoothie bases" : ""}`).split(" ")] as const;
});
/** While they're still typing: every item with words that start this way. Nothing once there's a no in it, since that takes things away. */
export function soFar(typed: string): Product[] {
  if (/(?:^|[^\p{L}])(?:no|not|non|without|w\/o|except|but(?=\s)|minus|skip|hold|never|free of|instead|(?:do|does|did|is|are|was|wo|ca|should)n['’]?t|cannot|allerg\p{L}*|only|just)(?!\p{L})/iu.test(typed) || saysNo(typed.replace(/\S+$/, ""))) return [];
  const words = fold(typed).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  return WORDS_OF.filter(([, own]) => words.every((word, i) => own.some((w) => (i === words.length - 1 ? w.startsWith(word) : w === word || single(w) === single(word))))).map(([p]) => p).filter((p) => !refuses(typed, p, true));
}
