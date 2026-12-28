/**
 * How the food list answers a search. A match means the thing typed is really on that line:
 * its name, another name for it, how it comes (fresh, frozen, canned) or its published size.
 * Anything less goes under its own heading, or isn't shown. What someone wants left out never brings up a food,
 * and `leftover` says the rows don't account for everything they typed. Checked by find.test.mjs.
 */
import { refusals, ruledOut, turnsAway } from "../../kit/guard.ts";
import { dietRequest, FOODS, putOff, saysNo } from "../../kit/diet.ts";
import { splitOrder } from "../../kit/order.ts";
import { partsToShow, unsureWords } from "../../kit/plain.ts";
import { isBrand, withoutBrands } from "./brands.ts";
import { readOnes, type NotThis } from "./ones.ts";
import { byPlace, namesPlace, type Line as Origin } from "./places.ts";
import { asMeant, KINDS, labelled, notThatSize, plainNoes, sayEach, sizesAsOnes } from "./wording.ts";
import { greeted, plainly } from "./said.ts";
import { afterNo, asTyped, GROUP, otherThan, tidy, versionOf } from "./tidy.ts";
import { corrected, couldBeGoods, noThenAsk, turnedDownIn, turnedDownSize, withoutDishes, type TurnedDown } from "./last.ts";
import { underHeading, eachSaid, swappedAway, withoutHeadings, withoutNoes, withoutSwaps, type Refused } from "./order.ts";

export type State = "fresh" | "frozen" | "canned";

export interface Line {
  id: string;
  name: string;
  pack?: string;
  /** What else the record prints about it: "96% fat-free". Shown on its row. */
  says?: string;
  state?: State;
  /** What a kitchen calls it. Every word of one of these has to be typed: "butter" isn't peanut butter. */
  names: string[];
  group?: string;
  /** Details the record gives besides its name. */
  more?: string[];
  /** The larger group a buyer might type instead. */
  kinds?: string[];
  /** Asked for by this word, the line is close but not the same. */
  near?: string[];
  /** Said on the line, but only as a flavor. */
  flavor?: string[];
}

export interface Answer<T> {
  matches: T[];
  /** Not the same, but close. */
  near: T[];
  flavor: T[];
  /** From a list of foods, only some were found. */
  partly?: boolean;
  several?: boolean;
}

/** What someone meant by what they typed. */
export interface Heard<T> {
  /**
   * list: the whole list. foods: rows to show. need: something to leave out, or a diet, that the records can't answer for.
   * question: one for the supplier. none: nothing matched.
   */
  kind: "list" | "foods" | "need" | "question" | "none";
  matches: T[];
  near: T[];
  /** More than one food, so no one row is all of what they're asking about. */
  several?: boolean;
  /** They typed something the rows don't say: an amount, a date, another size, a word we don't know. */
  leftover?: boolean;
  /** One of the groups, asked for by name. */
  whole?: boolean;
  /** Things in the order with no row of their own, in the buyer's words. The page names them, so none is dropped in silence. */
  unlisted?: string[];
  /** Foods they asked for that may have in them what they said no to. Named, not shown. */
  asked?: string[];
  /** Something was ruled out, and it isn't in any of these. */
  refused?: boolean;
  /** The matches whose rows say everything they typed about that food, amounts and dates aside. */
  exact?: T[];
  /** Words that make this more than a plain search or order. The page asks before it shows any rows, because one of them may mean "no". */
  unsure?: string[];
  /** They asked for seafood that has no row. */
  seafood?: boolean;
  /** An allergy, a diet or what's in a food. The records can't answer that, and the page says so only for these. */
  diet?: boolean;
  /** They named a brand. The records don't say which brand is in stock. */
  brand?: boolean;
  /** They asked for it by where it's from. No row prints that, so the page gives the line the company publishes. */
  origin?: Origin;
  /** Foods in the order asked for by where they're from, in the buyer's words. */
  placed?: string[];
  /** Rows left off because what they said no to may be in them. */
  held?: T[];
  /** Asked for, and every row it has is one they turned down. Named, so it isn't lost in silence. */
  lost?: string[];
  /** What they turned down, in their words, when something still shown could have it inside: "bacon, no onions". */
  without?: string[];
  /** One of the rows is mixed or prepared, so what's in it is worth asking. */
  mixed?: boolean;
  /** A way it's packed that they turned down: "tuna in oil". */
  ways?: string[];
  /** What they don't want it to be, when no record says either way: "smoked". */
  unsaid?: string[];
  /** What they swapped away, are done with or want another time: the names to say it with. Only what came off, and only when nothing left is called that. */
  leftOut?: string[];
  /** Everything on the list but what they left out, to be shown by group. */
  byGroup?: boolean;
  /** The records have the food one way, and that's the way they don't want it: "canned pineapple", and "fresh" to ask about. */
  only?: { listed: string; ask: string };
  /** A row that prints two versions, in full, when they'll only take one: "Luncheon meat, lite or 25% less salt, 24 per case". */
  either?: string;
  /** What came after a no and could go with either side of it: "oranges and grapes", with the search each answer makes. */
  choose?: { what: string; yes: string; no: string };
  /** They called it by a brand, so that's to confirm too. */
  eitherBrand?: boolean;
  /** The bigger or the smaller size they turned down: "oil, not the big one". The page says which one it took off. */
  bySize?: T[];
  /** They said #10, and the records only say "10 lb. size can". */
  canSize?: boolean;
}

/* ---------- words ---------- */

const list = (text: string) => text.trim().split(/\s+/);
/** A word list with no built-in names in it. In a plain object, a buyer who types "constructor" finds one. */
const table = <V,>(words: Record<string, V>): Record<string, V> => Object.assign(Object.create(null) as Record<string, V>, words);

/** Words that carry no meaning here. */
const FILLER = new Set(
  list(`a an and of the for with w in to or on any some i we you need needs want looking look do does have has got sell carry get buy price prices cost wholesale please
    item items food foods good goods product products brand brands by per each size sized case cases bulk kitchen restaurant hotel store cheap cheapest best guam me my our your is are there flavor flavored flavour style type kind n s pls plz all color colour`),
);
const BOXES = new Set(list("box bag sack package pkg packet carton container bottle jug jar tub pail bucket"));
const STATES: Record<string, State> = table({ fresh: "fresh", frozen: "frozen", canned: "canned", can: "canned", tin: "canned", tinned: "canned" });

/** Ways a food can be cut, colored, grown or made. If a line doesn't say one, that line is only close. */
const FORMS = new Set(
  list(`heavy injuice white black yellow red green purple brown golden gold dark baby mini large small medium jumbo big extra tiny organic local imported domestic raw uncooked cooked precooked whole half halved quartered slice sliced
    dice diced chop chopped mince minced shred shredded crushed crush peeled unpeeled pitted cube cubed cut cutlet ground boneless bone skinless skin lean fat thick thin smoked roasted roast grilled fried breaded battered marinated spicy
    mild hot sweet sour seedless seeded ripe unripe long short grain jasmine basmati calrose russet yukon idaho roma cherry beefsteak campari heirloom hothouse greenhouse honeycrisp delicious mcintosh pink lady bosc anjou bartlett vidalia crisp vine navel valencia cavendish gala fuji granny smith elbow unsalted salted unsweetened
    sweetened light lite low sodium reduced less premium prime choice angus wagyu halal kosher leaf heart head bunch loose crown floret spear stalk napa chinese savoy english persian bulk portion
    individual instant quick old fashioned rolled steel regular creamy crunchy smooth natural pure real imitation homemade condensed creamed baked stewed strip stick ring chunk piece tidbit button stem kernel plain original
    assorted variety gluten free vegan fingerling waxy new seasoned unseasoned cocktail buffalo drumette party microwave deli breakfast dry dried value pack quality grade`),
);
/** Cuts and dishes of meat and fish. "Pork belly" is still about pork. */
const CUTS = new Set(
  list(`belly butt chop rib ribs spare loin tenderloin tender shoulder chuck sirloin brisket flank skirt ribeye steak shank neck tail oxtail tongue liver gizzard foot feet breast drumstick leg quarter
    nugget fillet filet meatball cutlet kabob kebab tri tip eye bottom round picnic fajita pulled bbq barbecue teriyaki adobo kelaguen katsu roast stew burger patty wing thigh ground mince minced porterhouse tbone strip carcass bird
    side slab cheek hock knuckle trimming boneless popcorn`),
);
/** With one of these in it, the search is for a different product, however familiar the rest sounds. */
const OTHER = new Set(
  list(`chip bread bun cake cookie cracker candy pie pizza sandwich salad dressing seasoning spice powder flake seed oil vinegar juice soda drink beer wine tea coffee milk cream cheese yogurt ice jam jelly sauce ketchup mustard paste gravy flour mix
    cooker peeler cutter slicer opener pan pot plate bowl cup knife fork spoon napkin towel paper glove foil wrap liner soap bleach cleaner dish tray lid straw feed pet dog cat treat jerky rind stock broth soup base bouillon casing wood charcoal
    tortilla taco wonton dumpling lumpia noodle ramen rice pasta wheat extract motor engine essential hair cough lamp fish plant tree water gum bar salsa dip hummus tofu veggie vegetarian plantbased bagel muffin croissant donut pancake waffle
    burrito quesadilla nacho sushi krispie pudding cider liqueur chocolate caramel vanilla butter radio cream costume toy blanket shirt book phone`),
);
/** The words around a food when someone asks for it the way they'd ask a person. */
const TALK = new Set(
  list(`request requests requesting cater caters catering sample samples like i im id ill ive we were weve you youre youve u your yours our my me us it its they them this that these those be been is are was do does did could would will should may might need needs needed want wants wanna looking look looks find
    get gets getting buy buying order orders ordering purchase sell sells selling supply supplies offer offers have has had got gotten how what whats when whens where wheres who why which please thanks thank hi hello hey hafa adai tomorrow tmr today tonight monday tuesday
    wednesday thursday friday saturday sunday mon tue tues wed thu thurs fri week weeks weekly month months monthly daily day weekend morning afternoon evening noon early asap soon now next by before after until about also too just else still ever much many
    available availability come comes coming from make makes made use using take takes put keep let know tell show see anything something everything stuff thing things people person guest customer event wedding fiesta party menu carry carrying source raised grown send sending give ask asking serve serving bring needing hoping interested supplier suppliers vendor distributor warehouse school church office company business thanksgiving christmas easter birthday funeral rosary novena camp
    starting starts start begin beginning begins till until onward onwards regularly usually currently right already as at if then than so or
    fully freshly completely totally entirely partly partially properly thoroughly truly really actually lightly heavily gently nearly almost mostly basically literally simply separately thawed heated reheated steamed prepped cleaned trimmed deboned cured`),
);
/** Things people ask a supplier that no list of foods can answer. */
const TOPICS = new Set(
  list(`price prices priced pricing cost costs quote quotation cheap cheaper cheapest deliver delivers delivery delivered deliveries delivering ship ships shipping pickup minimum list lists hour hours open opened opens close closed closes opening closing holiday location located address directions map parking phone telephone
    number email fax contact call account credit terms invoice pay payment card cash check cheque tax job jobs hiring hire career careers apply application work manager sales rep representative owner website catalog catalogue brochure discount deal special specials sale return returns refund stock wholesale wholesaler retail retailer container containers shipment shipments arrive arrives arriving arrival country origin origins usa
    expire expires expired expiration expiry
    tumon dededo hagatna agana tamuning yigo mangilao barrigada harmon agat merizo inarajan talofofo yona chalan pago sinajana piti santa rita asan umatac saipan rota tinian palau island base`),
);
/** Words that only set the scene, so a search with one of these isn't yet a sentence. */
const QUIET = new Set(list("please thanks thank stuff thing things or from price prices priced pricing cost costs cheap cheaper cheapest order orders supply its as at base party special supplies rita check card country usa container containers stock"));
/** Words that can describe a food, but not when somebody is talking. */
const LOOSE = new Set(list("plain quick new long short big small low old less side foot leg bottom party quality fast best better regular"));

/** Foods that aren't here. */
const ABSENT_FOODS = new Set(
  list(`parrotfish swordfish monkfish reeffish surgeonfish unicornfish goatfish rabbitfish flyingfish triggerfish squirrelfish soldierfish needlefish butterfish filefish liquor usda almond anchovy artichoke arugula asparagus aubergine avocado basil bass bay beet berry blackberry blueberry bok boba bonito bran brandy bratwurst brie broth brussels buckwheat butter buttermilk butternut cabernet caper caramel cardamom
    cashew catfish caviar cayenne cheddar cherry chestnut chia chickpea chive chorizo choy cilantro cinnamon clam clove cocoa coconut cod coke cola brownie cookie creamer cutlery coleslaw collard coriander cottage couscous crab cranberry crepe cress crouton cumin
    curry custard daikon date dill dough dragonfruit duck durian edamame egg eggplant endive escargot espresso fennel fettuccine feta fig flounder flour fries fry garlic gelatin ghee gin ginger goat goose gouda granola grape grapefruit grit grits
    grouper guacamole guava halibut hazelnut herb herring honey horseradish hominy jackfruit jalapeno jicama kale kelp kidney kimchi lamb lasagna leek lemon lemonade lemongrass lentil lime linguine lobster longanisa lychee mackerel mango margarine
    marinara marshmallow mayonnaise mint miso molasses mozzarella mung mussel mutton nectarine nori nut nutella nutmeg octopus okra oregano oyster papaya paprika parmesan parsley parsnip passionfruit pastrami pecan penne pepperoni perch persimmon
    pesto pickle pigeon pine pinto pistachio plantain plum polenta pollock pomegranate popsicle prawn pretzel prosciutto provolone prune pumpkin quail quinoa rabbit radish raspberry relish rhubarb ricotta rosemary rum rutabaga rye saffron sage sake
    salmon salt sardine sausage sauerkraut scallop seaweed semolina sesame shallot shellfish shrimp smelt snapper sole sorbet soy spaghetti spam spinach sprout squash squid sriracha strawberry sugar sunflower swai swordfish syrup tabasco tahini tamarind tangerine
    tapioca taro achiote annatto ahi opah ono wahoo marlin tarragon tempeh thyme tilapia tobacco trout truffle tuna turmeric turnip urchin veal venison vermicelli vodka walnut wasabi water without whiskey whisky yam yeast zucchini
    parm finadene finadenni finadenne lumpia pancit pansit poke titiyas tamales kadu estufao eskabeche escabeche tinaktak hineksa bonelos bunelos latiya potu empanada musubi loco moco sinigang lechon sisig tocino longganisa boonie donne donni sali ube kangkong calamansi ampalaya malunggay pechay sitaw`),
);
/** Real words for everything else, so none is read as a slip of the keyboard. */
const PLAIN_WORDS = new Set(
  list(`apron bin board broom card chair cloth detergent filter fish freezer gasket grease grill heater knob ladle mask matches mat mop oven pen pepper printer rack rag sanitizer scale scoop shaker shelf sink skewer sponge stove table tape thermometer
    tong toothpick trash uniform vest whisk bake baker baking batter belt best better bitter boat boil bomb born cane car care cart cast cold cool cop cord core cork corner count cover crow cube dairy day deal dinner door dozen dress dust east eat
    electric empty farm fast feast fed field fire flat floor flower fog fold full fun game gift girl glass green gum hand hard hat heat hello help herbal high hole home hour house huge ink iron island job jet key kid king lake land last late lawn
    leather let letter life line lip little live load lock log lunch machine main man map market mean metal mile mind mine model money monkey moon more most mouse music nail name near neck net new news nice night nose note oak ocean office
    one open order out own pack paint pair park part past path patio pay peer pick pig pile pin pipe pit place plan play pole pool poor pop port post potting price pull pump punch push quick rail rain raise ram rate ray read rent rest rise river road
    robe rock room root rope rose rub ruby rug run safe sail salad sale sand save saw school scone scrap screen sea seal seat second serve set shape sharp sheet ship shoe shop shot show side sign silk silver sip six skirt sky sleep slip slow snow
    soft soil son song soon sort south space speed spot spring square star start steam stone stop storm street suit sum sun super surf sweater swim switch take talk tall tank task team tell ten tent test thing tie tile time tire title toast tool top
    tour town track trade train trap trip truck tube tuck tune turn two user van vase view vine visit wall warm wash waste watch wave wax week west wet wheel wide wild wind window wing wire wish wood wool word work world worm wrist yard year zip
    applied arrange assert assured back bare barrier basic basis bear beast bison bracket breadth broaden brother careful cargo checked checker child claim clamp class classes code collide color colored correct corrupt cost crossed cult current
    drain dram emulation franc gain gained golden gown grain grained graph graphic grave griffin gripe hall halt hear imitate inserted install instance kindness laid lead leap light lord macro mason meal meet menu meta micro million minus moot musical
    opinion peace peak phase piece pierce plotted polar preface printed pro process promise purge race raising rake rang react remain ring romance routine salvage search serial shall shallow shock skew skill slack slim snark
    solid spell sport stapler stud swallow swap sweep tone trait union wheeler wink winner
    site based both while sites language step loss logo purpose basis seems battery block spanish heard justice whose mass miss began steps languages rich seem plastic soul speak dell cisco beat batteries babes ride greek checking babe
    blocks pearl logos blank stainless cute meant grace producer coins lecture alive mayor pour losses rico rick marc cuba kate florist witness corp producers rica corps reed beam florists romania cricket crowd remained pointed
    beads instantly painted basin drunk delhi cole routing coin cure harm lotus penn midi dale ceramic leeds arranged calgary assisted oliver span bobby lectures mono butler invitation cordless speaks burton booth backed hart ment
    witnesses fist sandra penny mess milan carroll burner balloon bind smell cornell rides beats courage propose lighter predict halo plastics broader whale phases reid hamburg cubic flyer needle cardiac kyle invitations mixer moss
    purse souls joyce greene grenada`),
);


const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’‘`™®©]/g, "");

const SAME = new Set(list("fries grits swiss molasses hummus couscous asparagus citrus brussels bass less"));
/** "eggs" and "egg", "berries" and "berry" are one word. */
function single(word: string): string {
  if (SAME.has(word)) return word;
  if (/^(?:(?:cook|brown|smooth|rook)ie|base|case|cheese)s$/.test(word)) return word.slice(0, -1);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

const ABSENT = new Set([...ABSENT_FOODS, ...PLAIN_WORDS, ...TALK, ...TOPICS].flatMap((w) => [w, single(w)]));

/** One spelling for things written two ways. */
const WRITTEN: [RegExp, string][] = [
  [/\bpre[ -]?cooked\b/g, "precooked"],
  [/\b(?:chix|chikn|chkn)\b/g, "chicken"],
  [/\b(?:letus|lettus|letuce|lettice|lettace|lettuse)\b/g, "lettuce"],
  [/\bromain\b/g, "romaine"],
  [/\bvegt?[ea]?bles?\b/g, "vegetable"],
  // How an order sheet writes a case.
  [/(?<=\d) ?(?:cs|c\/s)\b|\bcs\b/g, " case"],
  [/(?<=\d) ?ctns?\b|\bctns?\b/g, " carton"],
  [/(?<=\d) ?bgs?\b/g, " bag"],
  [/(?<=\d) ?bxs?\b|\bbxs?\b/g, " box"],
  [/(?<=\d) ?sks?\b/g, " sack"],
  [/\b(?:strictly|exclusively)\b/g, "only"],
  [/(?<=\d) ?pkgs?\b|\bpkgs?\b/g, " package"],
  [/\b(?:half|1\/2)(?: an?| of an?)? (?=cases?\b|box(?:es)?\b|cartons?\b)/g, " "],
  [/\bcukes?\b/g, "cucumber"],
  [/\bqtrs?\b/g, "quarter"],
  [/\bpork n beans?\b/g, "pork and beans"],
  [/\bcorn starch\b/g, "cornstarch"],
  [/\bbe+ns\b/g, "beans"],
  [/\bcorn(?:ed)?[ -]be*f\b/g, "corned beef"],
  [/\bapple sauce\b/g, "applesauce"],
  [/\boat ?meals?\b/g, "oatmeal"],
  [/\bveg(?:gies?|s)?\b/g, "vegetable"],
  [/\bcups?[ -]*(?:(?:o|of|a)[ -]+)?noodles?\b/g, "cup noodle"],
  [/\bhot ?dogs?\b/g, "hot dog"],
  [/\bsweet ?corn\b/g, "sweet corn"],
  [/\bpop corn\b/g, "popcorn"],
  [/\bt[ -]bones?\b/g, "tbone"],
  [/\bplant[ -]based\b/g, "plantbased"],
  [/\brib[ -]eyes?\b/g, "ribeye"],
  [/\bsea food\b/g, "seafood"],
  [/\bstix\b/g, "stick"],
  [/\bchil(?:li|e)(?:e?s)?\b/g, "chili"],
  [/\bmac (?:n|and|&) cheese\b/g, "macaroni cheese"],
  [/\bcup ?a ?soup\b/g, "soup"],
  [/\bchili (?:with )?no beans?\b/g, "chili without bean"],
  [/\bhalf (?:and|n) half\b/g, "creamer"],
  [/\bwater ?mel+ons?\b/g, "watermelon"],
  [/\bhoney ?dews?\b/g, "honeydew"],
  // Words printed on a line that only mean something together.
  [/\bready[ -]to[ -]eat\b/g, "readytoeat"],
  [/\bless[ -]salt\b/g, "lesssalt"],
  [/\b(?:low|lower|reduced|less)[ -](?:sodium|salt)\b/g, "lowsalt"],
  [/\bfat[ -]?free\b/g, "fatfree"],
  [/\bless[ -]fat\b/g, "lessfat"],
  [/\b(?:low|lower|reduced)[ -]fat\b|\blowfat\b/g, "lowfat"],
  [/\b(?:no|without)[ -](?:added sugar|sugar added)\b/g, "noaddedsugar"],
  [/\b(?:extra[ -])?lean(?:er|est)?\b(?! cuisine)/g, "lean"],
  [/\b(?:healthy|healthier|healthiest)\b/g, "healthy"],
  [/\blight syrup\b/g, "lightsyrup"],
  [/\bin (?:its |their )?(?:own )?(?:100% )?juice\b/g, "injuice"],
  [/\bwater[ -]packed\b|\b(?:packed )?in water\b/g, "waterpacked"],
  [/\bvalue packs?\b/g, "valuepack"],
  // What the island's kitchens also call them.
  [/\b(?:baboy|babui)\b/g, "pork"],
  [/\b(?:manok|mannok)\b/g, "chicken"],
  [/\b(?:guihan|isda)\b/g, "fish"],
  [/\b(?:katne|karne)\b/g, "meat"],
  [/\bsibuyas\b/g, "siboyas"],
  [/\bbigas\b/g, "rice"],
  [/\bsaging\b/g, "banana"],
  [/\bkamatis\b/g, "tomato"],
  [/\brepolyo\b/g, "cabbage"],
  [/\bkarots?\b/g, "carrot"],
  [/\bcorn cobb?ett?e?s?\b/g, "corn on the cob"],
  [/\b(?:bull?i?on|boull?i?on|bouillon)(?: (?:powder|cube|granule|paste)s?)?\b/g, "bouillon"],
  // CHamoru names printed in the same public bid.
  [/\bchandiha\b/g, "watermelon"],
  [/\baga\b/g, "banana"],
  [/\bmell?on finu\b/g, "honeydew"],
  [/\bpipinu\b/g, "melon"],
  [/\bpina\b/g, "pineapple"],
  [/\bripoyu\b/g, "cabbage"],
  [/\bkamba\b/g, "cucumber"],
  [/\b(?:maies|ilotes|llotes)\b/g, "corn"],
  [/\bdonne mames\b/g, "bell pepper"],
  [/\btumates(?: dangkolo)?\b/g, "tomato"],
];

/* ---------- sizes ---------- */

const UNIT: Record<string, string> = table({
  "#": "lb", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", oz: "oz", ounce: "oz", ounces: "oz", gal: "gal", gals: "gal", gallon: "gal", gallons: "gal",
  ct: "ct", cnt: "ct", count: "ct", counts: "ct", slice: "ct", slices: "ct", in: "in", inch: "in", inches: "in", '"': "in", pk: "pack", pack: "pack", packs: "pack",
  bird: "bird", birds: "bird", "%": "%", percent: "%", kg: "kg", kilo: "kg", kilos: "kg", g: "g", gram: "g", grams: "g", ml: "ml", l: "l", liter: "l", liters: "l", litre: "l", qt: "qt", quart: "qt", quarts: "qt", pt: "pt", pint: "pt", pints: "pt",
});
const NUMBER: Record<string, number> = table({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifty: 50 });
const units = Object.keys(UNIT).filter((u) => /^\w/.test(u)).sort((a, b) => b.length - a.length).join("|");
const N = "(\\d+(?:\\.\\d+)?)";
const AMOUNT = new RegExp(`${N}(?: ?(?:-|to|or) ?${N})? ?-?(?:(${units})\\b\\.?|(#|%|"))`, "g");

interface Size {
  field: string;
  low: number;
  high: number;
  raw: string;
}

/** Takes the sizes out of a line of text and returns what's left. Each number stays with its own unit. */
function takeSizes(text: string): { sizes: Size[]; rest: string } {
  const sizes: Size[] = [];
  const add = (field: string, low: string | number, high: string | number, raw: string) => sizes.push({ field, low: +low, high: +high, raw: raw.trim() });
  let rest = ` ${fold(text)} `
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifty)(?=[ -](?:pound|ounce|gallon|inch|count|pack|lb|oz|gal|ct)s?\b)/g, (w) => String(NUMBER[w]));
  const take = (pattern: RegExp, keep: (m: string[]) => void) => {
    rest = rest.replace(pattern, (...m) => {
      keep(m as string[]);
      return " ";
    });
  };
  // "1/4 lb" and "1/2 gal" are one number.
  rest = rest.replace(new RegExp(`(?:\\b(\\d+)[ -])?\\b(?:(1)/([2348])|(2)/(3)|(3)/([48]))(?= ?-?(?:${units})\\b)`, "g"), (_, whole, ...m) => {
    const [a, b] = m.slice(0, 6).filter(Boolean).map(Number);
    return String(+(whole ?? 0) + +(a! / b!).toFixed(3));
  });
  // "6/#10", "6x10", "12/5 lb" and "4 x 10 lb" are how a case is written on an order sheet. A bare 10 is the can.
  take(new RegExp(`\\b(\\d+) ?[x×/] ?#? ?10\\b(?: ?(?:size )?cans?\\b)?(?! ?-?(?:${units}|#|%|"|\\d|\\.\\d))`, "g"), (m) => {
    add("case", m[1]!, m[1]!, m[0]!);
    add("can", 10, 10, m[0]!);
  });
  take(new RegExp(`\\b(\\d+) ?[x×/] ?(?=#|\\d+(?:\\.\\d+)? ?(?:${units}|#))`, "g"), (m) => add("case", m[1]!, m[1]!, m[0]!));
  take(/(?:# ?|\b(?:no|num|number)\b\.? ?)(\d+|ten)\b(?: (?:size )?cans?\b)?/g, (m) => add("can", m[1] === "ten" ? 10 : m[1]!, m[1] === "ten" ? 10 : m[1]!, m[0]!));
  take(/\b(\d+) ?(?:per|a|to a|\/) ?(?:case|cs)\b/g, (m) => add("case", m[1]!, m[1]!, m[0]!));
  take(/\bcases? of (\d+)\b/g, (m) => add("case", m[1]!, m[1]!, m[0]!));
  take(/\b(\d+) each\b/g, (m) => add("case", m[1]!, m[1]!, m[0]!));
  take(/\bpacks? of (\d+)\b/g, (m) => add("pack", m[1]!, m[1]!, m[0]!));
  take(/\bhalf[ -]gallons?\b/g, (m) => add("gal", 0.5, 0.5, m[0]!));
  // A turkey runs from 16 to 20 lb. A pack is one count or the other.
  take(AMOUNT, (m) => {
    const field = UNIT[m[3] ?? m[4]!]!;
    const pair = m[2] !== undefined;
    if (pair && !/or/.test(m[0]!)) add(field, m[1]!, m[2]!, m[0]!);
    else {
      add(field, m[1]!, m[1]!, m[0]!);
      if (pair) add(field, m[2]!, m[2]!, m[0]!);
    }
  });
  take(/\b(\d+) ?\/ ?(\d+)\b/g, (m) => {
    add("case", m[1]!, m[1]!, m[0]!);
    add("any", m[2]!, m[2]!, m[0]!);
  });
  take(/(?:^| )(\d+) ?(?:-|–|to) ?(\d+)(?= )/g, (m) => add("any", m[1]!, m[2]!, m[0]!));
  take(/(?:^| )(\d+(?:\.\d+)?)(?= )/g, (m) => add("any", m[1]!, m[1]!, m[0]!));
  return { sizes, rest };
}

/* ---------- one line of the list, ready to compare ---------- */

interface Ready<T> {
  item: T;
  at: number;
  title: string;
  nameWords: Set<string>;
  names: string[][];
  said: Set<string>;
  kinds: Set<string>;
  near: string[][];
  flavor: Set<string>;
  state?: State;
  sizes: Size[];
  pack: string;
  /** Every word printed on the row, one by one. */
  printed: Set<string>;
}

const written = (text: string) => WRITTEN.reduce((t, [from, to]) => t.replace(from, to), fold(text).replace(/&/g, " and "));
function split(text: string): string[] {
  return written(text).replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
}
const wordsOf = (text: string) => split(text).map(single);
const real = (text: string) => wordsOf(takeSizes(text).rest).filter((w) => !FILLER.has(w));

function ready<T extends Line>(item: T, at: number): Ready<T> {
  const nameWords = new Set(real(item.name));
  const names = item.names.map((n) => wordsOf(n));
  const pack = fold(item.pack ?? "");
  const { sizes } = takeSizes(`${item.name.replace(/, /g, " ; ")} ; ${item.says ?? ""} ; ${item.pack ?? ""}`.replace(/(\d) lb\. size can/, "$1 lb"));
  if (/10 lb\. size can/.test(pack)) sizes.push({ field: "can", low: 10, high: 10, raw: "" });
  return {
    item,
    at,
    title: wordsOf(item.name).join(" "),
    nameWords,
    names,
    said: new Set([...nameWords, ...names.flat(), ...(item.more ?? []).flatMap(wordsOf), ...(item.flavor ?? []), ...real(item.pack ?? ""), ...real(item.says ?? "")]),
    kinds: new Set(item.kinds ?? []),
    near: (item.near ?? []).map(wordsOf),
    flavor: new Set(item.flavor ?? []),
    state: item.state,
    sizes,
    pack,
    printed: new Set(fold(`${item.name} ${item.says ?? ""} ${item.pack ?? ""}`).split(/[^\p{L}]+/u).filter(Boolean).map(single)),
  };
}

/* ---------- foods that aren't here, and what a kitchen would look at next ---------- */

const PASTA = ["macaroni", "rigatoni", "medium-pasta-shells"];
const OILS = ["vegetable-oil-5-gallon", "vegetable-oil-1-gallon"];
const FISH = ["tuna-water-packed", "fish-sticks"];
const BEEF = ["beef-stew-meat-2-inch-cubes", "beef-top-round", "beef-patties", "beef-hot-links"];
const PORK = ["pork-link-sausage", "pullman-ham-cooked", "bacon-pre-cooked"];
const CHICKEN = ["chicken-thighs-frozen", "chicken-wings-frozen", "chicken-patties"];
const TURKEY = ["whole-turkey-16-to-20-lb", "ground-turkey", "turkey-roll"];
const LETTUCE = ["green-lettuce", "romaine-lettuce", "iceberg-lettuce"];
const SAUCES = ["tomato-sauce", "tomato-puree"];
const RED_CANS = ["whole-peeled-tomatoes", "tomato-puree", "tomato-sauce"];

/** Typed words, then the lines to offer, nearest first. An empty list means nothing here helps. */
const NEXT: [string, string[]][] = [
  // The island's own hot pepper isn't a bell pepper.
  ["boonie pepper", []], ["boonie", []], ["donne sali", []], ["donni sali", []], ["donne", []],
  ["tomato paste", ["tomato-puree", "tomato-sauce"]],
  ["diced tomato", RED_CANS], ["crushed tomato", RED_CANS], ["stewed tomato", RED_CANS], ["chopped tomato", RED_CANS],
  ["pasta sauce", SAUCES], ["spaghetti sauce", SAUCES], ["pizza sauce", SAUCES], ["marinara", SAUCES], ["ketchup", []],
  ...list("shrimp prawn salmon mahi squid crab lobster tilapia cod pollock snapper mackerel sardine catfish halibut swai trout scallop clam octopus oyster mussel").map((name): [string, string[]] => [name, []]),
  ["oyster sauce", []], ["clam chowder", ["soup-bowls-ready-to-eat-variety-pack"]],
  ["pork", PORK], ["beef", BEEF], ["chicken", CHICKEN], ["turkey", TURKEY], ["fish", FISH], ["seafood", FISH],
  ["pork belly", ["bacon-pre-cooked", "pork-link-sausage", "pullman-ham-cooked"]], ["ground pork", ["pork-link-sausage"]], ["pork sausage patty", ["pork-link-sausage"]], ["sausage patty", ["pork-link-sausage", "portuguese-sausage"]],
  ["ground beef", ["beef-patties", "beef-stew-meat-2-inch-cubes", "beef-top-round"]], ["minced beef", ["beef-patties", "beef-stew-meat-2-inch-cubes", "beef-top-round"]], ["hamburger meat", ["beef-patties", "beef-stew-meat-2-inch-cubes"]],
  ["ground chicken", ["chicken-patties", "chicken-thighs-frozen"]], ["ground meat", ["ground-turkey", "beef-patties"]], ["turkey burger", ["ground-turkey", "beef-patties"]],
  ["hot dog bun", []], ["hamburger bun", []], ["burger bun", []], ["rice krispie", []], ["rice chex", []],
  ["cheerio", ["oatmeal-regular"]], ["golden graham", ["oatmeal-regular"]], ["graham cracker", []], ["fiber one", []],
  ["chicken nugget", ["chicken-patties", "chicken-wings-frozen", "chicken-thighs-frozen"]],
  ["steak", ["beef-top-round", "beef-stew-meat-2-inch-cubes"]], ["brisket", ["beef-top-round", "beef-stew-meat-2-inch-cubes"]], ["short rib", ["beef-stew-meat-2-inch-cubes", "beef-top-round"]], ["ribeye", ["beef-top-round", "beef-stew-meat-2-inch-cubes"]], ["sirloin", ["beef-top-round", "beef-stew-meat-2-inch-cubes"]],
  ["spare rib", PORK], ["rib", ["beef-stew-meat-2-inch-cubes", "pork-link-sausage"]], ["drumstick", CHICKEN], ["meatball", ["beef-patties", "ground-turkey"]],
  ["chorizo", ["portuguese-sausage", "pork-link-sausage"]], ["longanisa", ["portuguese-sausage", "pork-link-sausage"]], ["longganisa", ["portuguese-sausage", "pork-link-sausage"]], ["bratwurst", ["frankfurters-8-inch-frozen", "beef-hot-links"]], ["pepperoni", ["salami-cooked"]], ["corn dog", ["frankfurters-8-inch-frozen"]], ["vienna sausage", ["frankfurters-8-inch-frozen", "pork-link-sausage", "beef-hot-links", "portuguese-sausage"]],
  ["cold cut", ["pullman-ham-cooked", "turkey-roll", "bologna-cooked", "salami-cooked"]], ["deli meat", ["pullman-ham-cooked", "turkey-roll", "bologna-cooked", "salami-cooked"]],
  ["white rice", ["brown-rice-enriched"]], ["jasmine rice", ["brown-rice-enriched"]], ["wild rice", ["brown-rice-enriched"]], ["sushi rice", ["brown-rice-enriched"]], ["sticky rice", ["brown-rice-enriched"]],
  ["spaghetti", PASTA], ["penne", PASTA], ["fettuccine", PASTA], ["linguine", PASTA], ["lasagna noodle", PASTA], ["fusilli", PASTA], ["rotini", PASTA], ["ziti", PASTA], ["bowtie", PASTA], ["angel hair", PASTA],
  ["macaroni cheese", ["macaroni"]], ["macaroni salad", ["macaroni"]],
  ["fries", ["potatoes"]], ["french fries", ["potatoes"]], ["hash brown", ["potatoes"]], ["tater tot", ["potatoes"]], ["mashed potato", ["potatoes"]], ["potato wedge", ["potatoes"]], ["sweet potato", ["potatoes"]], ["grape tomato", ["tomatoes", "whole-peeled-tomatoes"]],
  ["spinach", LETTUCE], ["kale", LETTUCE], ["arugula", LETTUCE], ["salad", [...LETTUCE, "tomatoes", "cucumbers"]], ["salad mix", LETTUCE], ["salad green", LETTUCE], ["mixed green", LETTUCE], ["fruit salad", ["fruit-cocktail"]], ["fruit cocktail syrup", ["fruit-cocktail"]], ["pear syrup", ["pear-halves"]], ["peach syrup", ["sliced-peaches"]], ["pineapple syrup", ["sliced-pineapple"]], ["pear halves syrup", ["pear-halves"]],
  ["potato salad", []], ["chicken salad", []], ["tuna salad", ["tuna-water-packed"]], ["egg salad", []],
  ["nectarine", ["sliced-peaches"]], ["tuna oil", ["tuna-water-packed"]], ["cantaloupe melon", ["cantaloupe"]],
  ["olive oil", OILS], ["canola oil", OILS], ["corn oil", OILS], ["peanut oil", OILS], ["soybean oil", OILS], ["sunflower oil", OILS], ["coconut oil", OILS], ["sesame oil", OILS], ["avocado oil", OILS], ["shortening oil", OILS],
  ["apple juice", ["orange-juice-100-unsweetened"]], ["pineapple juice", ["orange-juice-100-unsweetened"]], ["grape juice", ["orange-juice-100-unsweetened"]], ["cranberry juice", ["orange-juice-100-unsweetened"]], ["fruit juice", ["orange-juice-100-unsweetened"]], ["mango juice", ["orange-juice-100-unsweetened"]], ["orange soda", []],
  ["white sugar", ["brown-sugar", "powdered-sugar"]], ["granulated sugar", ["brown-sugar", "powdered-sugar"]], ["cane sugar", ["brown-sugar", "powdered-sugar"]],
  ["baking soda", ["baking-powder"]], ["potato starch", ["cornstarch"]], ["tapioca starch", ["cornstarch"]], ["corn flour", ["cornstarch"]],
  ["almond butter", []], ["cashew butter", []], ["nut butter", ["peanut-butter"]], ["peanut butter cup", []], ["corn syrup", ["imitation-maple-syrup"]], ["chocolate syrup", []],
  ["chicken soup", ["chicken-base", "soup-bowls-ready-to-eat-variety-pack", "cup-noodles-chicken"]], ["chicken noodle soup", ["cup-noodles-chicken", "soup-bowls-ready-to-eat-variety-pack"]], ["beef soup", ["beef-base", "soup-bowls-ready-to-eat-variety-pack", "cup-noodles-beef"]],
  ["tomato soup", ["soup-bowls-ready-to-eat-variety-pack"]], ["mushroom soup", ["soup-bowls-ready-to-eat-variety-pack"]], ["vegetable soup", ["soup-bowls-ready-to-eat-variety-pack"]],
  ["vegetable base", ["beef-base", "chicken-base"]], ["vegetable broth", ["beef-base", "chicken-base"]], ["fruit cup", ["fruit-cocktail"]], ["chicken bouillon", ["chicken-base"]], ["beef bouillon", ["beef-base"]],
  ["chili without bean", ["chili-con-carne"]], ["kidney bean", ["chili-with-beans", "pork-and-beans"]], ["black bean", ["pork-and-beans", "chili-with-beans"]], ["pinto bean", ["pork-and-beans", "chili-with-beans"]], ["navy bean", ["pork-and-beans"]], ["refried bean", ["pork-and-beans", "chili-with-beans"]], ["white bean", ["pork-and-beans"]], ["baked bean", ["pork-and-beans", "chili-with-beans"]], ["lima bean", ["cut-green-beans-frozen"]], ["coffee bean", []], ["bean sprout", []], ["soy bean", []], ["mung bean", []], ["jelly bean", []], ["vanilla bean", []],
  ["black pepper", []], ["dr pepper", []], ["white pepper", []], ["ground pepper", []], ["cayenne pepper", []], ["pepper mill", []], ["hot pepper", []], ["salt pepper", []], ["chili pepper", []], ["pepper spray", []],
  ["red onion", ["green-onions-siboyas-chamorro"]], ["yellow onion", ["green-onions-siboyas-chamorro"]], ["white onion", ["green-onions-siboyas-chamorro"]], ["sweet onion", ["green-onions-siboyas-chamorro"]], ["onion ring", []], ["chive", ["green-onions-siboyas-chamorro"]], ["shallot", ["green-onions-siboyas-chamorro"]], ["leek", ["green-onions-siboyas-chamorro"]],
  ["dried mango", []], ["red rice", []], ["ice cube", []], ["breakfast", ["oatmeal-regular", "bacon-pre-cooked", "pork-link-sausage"]], ["breakfast sausage", ["pork-link-sausage", "portuguese-sausage"]], ["cereal", ["oatmeal-regular"]], ["granola", ["oatmeal-regular"]],
  ["seltzer water", []], ["honeydew melon", ["honeydew"]], ["frozen berry", []], ["frozen fruit", ["fruit-cocktail", "sliced-peaches", "sliced-pineapple"]], ["fried rice", ["brown-rice-enriched"]], ["cauliflower rice", []], ["rice noodle", []], ["cup", []], ["paper cup", []], ["green tea", []],
  ["pork rind", []], ["fish sauce", []], ["fish cake", ["fish-sticks"]], ["fish ball", ["fish-sticks"]], ["fish fillet", ["fish-sticks"]], ["fish oil", []],
];

/** What a buyer means by a whole kind of food the list doesn't have a group for. */
const SETS: [RegExp, string[]][] = [
  [/\b(?:canned|tinned) vegetables?\b/, ["whole-peeled-tomatoes", "mushrooms-sliced", "olives-pitted"]],
  [
    /\bsalads? (?:stuff|things?|vegetables?|fixings?|fixins?|makings?|items?|bar (?:stuff|items?))\b|\b(?:stuff|things?|vegetables?|items?|everything|anything) (?:for|to make) (?:an? |the |our |my |some )?(?:\w+ )?salads?(?: bars?)?\b/,
    [...LETTUCE, "tomatoes", "cucumbers", "carrots", "celery", "red-cabbage", "green-onions-siboyas-chamorro", "green-bell-peppers", "red-bell-peppers", "yellow-bell-peppers", "orange-bell-peppers"],
  ],
];

const COLD: State[] = ["fresh", "frozen", "canned"];

/* ---------- spelling ---------- */

/** Vowels, and letters that sound alike, are half a slip: "baken" is bacon before it's baked. */
const ALIKE = ["ck", "sz", "iy", "ae", "ai", "ao", "au", "ei", "eo", "eu", "io", "iu", "ou", "cs"];
const swap = (a: string, b: string) => (a === b ? 0 : ALIKE.some((p) => p === a + b || p === b + a) ? 0.5 : 1);
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const doubled = a[i - 1] === a[i - 2] || b[j - 1] === b[j - 2] ? 0.5 : 1;
      let best = Math.min(last[j]! + (a[i - 1] === a[i - 2] ? 0.5 : 1), row[j - 1]! + (doubled === 0.5 && b[j - 1] === b[j - 2] ? 0.5 : 1), last[j - 1]! + swap(a[i - 1]!, b[j - 1]!));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2]! + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

/** The sound of a word without its vowels: "chikin" and "chkn" are both chicken, "wngs" is wings. */
const bones = (word: string) => single(word).replace(/ck/g, "k").replace(/(.)\1/g, "$1").replace(/(?!^)[aeiouy]/g, "");

/* ---------- the search ---------- */

interface Asked {
  words: string[];
  states: State[];
  sizes: Size[];
  boxes: string[];
}

const COLORS = new Set(list("red green yellow purple brown whole sliced peeled pitted seedless mixed assorted cooked precooked wheat mini unsweetened imitation enriched instant variety cut half lite sweet portuguese skinless lesssalt lowsalt fatfree lessfat lowfat noaddedsugar lightsyrup readytoeat waterpacked valuepack chamorro individual regular cube bird log"));

/** Ordinary words that say which one in front of a food: "Boston lettuce", "Polish sausage". None can turn a sentence into a no. */
const WHICH_ONE = new Set(list("dragon star passion italian polish french german spanish mexican korean japanese chinese thai filipino vietnamese indian greek swiss american canadian hawaiian english summer winter savoy holland boston blood rock tropical mountain"));

export function makeFinder<T extends Line>(items: readonly T[]) {
  const lines = items.map(ready);
  const byId = new Map(items.map((it) => [it.id, it]));
  const next = NEXT.map(([key, ids]) => ({
    key: wordsOf(key),
    ids: ids.map((id) => {
      const found = byId.get(id);
      if (!found) throw new Error(`No item called ${id}`);
      return found;
    }),
  })).sort((a, b) => b.key.length - a.key.length);

  const vocabulary = new Set(lines.flatMap((l) => [...l.names.flat(), ...l.nameWords, ...l.kinds, ...l.said]).filter((w) => !/^\d/.test(w)));
  const others = new Set([...lines.flatMap((l) => l.near.flat()), ...next.flatMap((n) => n.key), ...CUTS, ...FORMS, ...OTHER]);
  const known = (w: string) => vocabulary.has(w) || others.has(w) || ABSENT.has(w) || ABSENT.has(single(w)) || FILLER.has(w) || BOXES.has(w) || w in STATES || w in UNIT;

  /** For the kit's reader of foods to leave out: this site's foods, and the names it prints. */
  const isFood = (word: string) => (foods.has(word) || GROUP_WORDS.has(word)) && !new RegExp(`^(?:${PRINTED_FACTS}|seed)$`).test(word);
  const printed = items.flatMap((it) => [it.name, ...(it.says?.split(", ") ?? [])]);

  /** "Bacon: 5 cs" is a food. "Breakfast:" and "Produce:" only say what the next ones are. */
  const labelIsFood = (text: string) => [...listed].some((name) => name.includes(" ") && ` ${wordsOf(text).join(" ")} `.includes(` ${name} `)) || wordsOf(text).some((w) => !LABELS.has(w) && !describes(w) && (vocabulary.has(w) || ABSENT_FOODS.has(w) || OTHER.has(w) || STAPLES.has(w)));

  // The kit lets a longer word have one slip in it, and "brocoli" is a slip too. With a stray letter on the end, only a word spelled right still passes.
  // Typed twice, because one word alone is always a search to it.
  const kitKnows = (w: string) => unsureWords(`${w} ${w}`, () => false).length === 0;
  const everydays = new Map<string, boolean>();
  /** A word the kit knows from ordinary asking that isn't a food: "maybe", "tournament", "auntie". Never something to look up, or to say isn't here. */
  function everyday(w: string): boolean {
    const before = everydays.get(w);
    if (before !== undefined) return before;
    const now = w.length > 2 && !(w in CLAIMS) && ![w, single(w), single(`${w}s`)].some((x) => known(x) || FOODS.has(x)) && (SCENE.has(w) || (kitKnows(w) && (w.length < 5 || kitKnows(`${w}q`) || kitKnows(`${single(w)}q`))));
    if (everydays.size > 5000) everydays.clear();
    everydays.set(w, now);
    return now;
  }

  /** "Italian sausage", "dragon fruit": an ordinary word, but right in front of a food it says which one. */
  const namesKind = (w: string, after = "") => {
    const next = single(fold(after).replace(/[^\p{L}]/gu, ""));
    return WHICH_ONE.has(w) && next.length > 2 && (vocabulary.has(next) || FOODS.has(next) || ABSENT_FOODS.has(next));
  };

  const isStrange = (w: string) => /^\p{L}{3,}$/u.test(w) && !known(w) && !known(single(w)) && meant(single(w), false)[0] === single(w);
  const meanings = new Map<string, string[]>();
  /** What a word was meant to be: itself, the word it starts, or the nearest spelling. */
  function meant(word: string, last: boolean): string[] {
    if (known(word)) return [word];
    const key = `${word}${last ? "…" : ""}`;
    const before = meanings.get(key);
    if (before) return before;
    const now = spelled(word, last);
    // Every step of a word being typed lands here, so it's kept from growing for good.
    if (meanings.size > 5000) meanings.clear();
    meanings.set(key, now);
    return now;
  }

  function spelled(word: string, last: boolean): string[] {
    if (last) {
      const starts = [...vocabulary].filter((v) => v.startsWith(word));
      if (starts.length > 0) return starts;
    }
    // Two words typed as one.
    for (let i = 3; i <= word.length - 3; i += 1) {
      const pair = [single(word.slice(0, i)), single(word.slice(i))];
      if (pair.every((w) => vocabulary.has(w))) return [pair.join(" ")];
    }
    if (/\d/.test(word)) return [word];
    if (word.length > 2 && (!/[aeiouy]/.test(word) || word.length > 5)) {
      const same = [...new Set(lines.flatMap((l) => l.names.flat()))].filter((v) => v[0] === word[0] && v.length >= word.length - 1 && bones(v).length > 2 && bones(v) === bones(word));
      if (same.length > 0) return same;
    }
    if (word.length < 4) return [word];
    const allowed = word.length >= 7 ? 2 : 1;
    for (const pool of [vocabulary, others]) {
      const near = [...pool]
        .filter((v) => v.length > 2 && Math.abs(v.length - word.length) <= allowed + 1 && swap(v[0]!, word[0]!) < 1)
        .map((v) => ({ v, d: Math.min(slips(word, v), slips(word, `${v}s`)) }))
        .filter((r) => r.d <= allowed);
      const best = Math.min(...near.map((r) => r.d));
      if (near.length > 0) return near.filter((r) => r.d === best).map((r) => r.v);
    }
    if (last && word.length >= 5) {
      const starts = [...vocabulary].filter((v) => v.length > word.length && v[0] === word[0] && slips(word, v.slice(0, word.length)) <= 1);
      if (starts.length > 0) return starts;
    }
    return [word];
  }

  function read(query: string): Asked[] {
    const { sizes, rest } = takeSizes(query.replace(/^\s*(?:can|could|do|would) (?:you|i|we)\b/i, " "));
    const raw = split(rest);
    // "water melon" and "pea nut": two halves of one name.
    for (let i = 0; i + 1 < raw.length; i += 1) {
      const joined = single(raw[i]! + raw[i + 1]!);
      if (vocabulary.has(joined) && !(vocabulary.has(single(raw[i]!)) && vocabulary.has(single(raw[i + 1]!)))) raw.splice(i, 2, joined);
    }
    let readings: Asked[] = [{ words: [], states: [], sizes, boxes: [] }];
    raw.forEach((typed, i) => {
      const word = single(typed);
      if (FILLER.has(typed) || FILLER.has(word)) return;
      if (UNIT[typed] && raw.length > 0 && !/^(slice|in|pack|percent|bird)/.test(word)) {
        readings.forEach((r) => r.sizes.push({ field: UNIT[typed]!, low: 0, high: Infinity, raw: typed }));
        return;
      }
      const state = STATES[word];
      if (state) return void readings.forEach((r) => r.states.push(state));
      if (BOXES.has(word)) return void readings.forEach((r) => r.boxes.push(word));
      const options = meant(word, i === raw.length - 1 && !/\s$/.test(query));
      readings = readings.flatMap((r) =>
options.map((o) => ({ ...r, words: [...new Set([...r.words, ...o.split(" ")])] })),
      );
    });
    return readings;
  }

  /** `gaps` counts what was typed that the line doesn't say. */
  type Verdict = { kind: "match" | "near" | "flavor"; score: number; gaps: number; exactNear: boolean; own: boolean };

  function judge(line: Ready<T>, asked: Asked): Verdict | null {
    const typed = new Set(asked.words);
    const unsaid: string[] = [];
    let conflict = false;
    let missed = false;
    const phrase = Math.max(0, ...line.names.filter((n) => n.every((w) => typed.has(w))).map((n) => n.length));
    const kind = asked.words.some((w) => line.kinds.has(w));
    const nearWords = new Set(line.near.filter((n) => n.every((w) => typed.has(w))).flat());

    for (const state of asked.states) {
      if (line.state === state || line.said.has(state)) continue;
      if (line.state) conflict = true;
      unsaid.push(state);
    }
    for (const size of asked.sizes) {
      const fits = line.sizes.filter((s) => size.field === "any" ? s.field !== "%" : s.field === size.field);
      const exact = fits.some((s) => (size.high === Infinity ? true : s.low === size.low && s.high === size.high) || (size.field === "any" && size.low === size.high && (s.low === size.low || s.high === size.low)));
      if (exact) continue;
      if (fits.some((s) => s.low < s.high && size.low >= s.low && size.high <= s.high)) continue;
      missed = true;
      unsaid.push(size.raw);
    }

    // "Canned vegetables" isn't helped by fresh ones. "Canned corn" may be helped by frozen.
    if (conflict && phrase === 0) return null;

    if (asked.words.length === 0) {
      if (asked.boxes.length > 0 && !asked.boxes.every((b) => line.pack.includes(b))) return null;
      return missed || unsaid.length > 0 ? null : { kind: "match", score: 1, gaps: 0, exactNear: false, own: true };
    }

    const head = phrase > 0 || kind;
    let onlyNear = false;
    for (const word of asked.words) {
      if (line.kinds.has(word)) continue;
      if (head && line.said.has(word)) continue;
      if (nearWords.has(word)) onlyNear = true;
      else if (!head && line.flavor.has(word)) continue;
      else if (!head && COLORS.has(word) && line.said.has(word)) continue;
      else if ((head || nearWords.size > 0) && (FORMS.has(word) || (head && MEATS.has(word) && ANIMAL.some((k) => line.kinds.has(k))) || (line.said.has(word) && nearWords.size > 0))) unsaid.push(word);
      else return null;
    }
    const exact = line.title === [...asked.words].join(" ");
    const covers = [...line.nameWords].every((w) => typed.has(w));
    const score = (exact ? 500 : 0) + (covers ? 300 : 0) + phrase * 10 + (kind ? 2 : 0) - unsaid.length * 3 - (conflict ? 1 : 0);
    if (!head && nearWords.size === 0) {
      if (asked.words.some((w) => line.flavor.has(w))) return missed || unsaid.length > 0 ? null : { kind: "flavor", score, gaps: 0, exactNear: false, own: head };
      return unsaid.length > 0 ? null : { kind: "match", score: 1, gaps: 0, exactNear: false, own: head };
    }
    if (onlyNear || unsaid.length > 0) {
      const onlyState = unsaid.length === 0 || (phrase > 0 && conflict && unsaid.every((u) => COLD.includes(u as State)));
      return { kind: "near", score, gaps: unsaid.length, exactNear: onlyState, own: head };
    }
    return { kind: "match", score, gaps: 0, exactNear: false, own: head };
  }

  const none = (): Answer<T> => ({ matches: [], near: [], flavor: [] });

  function answer(asked: Asked): Answer<T> & { listed: boolean } {
    const rows = lines.flatMap((line) => {
      const verdict = judge(line, asked);
      return verdict ? [{ line, ...verdict }] : [];
    });
    const ordered = (kind: Verdict["kind"]) => rows.filter((r) => r.kind === kind).sort((a, b) => b.score - a.score || a.line.at - b.line.at);
    let matches = ordered("match");
    // "orange" is the fruit. The peppers that happen to be orange stay out of it.
    if (matches.some((r) => r.score > 1)) matches = matches.filter((r) => r.score > 1);
    const flavor = ordered("flavor").map((r) => r.line.item);
    if (matches.length > 0) {
      return {
        matches: matches.map((r) => r.line.item),
        near: ordered("near").filter((r) => r.exactNear).slice(0, 4).map((r) => r.line.item),
        flavor,
        listed: true,
      };
    }
    const typed = new Set(asked.words);
    const offer = next.find(({ key }) => {
      if (!key.every((w) => typed.has(w))) return false;
      const rest = asked.words.filter((w) => !key.includes(w));
      // A meat on its own only answers for its cuts. Everything else only stretches to size, color and cut.
      return rest.every((w) => FORMS.has(w) || (key.length === 1 && MEATS.has(key[0]!) && CUTS.has(w)) || (CUTS.has(w) && !OTHER.has(w)));
    });
    const close = ordered("near");
    // A named dish or cut has its own answer. Otherwise the line that only differs in how it comes.
    const useOffer = offer && (offer.key.length > 1 || close.length === 0 || asked.words.some((w) => !offer.key.includes(w) && CUTS.has(w) && !close.some((r) => r.line.said.has(w))));
    if (useOffer) return { ...none(), near: offer.ids, flavor, listed: false };
    // Red apples are closer to "green apples" than applesauce is.
    const own = close.filter((r) => r.own);
    const pool = own.length > 0 ? own : close;
    const fewest = Math.min(...pool.map((r) => r.gaps));
    return { ...none(), near: pool.filter((r) => r.gaps === fewest).slice(0, 4).map((r) => r.line.item), flavor, listed: false };
  }

  const merge = (all: Answer<T>[], key: "matches" | "near" | "flavor") => [...new Set(all.flatMap((a) => a[key]))];

  function once(query: string): Answer<T> {
    const readings = read(query).filter((r) => r.words.length + r.states.length + r.sizes.length + r.boxes.length > 0);
    if (readings.length === 0) return none();
    const all = readings.map(answer);
    const hits = all.filter((a) => a.listed);
    const best = hits.length > 0 ? hits : all;
    if (best.length === 1) return best[0]!;
    const matches = merge(best, "matches");
    const near = hits.length > 0 ? [] : merge(best, "near").slice(0, 4);
    return { matches: [...matches], near, flavor: hits.length > 0 ? merge(best, "flavor").filter((f) => !matches.includes(f)) : merge(best, "flavor") };
  }

  /** Every name a line goes by, as one string of single words. */
  const listed = new Set(lines.flatMap((l) => [l.title, l.title.replace(/ (?:frozen|cooked|precooked|enriched|regular)$/, ""), ...l.names.map((n) => n.join(" "))]));
  const titles = new Set(lines.map((l) => real(l.item.name).join(" ")));
  /** Foods the list prints as more than one: "Oranges", so "orange chicken" isn't two foods. */
  const plurals = new Set(lines.flatMap((l) => split(l.item.name).filter((w) => single(w) !== w).map(single)));
  const LONGEST = Math.max(...[...listed].map((n) => n.split(" ").length));

  /** Foods with nothing between them: "bananas oranges", "rice macaroni eggs". A new one starts wherever a listed name does. */
  function inARow(text: string): { found: T[][]; missed: string[] } | null {
    const all = split(takeSizes(text).rest);
    const words = all.map((typed, i) => ({ typed, word: meant(single(typed), false)[0]!, inside: i > 0 && /^(?:in|with|w|on)$/.test(all[i - 1]!) })).filter((w) => !FILLER.has(w.typed));
    const found: T[][] = [];
    /** "Apple juice", "beef franks": the first word only says what kind the second is. "Bananas oranges" and "bacon broccoli" are two foods. */
    let leads = false;
    const missed: string[] = [];
    let before: string[] = [];
    let other: string[] = [];
    const drop = () => {
      // "Toast coffee" is two. "Coconut milk" is one.
      if (other.length > 1 && other.every((w) => ABSENT_FOODS.has(single(w)) || STAPLES.has(single(w))) && !other.slice(1).some((w) => SECOND.has(single(w)))) missed.push(...other);
      else if (other.length > 0) missed.push(other.join(" "));
      other = [];
    };
    for (let at = 0; at < words.length; ) {
      let n = Math.min(LONGEST, words.length - at);
      const name = () => words.slice(at, at + n).map((w) => w.word).join(" ");
      while (n > 0 && !(listed.has(name()) && !(n === 1 && describes(name())))) n -= 1;
      if (n === 0) {
        const { typed, word } = words[at]!;
        // "Big potatoes": how it comes stays with the food after it.
        if (describes(word) && !OTHER.has(word)) before.push(typed);
        else {
          other.push(...before, typed);
          before = [];
        }
        at += 1;
        continue;
      }
      drop();
      // "Peaches in syrup" is still peaches.
      if (words[at]!.inside && found.length > 0) {
        at += n;
        continue;
      }
      const last = words[at + n - 1]!;
      const isLead = LEADS.has(last.word) || (last.typed === last.word && plurals.has(last.word));
      if (found.length === 0) leads = n === 1 && isLead;
      // "Big potatoes" are potatoes, and "cubes" after stew meat was about the stew meat. "White sugar" isn't here.
      const earlier = lines.filter((l) => found.at(-1)?.includes(l.item));
      while (before.length > 0 && (LOOKS.has(single(before[0]!)) || earlier.some((l) => l.said.has(single(before[0]!)))) && once(`${[...before, name()].join(" ")} `).matches.length === 0) before.shift();
      const { matches } = once(`${[...before, name()].join(" ")} `);
      if (matches.length > 0) found.push(matches);
      else missed.push([...before, ...words.slice(at, at + n).map((w) => w.typed)].join(" "));
      before = [];
      at += n;
    }
    drop();
    if (found.length === 2 && missed.length === 0 && leads && !found[1]!.some((it) => it.state === "fresh")) return null;
    if (found.length > 1) return { found, missed };
    // "Bacon eggs" is two foods, though only one is here. "Chicken sandwich" is one that isn't.
    const after = missed.length > 0 && listed.has(words[0]!.word) && missed.join(" ").split(" ").every((w) => !known(single(w)));
    if (found.length === 1 && !leads && after) return { found, missed };
    return found.length === 1 && missed.length > 0 && !leads && missed.every((m) => m.split(" ").every((w) => [w, single(w)].some((x) => ABSENT_FOODS.has(x) || STAPLES.has(x) || COLOR.test(x)))) ? { found, missed } : null;
  }

  function find(query: string): Answer<T> {
    if (query.trim() === "") return { ...none(), matches: [...items] };
    const found = once(query);
    // A name typed in full is that line, whatever else the words could mean.
    const name = wordsOf(query).join(" ");
    const named = lines.find((l) => l.title === name)?.item;
    if (named) return { ...found, matches: [named, ...found.matches.filter((it) => it !== named)], near: found.near.filter((it) => it !== named), flavor: found.flavor.filter((it) => it !== named) };
    // Two foods in one line: "apples and oranges", "ham, bacon".
    const parts = written(query).split(/\s*(?:,|;|\+|(?<!\d ?)\/|\band\b|\bor\b)\s*/i).filter((p) => real(p).length > 0 || takeSizes(p).sizes.length > 0);
    // One food's name inside the other's: "tomatoes and tomato sauce" is both.
    const inside = parts.map(real).some((a, i, all) => all.some((b, j) => i !== j && a.length > 0 && a.length < b.length && a.every((w) => b.some((x) => x.startsWith(w)))));
    const each = inside && !lines.some((l) => l.names.some((n) => n.join(" ") === name)) ? parts.map(once) : [];
    if (each.length > 1 && each.every((a) => a.matches.length > 0)) return { ...none(), matches: merge(each, "matches") };
    if (found.matches.length > 0) return found;
    const row = parts.length === 1 && split(query).length < 12 && (found.near.length === 0 || new Set(real(query)).size < real(query).length) && !isDish(query) ? inARow(query) : null;
    if (row && row.found.length > 1 && row.missed.length === 0) return { ...none(), matches: [...new Set(row.found.flat())], several: true };
    if (parts.length > 1 && !NEXT.some(([key]) => key === wordsOf(query).filter((w) => !FILLER.has(w)).join(" "))) {
      // "Chicken and beef base" is two bases.
      const shared = parts.at(-1)!.trim().split(" ").slice(1).join(" ");
      const spread = parts.map((p, i) => once(i < parts.length - 1 ? `${p} ${shared}` : p));
      const answers = shared && spread.every((a) => a.matches.length > 0) ? spread : parts.map(once);
      if (answers.every((a) => a.matches.length > 0)) return { ...none(), matches: merge(answers, "matches") };
      // In a list, or a sentence, what's here is shown.
      const some = answers.filter((a) => a.matches.length > 0);
      const allFoods = parts.every((p) => wordsOf(p).some((w) => foods.has(w) && !describes(w)));
      if (some.length > 0 && allFoods && found.near.length === 0) return { ...none(), matches: merge(some, "matches"), partly: true };
      if (found.near.length > 0) return found;
      const near = [...new Set([...merge(answers, "matches"), ...merge(answers, "near")])].slice(0, 4);
      if (near.length > 0 && answers.every((a) => a.matches.length + a.near.length > 0)) return { ...none(), near, flavor: found.flavor };
    }
    if (found.near.length > 0) return found;
    // Still typing the last word: hold on to what the rest found.
    const words = split(query);
    const last = words.at(-1)!;
    if (words.length > 1 && !/\s$/.test(query) && !known(single(last)) && [...vocabulary, ...others, ...ABSENT].some((v) => v.startsWith(last))) {
      const before = once(words.slice(0, -1).join(" "));
      if (before.matches.length > 0) return before;
    }
    return found;
  }

  /* ---------- whole sentences ---------- */

  const foods = new Set([...vocabulary, ...lines.flatMap((l) => l.near.flat()), ...next.flatMap((n) => n.key), ...CUTS, ...OTHER, ...ABSENT_FOODS]);
  const describes = (w: string) => FORMS.has(w) || COLORS.has(w) || w in STATES || BOXES.has(w);

  /** Takes the talk away and keeps the food, to look it up. What gets sent is never this. */
  function listen(query: string, keepAll = false): { text: string; talk: boolean; order: boolean } {
    let spoken = false;
    let order = DAY.test(query);
    let talk = false;
    let text = ` ${query.replace(/[?!]+/g, " ").replace(/\.(?=\s|$)/g, " ").replace(/\s+/g, " ")} `;
    const drop = (pattern: RegExp, ordered = false) => {
      text = text.replace(pattern, () => {
        spoken = true;
        order ||= ordered;
        return " ";
      });
    };
    // A date is never a size.
    drop(/\b(?:[1-9]|1[0-2])\/(?:1[3-9]|2\d|3[01])\b(?![\d/]| ?-?(?:lbs?|oz|pounds?|ounces?|gal|gallons?|ct|#))/g, true);
    drop(/\b20\d\d-\d\d?-\d\d?\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, true);
    drop(new RegExp(`\\b(?:by|on|before|until|till|due|after|starting|for|the)(?: the)? \\d{1,2}/\\d{1,2}\\b(?! ?-?(?:${units})\\b)`, "g"), true);
    drop(new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b20[2-3]\\d\\b`, "g"), true);
    drop(/\b\d{1,2}(?::\d\d)? ?(?:am|pm)\b|\b\d{1,2}:\d\d\b/g);
    // Neither is money, or how a price is counted.
    drop(/\$ ?\d+(?:[.,]\d+)*(?: ?(?:\/|per|a|each) ?(?:lbs?|pounds?|oz|kg|cases?|box|each|piece)\b)?|\b\d+(?:\.\d+)? ?(?:dollars?|bucks|usd|cents)\b/g);
    drop(/(?<!\d ?)\b(?:per|by the) (?:lbs?|pounds?|oz|ounces?|kg|kilos?|gal|gallons?|pieces?|slices?|unit)\b/g);
    drop(/\b(?:expiration|expiry|best by|use by|sell by|shelf life|container|delivery|shipping|arrival) ?(?:dates?)?\b/g);
    drop(new RegExp(`\\b(?:for|about|around|feeds?|feeding|serves?) \\d+\\b(?! ?-?(?:${units}|per|cases?|/|x)\\b)`, "g"), true);
    drop(/\b(?:for |about |around |feed(?:ing)? )*\d+(?: ?(?:-|to) ?\d+)? ?(?:people|guests|folks|pax|persons?|ppl|kids|children|students|plates|staff|employees|patients|rooms|covers|days?|weeks?|months?)\b/g, true);
    // "bacon x 3", "12 x tomato sauce", "qty 4". "12 x 5 lb" is a pack.
    drop(new RegExp(`\\bx ?\\d{1,3}\\b(?! ?(?:-|\\/|x|\\.|${units}|#|%|"))(?: ?cases?\\b)?|\\b\\d{1,3} ?x (?=[a-z]{3,})(?!(?:${units})\\b)|\\b(?:qty|quantity)\\b[ :.]*\\d{1,3}\\b|\\(\\d{1,3}\\)`, "g"), true);
    // How many to order isn't a pack size: "10 cases of romaine", "6 cans". "24 per case" and "case of 24" are.
    drop(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty|dozen|couple|few)(?: (?:more|extra|additional))?(?: of)? cases?\b(?: of(?! \d))?/g, true);
    drop(/\b(?:\d+ |two |three |four |five |a |half a )?dozens?\b(?: of(?! \d))?/g, true);
    drop(/\bfor (?:a |an |the |my |our |making )?(?:soups?|salads?|sandwich(?:es)?|stew|breakfast|lunch|dinner|dessert|bbq|barbecue|frying|baking|cooking|sushi|tacos?|kelaguen)\b/g);
    drop(/(?<!# ?|\bno |\bnum |\bnumber )\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|dozen|couple|few) (cans|boxes|bags|sacks|cartons?|bottles|jars|tubs|heads|bunches|pieces|pcs|ea|pallets?)\b(?: of(?! \d))?|\b(?:1|one|an?|another) (?:can|box|bag|sack|bottle|jar|tub|head|bunch|piece|pc)\b(?: of(?! \d))?/g, true);
    drop(/\b\d+ ?(?:lbs?|pounds?|kilos?|kg)\.? of\b/g, true);
    // "3 honeydews" is a count. So far nothing is being left out, so "free" is about money.
    drop(new RegExp(`(?<![#./×x-] ?|\\b(?:no|num|number|of)\\.? )\\b\\d{1,3} (?!(?:${units}|per|each|to|or|x|cans?|cases?|a|size)\\b)(?=[a-z]{3,})`, "g"), true);
    drop(/\bfree\b/g);
    drop(/\b(?:send|bring|need|want|take|get) (?:us |me )?\d{1,3}(?= *(?:$|[,;]|please|pls|more|on (?:the|your|my|mon|tue|wed|thu|fri|sat|sun)))/g, true);
    drop(/\b(?:around|at|before|after|by) \d{1,2}(?= *(?:$|[,.;]|today|tomorrow|please|pls))/g);
    drop(/\b(?:around|at|before|after|by|during) (?:breakfast|lunch|dinner|closing|opening)(?: ?time)?\b/g);
    text = text.replace(/\b(?:pack|case|carton) sizes?\b|\bsizes?(?= (?:is|are|do|does|the)\b)/g, " ");
    drop(/\b(?:(?:in|out of) stock|net \d+|(?:you|u|still|usually) (?:have |keep )?stock(?:ed|ing)?)\b/g);
    const words = text.trim().split(" ").filter(Boolean);
    // One word by itself is a search, even an ordinary one: "ready", "packed".
    const isTalk = (w: string, after: string) => TALK.has(w) || TOPICS.has(w) || (words.length > 1 && everyday(w) && !namesKind(w, after));
    const kept = words.filter((raw, i) => {
      const w = raw.replace(/[^\p{L}\p{N}#%"/.,-]/gu, "");
      const bare = w.replace(/[^\p{L}]/gu, "");
      const after = words[i + 1] ?? "";
      if (bare === "can" && (i === 0 || TALK.has(after))) return (talk = true), false;
      if (/^(?:number|no|num)$/.test(bare) && /^(?:\d|ten)/.test(after)) return true;
      if (/\d/.test(w) || !isTalk(bare, after)) return true;
      // "Beef base", "party wings": some of these words also belong to a food.
      if (vocabulary.has(single(bare)) && !["order", "special"].includes(bare)) return true;
      if (!QUIET.has(bare)) talk = true;
      return false;
    });
    text = kept.join(" ");
    spoken ||= talk;
    if (!spoken) return { text, talk, order };
    // In a sentence, a word that isn't a food or a way it comes is only more talk.
    text = kept
      .filter((raw) => {
        const bare = single(raw.replace(/[^\p{L}-]/gu, ""));
        if (!bare || /\d/.test(raw) || FILLER.has(bare) || bare in UNIT || /^(?:and|or)$/.test(bare)) return true;
        if (LOOSE.has(bare)) return false;
        // "Mandarin": it says which kind, so it can't be lost on the way.
        if (keepAll && (isStrange(bare) || ABSENT.has(bare))) return true;
        return wordsOf(raw).some((w) => foods.has(w) || describes(w) || (!ABSENT.has(w) && meant(w, false).some((m) => m.split(" ").every((x) => foods.has(x) || describes(x)))));
      })
      .join(" ");
    return { text, talk, order };
  }

  /** Names printed with a comma or an "or" in them, as one run of words, so a row pasted from the page stays one food. */
  const printedNames = items
    .filter((it) => /,| or | and /.test(it.name))
    .sort((a, b) => b.name.length - a.name.length)
    .map((it): [RegExp, string] => [new RegExp(`${it.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/, /g, ",?\\s+")}(?!\\s+${it.name.split(",")[0]!.toLowerCase()})`, "gi"), (/ or /.test(it.name) ? it.name.split(",")[0]! : it.name.replace(/,/g, "")).toLowerCase()]);
  const asOneName = (query: string) => printedNames.reduce((text, [name, plain]) => text.replace(name, plain), query);

  const wholeList = (q: string) => /^\W*(?:what|which) (?:(?:all|else|other|kinds? of|types? of|sort of) )*(?:(?:food|item|product|thing|stuff|good)s? )*(?:do|can|does) (?:you|u|i|we|they|pacific produce) (?:guys )?(?:have|sell|carry|offer|stock|supply|get|buy|order)\W*$/.test(q);

  /** "96% fat-free", "less salt", "no sugar added": the few claims some records do print. Null when nothing here prints one. */
  function claimed(text: string): Pick<Heard<T>, "matches" | "near"> | null {
    const words = split(text);
    const claim = words.find((w) => w in CLAIMS);
    if (!claim || claim === "healthy") return null;
    const percent = takeSizes(text).sizes.find((s) => s.field === "%");
    const food = takeSizes(words.filter((w) => !(w in CLAIMS)).join(" ")).rest.replace(/\b(?:percent|than|or|and)\b/g, " ").trim();
    let among = lines;
    if (split(food).some((w) => !FILLER.has(w) && !FILLER.has(single(w)))) {
      const found = find(`${food} `);
      const all = [...found.matches, ...found.near, ...found.flavor];
      among = lines.filter((l) => all.includes(l.item));
    } else if (claim === "noaddedsugar") return null;
    // "96% fat-free" is low in fat. "30% fat-free" isn't.
    const mostly = (l: Ready<T>) => claim === "lowfat" && l.said.has("fatfree") && l.sizes.some((s) => s.field === "%" && s.low >= 90);
    const close = among.filter((l) => mostly(l) || CLAIMS[claim]!.some((w) => l.said.has(w)));
    if (close.length === 0) return null;
    // "96% fat-free" isn't fat-free, so a claim typed without its number is only close.
    const exact = close.filter((l) => l.said.has(claim) && (percent ? l.sizes.some((s) => s.field === "%" && s.low === percent.low) : claim !== "fatfree"));
    return exact.length > 0 ? { matches: exact.map((l) => l.item), near: [] } : { matches: [], near: [...close.filter((l) => l.said.has(claim)), ...close.filter((l) => !l.said.has(claim))].map((l) => l.item) };
  }

  /** The way in from the page. */
  const hear = (typed: string): Heard<T> => {
    const read = notThose(respelled(tidy(typed)), hearTidied(typed));
    const talk = (w: string) => /\d/.test(w) || FILLER.has(fold(w)) || SMALL_WORDS.has(fold(w)) || BOXES.has(single(fold(w))) || fold(w) in UNIT || /^(?:cs|no|not|and|or|but|also|plus|send|bring|get|got|me|us|for|some|cases?)$/i.test(w);
    // "Tuna, but not in oil"
    const oil = read.without?.filter((name) => /^in /i.test(name)) ?? [];
    const food = oil.length > 0 ? real(typed.slice(0, typed.toLowerCase().indexOf(oil[0]!))).filter((w) => foods.has(w) && !describes(w)).at(-1) : undefined;
    return {
      ...read,
      ...(read.unlisted && { unlisted: [...new Set(read.unlisted.map((name) => asTyped(name, typed, talk)))] }),
      ...(oil.length > 0 && { without: read.without!.filter((name) => !oil.includes(name)), ...(food && { ways: oil.map((how) => `${food} ${how}`) }) }),
      ...(read.without?.length && { mixed: [...read.matches, ...read.near].some((it) => MIXED.has(it.id)) }),
    };
  };
  /**
   * Two noes that no row prints. "Sweet corn, not regular corn" turns down the plain one, so only a corn that says "sweet" stays.
   * "Beef, not ground" leaves the patties and the links off too: no record says they're whole cuts.
   */
  function notThose(words: string, read: Heard<T>): Heard<T> {
    if (read.kind !== "foods") return read;
    const off = regularNo(words);
    const ground = groundNo(words);
    if (!off && !ground) return read;
    const stays = (it: T) => !off?.(it) && !ground?.(it);
    const [matches, near] = [read.matches.filter(stays), read.near.filter(stays)];
    if (matches.length === read.matches.length && near.length === read.near.length) return read;
    const held = [...new Set([...(read.held ?? []), ...[...read.matches, ...read.near].filter((it) => !off?.(it) && ground?.(it))])];
    if (matches.length + near.length === 0) return read.unlisted?.length ? { kind: "none", matches: [], near: [], unlisted: read.unlisted } : { kind: "need", matches: [], near: [] };
    return { ...read, matches, near, exact: read.exact?.filter(stays), held, refused: true };
  }
  function regularNo(words: string): ((it: T) => boolean) | null {
    const noes = [...words.matchAll(REGULAR)].map((found) => {
      const food = wordsOf(found[1]!).map(single).filter((w) => !FILLER.has(w));
      const last = food.at(-1);
      if (!last || !foods.has(last)) return null;
      // The kind they do want: the "sweet" in "sweet corn".
      const front = wordsOf(words.replace(REGULAR, " ; "));
      const kinds = front.flatMap((w, i) => (single(front[i + 1] ?? "") === last && !FILLER.has(w) && !SMALL_WORDS.has(w) && !BOXES.has(single(w)) && !(w in UNIT) && !/\d/.test(w) ? [single(w)] : []));
      return { food, kinds };
    });
    const real = noes.filter((one) => one !== null);
    if (real.length === 0) return null;
    return (it) =>
      real.some(({ food, kinds }) => {
        const name = wordsOf(it.name).map(single);
        if (!food.every((w) => name.includes(w))) return false;
        const says = wordsOf(`${it.name} ${it.says ?? ""}`).map(single);
        return kinds.length > 0 ? !kinds.some((kind) => says.includes(kind)) : says.every((w) => food.includes(w) || w in STATES || /^(?:regular|whole|kernel|cut|fresh|frozen|canned)$/.test(w));
      });
  }
  function groundNo(words: string): ((it: T) => boolean) | null {
    const noes = [...words.matchAll(NOT_GROUND)].map((found) => (found[1] && !/^(?:meat|cut|one|kind|type|stuff)/i.test(found[1]) ? single(fold(found[1])) : ""));
    if (noes.length === 0) return null;
    const rest = ` ${wordsOf(words.replace(NOT_GROUND, " ; ")).map(single).join(" ")} `;
    return (it) =>
      UNSAID_CUT.has(it.id) &&
      noes.some((animal) => {
        if (!animal) return true;
        if (![...wordsOf(it.name).map(single), ...it.names.flatMap((name) => wordsOf(name).map(single)), ...(MAY_HOLD[it.id] ?? [])].includes(animal)) return false;
        // "Beef patties, no ground beef": they asked for the patties by name.
        return !rest.includes(` ${wordsOf(it.name.replace(/, .*$/, "")).map(single).join(" ")} `);
      });
  }
  const hearTidied = (typed: string): Heard<T> => {
    // A "please" or a "thanks" on either end doesn't change which of these it is.
    const own = greeted(typed).replace(/(?<=\p{L}{2})[\s,]+(?:please|pls|plz)\W*$/iu, "");
    const please = greeted(typed).slice(own.length);
    const next = nextWish(own);
    if (next) return next;
    const words = howHeavy(respelled(tidy(own)));
    const other = otherThan(words);
    const others = other && hearOthers(other);
    if (others) return others;
    const version = FOR_HEALTH.test(words) ? null : versionOf(words);
    if (version) return hearVersion(version);
    const read = onlyThose(words, lastCheck(words, hearWords(words + please)));
    return read.kind === "need" && !read.unsure && !read.diet ? (unknownNo(words) ?? onlyUnlisted(words) ?? read) : read;
  };

  /** "Apples, no pears, oranges", and "apples, no pears, oranges and grapes", which could be yes or no to the last two. */
  function nextWish(typed: string): Heard<T> | null {
    if (FOR_HEALTH.test(typed)) return null;
    const after = afterNo(tidy(typed));
    if (!after) return null;
    const { head, no, rest, items: wishes } = after;
    // "No frozen carrots, fresh ones" points back at the carrots.
    if (!head && (/ ones?$/i.test(rest) || (wishes.length > 1 && hearWords(typed).kind === "foods"))) return null;
    if (!wishes.every((one) => real(one).length > 0 && real(one).every((w) => foods.has(single(w)) || FOODS.has(single(w)) || known(single(w))) && !wordsOf(one).every((w) => FILLER.has(w) || SMALL_WORDS.has(w)))) return null;
    const own: Heard<T> = head ? hear(head) : { kind: "foods", matches: [], near: [] };
    if (own.kind !== "foods" && !own.unlisted?.length) return null;
    const theirs = [...own.matches, ...own.near];
    const plain = wishes.length === 1 && !real(rest.replace(/ (?:ones?|kinds?|types?)$/i, "")).every(describes) && !real(rest).some((w) => ALLERGENS.has(single(w))) && !rowsFor(rest).some((it) => theirs.includes(it));
    const front = head ? `${head}, ${no}` : no;
    const yes = `${front}, plus ${rest}`;
    if (plain) return hear(yes);
    // Until they say, it's a no to every one of them.
    const never = [front, ...wishes.map((one) => `no ${one}`)].join(", ");
    return { ...hear(never), choose: { what: rest, yes, no: never } };
  }

  /** "No bananas, 3 cs mango": what they want isn't on the list, and that's all there is to say. */
  function onlyUnlisted(words: string): Heard<T> | null {
    if (FOR_HEALTH.test(words)) return null;
    const rest = words.replace(/(^|[,;.\n])\s*(?:and |but )?(?:no|not|without|skip) [^,;.\n]+(?=[,;.\n]|$)/giu, "$1").replace(/^[\s,;.]+|[\s,;.]+$/g, "");
    if (rest === words.trim() || !/\p{L}{3}/u.test(rest)) return null;
    const read = hear(rest);
    return read.kind === "none" && read.unlisted?.length && read.unlisted.every((name) => real(name).some((w) => FOODS.has(single(w)) || foods.has(single(w)))) ? read : null;
  }

  /** "Rice, no xyzzy": nobody here knows what that is, so the rice stays and anything it could be inside of is held back. */
  function unknownNo(words: string): Heard<T> | null {
    if (FOR_HEALTH.test(words) || IN_GENERAL.test(words)) return null;
    let odd = false;
    const rest = words.replace(/(^|[\s,;.]+)(?:and |but )?(?:no|not|without|skip) (?:the |any )?(\p{L}{3,})(?=\s*(?:$|[,;.\n]))/giu, (all, _start: string, word: string) => {
      const low = fold(word);
      // Breading is on some of the mixed ones and on nothing else.
      if (!/^bread(?:ing|ed)$/.test(low) && (known(low) || known(single(low)) || foods.has(single(low)) || REFUSABLE.has(single(low)) || everyday(low) || TALK.has(low) || SMALL_WORDS.has(low))) return all;
      odd = true;
      return "";
    });
    if (!odd || !hasFood(rest)) return null;
    const read = hear(rest);
    if (read.kind !== "foods" || read.unsure) return null;
    const stays = (it: T) => !MIXED.has(it.id);
    const held = [...read.matches, ...read.near].filter((it) => !stays(it));
    const [matches, near] = [read.matches.filter(stays), read.near.filter(stays)];
    return matches.length + near.length === 0 ? null : { ...read, matches, near, exact: read.exact?.filter(stays), held: [...(read.held ?? []), ...held], leftover: true };
  }

  const HOW_IT_COMES = list("yellow orange green purple white brown frozen fresh canned whole sliced ground cooked");
  /** "No porck" is "no pork", and it holds back the same rows. With a no in it, every word is put right before anything decides what may stay. */
  function respelled(typed: string): string {
    // "Peppers, only yelow": a color or a state one slip out still says which ones.
    const text = !ONLY_THAT.test(typed) && refusals(typed).refused.length === 0 ? typed : typed.replace(/(?<![\p{L}'’-])\p{Ll}{4,}(?![\p{L}'’-])/gu, (word) => {
      if (known(word) || known(single(word)) || foods.has(single(word)) || FOODS.has(single(word)) || everyday(word) || isBrand(word)) return word;
      const near = HOW_IT_COMES.filter((how) => how[0] === word[0] && Math.abs(how.length - word.length) <= 1 && slips(word, how) <= 1);
      return near.length === 1 ? near[0]! : word;
    });
    if (refusals(text).refused.length === 0 && !ruledSomethingOut(written(text)) && !ALL_BUT.test(text)) return text;
    const out = [...refusals(text).refused.flat(), ...wordsOf(ALL_BUT.exec(text.trim())?.[1] ?? "")];
    return text.replace(/\p{L}{3,}/gu, (word, at: number) => {
      const low = fold(word);
      if (!out.some((w) => single(low) === w || (low.startsWith(w) && low.length - w.length < 4)) || ALSO_REJECTS.has(low) || TALK.has(low) || SMALL_WORDS.has(low)) return word;
      if (known(low) || known(single(low)) || foods.has(single(low)) || REFUSABLE.has(single(low)) || FOODS.has(single(low)) || saysSkip(low) || SCENE.has(low) || NAMED.has(low) || /^\p{Lu}/u.test(word) && at > 0 && isBrand(word)) return word;
      const right = [nearest(low), nearest(single(low))].sort((a, b) => Number(a.length === 0) - Number(b.length === 0))[0]!;
      // "Oranges" is the fruit, and "orange" could be a color.
      return right.length > 0 ? right.map((food) => (/[^s]s$/.test(low) && !food.endsWith("s") ? food.replace(/(?<=ch|sh|x|o)$/, "e").concat("s") : food)).join(" or ") : word;
    });
  }
  /** "Ground turkey 10 lbs", when no record gives that food a size: it's how much they want, and the row is still the one they named. */
  function howHeavy(text: string): string {
    return text.replace(/[^,;\n/.]+/g, (bit) => {
      const food = bit.replace(/(?<![\d./-])\b\d{1,4} ?(?:lbs?\b|pounds?\b|#)(?: of\b)?/i, " ");
      if (food === bit || /\d ?(?:lb|#|-)/i.test(food) || /\b[1-4] ?(?:lb|#)/i.test(bit)) return bit;
      const { matches, near } = find(`${food.replace(HELLO, "").trim()} `);
      return matches.length > 0 && [...matches, ...near].every((it) => !it.pack) ? food.replace(/ +/g, " ") : bit;
    });
  }

  /** What a mixed food could have in it, and then every food there's a word for. */
  const INSIDE_FOOD = new Set([...ALLERGENS, ...SEASONING, ...ORDERED, ...list(`${VEGETABLES} ${FRUITS}`)]);
  const REFUSABLE = new Set([...foods, ...INSIDE_FOOD]);
  const putRightAs = new Map<string, string[]>();
  /** The foods one slip away, the ones on this list first. */
  function nearest(word: string): string[] {
    const before = putRightAs.get(word);
    if (before) return before;
    const allowed = word.length >= 7 ? 2 : 1;
    let now: string[] = [];
    for (const pool of [vocabulary, INSIDE_FOOD, REFUSABLE]) {
      const near = [...pool].filter((v) => v.length > 2 && (!describes(v) || ALLERGENS.has(v)) && (word.length > 3 || v.length === 4) && Math.abs(v.length - word.length) <= allowed + 1 && swap(v[0]!, word[0]!) < 1).map((v) => ({ v, d: Math.min(slips(word, v), slips(word, `${v}s`)) }))
        // Four letters are one slip from too many other words, so only a letter left out, doubled or swapped counts.
        .filter(({ v, d }) => d <= allowed && (word.length > 4 || d < 1 || v.length === word.length + 1 || [...v].sort().join() === [...word].sort().join()));
      const best = Math.min(...near.map(({ d }) => d));
      now = near.filter(({ d }) => d === best).map(({ v }) => v);
      if (now.length > 0) break;
    }
    // A word the kit knows from ordinary talk, one letter from a food, is that word.
    if (now.length > 3 || (now.length > 0 && everyday(word) && !now.some((v) => ALLERGENS.has(v)))) now = [];
    if (putRightAs.size > 5000) putRightAs.clear();
    putRightAs.set(word, now);
    return now;
  }

  /** "No bananas thanks. What other fruits?" is the rest of the group the bananas are in. */
  function hearOthers({ kind, not }: { kind: string; not: string }): Heard<T> | null {
    const words = `${kind}, no ${not}`;
    const read = lastCheck(words, hearWords(words));
    if (read.kind !== "foods" || read.unsure || read.diet || read.matches.length === 0) return null;
    const groups = new Set(rowsFor(not).map((it) => (it as { group?: string }).group));
    const same = (it: T) => groups.size === 0 || groups.has((it as { group?: string }).group);
    const matches = read.matches.filter(same);
    return matches.length === 0 ? null : { ...read, matches, exact: matches, near: [], held: read.held?.filter(same), whole: true, byGroup: true };
  }

  /** "Spam not lite": the record says "lite or 25% less salt", so it's said in full and they're the ones to confirm it. */
  function hearVersion({ id, called, rest }: { id: string; called: string; rest: string }): Heard<T> {
    const it = byId.get(id)!;
    const brand = /^spam$/i.test(called);
    const either = `${brand ? it.name.replace(/^Luncheon meat/, "Spam") : it.name}${it.pack ? `, ${it.pack.replace(/\.$/, "")}` : ""}`;
    const others = hasFood(rest) ? hear(rest) : null;
    return others?.kind === "foods" ? { ...others, either, eitherBrand: brand, several: true, leftover: true } : { kind: "need", matches: [], near: [], either, eitherBrand: brand };
  }

  /** "Raw bacon only": a row that's only close isn't what they'll take. */
  function onlyThose(words: string, read: Heard<T>): Heard<T> {
    if (read.kind !== "foods" || read.unsure || !ONLY_THAT.test(words)) return read;
    const bits = words.split(/[,;\n]+|\.(?=\s|$)|\s(?:and|&|\+)\s/i).filter((bit) => /[\p{L}\d]/u.test(bit));
    const wants = bits.map((bit, i) => {
      const own = bit.replace(/\bbut (?=only\b)/i, "").replace(ONLY_THAT, " ").replace(/\s+/g, " ").trim();
      const strict = ONLY_THAT.test(bit);
      // "Rice, white only"
      const food = (bits[i - 1] ?? "").replace(ASKING, "").replace(HOW_MANY, "").trim();
      // "Patties, chicken only" is chicken patties.
      const merged = strict && i > 0 && food !== "" && (!hasFood(own) || (real(food).length === 1 && listed.has(real(`${own} ${food}`).join(" "))));
      return { strict, merged, own: merged ? `${own} ${food}` : own };
    });
    const heard = wants.filter((_, i) => !wants[i + 1]?.merged).map(({ strict, own }) => ({ strict, own, found: hearWords(own) }));
    // "Party snacks, popcorn only": the popcorn is the one snack they'll take, so the rest of the snacks go.
    const picked = heard.filter(({ found, strict }, i) => !strict && heard.slice(i + 1).some((later) => later.strict && later.found.matches.length > 0 && later.found.matches.length < found.matches.length && later.found.matches.every((it) => found.matches.includes(it))));
    const fits = new Set(heard.filter((one) => !picked.includes(one)).flatMap(({ strict, found }) => [...found.matches, ...(strict ? [] : found.near)]));
    /** Everything the food could mean, whether it's what they'll take or not. */
    const about = new Set(heard.filter((one) => one.strict || picked.includes(one)).flatMap(({ own, found }) => [...found.matches, ...found.near, ...rowsFor(own)]));
    const stays = (it: T) => fits.has(it) || (heard.length > 1 && !about.has(it));
    const [matches, near] = [read.matches.filter(stays), read.near.filter(stays)];
    if (matches.length === read.matches.length && near.length === read.near.length) return read;
    const lost = heard.filter(({ strict, found }) => strict && found.matches.length === 0 && found.near.length > 0).map(({ own }) => own.replace(ASKING, "").replace(HOW_MANY, "").replace(/[\s,]*(?:please|pls|thanks)?\W*$/i, ""));
    const unlisted = [...new Set([...(read.unlisted ?? []), ...lost])];
    if (matches.length + near.length === 0) return unlisted.length > 0 ? { kind: "none", matches: [], near: [], unlisted } : { kind: "need", matches: [], near: [] };
    return { ...read, matches, near, exact: read.exact?.filter(stays), unlisted, refused: true };
  }

  /** Everything a row prints, and each other name it goes by, with where the company says that line comes from. */
  const printedOn = new Map(
    items.map((it) => {
      const line = lines.find((l) => l.item === it)!;
      const about = [it.pack, it.says, line.state, ...(it.kinds ?? [])].filter(Boolean).join(", ");
      const from = SEAFOOD_ROWS.has(it.id) ? "Asia Asian" : /\b(?:beef|chicken|pork|bacon|ham)\b/i.test(it.name) ? "United States US USA American America" : "";
      return [it, [it.name, ...it.names].map((name) => `${name}, ${about}, ${from}`)] as const;
    }),
  );
  const joined = items.flatMap((it) => [it.name, ...it.names]).filter((name) => /^[a-z ]+ and [a-z ]+$/i.test(name));
  /** The check knows words, not sentences. So a few shapes are put plainly before it reads them. */
  const forTheCheck = (words: string) =>
    joined
      .reduce((text, name) => text.replace(new RegExp(`\\b${name}\\b`, "gi"), name.replace(/ and /i, " ")), greeted(words))
      // "Romaine had bad news so none": what they're turning down is the food in it.
      .replace(/([^,;\n]+?),? so (?:none|not (?:that|those|them))\b/gi, (_, about: string) => `no ${wordsOf(about).filter((w) => foods.has(single(w))).join(" ")}`)
      // "Stew: beef, potatoes. Not canned stew": the first word is the dish, and it isn't on the order.
      .replace(/^\s*(?:for )?([a-z]+)\s*:(?=[^]*\b(?:no|not|without)\b[^,.;\n]*\b\1\b)/i, "");
  const isAFood = (word: string) => foods.has(single(word)) && !describes(single(word));
  /** True when the row prints what these words say no to. "No vegetables" isn't about the oil, and "no oranges" isn't about the juice. */
  const saidNoTo = (words: string, it: T, typing = false) => {
    const text = forTheCheck(words);
    const about = /\boil\b/i.test(it.name) ? text.replace(/\bvegetables\b/gi, " ") : /\bjuice\b/i.test(it.name) ? text.replace(/\boranges\b/gi, " ") : text;
    return printedOn.get(it)!.some((printed) => ruledOut(about, printed, typing));
  };
  /**
   * "Cabbage, no red. Peppers, no green", "canned peaches, tomatoes not canned": a no that describes goes with the food beside it, so green cabbage and the canned peaches stay.
   * A no on its own ("peaches, tomatoes, no canned"), or one that names a food, counts for all of them.
   */
  function eachFood(words: string): ((it: T) => boolean) | null {
    // "Sausage, not the pork ones, and 3 cs bacon": which sausage, and no word about the bacon.
    const WHICH_ONES = /\b(?:no|not) (?:the )?[a-z]+ ones\b/i;
    const said = words.replace(/, *(?:but )?(?=(?:no|not) (?:the )?[a-z]+ ones\b)/gi, " ").split(/[.,;\n]+(?:\s+|$)|(?<= (?:no|not|without) [a-z ]+?),? (?:and|&) (?=[^,.;\n]+ (?:no|not|without) )/i).filter((one) => one.trim() && !/^\W*(?:hi|please|pls|thanks|thank you|tnx|thx)\W*$/i.test(one));
    // "Cabbage, no red": the no follows its food after a comma, when each sentence has one food.
    const sentences = words.split(/[.;\n]+(?:\s+|$)/).filter((one) => one.trim() && !/^\W*(?:hi|please|pls|thanks|thank you|tnx|thx)\W*$/i.test(one));
    for (const bits of [sentences, said]) {
      const parts = bits.map((one) => ({ one, ...refusals(one), rows: hearWords(one) })).map((part) => ({ ...part, own: part.refused.length > 0 && part.wanted.size > 0 })).filter(({ refused, rows }) => refused.length > 0 || rows.kind === "foods");
      if (parts.length < 2 || !parts.some(({ own }) => own) || !parts.every(({ own, refused, rows }) => (own || refused.length === 0 ? rows.kind === "foods" && !rows.unsure : bits === said))) continue;
      const everyones = parts.filter(({ own, refused }) => refused.length > 0 && (!own || refused.flat().some(isAFood))).filter(({ own, one }) => !own || !WHICH_ONES.test(one));
      return (it) => {
        const theirs = parts.filter(({ rows }) => [...rows.matches, ...rows.near].includes(it));
        // "Chili with beans, chili no beans, one case each" is both.
        const withIt = theirs.some(({ one, own }) => !own && / with /i.test(one));
        return theirs.some(({ one }) => !saidNoTo(one, it)) && (withIt || !everyones.some(({ one }) => saidNoTo(one, it)));
      };
    }
    return null;
  }
  /** The kit's own check, after everything above: a row that prints what they said no to is never shown, however it got here. */
  function lastCheck(words: string, read: Heard<T>, typing = false): Heard<T> {
    if (read.kind !== "foods") return read;
    const shown = [...read.matches, ...read.near];
    if (!shown.some((it) => saidNoTo(words, it, typing))) return read;
    const stays = eachFood(words) ?? ((it: T) => !saidNoTo(words, it, typing));
    const [matches, near] = [read.matches.filter(stays), read.near.filter(stays)];
    if (matches.length === read.matches.length && near.length === read.near.length) return read;
    if (matches.length + near.length === 0) return { kind: "need", matches: [], near: [] };
    return { ...read, matches, near, exact: read.exact?.filter(stays), refused: true };
  }

  /** "Don't cancel the bananas, keep the kiwi" is both. */
  const stillWanted = (words: string) => {
    const kept = words.replace(/\b(?:don['\u2019]?t|do not|never) (?:cancel|drop|skip|remove|forget|leave out)(?: the| my| our)? (?=\p{L})/giu, "");
    return kept === words ? words : kept.replace(/\bkeep (?:the |my |our )?(?=\p{L})/giu, "");
  };
  const hearWords = (words: string): Heard<T> => {
    const { text, no, strict } = inPlain(justThis(underHeading(stillWanted(words))));
    const read = eachItsOwn(text) ?? hearPlain(text, no);
    // "You sent kiwi instead of bananas" is about a delivery that came wrong. Nothing in it is an order.
    if (read.kind === "foods" && /\b(?:sent|gave|got|received|delivered|came|brought)\b[^.;!?\n]*\b(?:instead of|rather than)\b/i.test(words) && !/\b(?:need|want|send|please|pls|can|could|\d+ ?(?:cs|cases?))\b/i.test(words)) return { kind: "need", matches: [], near: [] };
    // "No romaine 10 lb": the size is the romaine's. It doesn't ask for everything else that comes in 10 lb.
    const [, turnedDown] = /^\s*(?:no|not|without) ([^,.;:\n\d]+?) #?\d[\d.]* ?(?:lbs?|pounds?|oz|ounces?|gal|gallons?|ct|count|cs|cases?)?\.?(?: cans?)?[\s.!]*$/i.exec(greeted(words).replace(/[\s,]+(?:please|pls)\W*$/i, "")) ?? [];
    if (turnedDown && read.kind === "foods" && ![...read.matches, ...read.near].some((it) => wordsOf(turnedDown).some((w) => wordsOf([it.name, ...it.names].join(" ")).includes(w)))) return { kind: "need", matches: [], near: [] };
    return strict ? nothingElse(read, text) : read;
  };

  /** Every name a row goes by, the way it's typed. */
  const plainWords = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const names = items.map((it) => ({ it, said: [it.name, ...it.names, ...(it.more ?? []), ...(it.kinds ?? [])].map((name) => ` ${plainWords(name)}`) }));
  const begins = (text: string): T[] => {
    const own = plainWords(text.replace(HOW_MANY, ""));
    return own ? names.filter(({ said }) => said.some((name) => name.includes(` ${own}`))).map(({ it }) => it) : [];
  };

  /**
   * The same search while they're still typing. "Straw" may be on its way to a listed name, so the beginning of one is a match.
   * With a "no" in front of the last word nothing is added: what the reader takes off is off at once.
   */
  // "Cup no" is on its way to "cup noodles". Where it is a no, `hear` has already checked it.
  /** A row can be tapped between two keys, so while they type nothing shows that the whole reading would leave out. */
  const hearTyping = (typed: string): Heard<T> => {
    const words = respelled(tidy(typed));
    const soFar = notThose(words, lastCheck(words, hearSoFar(words === typed ? typed : words), true));
    if (soFar.kind !== "foods" || (refusals(words).refused.length === 0 && !ONLY_THAT.test(words))) return soFar;
    const whole = hear(typed);
    if (whole.kind !== "foods") return soFar;
    const stays = (it: T) => whole.matches.includes(it) || whole.near.includes(it);
    const [matches, near] = [soFar.matches.filter(stays), soFar.near.filter(stays)];
    return matches.length + near.length === 0 ? whole : { ...soFar, matches, near, exact: soFar.exact?.filter(stays) };
  };
  const hearSoFar = (words: string): Heard<T> => {
    const heard = hear(words);
    if (heard.kind === "list") return heard;
    // The longest ending that begins a name: "bacon, luncheon meat, lite or". The beginning of a name turns nothing down, even when it stops at "instant no".
    const starts = [0, ...[...words.matchAll(/[,;\n]\s*|\s(?:and|&)\s+/gi)].map((found) => found.index + found[0].length)];
    const from = starts.find((at) => begins(words.slice(at)).length > 0);
    const before = words.slice(0, from);
    if (from === undefined || (before.trim() && (ruledSomethingOut(written(before)) || saysNo(before)))) return heard;
    const theirs = begins(words.slice(from));
    const sure = heard.kind === "foods" && !heard.unsure ? heard : null;
    const rest = sure || !before.trim() ? sure : hear(before);
    const kept = rest?.kind === "foods" && !rest.unsure ? rest : null;
    const matches = [...new Set([...(kept?.matches ?? []), ...theirs])];
    return { ...(kept ?? {}), kind: "foods", matches, near: (kept?.near ?? []).filter((it) => !matches.includes(it)), exact: kept?.exact ?? [], byGroup: false };
  };

  /** "No rice, just brown rice" is the second one. "No shortening, just Crisco" says no to the very thing it asks for, so a person reads it. */
  function justThis(text: string): string {
    const [, lead = "", refused = "", wanted = ""] = /^([^]*?[,.;\n]\s*)?\s*(?:no|not)(?: any| more| the)? ([^,.;:\n\d]{2,40}?),? (?:just|only)(?: the)? ([^.;:\n]{2,60}?)(?:[\s,]+(?:please|pls))?[\s.!]*$/i.exec(greeted(text).replace(/^\W*(?:please|pls)\b[\s,]*/i, "")) ?? [];
    if (!refused || !wanted) return text;
    const [theirs, ours] = [refused, wanted].map((food) => find(`${food} `)).map(({ matches, near }) => (matches.length > 0 ? matches : near)) as [T[], T[]];
    if (theirs.length === 0 || ours.length === 0 || !ours.every((it) => theirs.includes(it))) return text;
    const more = wordsOf(wanted).filter((w) => !wordsOf(refused).includes(w));
    const kind = ours.length < theirs.length || (wordsOf(refused).every((w) => wordsOf(wanted).includes(w)) && more.some((w) => !foods.has(w) || describes(w)));
    return kind ? `${lead}${wanted}, no substitutes` : `${lead}no ${refused}`;
  }

  /** "Carrots no frozen and pineapple no canned": each no is about the food it follows. */
  function eachItsOwn(text: string): Heard<T> | null {
    const found = /^([^,.;:\n]+? (?:no|not|without) [^,.;:\n]+?),? (?:and|&) ([^,.;:\n]+? (?:no|not|without) [^,.;:\n]+)$/i.exec(text.trim());
    if (!found || FOR_HEALTH.test(text)) return null;
    const [one, two] = [hearPlain(found[1]!, []), hearPlain(found[2]!, [])];
    const reads = [one, two];
    if (reads.some((read) => read.unsure || read.diet || !(read.only || (read.kind === "foods" && read.matches.length + read.near.length > 0)))) return null;
    const both = (key: "matches" | "near" | "exact") => [...new Set(reads.flatMap((read) => read[key] ?? []))];
    if (both("matches").length + both("near").length === 0) return null;
    const out = [one, two].flatMap((read, i) => (read.only ? [found[i + 1]!.replace(/ (?:no|not|without) .*$/i, "").replace(HOW_MANY, "")] : []));
    return { kind: "foods", matches: both("matches"), near: both("near"), exact: both("exact"), several: true, leftover: true, refused: true, lost: out, unsaid: reads.flatMap((read) => read.unsaid ?? []), without: reads.flatMap((read) => read.without ?? []), held: reads.flatMap((read) => read.held ?? []) };
  }

  /** "No substitutes": the close rows go, and a food that only had those is named as not on the list. */
  function nothingElse(read: Heard<T>, text: string): Heard<T> {
    if (read.kind !== "foods" || read.unsure || read.near.length === 0) return read;
    const itself = (part: Part) => find(`${part.raw.replace(HOW_MANY, "").replace(/\b\d+(?:\.\d+)? ?(?:lbs?|oz|cs|cases?)?\b/gi, " ").trim()} `);
    const parts = inParts(text).map((part) => ({ name: part.raw.replace(HOW_MANY, "").trim(), found: itself(part) }));
    const near = read.near.filter((it) => parts.some(({ found }) => found.matches.includes(it)));
    const lost = parts.filter(({ found }) => found.matches.length === 0 && found.near.some((it) => read.near.includes(it))).map(({ name }) => name);
    const unlisted = [...new Set([...(read.unlisted ?? []), ...lost])];
    if (read.matches.length + near.length === 0) return unlisted.length > 0 ? { kind: "none", matches: [], near: [], unlisted } : read;
    return { ...read, near, unlisted };
  }

  const hearPlain = (text: string, no: string[]): Heard<T> => {
    const { typed, unsaid } = howItComes(text);
    const all = allBut(typed);
    if (all) return all;
    const read = readTwice(typed);
    const away = swappedAway(typed);
    if (read.kind === "need" || read.kind === "none") {
      // "Swap the bananas for lobster": what they want instead has no row, and that's the answer.
      const instead = away.length > 0 && read.kind === "need" ? readTwice(withoutSwaps(typed, () => false).wanted) : null;
      return (read.unsure ? null : instead?.kind === "none" && instead.unlisted?.length ? instead : onlyThatWay(typed)) ?? read;
    }
    if (read.kind !== "foods") return read;
    // The record prints the syrup.
    const syrup = read.without?.includes("syrup") ? onlyThatWay(typed) : null;
    if (syrup?.only) return syrup;
    const told = sayLeftOut(read, [...no, ...away, ...(read.without ? [] : eachOf(KIND_BUT.exec(typed)?.[1] ?? ""))]);
    if (unsaid.length === 0) return told;
    // The food is here, and no record says that about it. So it's as close as this list gets.
    const rows = new Set(unsaid.flatMap((one) => one.rows));
    const others = told.matches.filter((it) => !rows.has(it));
    return { ...told, matches: others, exact: told.exact?.filter((it) => !rows.has(it)), near: [...told.matches.filter((it) => rows.has(it)), ...told.near], leftover: true, unsaid: [...new Set(unsaid.map((one) => one.word))] };
  };

  const inPlain = (words: string) =>
    plainly(words, {
      isFood: hasFood,
      isExact: (bit) => split(bit).some((w) => foods.has(single(w)) && !describes(single(w))),
      isGoods,
      isBrand,
      isListed: (food) => listed.has(real(food).join(" ")),
      hasRow: (food) => find(`${food} `).matches.length + find(`${food} `).near.length > 0,
      comesOther: (food, how) => inParts(food).some((part) => onePart(part).matches.some((it) => !comes(lines.find((l) => l.item === it)!, how))),
    });

  const plainName = (it: T) => it.name.replace(/, .*$/, "").replace(/ \(.*\)$/, "");
  /** "We left out Bananas", and only when it's so: something of ours came off, and no row that's left is called that. */
  function sayLeftOut(read: Heard<T>, foodsOut: string[]): Heard<T> {
    if (foodsOut.length === 0 || read.unsure) return read;
    const left = [...read.matches, ...read.near];
    const leftOut = foodsOut.map((food) => food.replace(HOW_MANY, "")).flatMap((food) => {
      const named = find(`${food} `);
      const gone = (named.matches.length > 0 ? named.matches : named.near).filter((it) => !left.includes(it));
      const words = real(food);
      if (gone.length === 0 || words.length === 0 || left.some((it) => words.every((w) => wordsOf(it.name).includes(w)))) return [];
      return gone.length < 3 ? gone.map(plainName) : [food.charAt(0).toUpperCase() + food.slice(1)];
    });
    return leftOut.length > 0 ? { ...read, leftOut: [...new Set(leftOut)], without: undefined } : read;
  }

  /** "Everything except onions": all the rest, with anything that could have some in it left off and named. */
  function allBut(text: string): Heard<T> | null {
    const said = ALL_BUT.exec(text.trim())?.[1];
    if (!said || FOR_HEALTH.test(text)) return null;
    const out = new Set<T>();
    const held = new Set<T>();
    const leftOut: string[] = [];
    for (const one of eachOf(said)) {
      const words = real(one);
      const name = words.join(" ");
      const how = words.length === 1 && isHow(words[0]!) ? words[0]! : null;
      const kind = /^(?:any )?(?:the )?(meats?|vegetables|veggies|fruits?|canned (?:goods|food|stuff)|pantry(?: items| goods)?|snacks|pasta|poultry|produce|rice and pasta)$/i.test(one.trim());
      if (!how && !kind && (words.length === 0 || !hasFood(one) || (words.includes("pork") && name !== "pork bean" && name !== "pork") || (words.some((w) => ALLERGENS.has(w)) && !listed.has(name)) || (words.length === 1 && ALLERGENS.has(words[0]!)))) return null;
      const rows = how ? lines.filter((l) => comes(l, how)).map((l) => l.item) : kind ? readTwice(one) : find(`${one} `);
      // "Onions" are only the green ones here.
      const own = name === "pork" ? lines.filter((l) => l.kinds.has("pork") || l.said.has("pork")).map((l) => l.item) : Array.isArray(rows) ? rows : [...rows.matches, ...(kind || rows.matches.length === 0 ? rows.near : [])].filter((it) => !/\b(?:ground|minced)\b/i.test(one) || UNSAID_CUT.has(it.id));
      if (own.length === 0) return null;
      const meat = kind && /meat/i.test(one);
      own.forEach((it) => out.add(it));
      // "Oranges" isn't the orange peppers. The juice has them in it, so it's left off and named.
      if (!how && !kind) meantBy(one).filter((it) => !own.includes(it) && !(words.includes("orange") && it.id.endsWith("peppers"))).forEach((it) => held.add(it));
      for (const { item: it, said: has } of lines) {
        const inside = MAY_HOLD[it.id];
        if (meat && (inside?.has("meat") || inside?.has("anything") || (!SEAFOOD_ROWS.has(it.id) && [...has].some((w) => MEATS.has(w))))) held.add(it);
        if (kind || how || !inside) continue;
        if (inside.has("anything") ? !words.some((w) => SWEETS.has(w)) : words.some((w) => inside.has(w)) && words.every((w) => inside.has(w) || describes(w))) held.add(it);
      }
      // "Fruit snacks" after "anything but fruit": the word is in its name.
      const said = split(one).join(" ");
      for (const it of items) if (said && ` ${split(it.name).join(" ")} `.includes(` ${said} `)) held.add(it);
      leftOut.push(...(own.length < 4 ? own.map(plainName) : [how ? `${how} foods` : GROUPED.test(one) ? `the ${one.trim()} group` : one.trim()]));
    }
    const left = items.filter((it) => !out.has(it) && !held.has(it));
    if (left.length === 0) return null;
    return { kind: "foods", matches: left, near: [], exact: left, whole: true, byGroup: true, refused: true, leftOut: [...new Set(leftOut.map((name) => (name.startsWith("the ") ? name : name.charAt(0).toUpperCase() + name.slice(1))))], held: [...held].filter((it) => !out.has(it)) };
  }

  /** "Pineapple, not canned", when canned is the only way it's listed. Says so, and what to ask about. */
  function onlyThatWay(text: string): Heard<T> | null {
    const own = text.replace(HELLO, "").replace(/^\s*(?:\d+ ?(?:cs|cases?|bx|box(?:es)?|bags?|lbs?|cans?)? ?(?:of )?|(?:do (?:you|u) have|(?:i |we )?(?:need|want)|got|looking for|send(?: us| me)?) (?:any |some |the )?)+/i, "").replace(/[\s,.!?]*(?:\b(?:please|pls|thanks|thank you|thx|tnx)\b[\s.!?]*)*$/i, "");
    if (FOR_HEALTH.test(text) || /[\n;:]/.test(own)) return null;
    const but = /^([^,]+?),? (?:but )?(?:not|no|without|nothing|non) (?:the |any |in |on |from )*([^,]+?)(?: (?:ones?|kinds?|types?|stuff|please))*$/i.exec(own);
    const just = but ? null : (/^([^,]+?),? only$/i.exec(own) ?? /^(?:only|just) ([^,]+)$/i.exec(own) ?? /^([^,]+? )only( [^,]+)$/i.exec(own));
    const typed = but?.[1]!.replace(/ only$/i, "") ?? `${just?.[1] ?? ""}${just?.[2] ?? ""}`;
    if (!typed.trim() || inParts(typed).length !== 1) return null;
    const all = split(typed).filter((w) => !FILLER.has(w));
    // "Mixed vegetables" and "fruit cocktail" are names, so "mixed" isn't a way they come.
    const named = all.flatMap((_, from) => all.slice(from).map((__, more) => all.slice(from, from + more + 2))).filter((bit) => bit.length > 1 && !bit.some(isHow) && listed.has(bit.map(single).join(" "))).sort((a, b) => b.length - a.length)[0] ?? [];
    const ways = but ? split(but[2]!).filter((w) => !FILLER.has(w)) : all.filter((w) => !named.includes(w) && (describes(single(w)) || isHow(w) || w === "sodium"));
    const noun = (but ? all : all.filter((w) => !ways.includes(w))).join(" ");
    if (ways.length === 0 || !noun || ways.some((w) => (ALLERGENS.has(single(w)) && !/\bwhole[- ]?wheat\b/i.test(own)) || single(w) === "pork" || (SEASONING.has(single(w)) && !/\bin\b|\bsyrup$/i.test(own)))) return null;
    // "Bananas no bananas" isn't about which bananas.
    if (but && wordsOf(but[1]!).every((w) => wordsOf(but[2]!).includes(w))) return null;
    // "Canned peaches, no can" can't be both.
    if (but && ways.some((w) => isHow(w) && all.some((x) => x.startsWith(w) || w.startsWith(x)))) return null;
    const found = find(`${noun} `);
    // "Onions" are only the green ones here.
    const rows = found.matches.length === 0 && found.near.length === 1 ? found.near : found.matches;
    const called = found.matches.length === 0 && rows.length > 0 ? asSaid(rows[0]!) : (typed.toLowerCase().match(/[\p{L}'’-]+/gu) ?? []).filter((w) => !FILLER.has(w) && (but || !ways.includes(w))).join(" ");
    if (rows.length === 0 && but) {
      // "Canned corn, not creamed": the corn is here as close as it gets, and it isn't creamed.
      const other = found.near.filter((it) => !ways.some((w) => (isHow(w) ? lines.find((l) => l.item === it)!.state === w : saidOf(it).has(single(w)) || saidOf(it).has(w))));
      const [asked, no] = [all.filter(isHow), ways[0]!];
      if (other.length > 0 && ways.every((w) => describes(single(w)) || isHow(w))) return { kind: "foods", matches: [], near: other, refused: true };
      // "Canned corn, not frozen", and frozen is all there is.
      if (found.near.length > 0 && other.length === 0 && asked.length === 1 && ways.length === 1 && isHow(no)) return { kind: "need", matches: [], near: [], only: { listed: `${no} ${all.filter((w) => !isHow(w)).join(" ")}`, ask: asked[0]! } };
    }
    if (rows.length === 0) {
      const alone = readTwice(but ? typed.trim() : noun);
      return alone.kind === "none" && alone.unlisted?.length ? alone : null;
    }
    // "No green or red" is no to either of them.
    const each = but ? but[2]!.split(/\s*(?:[&/]|\b(?:and|or|nor)\b)\s*/i).map((bit) => split(bit).filter((w) => !FILLER.has(w))).filter((bit) => bit.length > 0) : [ways];
    const is = (it: T) => each.some((bit) => bit.every((w) => (isHow(w) ? comes(lines.find((l) => l.item === it)!, w) : saidOf(it).has(single(w)) || saidOf(it).has(w))));
    const left = rows.filter((it) => (but ? !is(it) : is(it)));
    if (left.length > 0) {
      // "Canned fruit, no cherries" may be about what's in it.
      if (ways.some((w) => !isHow(w) && (FOODS.has(single(w)) || ABSENT_FOODS.has(single(w))) && !rows.some((it) => split(it.name).includes(single(w))))) return null;
      if (!but || !ways.every((w) => describes(single(w)) || isHow(w) || /^(?:bone|kernel|cob|seed|skin|peel)s?$/.test(w))) return null;
      // "Corn cob, not kernels": the kernels are a row of their own, so the "no" is done with.
      const another = lines.some((l) => !rows.includes(l.item) && ways.every((w) => saidOf(l.item).has(single(w))) && wordsOf(noun).some((w) => foods.has(w) && !describes(w) && l.said.has(w)));
      if (left.length < rows.length || another) return { kind: "foods", matches: left, near: [], exact: left, refused: true };
      // No record says it either way. A size might be the printed one, so that stays a question.
      return (left.some((it) => it.pack) || /\bone\b/i.test(own)) && /\b(?:big|bigger|large|jumbo|small|smaller|little|mini)\b/i.test(own) ? null : { kind: "foods", matches: [], near: left, leftover: true, refused: true, unsaid: [ways.join(" ")] };
    }
    // "10 lb. can or log" is listed both ways.
    if (rows.some((it) => /\bcan or\b/.test(it.pack ?? "")) && ways.some(isHow)) return null;
    const [how] = ways;
    const state = ways.length === 1 && isHow(how!);
    const now = lines.find((l) => l.item === rows[0])!.state;
    // "Ham, no logs" is about the box it comes in, and "the records only list logs ham" says nothing.
    if (ways.some((w) => BOXES.has(single(w)) || single(w) === "log")) return null;
    const said = each.map((bit) => bit.map((w) => STATES[single(w)] ?? w).join(" ")).join(" and ");
    const listing = !but ? (state ? `${now} ${called}` : [...new Set(rows.map(asSaid))].join(", ").replace(/, (?=[^,]*$)/, " and ")) : called.split(" ").some((w) => ways.includes(w)) ? called : said.endsWith("syrup") && rows.every((it) => it.says === "Light syrup") ? `${called} in light syrup` : /\bin (?:the )?\S+(?: \S+)?$/i.test(own) ? `${called} in ${said}` : `${said} ${called}`;
    if (!but && (rows.length > 5 || (state && !rows.every((it) => lines.find((l) => l.item === it)!.state === now)) || (state && !now))) return null;
    return { kind: "need", matches: [], near: [], only: { listed: listing, ask: but ? all.find((w) => isHow(w) && w !== how) || (state && OTHERWISE[how!]) || `other ${called.split(" ").some((w) => ways.includes(w)) ? noun : called}` : state ? said : `${said} ${called}` } };
  }
  const saidOf = (it: T) => {
    const l = lines.find((one) => one.item === it)!;
    return new Set([...l.said, ...l.nameWords, ...l.printed]);
  };
  /** "Peas, frozen" is "frozen peas" in a sentence. */
  const asSaid = (it: T) => it.name.replace(/ \(.*\)$/, "").replace(/^([^,]+), (frozen|cooked|pre-cooked|sliced|pitted|whole wheat|water-packed)$/, "$2 $1").replace(/, .*$/, "").toLowerCase();

  /** Any food at all, on this list or not. */
  const isGoods = (words: string) => hasFood(words) || split(words).some((w) => [w, single(w)].some((x) => FOODS.has(x) || ABSENT_FOODS.has(x) || SEAFOOD.has(x)));

  /** Whether their words in the sheet name another food than the one they picked, or turn that one down for another. */
  /** "No onions please", about beef patties: a no to what's inside, and the patties stay. */
  const asksInside = (words: string, item: T): boolean => {
    if (!MIXED.has(item.id) || saidNoTo(words, item)) return false;
    const own = lines.find((l) => l.item === item)!.said;
    return FOR_HEALTH.test(words) || refusals(respelled(tidy(words))).refused.flat().some((w) => (INSIDE_FOOD.has(w) || INSIDE_FOOD.has(single(w)) || FOODS.has(single(w))) && !own.has(single(w)));
  };

  const namesAnother = (words: string, picked: { item?: T; about?: string }): false | "another" | "no" => {
    // "Also 2 cs kiwi" and "is this good with rice" keep it. "Make that kiwi" doesn't.
    const own = words.replace(CHANGES_TO, " ").replace(WHAT_FOR, " ").replace(/\s+/g, " ").trim();
    const no = ruledSomethingOut(written(own));
    // "Not lite", about the row that's lite or 25% less salt: it's still that row, and the version is theirs to confirm.
    if (picked.item && versionOf(`${picked.item.names[0]}, ${tidy(own)}`)?.id === picked.item.id) return false;
    if (picked.item && (saidNoTo(own, picked.item) || saidNoTo(respelled(tidy(own)), picked.item))) return "no";
    // "Not this one", "actually, something else instead"
    if (picked.item && turnsAway(words, picked.item.name, printedOn.get(picked.item)![0]) && ![picked.item.name, ...picked.item.names].some((name) => ` ${wordsOf(own).join(" ")} `.includes(` ${wordsOf(name).join(" ")} `))) return "another";
    if (!isGoods(own) || (!no && KEEPS_IT.test(own))) return false;
    const heard = hear(own);
    if (heard.kind === "list" || heard.kind === "question") return false;
    const shown = heard.matches.length > 0 ? heard.matches : heard.near;
    // "No bananas please", about the bananas they picked.
    if (no && picked.item && shown.length === 0) {
      const called = wordsOf(picked.item.name).filter((w) => foods.has(w) && !describes(w));
      if (split(own).some((w) => called.includes(single(w)))) return "no";
    }
    const about = picked.item ? [picked.item] : rowsFor(picked.about ?? "");
    if (about.length === 0 || shown.some((it) => about.includes(it))) return false;
    // "2 cs bananas and some shrimp" still names what they picked.
    if (picked.item && !no && inParts(own).some((part) => onePart(part).matches.includes(picked.item!))) return false;
    return shown.length > 0 || heard.unlisted?.some((name) => isGoods(name)) ? "another" : false;
  };
  const rowsFor = (about: string) => {
    const { matches, near } = hear(about);
    return [...matches, ...near];
  };

  /**
   * "Tuna not in oil" is the one packed in water, and the record says so. "Bacon but not smoked" is about something no record says.
   * Either way the words are done with, and the food is looked up without them.
   */
  function howItComes(text: string): { typed: string; unsaid: { word: string; rows: T[] }[] } {
    const unsaid: { word: string; rows: T[] }[] = [];
    let typed = text;
    const about = (at: number) => {
      const own = typed.slice(0, at).split(/[;.\n]|,(?=[^,]*\p{L})/u).filter((bit) => /\p{L}/u.test(bit)).at(-1) ?? "";
      return hasFood(own) ? find(`${own.replace(HELLO, "").trim()} `).matches : [];
    };
    if (FOR_HEALTH.test(text)) return { typed, unsaid };
    for (const [said, printed] of OTHER_WAY) {
      typed = typed.replace(said, (all: string, ...rest: unknown[]) => {
        const rows = about(rest.find((it) => typeof it === "number") as number);
        return rows.length > 0 && rows.every((it) => printed.test(`${it.name} ${it.says ?? ""}`)) ? "" : all;
      });
    }
    typed = typed.replace(NOT_SAID, (all: string, word: string, ...rest: unknown[]) => {
      const rows = about(rest.find((it) => typeof it === "number") as number);
      if (rows.length === 0 || rows.some((it) => lines.find((l) => l.item === it)!.said.has(single(word.toLowerCase())))) return all;
      unsaid.push({ word: word.toLowerCase(), rows });
      return "";
    });
    return { typed, unsaid };
  }

  const readTwice = (typed: string): Heard<T> => {
    const heard = lastLook(typed, readFirst(typed));
    if (heard.kind !== "need") return heard;
    const each = sayEach(typed, (order) => splitOrder(order, { names: items.map((it) => it.name) }));
    return each && hasFood(each) ? lastLook(typed, readFirst(each)) : heard;
  };

  /**
   * The last look at every row about to be drawn. It reads each "no" again from what was typed, on its own, and takes off any row that one names:
   * by its name, its kind, its size, or how it comes. No reading before this one can let a row past it.
   */
  function lastLook(typed: string, heard: Heard<T>): Heard<T> {
    const named = heard.unlisted?.filter(couldBeGoods);
    const seen = heard.unlisted ? { ...heard, unlisted: named } : heard;
    if (seen.kind !== "foods" || seen.matches.length + seen.near.length === 0) return seen;
    const { noes, rest } = turnedDownIn(notNow(withoutDishes(withoutChat(asMeant(typed, hasFood)), onlyKinds)));
    const all = noneLost(seen, rest, noes);
    const off = new Set(lines.filter((l) => (all.matches.includes(l.item) || all.near.includes(l.item)) && noes.some((no) => turnsDown(no, l, rest))).map((l) => l.item));
    if (off.size === 0) return all;
    const keep = (its: T[] = []) => its.filter((it) => !off.has(it));
    const left = { ...all, matches: keep(all.matches), near: keep(all.near), exact: keep(all.exact) };
    if (left.matches.length + left.near.length > 0 || all.unsure) return left;
    return { kind: named?.length ? "none" : "need", matches: [], near: [], unlisted: named };
  }

  /** Every food of ours in an order has a row or is named, whatever the reading before this did with it. */
  function noneLost(all: Heard<T>, rest: string, noes: TurnedDown[]): Heard<T> {
    // With a "no" in it, or a change of mind, a food left out was left out on purpose, and this can't tell which. The reading before it names those.
    if (all.unsure || all.whole || all.refused || noes.length > 0 || corrected(rest) || ruledSomethingOut(written(rest)) || plainNoes(rest, hasFood) !== rest) return all;
    const shown = new Set([...all.matches, ...all.near, ...(all.held ?? []), ...(all.bySize ?? [])]);
    const named = new Set([...(all.unlisted ?? []), ...(all.asked ?? []), ...(all.lost ?? []), ...(all.placed ?? [])].flatMap(wordsOf));
    const lost = inParts(rest).filter((part) => {
      if (!wordsOf(part.low).some((w) => vocabulary.has(w) && !describes(w)) || wordsOf(part.raw).some((w) => named.has(w))) return false;
      const { matches } = onePart(part);
      return matches.length > 0 && !matches.some((it) => shown.has(it));
    });
    if (lost.length === 0) return all;
    return { ...all, several: true, leftover: true, lost: [...new Set([...(all.lost ?? []), ...lost.map((part) => calledIt(part.raw) ?? part.raw)])] };
  }

  /** How a food comes: fresh, frozen or canned, or dry, which no record prints but anyone can see. */
  const comes = (l: Ready<T>, how: string) => (how === "dry" || how === "dried" ? DRY.has(l.item.id) : l.state === STATES[how] || l.said.has(STATES[how]!));
  const isHow = (w: string) => w in STATES || w === "dry" || w === "dried";
  /** "Frozen wings, broccoli, no frozen": the one they asked for frozen by name stays. */
  const askedThatWay = (l: Ready<T>, how: string, rest: string) => {
    const pieces = rest.split(/[,;.\n&+]|\band\b/i).map((piece) => wordsOf(piece.replace(NOT_STATE, " ")));
    const names = (words: string[], one: Ready<T>) => words.some((w) => foods.has(w) && !describes(w) && (one.said.has(w) || one.kinds.has(w)));
    // "Fresh carrots and frozen broccoli, no frozen" leaves nothing else for the "no" to be about, and a no beats a yes.
    const about = pieces.some((words) => words.length > 0 && !words.some(isHow) && lines.some((one) => one !== l && comes(one, how) && names(words, one)));
    return about && pieces.some((words) => words.some((w) => STATES[w] === STATES[how] && isHow(w)) && names(words, l));
  };

  /** "Red apples, cabbage, no red": the apples were asked for in red. */
  const askedWith = (l: Ready<T>, words: string[], text: string) => {
    const pieces = text.split(/[,;.\n&+]|\band\b/i).map((piece) => wordsOf(piece));
    const names = (own: string[], one: Ready<T>) => own.some((w) => foods.has(w) && !describes(w) && (one.said.has(w) || one.kinds.has(w)));
    // "Green cabbage and red cabbage, no red": every food there has its color, so the red one is the one that's out.
    const about = pieces.some((own) => own.some((w) => !words.includes(w)) && !own.some((w) => HUES.has(w)) && lines.some((one) => one !== l && words.every((w) => one.said.has(w)) && names(own, one)));
    return about && pieces.some((own) => words.every((w) => own.includes(w)) && names(own, l));
  };

  function turnsDown({ text, beside, ones }: TurnedDown, l: Ready<T>, rest: string): boolean {
    const { sizes, rest: said } = takeSizes(written(text));
    const typed = split(said).filter((w) => !FILLER.has(w) && !(w in UNIT));
    // "Turkey roll" is a name of its own. "Bacon rolls" only says how it's packed.
    const words = listed.has(typed.map(single).join(" ")) ? typed.map(single) : typed.filter((w) => !COUNTED.has(w)).map(single).filter((w) => !LOOKS.has(w) && !BOXES.has(w));
    if (words.length + sizes.length === 0 || words.some((w) => !known(w))) return false;
    const hows = words.filter(isHow);
    const others = words.filter((w) => !isHow(w));
    if (others.length + sizes.length === 0) return hows.every((how) => comes(l, how) && !askedThatWay(l, how, rest));
    const tells = (one: Ready<T>) =>
      others.every((w) => one.said.has(w) || one.kinds.has(w)) && sizes.every((size) => one.sizes.some((s) => (size.field === "any" || s.field === size.field) && s.low <= size.low && s.high >= size.high));
    if (!tells(l)) return false;
    // "Not canned soup": no soup here says it's canned, so the only one there is could be the one they mean.
    if (hows.length > 0 && !hows.every((how) => comes(l, how)) && (l.state !== undefined || l.kinds.has("meat") || !l.names.some((name) => name.join(" ") === others.join(" ")) || lines.some((one) => tells(one) && hows.every((how) => comes(one, how))))) return false;
    // "Peppers, no green" says nothing about the green beans.
    if ((ones || others.every((w) => describes(w) || (w === "orange" && !/oranges/i.test(text)))) && hasFood(beside)) return rowsIn(beside).has(l.item) && !(others.every(describes) && askedWith(l, others, beside));
    // "No corned beef, just corned beef hash": the longer name was asked for by itself.
    const whole = ` ${wordsOf(rest).join(" ")} `;
    return ![l.title, ...l.names.map((name) => name.join(" "))].some((name) => name.split(" ").length > others.length && others.every((w) => name.split(" ").includes(w)) && !others.includes(name.split(" ").at(-1)!) && whole.includes(` ${name} `));
  }

  /** Every row the foods in a bit of text could mean. */
  const rowsIn = (text: string) => new Set(inParts(text).map(onePart).flatMap(({ matches, near }) => [...matches, ...near]));

  /** "Chicken: wings, thighs" lists kinds of chicken. "Chili: beans, onions" lists what goes in one. */
  function onlyKinds(label: string, after: string): boolean {
    if (/^\W*(?:\d|x ?\d)/i.test(after)) return true;
    const food = real(written(label)).join(" ");
    const each = after.split(/\s*(?:[,&/+]|\band\b)\s*/i).filter((one) => /\p{L}/u.test(one));
    return food !== "" && !/(?:^| )(?:soup|chili|salad|stew|sandwich|taco|pizza|burger|curry|casserole)$/.test(food) && each.every((one) => find(`${food} ${real(written(one)).join(" ")} `).matches.length > 0);
  }

  /** "2 cs beef patties. Sorry, chicken patties not beef": the new one takes the place of the one it corrects. When it isn't clear which that is, nothing changes. */
  function putRight(text: string): string {
    const said = corrected(text);
    if (!said || !hasFood(said.now) || !(hasFood(said.not) || split(said.not).every((w) => HUES.has(w)))) return text;
    const parts = splitOrder(said.before, { names: items.map((it) => it.name) });
    const wrong = parts.filter((part) => real(written(said.not)).every((w) => wordsOf(part).includes(w)));
    return wrong.length === 1 ? [...parts.filter((part) => part !== wrong[0]), said.now].join("\n") : text;
  }

  /** "Romaine and oranges only. Bacon next month": the bacon isn't wanted now, so it reads like "skip bacon". */
  function notNow(text: string): string {
    // The kit leaves a piece with a number in it alone. "Oil 5 gallon next month" is a size, not how many.
    const now = /\b(?:only|(?:for|right) now)\b|\bjust (?!like|in|so|want)/i.test(text);
    const sized = now ? text.split(/[.,;!\n]+/).map((piece) => piece.trim().toLowerCase()).filter((piece) => LATER.test(piece) && !/\b(?:need|want|send|order|deliver\w*|can|could|please|only|just)\b/.test(piece) && !new RegExp(`\\b\\d+ ?(?:${PACKED})\\b`, "i").test(piece)) : [];
    return [...new Set([...putOff(text), ...sized])].reduce((left, piece) => {
      const food = piece.replace(/^(?:the |maybe |we can do |ill do |well do )/, "").replace(LATER, "");
      const at = left.toLowerCase().indexOf(piece);
      return at < 0 || !hasFood(food) ? left : `${left.slice(0, at)}skip ${food}${left.slice(at + piece.length)}`;
    }, text);
  }

  /** Two kinds of one food: wings and thighs are both chicken. Rice and shrimp aren't. */
  function sameKind(one: string, other: string): boolean {
    const heads = (text: string) => lines.filter((l) => meantBy(text).includes(l.item)).map((l) => new Set(l.names.flat().filter((w) => !describes(w))));
    const [a, b] = [heads(one), heads(other)];
    return a.length > 0 && b.length > 0 && a.every((x) => b.every((y) => [...x].some((w) => y.has(w))));
  }

  /**
   * "No wings, how much for chicken thighs", "no 5 gal oil, 1 gal only": read as "chicken thighs, no wings". What they want has to be asked for,
   * or be another kind of the food they turned down. "No rice, shrimp please" could be a no to both, so it stays as it is.
   */
  function wantedFirst(text: string, typed: string): string {
    const sized = notThatSize(text);
    if (sized && hasFood(sized.food) && (sized.before + sized.after).match(/\p{L}|\d/u)) {
      const { before, size, food, after } = sized;
      const left = `${before}\n${after}`.replace(/^[\s,.;]+/, "").replace(/\n[\s,.;]*(?:(?:just|only|but|and)\b\s*)*/i, "\n").replace(/\s*\bonly\b/gi, "").replace(/^\n|\n$/g, "");
      const named = wordsOf(left).some((w) => foods.has(w) && !describes(w) && wordsOf(food).includes(w));
      // The other size may stand alone: "just 1 gallon".
      const whole = named ? left : left.replace(new RegExp(`(\\d+(?:\\.\\d+)? ?-?(?:${units}))\\b(?!\\s*(?:of )?\\p{L}{3})`, "iu"), `$1 ${food}`);
      if (named || whole !== left) return `${whole}, not the ${size} ones`;
    }
    const said = noThenAsk(text);
    if (!said || FOR_HEALTH.test(text) || ruledSomethingOut(written(said.then))) return text;
    const { hello, no, then, asks } = said;
    // "Only orange and yellow" is about the peppers before it, and that's read by itself.
    if (split(then).filter((w) => !SMALL_WORDS.has(w) && !TALK.has(w) && !ONLY.test(w)).every((w) => HUES.has(single(w)))) return text;
    const refused = turnedDownIn(no).noes.map((one) => one.text);
    if (refused.length === 0 || !refused.every((one) => hasFood(one) || split(one).some((w) => ON_ITS_OWN.has(single(w)) || ABSENT_FOODS.has(single(w))))) return text;
    const asked = then.replace(/^(?:(?:and|but|so|then|instead|just|only|maybe|pls|please)[ ,]+)+/i, "").replace(/[\s,]*\b(?:please|pls|plz|thanks|thank you|thx|tnx|only|instead|is fine|are fine|is ok(?:ay)?|ok(?:ay)?|works|will do)\b[\s.!?]*$/i, "");
    // "No brown sugar, powdered please", "no beef cup noodles, chicken please": the noun was said with the no.
    const noun = refused.flatMap((one) => split(one).map((_, i, all) => all.slice(i + 1).join(" "))).find((rest) => rest !== "" && real(asked).length < 3 && real(asked).length > 0 && !real(asked).some((w) => wordsOf(rest).includes(w)) && says([...real(asked), ...wordsOf(rest)]));
    const want = noun ? `${asked} ${noun}` : asked;
    if (!hasFood(want) || !/\p{L}{2}/u.test(want)) return text;
    if (!asks && !(noun || splitOrder(want, { names: items.map((it) => it.name) }).every((part) => refused.some((one) => sameKind(one, part)))) ) return text;
    // "No wings, thighs" alone could be two things they don't want. Then "please" says it's an ask, and so does the food said again: "no red cabbage, green cabbage".
    if (!asks && !/\b(?:please|pls|plz|thanks|thank you|thx|tnx|only|instead|is fine|are fine|ok|okay|works|will do)\b[\s.!?]*$/i.test(typed) && !refused.some((one) => wordsOf(one).some((w) => wordsOf(want).includes(w) && !describes(w)))) return text;
    if (!asks && /\b(?:just|only|need|want|send)\b/i.test(asked)) return text;
    return `${hello}${asks && !noun ? then.replace(/^(?:(?:and|but|so|then|instead|just|only)[ ,]+)+/i, "").replace(/[\s,]*\b(?:only|instead)\b[\s.!?]*$/i, "") : want}\n${no}`;
  }

  /** "No red peppers. Only orange and yellow": a sentence with nothing but colors in it is about the food in the one before. */
  function carryNoun(text: string): string {
    const bits = text.split(/((?<=\p{L}{2})[.;!?]+\s+|\n+)/u);
    for (let i = 2; i < bits.length; i += 2) {
      const own = split(bits[i]!).filter((w) => !SMALL_WORDS.has(w) && !TALK.has(w) && !ONLY.test(w) && !NOT_ANY.has(w));
      if (own.length === 0 || own.length > 4 || !own.every((w) => HUES.has(single(w)))) continue;
      const before = bits.slice(0, i).filter((_, at) => at % 2 === 0).reverse().map((bit) => wordsOf(bit).filter((w) => foods.has(w) && !describes(w) && !HUES.has(w))).find((words) => words.length > 0);
      const noun = before?.at(-1);
      if (!noun || !own.some((w) => lines.some((l) => l.said.has(noun) && l.said.has(single(w))))) continue;
      bits[i] = bits[i]!.replace(/(\p{L})([^\p{L}]*)$/u, `$1 ${noun === "pepper" ? "bell pepper" : noun}s$2`);
      // "Peppers. Just red and yellow" is those two, not every pepper and then those.
      const plain = new RegExp(`(?<!\\b(?:red|green|yellow|orange|brown|white|purple) (?:bell )?)\\b(?:bell )?${noun}(?:e?s)?\\b`, "i");
      if (!ruledSomethingOut(written(bits[i - 2]!)) && !ruledSomethingOut(written(bits[i]!))) bits[i - 2] = bits[i - 2]!.replace(plain, " ");
    }
    return bits.join("");
  }

  function readFirst(typed: string): Heard<T> {
    const place = byPlace(typed, (text) => hasFood(text) || split(text).some((w) => ABSENT_FOODS.has(single(w)) || SEAFOOD.has(single(w))));
    if (place) {
      // With a "no" anywhere in it, or nothing else to look up, only what the company publishes is shown.
      const alone = !hasFood(place.rest) || ruledSomethingOut(written(typed)) || FOR_HEALTH.test(typed);
      const others = alone ? null : readAll(place.rest);
      if (others?.kind === "foods" && others.matches.length + others.near.length > 0) return { ...others, placed: place.foods, leftover: true, several: true };
      return { kind: "none", matches: [], near: [], origin: place.line };
    }
    const own = canSizes(typed, readAll(typed));
    // "Chicken stock" is read as broth. The note still calls it what they did.
    const all = own.unlisted && /\bstock\b/i.test(typed) && !/\bbroth\b/i.test(typed) ? { ...own, unlisted: own.unlisted.map((name) => name.replace(/\bbroth\b/i, "stock")) } : own;
    const loose = all.kind === "foods" ? ALMOST.filter(([said]) => said.test(typed)).flatMap(([, id]) => all.matches.filter((it) => it.id === id)) : [];
    if (loose.length > 0) {
      const others = (its: T[] = []) => its.filter((it) => !loose.includes(it));
      return { ...all, matches: others(all.matches), exact: others(all.exact), near: [...new Set([...loose, ...all.near])], unlisted: all.unlisted?.filter((name) => !/^(?:ahi|tuna)$/i.test(name)), leftover: true };
    }
    return namesPlace(typed) && all.kind === "foods" ? { ...all, matches: [], exact: [], near: [...all.matches, ...all.near] } : all;
  }

  /** "#10 cans of peaches": the records say "10 lb. size can" and never "#10", so those rows are only close until the can size is confirmed. */
  function canSizes(typed: string, all: Heard<T>): Heard<T> {
    if (all.kind !== "foods" || !NUMBER_TEN.test(typed)) return all;
    const parts = splitOrder(typed, { names: items.map((it) => it.name) }).filter((part) => NUMBER_TEN.test(part));
    const own = new Set(parts.flatMap((part) => onePart({ raw: part, low: written(part), after: "" }).matches));
    const cans = [...all.matches, ...all.near].filter((it) => /10 lb\. size can/.test(it.pack ?? "") && (own.has(it) || parts.length === 0));
    if (cans.length === 0) return all;
    return { ...all, matches: all.matches.filter((it) => !cans.includes(it)), exact: all.exact?.filter((it) => !cans.includes(it)), near: [...cans, ...all.near.filter((it) => !cans.includes(it))], canSize: true, leftover: true };
  }

  function readAll(typed: string): Heard<T> {
    // "Only fresh: carrots, broccoli" is about every food after it, like "only fresh carrots, broccoli".
    const chat = carryNoun(wantedFirst(plainNoes(notNow(withoutDishes(putRight(withoutChat(asMeant(typed, hasFood))), onlyKinds)), (words) => hasFood(words) && readable(words)), typed)).replace(/(^|[\n.;])(\s*(?:(?:only|just|strictly) (?:fresh|frozen|canned)|(?:fresh|frozen|canned) only)(?: stuff| items?| ones| please)?)\s*[:–-]\s*/gi, "$1$2 ").replace(/(^|[\n.;,])(\s*)(?:no|not) (frozen|fresh|canned)(?: stuff| items?| things?| food| goods| please)?\s*:\s*/gi, "$1$2nothing $3, ");
    const { text: query, brand } = withoutBrands(chat, { isFood: hasFood, isWord: (w) => known(w) || known(single(w)) || foods.has(w) || SCENE.has(w) || NAMED.has(w) || KINDS.has(w) || saysSkip(w) || (kitKnows(w) && (w.length < 5 || kitKnows(`${w}q`) || kitKnows(`${single(w)}q`))), saysNo: (text) => ruledSomethingOut(written(text)) || asksLabel(written(text)) || dietRequest(text, { names: printed, isFood }) !== null });
    // "Bacon and rice. Actually, just rice": it started over, so only the last of it counts, whatever else could be read into it.
    const again = unread(query);
    if (again.includes("just") && !FOR_HEALTH.test(query)) {
      const held = startedOver(query);
      if (held) return { ...held, unsure: again };
    }
    const read: ReturnType<typeof answered> = brand && !query.trim() ? { kind: "none", matches: [], near: [] } : answered(query);
    // The rows don't say whose they are, so a food asked for by brand is only close until the brand is confirmed.
    const all = brand && (read.kind === "foods" || !query.trim()) ? { ...read, brand } : /\bspam\b/i.test(chat) && read.kind === "foods" && [...read.matches, ...read.near].some((it) => it.id.startsWith("luncheon-meat")) ? { ...read, brand: true } : read;
    // The kit's reader only sees words in our letters. "Bacon なし" and "bacon 🤢" have something else in them to read first.
    const theirs = all.kind === "foods" && !brand && !UNREADABLE.test(query.replace(FRIENDLY, " ")) ? withoutStrangers(query, all.rest ?? query) : null;
    if (theirs) {
      const own = answered(theirs);
      if (own.kind === "foods" && own.matches.length + own.near.length > 0 && unread(own.rest ?? theirs).length === 0) return { ...own, brand: true };
    }
    const strange: string[] = all.kind === "foods" ? (query.replace(FRIENDLY, " ").match(UNREADABLE) ?? []) : [];
    const rest = all.rest ?? query;
    const unsure = all.kind === "foods" ? [...strange, ...unread(rest)] : [];
    return unsure.length > 0 ? { ...all, ...plainPart(strange.length > 0 ? "" : rest, all), unsure } : all;
  }

  /**
   * "2 cs redondo portuguese sausage": a word or two nobody knows, right in front of a food, in an order with nothing else in it, is most likely whose it is.
   * Null unless that's all it can be, so a word that could turn the food down is still asked about first.
   */
  function withoutStrangers(query: string, rest: string): string | null {
    const doubts = new Set(unread(rest).flatMap((bit) => bit.toLowerCase().split(/[^\p{L}'’]+/u)).filter(Boolean));
    if (doubts.size === 0 || ruledSomethingOut(written(query))) return null;
    const known = (token: string) => {
      const w = fold(token).replace(/[^\p{L}\p{N}#%/.-]/gu, "");
      return !w || /^[\d#]/.test(w) || (split(w).length > 1 && listed.has(wordsOf(w).join(" "))) || FILLER.has(w) || w in UNIT || BOXES.has(single(w)) || COUNTED.has(w) || w in NUMBER || foods.has(w) || foods.has(single(w)) || describes(single(w)) || SMALL_WORDS.has(w) || /^(?:and|or|n|plus|x|hi|hello|hey|thanks|thank|thx)$/.test(w);
    };
    let left = query;
    let found = false;
    const cut = splitOrder(query, { names: items.map((it) => it.name) });
    for (const part of cut) {
      const tokens = part.split(/\s+/).filter(Boolean);
      const at = tokens.findIndex((t) => !known(t));
      if (at < 0) continue;
      // "2 cs redondo sausage" says whose it is, and so does "redondo sausage" as a whole search. In "2 cs tomatoes, subtract bananas" there's no amount in front, and nobody here can say what it means.
      const counted = tokens.slice(0, at).some((t) => /\d/.test(t) || fold(t) in NUMBER);
      if (!counted && cut.length > 1) return null;
      let end = at;
      while (end < tokens.length && !known(tokens[end]!)) end += 1;
      const run = tokens.slice(at, end);
      const after = tokens[end];
      // Only an amount before it, and a food on this list right after it.
      if (run.length > 2 || !after || !split(after).some((w) => vocabulary.has(single(w))) || !(hasFood(tokens.slice(end).join(" ")) || listed.has(real(written(tokens.slice(end).join(" "))).join(" "))) || (run.length === 1 && fold(run[0]!).length < 3) || tokens.slice(end).some((t) => !known(t)) || tokens.slice(0, at).some((t) => hasFood(t) || SMALL_WORDS.has(fold(t)))) return null;
      if (run.some((t) => !/^[\p{L}'’]{2,}$/u.test(t) || couldRefuse(fold(t).replace(/['’]/g, ""))) || run.every((t) => kitKnows(fold(t)))) return null;
      left = left.replace(run.join(" "), " ");
      found = true;
    }
    return found && left !== query ? left : null;
  }

  /** What an order that started over still asks for, or null when it can't be told. Nothing named before the turn comes back. */
  function startedOver(query: string): Heard<T> | null {
    const said = splitOrder(query, { names: items.map((it) => it.name) });
    // "Is anyone actually buying bananas" isn't a change of mind.
    if (/\b(?:anyone|anybody|who|does|do|did|is|are|if)\b[^,.;\n]*\bactually\b(?!,? (?:just|only|make))/i.test(query)) return { kind: "foods", matches: [], near: [], exact: [] };
    const last = partsToShow(said, (part) => hasFood(part), own).filter((part) => hasFood(part));
    if (last.length === 0) return { kind: "foods", matches: [], near: [], exact: [] };
    const { kind, matches, near, exact, unlisted } = answered(last.join("\n").replace(/^\W*(?:just|only)\b/i, ""));
    return kind === "foods" ? { kind, matches, near, exact, unlisted } : null;
  }

  /** "Rice only, shrimp can wait": what may still be shown is what the parts that read plainly on their own ask for, never the whole order. */
  function plainPart(rest: string, all: Heard<T>): Pick<Heard<T>, "matches" | "near" | "exact" | "unlisted" | "asked"> {
    const theirs = (part: string) => hasFood(part) || split(part).some((w) => ABSENT_FOODS.has(single(w)) || SEAFOOD.has(single(w)));
    const said = splitOrder(rest, { names: items.map((it) => it.name) });
    // The doubt has to be about one food by name: "rethinking bacon". In "2 cs bacon, rethinking it" or "bacon, make that milk" it could be about any of them.
    const doubted = said.filter((part) => unread(part).length > 0);
    // "Popcorn and forks can wait" is about both. "Popcorn and rethinking forks" is only about the forks.
    for (let i = said.length - 1; i > 0; i -= 1) {
      const [before, part] = [said[i - 1]!, said[i]!];
      const words = split(part);
      const doubt = unread(part)[0]?.split(" ")[0]?.toLowerCase();
      if (!doubt || !doubted.includes(part) || doubted.includes(before) || words.indexOf(doubt) < words.findIndex((w) => theirs(w))) continue;
      const gap = rest.slice(rest.indexOf(before) + before.length, Math.max(0, rest.lastIndexOf(part)));
      if (/^\s*(?:and|&|or|n|nor|\+)\s*$/i.test(gap)) doubted.push(before);
    }
    const known = doubted.length > 0 && doubted.every((part) => theirs(part) && !POINTS_BACK.test(part));
    const parts = known ? partsToShow(said, theirs, own).filter((part) => hasFood(part) && !doubted.includes(part)) : [];
    const not = new Set(said.filter((part) => hasFood(part) && !parts.includes(part)).flatMap((part) => onePart({ raw: part, low: written(part), after: "" }).matches));
    const read = parts.length > 0 ? answered(parts.join("\n")) : null;
    const safe = (its: T[] = []) => (read?.kind === "foods" ? its.filter((it) => !not.has(it) && (all.matches.includes(it) || all.near.includes(it))) : []);
    return { matches: safe(read?.matches), near: safe(read?.near), exact: safe(read?.exact), unlisted: read?.unlisted, asked: all.asked };
  }

  /**
   * "Kinda last minute but could I grab 2 cases of bacon": what comes before the first food sets the scene, when that food is plainly asked for.
   * Something said after a food, or that points at one, is always read.
   */
  function beforeAsking(text: string): string {
    const bits = text.split(/((?<=[\p{L}\d][.!?;,]+)\s+|\n+|\s+\b(?:but|so)\s+(?=(?:can|could|may|do|i|we|need|want)\b))/iu);
    const asks = bits.findIndex((bit) => ASKS_FOR.test(bit) && wordsOf(bit).some((w) => foods.has(w) || ABSENT_FOODS.has(w)));
    const food = bits.findIndex((bit) => wordsOf(bit).some((w) => vocabulary.has(w) && !describes(w)));
    const first = food < 0 || asks <= food ? asks : -1;
    if (first < 1 || bits.slice(0, first).some((bit) => POINTS_BACK.test(bit))) return text;
    return bits.slice(first).join("");
  }

  /** What the kit can't tell is plain searching or ordering, once the headings, the phone numbers, the thanks and every "no" we could read are out. */
  // Exact words only. The kit allows one slip of its own.
  function own(word: string): boolean {
    return !TURNS.has(word) && ((/^[^aeiou]{3,}$/.test(word) && hasFood(word)) || foods.has(word) || foods.has(single(word)) || [NAMED, SCENE, WHICH_ONE, KINDS].some((set) => set.has(word) || set.has(single(word))));
  }

  function unread(rest: string): string[] {
    const lines = rest.replace(DETAILS, " ").replace(/\b(?:no|without) (?:added sugar|sugar added)\b/gi, " ").replace(/\bright now\b/gi, "now").replace(/\b(?:strictly|exclusively)\b/gi, "only").replace(/\bbut\s*(?=\n|$)/gi, "").replace(new RegExp(ABOUT_THE_ORDER.source, "gi"), " ").split("\n");
    const bye = lines.findIndex((line, i) => i > 0 && GOODBYE.test(line.toLowerCase()));
    // "Please call Tasi at the loading dock" is about the delivery. A line with a food in it, or one that points back at the foods, is always read.
    const about = (line: string) => HANDOVER.test(line) && !POINTS_BACK.test(line) && !wordsOf(line).some((w) => vocabulary.has(w));
    const said = beforeAsking(lines
      .slice(0, bye < 0 ? undefined : bye)
      .map((line) => line.replace(WHERE, " ").split(/((?<=[\p{L}\d]{2}[.!?;])\s+|,\s+|\s+\b(?:and|then)\s+(?=(?:please|pls)\b))/u).map((bit) => (about(bit) ? " " : bit)).join(""))
      .join("\n"));
    const holds = (part: string) => wordsOf(part).some((w) => vocabulary.has(w));
    const strange = unsureWords(said, own, splitOrder(said, { names: items.map((it) => it.name) }), holds);
    // Some turns are only a turn when they're the whole sentence: "can the bacon", "is the bacon required". In an order each part is one.
    // Nothing here is sold trimmed, so "trim the bananas from the list" can't be about a cut.
    // "Bin the bacon", "adios bacon", "forgt bacon": right in front of a food, each of these throws it out.
    const thrown = [...said.toLowerCase().matchAll(/(?<=^|[\n.;,!?]\s*|\b(?:and|please|pls) )(\p{L}{3,}) (?:the |my |our |all )*(?=(\p{L}{3,}))/gu)].filter(([, w, next]) => split(next!).some((one) => vocabulary.has(single(one))) && !["forgot", "canned"].includes(w!) && (THROWN.has(w!) || (!known(w!) && THROWN_SLIPS.some((no) => slips(w!, no) <= 1))));
    strange.push(...thrown.map(([, w]) => w!));
    const trim = said.match(/\btrim (?:the|my|our|out|down)\b/i);
    if (trim) strange.push(trim[0]);
    // "2 cs bacon, rethinking it": a word nobody knows, said of the food before it.
    const back = said.split(/[,;.!?\n]+/).slice(1).filter((bit) => /\b(?:it|them|those|that one)\s*$/i.test(bit) && !hasFood(bit));
    strange.push(...back.flatMap((bit) => unsureWords(`${bit} item`, (word) => word === "item" || own(word))));
    return strange.length > 0 ? strange : said.split(/[,;.!?\n]+/).filter((bit) => wordsOf(bit).some((w) => foods.has(w) && !describes(w))).flatMap((bit) => unsureWords(bit, () => true));
  }

  /**
   * The last check before anything is drawn. Whatever path an answer took to get here, nothing they turned down is in it:
   * not a row, not a close one, and so not in the count or on a message either.
   */
  function answered(typed: string): Heard<T> & { rest?: string } {
    const query = plainNoes(typed, (words) => hasFood(words) && readable(words));
    if (labelled(query) && !hasFood(labelled(query)!.wanted)) return { kind: "need", matches: [], near: [] };
    const { gone, ...all } = listOf(query) ?? apart(query) ?? meaning(query);
    if (query !== typed) all.rest ??= query;
    const keep = (its: T[]) => its.filter((it) => !gone?.has(it));
    const heard = { ...all, matches: keep(all.matches), near: keep(all.near), ...(all.exact && { exact: keep(all.exact) }) };
    if (heard.kind === "foods" && heard.matches.length + heard.near.length === 0 && !heard.unlisted?.length) return { kind: "need", matches: [], near: [] };
    if (heard.kind !== "foods" && heard.kind !== "none") return heard;
    const sea = (heard.unlisted ?? (heard.matches.length === 0 && !heard.refused ? [query] : [])).some((name) => wordsOf(name).some((w) => SEAFOOD.has(w)) && !wordsOf(name).some((w) => OTHER.has(w)));
    if (heard.kind === "none") {
      // "Fresh ahi": what isn't here is the ahi.
      const names = inParts(query).map(({ raw }) => calledIt(raw)?.replace(/^(?:(?:fresh|frozen|canned)\s+)+(?=\p{L})/iu, "")).filter((name): name is string => Boolean(name) && wordsOf(name!).some((w) => ABSENT_FOODS.has(w) || SEAFOOD.has(w) || OTHER.has(w)));
      return { ...heard, ...(names.length > 0 && { unlisted: [...new Set(names)] }), ...(sea && { seafood: true }) };
    }
    if (heard.whole) return { ...heard, exact: heard.matches };
    const exact = heard.exact ?? (exactly(written(query), heard.matches) ? heard.matches : []);
    // Once one row is just what they asked for, a looser one is only close.
    const loose = exact.length > 0 ? heard.matches.filter((it) => !exact.includes(it)) : [];
    return {
      ...heard,
      exact,
      matches: heard.matches.filter((it) => !loose.includes(it)),
      near: [...loose, ...heard.near],
      leftover: heard.leftover || heard.matches.length === 0 || !understood(written(query), heard.matches),
      ...(sea && { seafood: true }),
    };
  }

  /** True when the rows say everything typed about the food. How many, by when and "do you have" aren't about the food. */
  function exactly(low: string, rows: T[]): boolean {
    const { text: all } = listen(low, true);
    // "A bag of potatoes", "50 lb bag of rice": what it comes in, when there's a food too, is how they'd count it.
    const text = hasFood(all) ? all.replace(/\b(?:bags?|sacks?|box(?:es)?|packages?|pkgs?|packets?)\b/g, " ") : all;
    const plain = rows.every(isPlain) && rows.some((it) => !it.pack) ? text.replace(AMOUNT, " ") : text;
    const about = plain.split(/\s+/).filter((w) => !/^cartons?$/.test(w) && !(FILLER.has(w.replace(/[.,!?]+$/, "")) || NOTES.has(w.replace(/[.,!?]+$/, "")))).join(" ");
    return rows.length > 0 && understood(about.replace(/(?:^|\s)x?\d{1,3}[\s.,]*$/, " "), rows);
  }

  /** True when the rows account for every word and number typed. */
  function understood(low: string, rows: T[]): boolean {
    const own = lines.filter((l) => rows.includes(l.item));
    const said = new Set(own.flatMap((l) => [...l.said, ...l.printed, ...l.kinds, ...l.nameWords, l.state ?? ""]));
    const numbers = new Set(own.flatMap((l) => fold(`${l.item.name} ${l.item.says ?? ""} ${l.pack}`).match(/\d+(?:\.\d+)?/g) ?? []));
    return (low.match(/\d+(?:\.\d+)?|[^\W\d_]+/g) ?? []).every((raw) => {
      if (/\d/.test(raw)) return numbers.has(raw);
      const w = single(raw);
      if (SMALL_WORDS.has(raw) || said.has(w) || said.has(raw) || (STATES[raw] && own.some((l) => l.state === STATES[raw]))) return true;
      return !known(w) && !known(raw) && meant(w, false).some((m) => m.split(" ").every((x) => said.has(x)));
    });
  }

  /** "NO: corn, potatoes / YES: carrots, celery". An allergen under "NO" may still be about what's in the food. */
  function listOf(query: string): ReturnType<typeof meaning> | null {
    const lists = labelled(query);
    if (!lists || !lists.refused.every(readable)) return null;
    const refused = lists.refused.map((text): Refused => ({ text, inside: real(text).some((w) => (ALLERGENS.has(w) && w !== "milk") || w === "pork"), ordered: true, label: true }));
    return meaning(lists.wanted, refused);
  }

  /** When nothing else could read the "no": each part of what they said is plainly for one food or against another. */
  function apart(query: string): ReturnType<typeof meaning> | null {
    const first = meaning(query);
    if (first.kind !== "need" && !(first.kind === "foods" && /\b(?:off|yes)\b/i.test(query))) return first;
    if (FOR_HEALTH.test(query) || asksLabel(written(query)) || turnedDownSize(query)) return first;
    const said = eachSaid(query, { isFood: (w) => (foods.has(single(w)) || w.length > 4) && hasFood(w) && !everyday(w) && !TALK.has(w) && !TURNS.has(w), saysWhich, saysNo: (text) => ruledSomethingOut(written(text)) });
    if (!said) return first;
    const refused: (Refused | null)[] = said.refused.map(({ text, foods, whole, plain }) => {
      const kind = foods.length > 0 && !listed.has(wordsOf(text).join(" ")) ? notThis({ which: text, foods }) : null;
      if (kind?.rows?.length) return { ...kind, inside: plain, ordered: !plain };
      return whole && (meantBy(text).length > 0 || !hasFood(text)) ? { text, inside: true, ordered: !plain } : null;
    });
    if (refused.some((no) => no === null)) return first;
    // The words that made it a yes have done their work.
    const wanted = withFood(said.wanted.replace(/\b(?:yes(?: to)?|yeah|yep|yup|keep(?=ing)?|works?|in(?= *(?:$|,)))\b/gi, " "), refused as Refused[]);
    const found = carryOn(wanted, refused as Refused[], new Set());
    return found ? { ...found, rest: wanted } : first;
  }

  /** Works out what was meant, then looks it up. */
  function meaning(typedNow: string, already: Refused[] = []): Heard<T> & { rest?: string; gone?: Set<T> } {
    const asTyped = sizesAsOnes(typedNow);
    const named = asOneName(asTyped.replace(/(\b(?:every|all|any)\b[^,.;\n]{0,40}?) (?:bar|less the) (?=\p{L})/giu, "$1 except ").replace(NOT_PACKED, (all) => (/\b(?:water|syrup|juice)\b/i.test(asTyped.replace(all, " ")) ? " " : all)));
    const headed = withoutHeadings(named, { isFood: labelIsFood, saysNo: (text) => ruledSomethingOut(written(text)) || dietRequest(text, { names: printed, isFood }) !== null });
    const sized = bySize(headed.trim() ? headed : named);
    if (!sized) return { kind: "need", matches: [], near: [] };
    const ones = readOnes(sized.text, { isFood: (w) => hasFood(w) || GROUP_WORDS.has(single(w)), saysWhich, isName: (words) => listed.has(wordsOf(words).join(" ")), saysNo: (text) => ruledSomethingOut(written(text)) });
    // "Broccoli and carrots, but not frozen ones" is about everything in the order.
    const picks = ones.not.map((no): Refused | null => {
      const hows = wordsOf(no.which).filter((w) => !FILLER.has(w));
      if (hows.length === 0 || !hows.every(isHow)) return notThis(no);
      return { text: `${no.which} ${no.foods[0]!}`, inside: false, ordered: true, rows: lines.filter((l) => hows.some((how) => comes(l, how) && !askedThatWay(l, how, ones.text))).map((l) => l.item.id) };
    });
    const swaps = withoutSwaps(ones.text.replace(TOO_MUCH, ".").replace(/\bchili with beans\b/gi, "chili beans"), (food) => !readable(food));
    const query = leftOut(swaps.wanted);
    const typed = query.trim().replace(/\s+/g, " ");
    const nothing: Heard<T> = { kind: "none", matches: [], near: [] };
    const low = written(typed);
    if (ones.lost || picks.includes(null)) return { ...nothing, kind: "need" };
    if (!asTyped.trim() || wholeList(low)) return { ...nothing, kind: "list", matches: [...items] };
    const states = notState(query);
    const noes = withoutNoes(states.rest, (food, whole) => !readable(food) || /^\s*in\b/.test(food) || !ruledSomethingOut(written(whole)));
    const refused = [...already, ...sized.refused, ...picks.filter((no) => no !== null), ...swaps.refused, ...noes.refused];
    if (refused.length > 0) {
      const wanted = withFood(noes.wanted, refused);
      const found = carryOn(wanted, refused, states.out);
      return found ? { ...found, rest: wanted } : { ...nothing, kind: "need", diet: aboutWhatsIn(asTyped, wanted, refused) };
    }
    const read = states.rest;
    // First of all, what has to be left out. No food is safe to suggest for it. "Not frozen" is about how it comes, not what's in it.
    if (dietRequest(typed.replace(NOT_STATE, " "), { names: printed, isFood }) || asksLabel(low)) return { ...nothing, kind: "need", diet: !justAFood(typed) };

    const words = split(typed);
    if (words.length === 1 && words[0]!.length < 3 && !/\s$/.test(query) && !/\d/.test(typed)) {
      const starts = lines.filter((l) => l.names.some((n) => n[0]!.startsWith(words[0]!)));
      if (starts.length > 0) return { ...nothing, kind: "foods", matches: starts.map((l) => l.item) };
    }
    const out = states.out;
    const rest = written(states.rest).replace(/\s+/g, " ").trim();
    // Any other "no" is one nobody here can read, so nothing is shown for it. The food they ruled out would be the worst answer.
    if (ruledSomethingOut(rest)) {
      const asked = lookUp(query, rest, false);
      return asked.kind === "question" ? asked : { ...nothing, kind: "need" };
    }

    if (split(low).some((w) => w in CLAIMS)) {
      const { order } = listen(low);
      // The claim is about the food it's typed with: "1 cs corned beef, 2 cs spam (25% less sodium)".
      const cut = inParts(query);
      const says = (part: Part) => split(part.low).some((w) => w in CLAIMS);
      const parts = cut.length > 1 && cut.some(says) && cut.filter(says).every((part) => wordsOf(part.low).some((w) => foods.has(w) && !describes(w))) ? cut : null;
      if (!parts) {
        const found = claimed(listen(low).text);
        return found ? { kind: "foods", rest: read, gone: out, ...found, several: false, leftover: order } : { ...nothing, kind: "need", diet: true };
      }
      const got = parts.map((part): Found | null => {
        if (!says(part)) return onePart(part);
        const found = claimed(listen(part.low).text);
        return found && { ...found, unlisted: [], exact: found.matches };
      });
      if (got.includes(null)) return { ...nothing, kind: "need", diet: true };
      const all = got.filter((g) => g !== null);
      const matches = [...new Set(all.flatMap((g) => g.matches))];
      const near = [...new Set(all.flatMap((g) => g.near))].filter((it) => !matches.includes(it));
      const exact = [...new Set(all.flatMap((g, i) => g.exact ?? (exactly(parts[i]!.low, g.matches) ? g.matches : [])))];
      return { kind: "foods", rest: read, gone: out, matches, near, exact, several: true, leftover: true, unlisted: [...new Set(all.flatMap((g) => g.unlisted))] };
    }

    const allowed = (its: T[]) => its.filter((it) => !out.has(it));
    const heard = lookUp(query, rest, rest === low && !/\s$/.test(query));
    // "Chicken wings not frozen": they are on the list, only not that way.
    if (heard.kind === "none" && out.size > 0 && hasFood(query)) return { ...nothing, kind: "need" };
    // "Beef, not stew meat": what they ruled out isn't named back to them either.
    const found: Heard<T> & { rest?: string; gone?: Set<T> } = { ...heard, rest: read, gone: out, matches: allowed(heard.matches), near: allowed(heard.near), ...(heard.unlisted && { unlisted: heard.unlisted.filter((name) => !ruledSomethingOut(written(name))) }) };
    // "Chicken wings, not frozen": there are wings, but no fresh ones.
    if (heard.kind === "foods" && found.matches.length + found.near.length === 0) return [...heard.matches, ...heard.near].some((it) => out.has(it)) ? { ...nothing, kind: "need" } : nothing;
    // "Wings and broccoli, not frozen": the wings only come frozen, so they're named.
    const cut = out.size > 0 ? inParts(query) : [];
    const lost = cut.length > 1 ? cut.filter((part) => { const { matches } = onePart(part); return matches.length > 0 && matches.every((it) => out.has(it)); }).map((part) => calledIt(part.raw) ?? part.raw) : [];
    if (lost.length > 0) found.lost = lost;
    // "Broccoli, no frozen": how it comes has been read, so the rows are judged by the rest.
    if (out.size > 0 && !found.exact && exactly(rest, found.matches)) return { ...found, exact: found.matches };
    return found;
  }

  /**
   * "Oil, not the big one": with two sizes of one food, that's the bigger. "The big whole ones" is the whole turkey, whatever the others weigh.
   * Null when there's nothing to compare, so nothing is shown.
   */
  function bySize(text: string): { text: string; refused: Refused[] } | null {
    const refused: Refused[] = [];
    let left = text;
    for (let guard = 0; guard < 8; guard += 1) {
      const said = turnedDownSize(left);
      if (!said) break;
      const words = wordsOf(said.words).filter((w) => !FILLER.has(w));
      const own = words.filter((w) => foods.has(w) && !describes(w));
      const kinds = words.filter((w) => !own.includes(w));
      const before = splitOrder(said.before, { names: items.map((it) => it.name) }).filter(hasFood).reverse();
      const named = own.length > 0 ? [own.join(" ")] : before.length > 0 ? before : splitOrder(said.after, { names: items.map((it) => it.name) }).filter(hasFood).slice(0, 1);
      const picked = named.map((food) => sizeOf(food, kinds, said.big)).find((rows) => rows !== null);
      if (!picked) return null;
      refused.push({ text: `${said.words || named[0]!}`, inside: false, ordered: true, bySize: true, rows: picked.map((l) => l.item.id) });
      left = `${said.before}\n${said.after}`;
    }
    return { text: left, refused };
  }

  function sizeOf(food: string, kinds: string[], big: boolean): Ready<T>[] | null {
    const matches = onePart({ raw: food, low: written(food), after: "" }).matches;
    // "Cooking oil" is printed as "Vegetable oil", so only the words their rows print count.
    const its = real(listen(written(food)).text).filter((w) => foods.has(w) && !describes(w) && lines.some((l) => matches.includes(l.item) && l.nameWords.has(w)));
    const all = lines.filter((l) => matches.includes(l.item) && its.length > 0 && its.every((w) => l.nameWords.has(w)));
    // "Snacks" is raisins and popcorn too, and nobody can say which of those is big.
    if (all.length === 0 || matches.length - all.length >= all.length) return null;
    if (kinds.length > 0) {
      const own = all.filter((l) => kinds.every((w) => l.said.has(w)));
      if (own.length > 0 && own.length < all.length) return own;
      if (own.length === 0) return null;
    }
    for (const field of ["gal", "lb", "oz", "ct"]) {
      const sizes = all.map((l) => l.sizes.filter((s) => s.field === field).map((s) => s.high));
      if (all.length < 2 || sizes.some((each) => each.length === 0)) continue;
      const each = sizes.map((s) => (big ? Math.max(...s) : Math.min(...s)));
      const most = big ? Math.max(...each) : Math.min(...each);
      if (each.some((size) => size !== most)) return all.filter((_, i) => each[i] === most);
    }
    return null;
  }

  /** A "no" is still in there after everything readable is out. It doesn't say what to. */
  const ruledSomethingOut = (low: string) => {
    const said = low.replace(ABOUT_THE_ORDER, " | ");
    return saysNo(said, printed) || ALSO_NO.test(said);
  };

  /** "Omit celery", "cancel the bananas", "anything besides ham": all of them say what not to show, so they read as "without". */
  const leftOut = (query: string) =>
    query.replace(NOT_ON, "not ").replace(RULES_OUT, (all: string, after: string) => {
      const next = split(written(after)).filter((w) => !FILLER.has(w)).slice(0, 3);
      const said = next.some((w) => (foods.has(single(w)) && !describes(single(w))) || ABSENT_FOODS.has(single(w))) || (next.length > 0 && (COLORS.has(next[0]!) || next[0]! in STATES) && hasFood(query.replace(all, " ")));
      return said ? ` ${/^(?:exclud|other than|besides|apart|aside)/i.test(all) ? "except" : INSIDE.test(all) ? "without" : "don't send"} ${after}` : all;
    });

  /** Names a food, spelled right or a letter off. */
  const hasFood = (text: string) =>
    split(text).some((w) => {
      const one = single(w);
      return (foods.has(one) && !describes(one)) || (w.length > 3 && !known(w) && !known(one) && meant(one, false).some((m) => m.split(" ").some((x) => foods.has(x) && !describes(x))));
    });

  /** Can stand in front of "ones": a color, a cut, how it comes, a size, or a kind the list has. */
  const saysWhich = (word: string) => split(word).length > 0 && split(word).every((w) => describes(single(w)) || w in UNIT || foods.has(single(w)) || WHICH_ONE.has(w));

  /** The rows "not the red ones" means, or null when nobody can say. */
  function notThis({ which, foods: named }: NotThis): Refused | null {
    const { sizes, rest } = takeSizes(written(which));
    const words = split(rest).filter((w) => !FILLER.has(w) && !(w in UNIT)).map(single);
    if (words.length + sizes.length === 0 || words.some((w) => !known(w))) return null;
    const holds = (l: Ready<T>) =>
      words.every((w) => (STATES[w] ? l.state === STATES[w] : l.said.has(w) || l.kinds.has(w))) && sizes.every((size) => l.sizes.some((s) => (size.field === "any" || s.field === size.field) && s.low <= size.low && s.high >= size.high));
    const animal = words.some((w) => MEATS.has(w));
    for (const food of named) {
      const { matches, near } = find(`${food} `);
      const all = lines.filter((l) => matches.includes(l.item) || near.includes(l.item));
      const own = all.filter(holds);
      // "Sausage, but not the pork ones": one that doesn't say its meat could be pork too.
      const rows = animal ? [...own, ...all.filter((l) => !own.includes(l) && ![...l.nameWords].some((w) => MEATS.has(w) && !words.includes(w) && w !== "sausage"))] : own;
      if (rows.length > 0) return { text: `${which} ${food}`, inside: false, ordered: true, rows: rows.map((l) => l.item.id) };
    }
    return { text: `${which} ${named[0]!}`, inside: false, ordered: true, rows: [] };
  }

  /** "No red peppers, green only", "no red peppers, other colors ok": what's left is still about peppers. */
  function withFood(wanted: string, refused: Refused[]): string {
    // "No shrimp cup noodles, chicken ok": the chicken ones.
    const kind = real(wanted.replace(OTHER_KINDS, " "));
    const ofIt = kind.length === 1 && lines.find((l) => /^\w+ \w+, \w+$/.test(l.item.name) && single(fold(l.item.name.split(", ")[1]!)) === kind[0] && wordsOf(l.item.name.split(", ")[0]!).every((w) => wordsOf(refused[0]!.text).includes(w)));
    if (ofIt) return ofIt.item.name.replace(",", "");
    const colors = split(wanted).filter((w) => !SMALL_WORDS.has(w) && !ONLY.test(w) && !NOT_ANY.has(w));
    const onlyColors = colors.length > 0 && colors.every((w) => HUES.has(single(w)));
    if ((hasFood(wanted) && !onlyColors) || wholeGroup(written(wanted).trim()) || !(split(wanted).some((w) => COLORS.has(w) || w in STATES || w === "orange") || OTHER_KINDS.test(wanted))) return wanted;
    const food = split(written(refused[0]!.text)).filter((w) => !describes(single(w)) && w !== "orange" && !FILLER.has(w)).join(" ");
    return hasFood(food) ? `${wanted.replace(OTHER_KINDS, " ")} ${food}` : wanted;
  }

  /** "Quit sending popcorn" is about the order. "Nut free" and "is there butter in it" are about what's inside. */
  function justAFood(typed: string): boolean {
    const asked = dietRequest(typed, { names: printed, isFood });
    if ((asked && asked.kind !== "avoid") || asksLabel(written(typed)) || FOR_HEALTH.test(typed) || /\bfree\b/i.test(typed)) return false;
    const named = real(typed).filter((w) => (foods.has(w) && !describes(w)) || FOODS.has(w) || ALLERGENS.has(w));
    return named.length > 0 && named.every((w) => foods.has(w) && !ALLERGENS.has(w) && w !== "pork");
  }

  /** They turned down one whole food, or one cut, for another. It says nothing about what's inside the one they want. Pork and allergens always might. */
  function turnedDown(no: Refused, rows: T[]): boolean {
    const { text, inside, ordered, within } = no;
    if (!inside) return true;
    const words = real(text);
    const name = words.join(" ");
    if (words.length === 0) return false;
    // The canned dish, by its name.
    if (name === "pork bean") return !within;
    // "Not the whole wheat macaroni" is that box, and says nothing about wheat.
    if (!within && rows.length > 0 && words.length > 1 && listed.has(words.at(-1)!) && !words.some((w) => w === "pork" || SEASONING.has(w)) && !ALLERGENS.has(words.at(-1)!) && rows.every((it) => words.every((w) => lines.find((l) => l.item === it)!.nameWords.has(w)))) return true;
    if (words.some((w) => (ALLERGENS.has(w) && !(w === "meat" && words.length > 1)) || w === "pork")) return wholeGood(no);
    const animal = (w: string) => MEATS.has(w) && !["ham", "bacon", "tuna", "sausage"].includes(w);
    const cut = (w: string) => CUTS.has(w) || ["roll", "link", "hash", "meat"].includes(w);
    if (words.some(cut) && words.every((w) => cut(w) || animal(w) || describes(w))) return true;
    if (!within && rows.length > 0 && listed.has(name) && !words.every(animal) && lines.every((l) => !rows.includes(l.item) || ANIMAL.some((k) => l.kinds.has(k)))) return true;
    if (wholeGood(no)) return true;
    return Boolean(ordered) && !words.some((w) => MADE_WITH.has(w)) && (listed.has(name) || words.every((w) => MEATS.has(w) || cut(w) || describes(w)));
  }

  /** "No buns", "no turkey", "no rice": a food of its own, and not an allergen or a seasoning. It comes off the order and the rest stays. */
  function wholeGood({ text, within, ordered, apart: own }: Refused): boolean {
    const words = real(text);
    // "Lunch: beef patties, tomatoes. No milk." and "just bacon, leave out the eggs" are about what to send.
    if (words.length === 1 && ((own && words[0] === "milk") || (ordered && ["milk", "egg"].includes(words[0]!)))) return true;
    return !within && words.length > 0 && (hasFood(text) || words.some((w) => ON_ITS_OWN.has(w))) && !words.some((w) => ALLERGENS.has(w) || SEASONING.has(w) || w === "pork");
  }

  /** What they can't have, or what's in something: only the label could say. Anything else they turned down is about the order. */
  function aboutWhatsIn(typed: string, wanted: string, refused: Refused[]): boolean {
    const asked = dietRequest(typed, { names: printed, isFood });
    if (asksLabel(written(wanted)) || (asked && asked.kind !== "avoid") || dietRequest(wanted, { names: printed, isFood }) || FOR_HEALTH.test(typed)) return true;
    return refused.some((no) => no.inside && !turnedDown(no, meantBy(no.text)) && real(no.text).some((w) => ALLERGENS.has(w) || FOODS.has(w) || MADE_WITH.has(w)));
  }

  /** Every food in it has a word we know. Anything less, and nobody can say what they're ruling out. */
  const readable = (words: string) =>
    words
      .split(/\s*(?:[,/&]|\b(?:and|or|nor)\b)\s*/i)
      .filter((one) => /\p{L}/u.test(one))
      .every((one) => {
        const said = split(one);
        const food = (w: string) => foods.has(single(w)) || foods.has(w) || (!known(w) && meant(single(w), false).some((m) => m.split(" ").some((x) => foods.has(x))));
        return said.some((w) => food(w) || COLORS.has(w)) || (said.length < 4 && said.some((w) => ON_ITS_OWN.has(single(w))));
      });

  /** Every row a refused food could mean: "orange" is the fruit, the juice and the peppers. */
  function meantBy(text: string): T[] {
    const words = split(text).filter((w) => !FILLER.has(w) && !TALK.has(w) && !/^\d/.test(w));
    // "No roll" is the turkey roll. "No case of bacon" isn't about cases.
    const whole = wordsOf(text).filter((w) => !FILLER.has(w));
    // "Skip the turkey roll" is that one, not every turkey.
    const its = whole.length > 1 && listed.has(whole.join(" ")) ? lines.filter((l) => whole.every((w) => l.said.has(w))) : [];
    if (its.length > 0) return its.map((l) => l.item);
    const named = words.filter((w) => !BOXES.has(single(w)) && !COUNTED.has(w));
    const said = (named.length > 0 ? named : words).filter((w, _, all) => !isStrange(w) || all.every(isStrange)).map((w) => (known(w) ? [single(w)] : meant(single(w), false)));
    const holds = (l: Ready<T>, w: string) => w.split(" ").every((x) => l.said.has(x) || l.kinds.has(x) || (l.state !== undefined && STATES[x] === l.state));
    const own = said.length > 0 ? lines.filter((l) => said.every((ways) => ways.some((w) => holds(l, w))) || (said.length === 1 && said[0]!.some((w) => MADE_OF[l.item.id] === w))).map((l) => l.item) : [];
    return [...new Set([...own, ...find(`${text} `).matches])];
  }

  /** One thing, grown and packed plain. Nothing else is in it. */
  const isPlain = (it: T) => it.state === "fresh" || PLAIN.has(it.id);

  /**
   * The rest of an order once every "no" in it is read. Fresh produce, plain frozen vegetables and plain rice are only what they're called, so they stay.
   * Anything made could have the refused food in it, so it's named and not shown. Null when that can't be told, and then no food is shown at all.
   */
  function carryOn(rest: string, refused: Refused[], states: Set<T>): (Heard<T> & { gone: Set<T> }) | null {
    const low = written(rest);
    if (dietRequest(rest, { names: printed, isFood }) || asksLabel(low) || ruledSomethingOut(low)) return null;
    const cut = inParts(rest);
    const parts = cut.length > 0 ? cut : [{ raw: rest.trim(), low: low.trim(), after: "" }];
    const found = parts.map(onePart);
    /** "Cup noodles except shrimp": the refused rows are some of the ones they asked for, so they're picking among them. */
    const isKind = (rows: T[]) => found.some(({ matches }) => matches.some((it) => rows.includes(it)) && matches.some((it) => !rows.includes(it)));
    const noes = refused.map((no) => {
      const { text } = no;
      const words = real(text);
      // "Bacon, no onions": a food of its own, not the one they asked for. What they named is shown, and the page says to ask what's in it.
      // "Bacon without onions", an allergy, a diet and "onion free" are about what's inside, and stay that way.
      // "Powdered sugar, no brown sugar" is the other sugar.
      const other = words.length > 1 && listed.has(words.join(" ")) && !MEATS.has(words.at(-1)!) && parts.some((part) => wordsOf(part.low).includes(words.at(-1)!));
      // "No pork and beans" is the can, not every pork.
      const pair = /^\s*pork (?:and|n|&)? ?beans?\s*$/i.test(text);
      const open = no.inside && !no.within && words.length > 0 && (other || (words.length > 1 && (listed.has(words.join(" ")) || pair)) || words.some((w) => ORDERED.has(w))) && words.every((w) => ORDERED.has(w) || describes(w) || foods.has(w)) && !FOR_HEALTH.test(`${rest} ${text}`);
      const inside = no.inside && !open;
      // "Cabbage, no red. Peppers, no green": a color is about the foods beside it, not about every food that comes in it.
      const near = words.length > 0 && words.every((w) => describes(w) || (w === "orange" && !/oranges/i.test(text))) && !words.every(isHow) && no.beside && hasFood(no.beside) ? rowsIn(no.beside) : null;
      const rows = pair ? items.filter((it) => it.id === "pork-and-beans") : no.rows ? items.filter((it) => no.rows!.includes(it.id)) : meantBy(text).filter((it) => !near || (near.has(it) && !askedWith(lines.find((l) => l.item === it)!, words, no.beside!)));
      const lost = !no.rows && rows.length === 0 && !split(text).some((w) => (known(w) || CUTS.has(single(w)) || ABSENT_FOODS.has(single(w)) || ON_ITS_OWN.has(single(w))) && !FILLER.has(w) && !BOXES.has(single(w)) && !COUNTED.has(w));
      // "Sausage except pork links" is one of the sausages, by its own name. "Beef patties. No milk." after a single food may be about what's in it.
      // "Cup noodles without shrimp" is the beef and the chicken: the rows are one name with another word on the end.
      const flavor = !no.rows && rows.length > 0 && !FOR_HEALTH.test(rest) && rows.every((it) => /^\w+ \w+, \w+$/.test(it.name) && words.every((w) => wordsOf(it.name.split(", ")[1]!).includes(w))) && found.some(({ matches }) => matches.length > rows.length && matches.every((it) => it.name.split(",")[0] === rows[0]!.name.split(",")[0]));
      const base = { words, except: no.except, traded: !no.inside && !no.label, flavor, open: open ? (pair ? "pork and beans" : text) : undefined };
      // "Macaroni. Peppers, no red": a color picks among the peppers. It says nothing about the macaroni.
      const hue = near !== null && rows.length > 0 && words.every((w) => HUES.has(w));
      const oneOf = flavor || hue || (no.except && words.length > 1 && listed.has(words.join(" ")) && isKind(rows));
      if (oneOf || open || turnedDown({ ...no, apart: no.apart && parts.length > 1, ordered: no.ordered && (parts.length > 1 || refused.length > 1 || !["egg", "milk"].some((w) => words.includes(w))) }, rows)) return { ...base, inside: false, ordered: no.ordered, rows, allergen: false, ingredient: false, lost };
      return { ...base, inside, ordered: no.ordered, rows, lost, allergen: inside && words.some((w) => ALLERGENS.has(w)) && !listed.has(words.join(" ")) && !(words.length > 1 && listed.has(words.at(-1)!) && !ALLERGENS.has(words.at(-1)!)) && !(no.except && isKind(rows)), ingredient: words.some((w) => w === "pork" || SEASONING.has(w) || (ALLERGENS.has(w) && !no.except)) };
    });
    // Turned down, and nobody can say which food that is: then none is safe to show.
    if (noes.some((no) => no.allergen || no.lost)) return null;
    // "Done with corned beef, need corned beef hash": the longer name was asked for by itself.
    const longer = (it: T, words: string[]) => wordsOf(it.name).length > words.length && parts.some((part, at) => found[at]!.matches.length <= 2 && wordsOf(it.name).every((w) => FILLER.has(w) || wordsOf(part.low).includes(w)));
    // "Apples and orange juice, no oranges": the juice was asked for by name. With an allergen, a meat or beans, the longer name still has it in it.
    const whole = (it: T, no: (typeof noes)[number]) =>
      !no.allergen && !no.words.some((w) => MEATS.has(w) || ALLERGENS.has(w) || w === "bean") && lines.find((l) => l.item === it)!.names.some((name) => name.length > no.words.length && no.words.every((w) => name.includes(w)) && !no.words.includes(name.at(-1)!) && parts.some((part) => ` ${wordsOf(part.low).join(" ")} `.includes(` ${name.join(" ")} `)));
    const out = new Set([...states, ...noes.flatMap((no) => no.rows.filter((it) => (!no.ordered && no.words.length === 1 && MEATS.has(no.words[0]!)) || (!longer(it, no.words) && !whole(it, no))))]);
    const matches: T[] = [];
    const near: T[] = [];
    const exact: T[] = [];
    const asked: string[] = [];
    const held: T[] = [];
    const lost: string[] = [];
    const unlisted: string[] = [];
    for (const [at, part] of parts.entries()) {
      const got = found[at]!;
      // "Beef, not stew meat" picks among the beef. "Beef patties, no onions" is about what's in them.
      const holds = (it: T, no: (typeof noes)[number]) => {
        const inside = MAY_HOLD[it.id];
        // "Soup bowls instead of ham" asks for the soup bowls by name.
        if (!inside || no.rows.includes(it) || (no.traded && got.matches.length < 4)) return false;
        // "Applesauce, no apples" and "raisins, no grapes" ask for the one by its own name, the way "orange juice, no oranges" does.
        if ((it.id === "applesauce" || it.id === "raisins") && wordsOf(part.low).includes(it.id === "raisins" ? "raisin" : "applesauce")) return false;
        // "Set on cornstarch, baking powder" asks for the baking powder.
        if (NAMED_ITSELF.has(it.id) && wordsOf(it.name.replace(/,.*$/, "")).every((w) => wordsOf(part.low).includes(w))) return false;
        if (inside.has("anything")) return !no.words.some((w) => SWEETS.has(w));
        return no.words.some((w) => inside.has(w)) && no.words.every((w) => inside.has(w) || describes(w));
      };
      const fine = (it: T) => isPlain(it) || noes.every((no) => !holds(it, no) && (!no.inside || (!no.ingredient && no.rows.some((row) => got.matches.includes(row)))));
      const left = got.matches.filter((it) => !out.has(it));
      const shown = left.filter(fine);
      matches.push(...shown);
      if (exactly(part.low, shown)) exact.push(...shown);
      near.push(...got.near.filter((it) => !out.has(it) && (isPlain(it) || noes.every((no) => !no.inside && !holds(it, no)))));
      const called = calledIt(part.raw) ?? part.raw;
      // "Mixed veg" is called by the name on its row.
      if (left.length > 0 && shown.length === 0) asked.push(hasFood(called) ? called : left[0]!.name.replace(/, .*$/, "").toLowerCase());
      else held.push(...left.filter((it) => !fine(it)));
      // "For burgers: beef. Not the patties": they still want beef. "2 cs celery, skip the celery" they don't.
      const its = real(listen(part.low).text).filter((w) => foods.has(w) && !describes(w));
      if (got.matches.length > 0 && left.length === 0 && !noes.some((no) => its.some((w) => no.words.includes(w)))) lost.push(calledIt(part.raw) ?? part.raw);
      unlisted.push(...got.unlisted);
    }
    // The record names one chili with beans. It doesn't say the other has none.
    const chili = noes.some((no) => no.words.some((w) => w === "bean")) ? matches.filter((it) => it.id === "chili-con-carne") : [];
    const all = [...new Set(matches)].filter((it) => !chili.includes(it));
    const close = [...new Set([...chili, ...near])].filter((it) => !all.includes(it));
    if (all.length + close.length === 0 && lost.length === 0) return null;
    const sizes = refused.filter((no) => no.bySize).flatMap((no) => items.filter((it) => no.rows!.includes(it.id)));
    const shown = [...all, ...close];
    const says = (it: T, no: (typeof noes)[number]) => wordsOf(it.name).some((w) => no.words.includes(w));
    // It's only said when it's so: something shown could have it inside, and nothing left on the page is called that.
    const without = noes.filter((no) => no.open && shown.some((it) => !isPlain(it) && !(CUT.has(it.id) && no.words.some((w) => MEATS.has(w) || SEAFOOD.has(w) || ANIMAL.includes(w)))) && ![...shown, ...held].some((it) => says(it, no))).map((no) => no.open!.toLowerCase());
    // Something they cancelled isn't missing from the list. "Cup noodles without shrimp" cancels no shrimp.
    const off = (name: string) => noes.some((no) => !no.flavor && no.words.length > 0 && no.words.every((w) => wordsOf(name).includes(w)));
    return { kind: "foods", matches: all, exact: [...new Set(exact)].filter((it) => all.includes(it)), near: close, several: parts.length > 1, leftover: true, unlisted: [...new Set(unlisted)].filter((name) => !off(name)), asked: [...new Set(asked)], ...(held.length > 0 && { held: [...new Set(held)].filter((it) => !all.includes(it)) }), ...(lost.length > 0 && { lost: [...new Set(lost)] }), ...(sizes.length > 0 && { bySize: sizes }), ...(without.length > 0 && { without: [...new Set(without)] }), refused: true, gone: out };
  }

  /** "not frozen broccoli" is fresh broccoli. */
  function notState(text: string): { rest: string; out: Set<T> } {
    const out = new Set<T>();
    // Only the food it's said about: the one beside it, or the one before the comma. "Nothing frozen" is about all of them.
    const pieces = text.split(/(?<=[,;.\n])/);
    /** "Not frozen broccoli" is about the broccoli. "Not frozen" by itself is about everything in the order, wherever it stands. */
    const next = (tail: string) => /^\s*((?:(?!(?:and|or|but|nor|n|then|so|just|only|please|pls|thanks|we|i|need|want|send)\b)[\p{L}'’-]+\s*){1,3})/iu.exec(tail)?.[1] ?? "";
    const plain = text.replace(NOT_STATE, " ");
    const about = (at: number) => {
      const beside = [at, at - 1].map((i) => pieces[i]).find((piece) => piece !== undefined && hasFood(piece.replace(NOT_STATE, " ")));
      const words = beside === undefined || /\bnothing\b/i.test(pieces[at]!) ? [] : wordsOf(beside).filter((w) => foods.has(w) && !describes(w));
      return lines.filter((l) => words.length === 0 || words.some((w) => l.said.has(w) || l.kinds.has(w) || l.near.flat().includes(w)));
    };
    const rest = pieces
      .map((piece, at) => {
        // "Peppers, cabbage, red only": each of them, in red, when it comes in red.
        const colors = ONLY.test(piece) && at > 0 ? wordsOf(piece).filter((w) => !SMALL_WORDS.has(w) && !ONLY.test(w)) : [];
        if (colors.length > 0 && colors.every((w) => COLORS.has(w))) {
          const named = [...new Set(wordsOf(text).filter((w) => foods.has(w) && !describes(w)))].map((w) => lines.filter((l) => l.said.has(w) || l.kinds.has(w)));
          const come = named.filter((its) => its.some((l) => colors.some((w) => l.said.has(w))));
          come.flat().filter((l) => !colors.some((w) => l.said.has(w))).forEach((l) => out.add(l.item));
          if (come.length > 0) return " ";
        }
        // "Soup: chicken, carrots. Not canned soup": it says what not to send, so it asks for nothing.
        const first = new RegExp(NOT_STATE.source, "i").exec(piece);
        const after = first && !/\p{L}|\d/u.test(piece.slice(0, first.index)) ? next(piece.slice(first.index + first[0].length)) : "";
        const drops = hasFood(after) && pieces.slice(0, at).some((other) => hasFood(other.replace(NOT_STATE, " ")));
        const left = piece.replace(NOT_STATE, (all, word: string, ...more: unknown[]) => {
          // "No frozen", and nothing else: they haven't said what they do want.
          if (/^\W*(?:but )?(?:nothing|no|without)\b/i.test(all) && !hasFood(text.replace(all, " "))) return all;
          const state = STATES[word.toLowerCase().replace(/^.* /, "").replace(/^cans$/, "can")]!;
          const own = next(piece.slice((more.find((one) => typeof one === "number") as number) + all.length));
          const its = hasFood(own) ? wordsOf(own).filter((w) => foods.has(w) && !describes(w)) : [];
          lines
            .filter((l) => comes(l, state) && (its.length > 0 ? its.some((w) => l.said.has(w) || l.kinds.has(w) || l.near.flat().includes(w)) : !askedThatWay(l, state, plain)))
            .forEach((l) => out.add(l.item));
          return state === "frozen" && !/\bfresh\b/i.test(text) && (hasFood(piece.replace(NOT_STATE, " ")) || !hasFood(plain)) ? " fresh " : " ";
        });
        if (drops) return left.replace(after, " ").replace(/\bfresh\b/gi, " ");
        // "Fresh only": then it isn't the frozen one or the canned one either, not even as a close match.
        const states = ONLY.test(left) ? new Set(split(left.replace(/\bcan\b/gi, " ")).flatMap((w): (State | "dry")[] => (w === "dry" || w === "dried" ? ["dry"] : STATES[w] ? [STATES[w]!] : []))) : new Set<State | "dry">();
        if (states.size > 0) {
          const other = (l: Ready<T>) => l.state && !states.has(l.state) && ![...states].some((state) => l.said.has(state) || (state === "dry" && DRY.has(l.item.id)));
          // "Corned beef and only fresh tomatoes": it's about the ones that come that way.
          const here = about(at);
          const words = wordsOf(piece).filter((w) => foods.has(w) && !describes(w));
          const its = (w: string) => here.filter((l) => l.said.has(w) || l.kinds.has(w));
          const come = words.filter((w) => its(w).some((l) => l.state && !other(l)));
          (come.length > 0 ? come.flatMap(its) : here).filter(other).forEach((l) => out.add(l.item));
          // "Carrots, broccoli, fresh only" is all of them, unless another one says how it comes. Corned beef has no fresh one, so it stays.
          pieces.forEach((piece, i) => {
            if (i === at || !hasFood(piece) || split(piece.replace(/\bcan\b/gi, " ")).some((w) => STATES[w])) return;
            const its = about(i);
            if (its.some((l) => l.state && !other(l))) its.filter(other).forEach((l) => out.add(l.item));
          });
        }
        return left;
      })
      .join("");
    return { rest, out };
  }

  const isDish = (text: string) => {
    const name = wordsOf(text).filter((w) => !FILLER.has(w)).join(" ");
    return NEXT.some(([key]) => wordsOf(key).join(" ") === name) || lines.some((l) => [l.title.split(" "), ...l.names].some((n) => n.filter((w) => !FILLER.has(w)).join(" ") === name));
  };

  /* ---------- whole orders ---------- */

  /** Names a food, ours or not, once the amounts and the talk are gone. */
  const namesFood = (low: string) =>
    wordsOf(takeSizes(listen(low).text).rest).some((w) => !describes(w) && !(w in UNIT) && (foods.has(w) || (!ABSENT.has(w) && meant(w, false).some((m) => m.split(" ").some((x) => foods.has(x))))));
  /** Only how a food comes, or how much of it: "2-inch cubes", "6/#10", "frozen". */
  const onlyDetail = (low: string) => {
    const words = wordsOf(takeSizes(listen(low).text).rest).filter((w) => !FILLER.has(w));
    return words.every((w) => describes(w) || w in UNIT || BOXES.has(w)) && !split(low).some(isStrange);
  };

  /** What comes after "for the", "at a" or "for" is where it's going, not what it is. */
  const goesTo = (text: string, word: string) => /\b(?:(?:for|to|at|from|in|near|by|on) (?:an?|the|my|our|your|his|her|their) (?:[\p{L}'’-]+ ){0,3}|for (?:[\p{L}'’-]+ )?)$/iu.test(text.slice(0, Math.max(0, text.toLowerCase().indexOf(word.toLowerCase()))));

  /** What they called something that isn't here, without its amount or its day: "2 flats of eggs by Friday" is "eggs". */
  function calledIt(raw: string): string | null {
    const text = raw.replace(DETAILS, " ").trim();
    const pair = PAIR.exec(text);
    if (pair) return pair[0];
    const amount = STARTS_WITH_AMOUNT.test(text);
    const runs: string[][] = [[]];
    const tokens = text.replace(/[()[\]"“”]/g, " ").split(/\s+/);
    for (const [at, token] of tokens.entries()) {
      const bare = fold(token).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      const w = single(bare);
      const skip = !bare || /^x?\d/.test(bare) || bare in UNIT || BOXES.has(w) || COUNTED.has(w) || COUNTED.has(bare) || bare in NUMBER || DAY.test(bare) || new RegExp(`^${MONTH}$`).test(bare) || [FILLER, TALK, TOPICS, NOTES].some((set) => set.has(bare) || set.has(w)) || (everyday(bare) && !namesKind(bare, tokens[at + 1]));
      if (skip && !(ABSENT_FOODS.has(w) && !FILLER.has(bare))) runs.push([]);
      else runs.at(-1)!.push(token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));
      if (/[.!?:]$/.test(token) && bare.length > 3) runs.push([]);
    }
    const full = runs.filter((run) => run.length > 0);
    const knows = (run: string[], test: (w: string) => boolean) => run.some((t) => split(t).some((w) => test(w) || test(single(w))));
    const food = full.find((run) => knows(run, (w) => foods.has(w) && !describes(w)));
    const goes = (run: string[]) => SETTING.test(text) || goesTo(text, run[0]!);
    const strange = full.filter((run) => !goes(run)).find((run) => run.length < 4 && knows(run, (w) => w.length > 2 && !known(w)));
    const said = food ?? (amount || text.split(/\s+/).length < 5 ? strange : undefined) ?? (amount ? full.find((run) => run.length < 4 && !goes(run)) : undefined);
    if (said) {
      // "Cream of mushroom", "leg of lamb".
      const name = said.join(" ");
      const at = text.indexOf(name);
      const of = at < 0 ? null : /^ of (?!the\b|our\b|my\b|your\b|each\b|any\b|both\b)\p{L}{3,}/u.exec(text.slice(at + name.length));
      // "Bacon and eggs, can I ask": the "can" was a question starting.
      return of ? name + of[0] : name.replace(/(?<=\p{L}{3}) (?:can|could)$/iu, "");
    }
    // Alone between two commas, any word that isn't talk is something they want: "toast", "napkins".
    return isThing(raw) ? full.map((run) => run.join(" ")).join(" ") : null;
  }

  const isThing = (raw: string) => {
    const words = split(raw.replace(DETAILS, " ")).filter((w) => !/^x?\d/.test(w) && !(w in UNIT) && !COUNTED.has(w));
    const talk = (w: string, i: number) => [TALK, TOPICS, NOTES, FILLER].some((set) => set.has(w) || set.has(single(w))) || (everyday(w) && !namesKind(w, words[i + 1])) || DAY.test(w) || new RegExp(`^${MONTH}$`).test(w);
    return !SETTING.test(raw) && words.length > 0 && words.length < 4 && !words.some(talk) && words.some((w) => w.length > 2 && !BOXES.has(single(w)) && !describes(single(w)));
  };

  interface Part {
    raw: string;
    low: string;
    /** The word or mark between this part and the one before it. */
    after: string;
  }

  /** "Cup noodles 10 cs (beef 5, shrimp 5)" is beef cup noodles and shrimp cup noodles. */
  const kindsOf = (text: string) =>
    text.replace(/([^\n,;()]+)\(([^()\n]*[,&/][^()\n]*)\)/g, (all, food: string, kinds: string) => {
      const name = real(listen(written(food)).text).join(" ");
      const each = kinds.split(/\s*(?:[,&/]|\band\b)\s*/).filter(Boolean);
      return name && each.every((kind) => find(`${name} ${real(written(kind)).join(" ")} `).matches.length > 0) ? each.map((kind) => `${name} ${kind}`).join("\n") : all;
    });

  /**
   * "Orange and yellow bell peppers" is two kinds of pepper, not a fruit and a pepper. The words before the "and" belong to the noun after it
   * when the list has both. "Oranges and yellow bell peppers" is two foods.
   */
  function shareNoun(pieces: Part[]): void {
    for (let end = pieces.length - 1; end > 0; end -= 1) {
      const tail = split(pieces[end]!.low);
      if (!/^(?:and|&|or|n|plus|\/)$/.test(pieces[end]!.after)) continue;
      const own = titleIn(tail);
      for (let at = end - 1; at >= 0; at -= 1) {
        const piece = pieces[at]!;
        const words = split(takeSizes(listen(piece.low).text).rest);
        const kind = words.filter((w) => !FILLER.has(w) && !BOXES.has(single(w)));
        if (kind.length === 0 || kind.length > 2 || kind.some((w) => own.includes(w)) || kind.some((w) => plurals.has(single(w)) && single(w) !== w) || (at < end - 1 && !/^(?:,|and|&|or|\/)$/.test(pieces[at + 1]!.after))) break;
        const noun = own.map((_, i) => own.slice(i + 1)).find((rest) => rest.length > 0 && says([...kind, ...rest]));
        if (!noun) break;
        piece.low = `${piece.low} ${noun.join(" ")}`;
      }
    }
    // "Bell peppers, orange and red", "cup noodles beef and shrimp", "vegetable oil 5 gallon and 1 gallon": the noun came first.
    for (let at = 1; at < pieces.length; at += 1) {
      const piece = pieces[at]!;
      let from = at - 1;
      while (from > 0 && titleIn(split(pieces[from]!.low)).length === 0) from -= 1;
      const before = pieces[from]!;
      if (!/^(?:,|and|&|or|n|plus|\/|)$/.test(piece.after)) continue;
      const own = titleIn(split(before.low));
      const kind = titleIn(split(piece.low));
      const { sizes } = takeSizes(piece.low);
      const kinds = kind.length > 0 && kind.length < 3 && kind.every((w) => (describes(single(w)) && !(w in STATES)) || w === "orange" || (known(w) && !listed.has(single(w)) && !ABSENT_FOODS.has(single(w)) && !MEATS.has(single(w)) && !CUTS.has(single(w))) || (own.includes("noodle") && MEATS.has(w)) || (own.includes("noodle") && w === "shrimp"));
      const onlySize = kind.length === 0 && sizes.length > 0 && piece.after !== "" && pieces.slice(from, at).some((p) => takeSizes(p.low).sizes.length > 0);
      if (own.length === 0 || !(kinds || onlySize)) continue;
      const nouns = [own, ...own.map((_, i) => own.slice(i + 1)), ...own.map((_, i) => own.slice(0, i))].filter((rest) => rest.length > 0 && !kind.some((w) => rest.includes(w)));
      const noun = nouns.find((rest) => (onlySize ? once(`${rest.join(" ")} ${piece.low} `).matches.length > 0 && listed.has(rest.map(single).join(" ")) : says([...kind, ...rest])));
      if (!noun) continue;
      piece.low = `${onlySize ? noun.join(" ") : ""} ${piece.low} ${onlySize ? "" : noun.join(" ")}`.trim();
      // A noun with only its kinds after it isn't one more food.
      if (!onlySize && noun === own && piece.after === "," && from === at - 1) {
        piece.raw = `${before.raw}, ${piece.raw}`;
        piece.after = before.after;
        pieces.splice(at - 1, 1);
        at -= 1;
      }
    }
  }
  /** The words of a piece that name its food, without the amount. */
  const titleIn = (words: string[]) => split(takeSizes(listen(words.join(" ")).text).rest).filter((w) => !FILLER.has(w) && !BOXES.has(single(w)));
  /** Some row has every one of these in its own name. */
  const says = (words: string[]) => lines.some((l) => words.every((w) => l.nameWords.has(single(w)) || l.names.some((n) => n.includes(single(w)))) && once(`${words.join(" ")} `).matches.includes(l.item));

  /** Cuts an order into its foods: at every line, comma, "and", "&", "+" and slash, and at every new amount. */
  function inParts(query: string): Part[] {
    const pieces: Part[] = [];
    let after = "";
    for (const bit of kindsOf(query.replace(DETAILS, " ")).split(BETWEEN)) {
      if (BETWEEN_ONLY.test(bit)) {
        after = bit.trim().toLowerCase() || "\n";
        continue;
      }
      bit.split(NEW_AMOUNT).forEach((raw, i) => {
        if (!raw.trim()) return;
        // Once they've said thanks, what's left is a name.
        pieces.push({ raw: raw.trim(), low: written(notState(raw.trim()).rest).replace(/\s+/g, " ").trim(), after: i > 0 ? "" : after });
      });
      after = "";
    }
    shareNoun(pieces);
    const bye = pieces.findIndex((p, i) => i > 0 && GOODBYE.test(p.low));
    const parts: Part[] = [];
    let waiting: Part | undefined;
    for (const [i, piece] of pieces.entries()) {
      if (bye > 0 && i >= bye && !STARTS_WITH_AMOUNT.test(piece.raw) && !namesFood(piece.low) && !wordsOf(piece.low).some((w) => ABSENT_FOODS.has(w))) continue;
      if (pieces.length > 1 && wholeGroup(piece.low)) {
        parts.push({ ...piece });
        continue;
      }
      const last = parts.at(-1);
      const joined = last && `${last.low} ${piece.after === "&" ? "and" : piece.after} ${piece.low}`;
      // "Pork and beans", "mac & cheese": one thing with a joining word in it.
      if (joined && ((JOINED.test(joined) && !JOINED.test(last.low) && /^(?:and|&|n)$/.test(piece.after)) || (piece.after === "," && !wordsOf(piece.low).some((w) => foods.has(w) && !describes(w) && wordsOf(last.low).includes(w)) && titles.has(real(listen(joined, true).text).join(" "))))) {
        last.raw += `${piece.after === "," ? "" : " "}${piece.after} ${piece.raw}`;
        last.low = written(joined);
      } else if (waiting && !onlyDetail(piece.low)) {
        // "5 cases", then "bacon" on the next line. "Red and green peppers" are two kinds of one food.
        const kind = wordsOf(takeSizes(waiting.low).rest).filter((w) => !FILLER.has(w) && !BOXES.has(w) && !(w in STATES));
        const tail = split(takeSizes(piece.low).rest).filter((w) => !FILLER.has(w) && !describes(single(w)));
        if (kind.length > 0 && /^(?:and|&|or|,|\/)$/.test(piece.after) && once(`${kind.join(" ")} ${tail.join(" ")} `).matches.length > 0) parts.push({ ...waiting, low: `${kind.join(" ")} ${tail.join(" ")}` }, piece);
        else parts.push({ raw: `${waiting.raw} ${piece.raw}`, low: `${waiting.low} ${piece.low}`, after: waiting.after });
        waiting = undefined;
      } else if (piece.low && onlyDetail(piece.low)) {
        const kinds = wordsOf(takeSizes(piece.low).rest).filter((w) => !FILLER.has(w) && !(w in UNIT) && !BOXES.has(w));
        const next = pieces[i + 1];
        const startsNew = !last || (kinds.length > 0 && next && /^(?:and|&|or)$/.test(next.after) && !onlyDetail(next.low) && piece.after !== "" && !/^(?:and|&|or)$/.test(piece.after));
        if (startsNew) waiting = waiting ? { ...waiting, raw: `${waiting.raw} ${piece.raw}`, low: `${waiting.low} ${piece.low}` } : piece;
        else {
          last.raw += ` ${piece.raw}`;
          last.low += ` ${piece.low}`;
        }
      } else if (/\p{L}{2}|\P{ASCII}/u.test(piece.raw) && (namesFood(piece.low) || calledIt(piece.raw) || (pieces.length > 1 && isThing(piece.raw)))) parts.push({ ...piece });
    }
    // "Chicken and beef base" is two bases.
    parts.forEach((part, i) => {
      const next = parts[i + 1];
      if (!next || !/^(?:and|&|or|,|\/)$/.test(next.after)) return;
      const own = real(listen(part.low).text);
      const tail = real(listen(next.low).text).slice(1);
      if (own.length === 1 && tail.length > 0 && MEATS.has(own[0]!) && listed.has([own[0], ...tail].join(" "))) part.low = [own[0], ...tail].join(" ");
    });
    // "We run a small cafe in Tamuning and need bananas": what comes before the asking isn't about the food.
    for (const part of parts) {
      const asks = /^(.*?)\b(?:need|want|looking for|would like|order|availability (?:on|of|for)|checking on|get|send(?: us| me)?)\s+(?=(.+)$)/.exec(part.low);
      if (asks && asks[1]!.trim() && !wordsOf(asks[1]!).some((w) => foods.has(w) && !describes(w)) && namesFood(asks[2]!) && !ruledSomethingOut(asks[1]!)) part.low = asks[2]!;
    }
    // Who it's for and how often never change which food it is.
    for (const part of parts) {
      const of = part.low.replace(/^.*\b(?:deliver(?:y|ies)|shipments?|supply|orders?) of /, "");
      const food = (namesFood(of) ? of : part.low).replace(/(?<!\b(?:look|looking|ask|asking|search|searching|hoping|price|prices|quote|need)) for (?!\d)(?!.*\b(?:i|we|need|want|send|get|give|bring|order)\b)[^\d]*(?=$| \d)/, "");
      if (namesFood(food)) part.low = food;
    }
    // "No problem if frozen": how it comes is no food by itself, once there is one.
    const only = parts.filter(({ low }) => wordsOf(low.replace(ONLY, " ")).some((w) => !(w in STATES) && !FILLER.has(w)) || !wordsOf(low).some((w) => w in STATES));
    return only.length > 0 ? only : parts;
  }

  interface Found {
    matches: T[];
    near: T[];
    unlisted: string[];
    several?: boolean;
    exact?: T[];
    /** The word in front says which kind, and that kind isn't here: "mandarin oranges". */
    kind?: boolean;
  }

  /** Looks one part of an order up. Each time it finds nothing it asks for less: no size, then only the food. */
  function onePart({ raw, low }: Part): Found {
    const group = wholeGroup(low);
    if (group) return { matches: group, near: [], unlisted: [] };
    const { text } = listen(low);
    const { sizes, rest } = takeSizes(text);
    const words = split(rest);
    const plain = words.filter((w) => FILLER.has(w) || foods.has(single(w)) || describes(single(w)) || !ABSENT.has(w)).join(" ");
    const knows = (w: string) => foods.has(single(w)) || describes(single(w));
    const sure = words.some((w) => foods.has(single(w)) && !describes(single(w)));
    const bare = words.filter((w) => !LOOKS.has(single(w)) && (knows(w) || (!sure && !ABSENT.has(w) && meant(single(w), false)[0] !== single(w)))).join(" ");
    // "Fresh ahi": how it comes says nothing once the food itself isn't one we know.
    const onlyHow = bare !== plain && !split(bare).some((w) => foods.has(single(w)) && !(w in STATES) && !describes(single(w)));
    const twice = new Set(real(text)).size < real(text).length;
    const said = listen(low, true).text;
    const row = twice ? inARow(said) : null;
    let some: T[] = [];
    if (!row) {
      for (const ask of [text, ...(sizes.length > 0 ? [rest] : []), plain, bare]) {
        if (!ask.trim() || (ask === bare && (some.length > 0 || onlyHow))) continue;
        const { matches, several } = find(`${ask.trim()} `);
        if (matches.length === 0) continue;
        // "Dragon fruit", "garbanzo beans": the word that was dropped says which fruit, and it isn't one of these.
        const kind = split(takeSizes(said).rest).some((w, i, all) => HEADS.has(single(all[i + 1] ?? "")) && !split(ask).includes(w) && !describes(single(w)) && !foods.has(single(w)) && /^\p{L}{3,}$/u.test(w) && ![FILLER, TALK, TOPICS, NOTES, LOOKS, COUNTED, BOXES].some((set) => set.has(w) || set.has(single(w))) && !DAY.test(w));
        const named = kind ? calledIt(raw) : null;
        if (named && wordsOf(named).length > 1) return { matches: [], near: matches.slice(0, 4), unlisted: [named], kind: true };
        // It found one food and passed over another: "mushrooms sliced pork and beans".
        const shown = new Set(lines.filter((l) => matches.includes(l.item)).flatMap((l) => [...l.said, ...l.kinds, ...l.near.flat()]));
        if (((split(said).some(isStrange) && !split(ask).some(isStrange)) || real(ask).some((w) => foods.has(w) && !describes(w) && !meant(w, false).some((m) => m.split(" ").every((x) => shown.has(x)))))) {
          if (some.length === 0) some = matches;
          continue;
        }
        // "Bacon kangkong": a word nobody here knows, after a food, may be another one.
        const end = words.reduce((at, w, i) => (foods.has(single(w)) ? i : at), -1);
        const strange: string[] = [];
        for (let i = end + 1; ask === bare && i < words.length && isStrange(words[i]!) && !goesTo(raw, words[i]!); i += 1) strange.push(words[i]!);
        // "10 lb tomatoes" is ten pounds of them, not only the ones in a 10 lb. can.
        const byWeight = ask === text && /^\W*\d+(?:\.\d+)? ?(?:lbs?|pounds?|#)/.test(low) ? find(`${rest.trim()} `).matches.filter((it) => it.state === "fresh" && !matches.includes(it)) : [];
        return { matches: [...matches, ...byWeight], several, near: [], unlisted: strange.length > 0 ? [inTheirWords(strange.join(" "), raw)] : [] };
      }
    }
    const several = row ?? (isDish(text) ? null : inARow(said));
    if (several) {
      // "Potatoes carrots onions": the green onions are close, so the onions aren't missing.
      const nearly = (m: string) => lines.filter((l) => l.near.some((name) => name.join(" ") === wordsOf(m).join(" "))).map((l) => l.item);
      const missed = several.missed.flatMap((m) => (split(m).some((w) => nearly(w).length > 0) ? split(m) : [m]));
      return { matches: several.found.flat(), exact: several.found.flat(), several: true, near: missed.flatMap(nearly), unlisted: missed.filter((m) => nearly(m).length === 0 && !goesTo(raw, m.split(" ")[0]!)).map((m) => inTheirWords(m, raw)) };
    }
    if (some.length > 0) return { matches: some, near: [], unlisted: [] };
    const close = [text, rest, onlyHow ? "" : bare].map((ask) => (ask.trim() ? closest(ask, find(`${ask.trim()} `)).near : [])).find((near) => near.length > 0) ?? [];
    const name = calledIt(raw);
    // It's on the list under that very name, so something else they said about it was in the way.
    const here = name && (listed.has(wordsOf(name).join(" ")) || (wordsOf(name).length === 1 && vocabulary.has(wordsOf(name)[0]!))) ? once(`${name} `).matches : [];
    if (here.length > 0) return { matches: [], near: here.slice(0, 4), unlisted: [] };
    return { matches: [], near: close.slice(0, 5), unlisted: name && !onlyVariety(name, close) ? [name] : [] };
  }

  /** "Roma tomatoes" beside the tomatoes: the food is on the list, and only the variety isn't. A color or a cut is part of what they asked for: "yellow onions", "ground beef". */
  const onlyVariety = (name: string, close: T[]) => {
    const own = lines.filter((l) => close.includes(l.item));
    const words = wordsOf(name).filter((w) => !FILLER.has(w));
    const its = (w: string) => own.length > 0 && own.some((l) => l.nameWords.has(w) || l.names.some((n) => n.length === 1 && n[0] === w));
    return words.some(its) && words.every((w) => its(w) || KINDS.has(w));
  };

  /** The words as they typed them, from the simplified ones a search uses: the longest run of them, never an amount. */
  function inTheirWords(words: string, raw: string): string {
    const want = new Set(words.split(" "));
    let best: string[] = [];
    let run: string[] = [];
    for (const token of raw.split(/\s+/)) {
      const own = split(token);
      if (/^[^\p{L}\d]*x?\d/iu.test(token) || !own.some((w) => want.has(w) || want.has(single(w)))) run = [];
      else run = [...run, token];
      if (run.length > best.length) best = run;
    }
    return best.length > 0 ? best.join(" ").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") : words;
  }

  /** "Canned goods", "canned food": one of the groups by name. */
  function wholeGroup(low: string): T[] | null {
    for (const [name, ids] of SETS) {
      const rest = low.replace(name, " ");
      if (rest !== low && !hasFood(listen(rest).text)) return ids.map((id) => byId.get(id)!);
    }
    const words = split(listen(low).text || low).filter((w) => !SMALL_WORDS.has(w) && !TALK.has(w));
    const said = words.join(" ").replace(/ (?:goods?|foods?|items?|products?|stuff)$/, "");
    const id = said === "canned" || said === "tinned" ? (words.length > 1 ? "canned" : null) : said === "pantry" ? "pantry" : null;
    const own = id ? items.filter((it) => it.group === id) : [];
    return own.length > 0 ? own : null;
  }

  /** Everything but what's ruled out: one food, or a whole order. Every food in it is shown, or named as not found. */
  function lookUp(query: string, low: string, typing: boolean): Heard<T> {
    const one = oneRequest(low, typing);
    const said = listen(low);
    const parts = inParts(query);
    const group = parts.length < 2 ? wholeGroup(low) : null;
    if (group) return { kind: "foods", matches: group, near: [], whole: true };
    // In an order, "deliver after 2" and "200 bento boxes" are no search for a size or a box.
    const got = parts.map((part) => (parts.length > 1 && !namesFood(part.low) && !calledIt(part.raw) ? { matches: [], near: [], unlisted: [] } : onePart(part)));
    const matches = [...new Set(got.flatMap((g) => g.matches))];
    const exact = [...new Set(got.flatMap((g, i) => (g.exact ?? (exactly(parts[i]!.low, g.matches) ? g.matches : []))))];
    const near = [...new Set(got.flatMap((g) => g.near))].filter((it) => !matches.includes(it));
    const unlisted = [...new Map(got.flatMap((g) => g.unlisted).map((name) => [name.toLowerCase(), name])).values()];
    // One thing asked for is answered as it stands, unless it turns out to be two, or finds nothing that way.
    // "10 lb romaine" is how much of it. Nothing fresh has a size printed.
    const weighed = parts.length === 1 && exact.length > 0 && one.matches.length === 0 && matches.every(isPlain);
    const order = weighed || parts.length > 1 || (matches.length > 0 && (unlisted.length > 0 || got.some((g) => g.several) || one.matches.length === 0 || (one.near.length === 0 && matches.some((it) => !one.matches.includes(it) && !it.pack))));
    if (order && matches.length + near.length > 0 && !(!weighed && parts.length < 2 && one.near.length > 0 && unlisted.length === 0 && !got.some((g) => g.several))) {
      return { kind: "foods", matches, exact, near, several: parts.length > 1 || got.some((g) => g.several), leftover: said.order || unlisted.length > 0, unlisted };
    }
    // "Butter" isn't here, and neither are "mandarin oranges". The rows beside it are only close.
    if (parts.length === 1 && got[0]!.kind && near.length > 0) return { kind: "foods", matches: [], near, leftover: true, unlisted };
    if (parts.length === 1 && one.kind === "foods" && one.matches.length === 0) {
      const lost = unlisted.length > 0 ? unlisted : [];
      const plain = real(said.text);
      if (lost.length > 0 && plain.length > 0 && plain.every((w) => ABSENT_FOODS.has(w) || STAPLES.has(w))) return { ...one, leftover: true, unlisted: lost };
    }
    // "Popcorn for movie night": what it's for isn't part of the food.
    const [food, use] = low.split(/(?<!\b(?:look|looking|ask|asking|search|searching|hoping)) for (?!\d)/, 2);
    const alone = one.matches.length === 0 && food && use ? lookUp(food, food, false) : null;
    if (alone && (alone.matches.length > 0 || (one.kind === "none" && near.length === 0))) return alone;
    if (one.kind === "none" && near.length > 0) return { kind: "foods", matches: [], near, leftover: true };
    return one.kind === "foods" ? { ...one, several: one.several || parts.length > 1, leftover: said.order } : one;
  }

  /** A brand, or a word we don't know, in front of a food we do: that food is close. */
  function closest(text: string, found: Answer<T>): Answer<T> {
    if (found.matches.length + found.near.length + found.flavor.length > 0) return found;
    const said = split(text).filter((w) => !FILLER.has(w) && !FILLER.has(single(w)));
    const strange = said.filter((w) => /^\p{L}{3,}$/u.test(w) && !known(w) && !known(single(w)));
    if (strange.length === 0 || !said.some((w) => foods.has(single(w)))) return found;
    const rest = find(said.filter((w) => !strange.includes(w)).join(" ") + " ");
    return rest.matches.length > 0 ? { ...none(), near: rest.matches.slice(0, 4) } : found;
  }

  /** One request looked up as it stands. */
  function oneRequest(low: string, typing: boolean): Heard<T> & { partly?: boolean } {
    const nothing: Heard<T> = { kind: "none", matches: [], near: [] };
    const { text, talk } = listen(low);
    const said = split(text).filter((w) => !FILLER.has(w) && !FILLER.has(single(w)));
    const real = takeSizes(text).sizes.length > 0 || said.some((w) => foods.has(single(w)) || w in UNIT || w in STATES || BOXES.has(single(w)) || !describes(w) || (w !== "free" && lines.some((l) => l.printed.has(single(w)))));
    if (!real) return { ...nothing, kind: talk || SUPPLIER.test(low) ? "question" : "none" };

    const still = !typing || /(?:^|\s)\S$/.test(text.trimEnd()) || !low.endsWith(text.trim().split(" ").at(-1)!) ? " " : "";
    const found = closest(text, find(text.trim() + still));
    const plain = said.map(single);
    const shown = new Set([...found.matches, ...found.near, ...found.flavor]);
    // Lines that only share a printed word: "butter" is on the peanut butter. Not worth saying beside a whole group, or for a color.
    const also = plain.length > 0 && plain.length < 3 && !found.partly && found.matches.length < 12 && !plain.includes("orange") ? lines.filter((l) => plain.every((w) => l.nameWords.has(w)) && !shown.has(l.item)).map((l) => l.item) : [];
    const near = [...found.near, ...found.flavor, ...also];
    if (found.matches.length + near.length === 0) return { ...nothing, kind: talk && !said.some((w) => foods.has(single(w))) ? "question" : "none" };
    return { kind: "foods", matches: found.matches, near, partly: found.partly, several: found.several };
  }

  return { find, hear, hearTyping, namesAnother, asksInside };
}

/** Colors of the foods here. "Orange" is one when it stands with the others. */
const HUES = new Set(list("red green yellow orange brown white purple"));
const NOT_ANY = new Set(list("no not or nor and but without then instead rather"));
/** "Hi", "thanks", in front of what they want. */
const HELLO = /^\W*(?:(?:hi|hello|hey|thanks|thank you|thx|tnx|please|pls|ok|okay)\b[\s,.!-]*)+/i;
/** A way they don't want it packed or made, and what a record prints when it comes the other way. */
const OTHER_WAY: [RegExp, RegExp][] = [
  [/,?\s*\b(?:but )?(?:not|no)(?: packed)? (?:in )?(?:the )?oil(?:[ -]packed)?\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind))*(?=\s*(?:$|[,.;!?\n]))/gi, /water-packed/i],
  [/,?\s*\b(?:but )?not (?:the )?(?:sweetened|sweet)\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind))*(?=\s*(?:$|[,.;!?\n]))/gi, /unsweetened/i],
  [/,?\s*\b(?:but )?not (?:the )?white\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind))*(?=\s*(?:$|[,.;!?\n]))/gi, /whole wheat|brown rice/i],
  [/,?\s*\b(?:but )?(?:not|no) (?:in )?(?:the )?heavy syrup\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind))*(?=\s*(?:$|[,.;!?\n]))/gi, /light syrup/i],
  [/,?\s*\b(?:but )?not (?:the )?(?:raw|uncooked)\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind))*(?=\s*(?:$|[,.;!?\n]))/gi, /cooked/i],
];
/** "Everything but the bananas", and nothing else. Not "cancel everything but the bananas". */
const ALL_BUT =
  /^(?:(?:hi|hello|hey|ok|okay|please|pls|thanks)\b[\s,.!-]*)*(?:(?:i|we)(?:['’]?(?:ll|d| will| would))? (?:take|like|want|need|get) |(?:please |pls )?(?:send|give|show|get|bring|list)(?: me| us)? |(?:can|could) (?:i|we|you) (?:get|have|see|send|show)(?: me| us)? |what about |need |want )?(?:everything|anything|(?:all|any)(?: (?:of )?(?:it|the|your|foods?|items?|list|stuff|things?))*|the (?:whole|full|entire) list|(?:the )?whole list)(?: (?:else|you (?:have|got|carry|sell)|u (?:have|got)|on the list|in stock))*,? (?:except(?: for)?|but(?: not| no)?|besides|minus|other than|apart from|aside from|excluding|without|save for|bar) (?:for )?([^.;:\n?!\d]+?)[\s.!?]*(?:\b(?:please|pls|thanks|thank you|thx)\b[\s.!?]*)*$/i;
/** "All vegetables except broccoli." */
const KIND_BUT = /^\W*(?:(?:i |we )?(?:want|need|send|give me|get) )?(?:all|any|every)\b[^,.;\n\d]{3,40}? (?:except(?: for)?|but(?! (?:not|no))|besides|minus|other than|apart from|excluding) ([^.;:\n?!\d]+)$/i;
/** "Raw bacon only", "only raw bacon". Not "only 2 cs bacon", "2 cs only" or "only need bacon". */
const ONLY_THAT = /(?<!\b(?:cs|cases?|bx|box(?:es)?) ?|\d(?:cs|cases?|bx) ?)\bonly\b(?! *(?:\d+ ?(?:cs|cases?|bx|box(?:es)?)?\b(?! ?(?:oz|lbs?|gal|ct|pack|pk))|an? |one |two |three |need|want|if|when|get|send|order|have|got|the best))/i;
/** What stands in front of the food in a plain ask. */
const ASKING = /^\W*(?:(?:hi|hello|hey|i|we|just|need|want|send|get|give|me|us|can|could|you|have|do|got|please|pls|the|some|any)\b\W*)+/i;
const HOW_MANY = /^\s*(?:\d+|an?|one|two|three|four|five|six|some|a few) ?(?:cs|cases?|bx|box(?:es)?|bags?|lbs?)?\b ?(?:of )?/i;
const eachOf = (words: string) =>
  words
    .replace(/\brice and pasta\b/gi, "rice, pasta")
    .replace(/\bpork (?:and|&|n) beans\b/gi, "pork beans")
    .split(/\s*(?:,|&|\band\b|\bor\b|\bnor\b)\s*/i)
    .map((one) => one.replace(/^(?:the |any |your |no |not )+/i, ""))
    .filter((one) => /\p{L}/u.test(one));
const GROUPED = /^(?:vegetables|fruits?|canned goods|pantry)$/i;
const SEAFOOD_ROWS = new Set(["fish-sticks", "tuna-water-packed"]);
/** What to ask about when the only way it's listed is the one they don't want. */
const OTHERWISE: Record<string, string> = table({ canned: "fresh", can: "fresh", tinned: "fresh", frozen: "fresh", fresh: "frozen" });
/** Words in the sheet that add to the food they picked. */
const KEEPS_IT = /^\W*(?:and|&|\+|plus)\s|(?<!\b(?:make|change|switch|swap|turn) )\b(?:also|as well|too|this|it|these|them|along with|on top of)\b/i;
/** "Make that", "change it to", "swap for", "instead": what comes with them is the food they want now. */
const CHANGES_TO = /\b(?:make|change|switch|swap|turn)(?: (?:it|this|that|them|these|those))?(?: out)?(?: (?:to|for|into|with))?\b|\b(?:scratch|nix|forget|never ?mind) (?:that|this|it)\b|\b(?:oops|sorry|i meant?)\b|\binstead\b(?! of\b)|\bnot (?:this|that|these|those)(?: ones?)?\b/gi;
/** "For fruit salad", "for frying chicken", "dark meat ok": a note about the food, not another one. */
const WHAT_FOR = /(?<!\b(?:much|price|prices|cost|quote) )\bfor (?!\d|(?:a|one|two|three) (?:case|box|bag))[^,.;:!?\n]*|\b(?:call|text|email|ask for|deliver to|leave (?:it |them )?(?:with|at)) [^,.;:!?\n]*|\b(?:dark|white|light) meat\b|\b(?:red|green|yellow|brown|white) ones?\b|\bmaple\b|\bcups?\b/gi;
/** How a food is made or seasoned, when it isn't a food itself. */
const NOT_SAID =
  /,?\s*\b(?:but )?not (?:too |the |very |so )?(smoked|unsmoked|hickory|maple|breaded|battered|spicy|mild|seasoned|marinated|peppered|organic|salted|roasted|grilled|fried|jasmine|basmati|thick|thin|crinkle|diced|chopped|shredded|bone-in|flavou?red|instant|roma|heirloom|waxed|imported|local)\b(?: (?:please|pls|thanks|thank you|thx|tnx|ones?|kind|cut))*(?=\s*(?:$|[,.;!?\n]))/gi;
/** Dry goods, for "nothing dry". */
const DRY = new Set(list("oatmeal-regular brown-rice-enriched macaroni rigatoni medium-pasta-shells cup-noodles-chicken cup-noodles-beef cup-noodles-shrimp baking-powder cornstarch brown-sugar powdered-sugar raisins popcorn-lite-butter"));

/** Too small to carry anything. Words like "no", "without", "for", "every" and "price" are never in here. */
const SMALL_WORDS = new Set(list("a an the some any of and or please do does you u have has got i we need want can get is are there your sell carry"));

const NOT_STATE =
  /[,;]?\s*\b(?:but )?(?:(?:not|never|non|isn['’]?t|aren['’]?t|(?:that |which )?(?:hasn|haven|wasn|weren)['’]?t(?: ever)?|(?:that |which )?(?:has|have) (?:not|never)|don['’]?t (?:need|want)(?: it| them| any)?)[ -](?:been |previously )?|(?:nothing|no|without)\s+(?:in )?(?=(?:frozen|fresh|canned|tinned|cans?)\b\s*(?:$|[,.;!\n]|(?:stuff|things?|items?|foods?|please|pls|thanks)\b)))(frozen|fresh|canned|tinned|(?:(?:in|from) )?(?:a )?cans?(?=\s*(?:$|[,.;!\n])))\b(?: (?:stuff|things?|items?))?/gi;
const ONLY = /\b(?:only|just|strictly|exclusively|nothing but|(?:must|has to|have to|needs? to) be)\b/i;
/** "Not on the cob": the cob is what they don't want. */
const NOT_ON = /\bnot (?:on|with|from) (?:the )?(?=\p{L})(?!(?:mon|tues?|wed|thu|fri|sat|sun|site|time|top|hand|you|us|me|my|our)\w*\b)/giu;
/** "Bacon next month." */
const LATER = /\s*\b(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))(?: (?:maybe|instead|thanks?))?$/;
/** The reason after a no: "no more spam, we have too much". */
const TOO_MUCH = /[,;]?\s*\b(?:we|i)(?:['’]ve)? (?:still |already )?(?:have |got |have got )(?:way )?(?:too (?:much|many)|enough|plenty)(?: (?:left|already|now|of (?:it|them|that)))*\b(?! \p{L}{3})\.?/giu;
const OTHER_KINDS = /\b(?:any |the )?(?:other|different) (?:colou?rs?|kinds?|types?|sizes?)\b(?: (?:is|are) (?:ok|okay|fine|good))?|\b(?:ok|okay|fine)\b/gi;
/** Said by somebody who can't have it, not somebody choosing. */
/** A no to a whole kind, or an order for one: nobody can say which rows an unknown word would take out of it. */
const IN_GENERAL = new RegExp(`\\b(?:${GROUP}|everything|anything|all|any|citrus|leafy|greens|nightshades?|cruciferous|tropical|berr(?:y|ies)|melons|deli|processed|carbs?|starchy|tubers?|legumes?|gourds?|squash(?:es)?|sweets|junk|cured|smoked|offal|imported|local|organic|gmo|msg|preservatives?|additives?|nitrates?|artificial|dyes?|spicy|salty|sour)\\b`, "i");
const FOR_HEALTH = /\b(?:allerg\w*|alerg\w*|intoleran\w*|sensitiv\w*|celiac|coeliac|diet\w*|diabet\w*|religio\w*|muslim|hindu|jewish|vegan|vegetarian|halal|kosher|pregnan\w*|(?:can['’]?t|cannot|can not|don['’]?t|do not|doesn['’]?t) (?:eat|have|digest))\b|\b(?:made (?:with|from)|contains?|ingredients?|inside)\b/i;
/** Listed foods that also go into other ones, so turning one down can mean "none in it". */
const MADE_WITH = new Set(list("onion corn sugar oil starch cornstarch shortening bean mayonnaise syrup salt butter pepper rice"));
/** "Tuna in water, not in oil" is about how it's packed. */
const NOT_PACKED = /[,;]?\s*\b(?:but )?not (?:packed )?in (?:oil|water|(?:heavy |light )?syrup|juice)\b/gi;
const DAY = /\b(?:today|tonight|tomorrow|tmr|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|satur|sun)(?:day)?s?|(?:every|each|per|a|next|this) (?:day|week|month)|weekly|monthly|daily|asap|weekend)\b/;
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

/** Things only the supplier can answer, however few words they come in. */
const SUPPLIER = /\b(?:prices?|pric(?:ed|ing)|costs?|quotes?|quotation|how much|(?:in )?stock|wholesale|retail|deliver\w*|ship\w*|containers?|arriv\w*|origins?|expir\w*|shelf life|best by|use by|sell by)\b/;

/** How an order is cut into its foods. The first is kept in the split, to know what stood between two parts. */
const BETWEEN = /(\s*(?:\r?\n|\t{2,}|[;+&•|*]|,(?!\d{3}\b)|(?<=\p{L}{3} ?)\/(?= ?\p{L}{3})|\s[-–—]+\s|(?<=\p{L}{4}|\d ?[ap]m)[.!?](?=\s)|\s(?=(?:thanks|thank you|thx)\b)|\b(?:and|or|plus|also|then|n)\b)\s*)/giu;
const BETWEEN_ONLY = /^\s*(?:\r?\n|\t{2,}|[;+&•|*,/]|[-–—]+|[.!?]|and|or|plus|also|then|n)?\s*$/i;
const COUNT_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|dozen|couple|half";
const PACKED = "cases?|cs|c\\/s|ctns?|cartons?|boxe?s?|bx|bags?|sacks?|cans?|jars?|jugs?|tubs?|bottles?|btls?|packs?|pks?|pkgs?|packages?|pieces?|pcs?|ea|each|heads?|bunch(?:es)?|trays?|flats?|pallets?|crates?|dozens?|doz|dz|rolls?|loaf|loaves|buckets?|pails?|tins?|birds?";
/** Where a new amount starts: "5 cases bacon | 2 cases romaine | 3 honeydews". */
const NEW_AMOUNT = new RegExp(`\\s+(?=(?:a )?(?:\\d+(?:[./]\\d+)?|${COUNT_WORDS})(?: ?(?:-|to|x) ?\\d+)?(?! ?-?(?:in|inch|inches|percent)\\b| ?%)(?: ?-?(?:${PACKED}|${units}|#)(?![\\p{L}\\d])| (?!(?:to|per|or|x|and|a|by|am|pm|${units}|${PACKED})\\b)(?=\\p{L}{3,}))|x ?\\d{1,3}\\b(?! ?(?:\\d|/)))`, "iu");
const STARTS_WITH_AMOUNT = new RegExp(`^\\W*(?:a )?(?:\\d+(?:[./]\\d+)?|${COUNT_WORDS})(?: ?(?:-|to) ?\\d+)? ?(?:x |(?:${PACKED}|${units})\\b|(?=\\p{L}{3,}))`, "iu");
/** Phone numbers, emails and street addresses in an order. "20 cases of Dr Pepper" and "5 cases either way" aren't addresses. */
const DETAILS = new RegExp(
  `\\+?1?[ -]?\\(?\\b\\d{3}\\)?[ .-]\\d{3}[ .-]\\d{4}\\b|\\b\\d{3}-\\d{4}\\b|\\S+@\\S+\\.\\S+|\\b\\d+ (?!(?:${PACKED}|${units})\\b)(?:[\\p{L}.]+ ){1,5}(?:road|rd|street|st|avenue|ave|blvd|boulevard|highway|hwy|drive|dr(?! ?pepper)|lane|ln)\\b\\.?`,
  "giu",
);
const GOODBYE = /^\W*(?:thanks?|thank you|thx|ty|regards|best regards|sincerely|cheers|mahalo|si yuus maase|salamat)\b/;
/** One food, with a joining word in its name. */
const JOINED = /\b(?:pork (?:and|n) beans*|mac(?:aroni)? (?:and )?cheese|mac and cheese|salt and pepper|peanut butter and jelly)\b/;
const PAIR = /\b(?:mac(?:aroni)?|salt|peanut butter)\s*(?:and|&|n)\s*(?:cheese|pepper|jelly)\b/i;
const COUNTED = new Set(list("pcs loave btls bn hd case cs c/s ctn dozen doz dz piece pc ea head bunch tray flat pallet crate loaf loaves roll bx btl pk pkg couple half few lot qty quantity x"));
/** What an order says besides its foods. */
const NOTES = new Set(list(`fast heat goes quiet sup sorry quick left enough confirm confirmed confirmation substitution substitute sub advise invoice receipt po attn attention chef kitchen name note notes signature sign signed gate dock door back front side entrance rear leave driver receive receiving contact ready order
  dont doesnt cant wont either
  lunch dinner supper brunch whatever whichever anyway
  text reply respond response let know if out possible okay ok yes sure total each same usual standing first last mr mrs ms manager mgr dear sir maam team everyone guys morning again new plus also bring drop dropoff off arrive earlier later before between week order# pls plz thx ty regards sincerely`));
/** "Planning a luau", "what's the damage", "hello friend": how a sentence starts, and never how a food does. */
const SETTING = /^\W*(?:\p{L}{3,}ing (?:an?|the|my|our)|need to|what['’]?s|hello|hi|hey|we['’]?re|i['’]?m|first)\b/iu;
/** What a buyer says a food should look like. The records don't, and it's no reason to miss the food. */
const LOOKS = new Set(list("big large small medium jumbo extra tiny ripe unripe nice good quality premium choice prime local imported fancy new more loose"));

/** Foods that come in kinds, so the word in front of one says which kind. */
const HEADS = new Set(list("fruit bean sausage melon lettuce cabbage onion pea potato pepper apple rice oil juice sugar sauce syrup butter noodle orange"));

/** Other ways to say what to leave out. The next few words decide whether it's a food. */
const RULES_OUT = /\b(?:nothing with|omit|avoid|exclud(?:e|ing)|other than|besides|apart from|aside from|instead of|in place of|no more|(?:don['’]?t|do not|didn['’]?t) (?:send|need|include|add|give|bring|put)(?: me| us)?|cancel|take (?:off|out)|stop(?: sending| giving| ordering)?|drop|remove|skip|scratch|hold off on|leave off)\s+((?:(?:the|any|all|my|our|more)\s+)*(?:[\p{L}-]+\s*){1,3})/giu;

const INSIDE = /^(?:nothing with|omit|avoid|exclud|other than|besides|apart from|aside from)/i;

/** More ways to say no than the kit's last check reads. A new one goes here first. */
const ALSO_NO =
  /\b(?:besides|refrain|zero|strike|sin|less(?! than)|dare|stays? (?:home|behind)|can go|touch|ease up|cut back|a problem|trouble|spare(?! ?ribs?\b)|gone off|went off|withhold\w*|throw(?:ing|s)? up|complain\w*|ignore|undo|chang(?:e|ed|ing) (?:my|our) minds?|we return\w*|left out|by mistake|(?:sent|send|sending|went) (?:\w+ )?back|(?:is|are) out (?:for|with) us|on (?:ice|pause)|decline|reject|deduct|kill|toss|unwanted|against|away from|hold(?! (?:for|until|till|at|it|this|my|our|these|them|onto)\b)|leave .{1,40}? on the|(?:leave|leaving|left) .{1,40}? behind|(?:leave|leaving|keep|keeping|take|taking|count|counting|cut|cutting|cross|knock|hold|pull)\b[^\n.;,]{1,40}?\b(?:off|out|away|aside))\b/;

/** A "no" about the order that the kit doesn't know yet. */
const ABOUT_THE_ORDER = /\b(?:(?:no|without) (?:calls?|changes?|contact|earlier|extra charge|fees?|parking|paperwork|voicemail)|(?:dont|do not|don['’]t|never) (?:be (?:late|early)|accept (?:any )?(?:sub\w*|partial\w*)))\b|\b(?:price|figure|work|check|fill|find|ship|send|start|go|going)(?: it| this| that| them)? out\b(?! of)/g;

/** A claim some records print, and the printed wordings close to it. */
const CLAIMS: Record<string, string[]> = table({
  fatfree: ["fatfree", "lessfat"],
  lessfat: ["lessfat", "fatfree"],
  // None of these is printed. The rows that say "10% less fat" are as near as the records get.
  lowfat: ["lessfat"],
  lean: ["lessfat"],
  // No record calls anything healthy.
  healthy: [],
  lesssalt: ["lesssalt"],
  lowsalt: ["lesssalt"],
  noaddedsugar: ["unsweetened"],
});

/** Fat, sugar, salt and caffeine are printed facts, so the kit's reader leaves them to each site. */
const PRINTED_FACTS = "(?:fat|sugar|sweetener|salt|sodium|caffeine)";
/** What a label or a farm would have to say, and these records don't. Foods to leave out, allergies and diets are read by the kit. */
const LABEL: RegExp[] = [
  new RegExp(`\\b${PRINTED_FACTS}[ -]?(?:free|less)\\b|\\b(?:no|zero|without|free of|free from|not|non|avoid|anything but|walang|low|lower|reduced|less|(?:cant|cannot|dont|doesnt) (?:eat|have|want|use)) (?:any )?(?:added )?${PRINTED_FACTS}\\b|\\bun(?:salted|sugared|cured)\\b`),
  /\b(?:low|lower|reduced|less|high|rich in|extra)[ -](?:in )?(?:carbs?|carbohydrates?|calorie|calories|cal|cholesterol|protein|fiber|fibre|acid|iron|potassium|phosphorus|glycemic|gi)\b/,
  /\b(?:organic\w*|gmo|keto\w*|paleo|whole ?30|atkins|diabet\w*|cholesterol|calories?|sodium|msg|preservatives?|nitr[ai]tes?|sulfites?|sulphites?|additives?|hormones?|antibiotics?|pesticides?|free range|grass fed|cage free|pasture raised|nutrition\w*|nutrients?|ingredients?|macros|contains?|containing|traces? of)\b/,
  /\b(?:does|do|is|are|did) (?:the|your|this|that|these|those|it)\b.* (?:have|has|got|include|includes|made (?:with|from|of)|got)\b/,
  /\b(?:is|are) there (?:any )?.+ in (?:the|your|this|that|these|those|it)\b|\b(?:whats|what is|what are) in (?:the|your|this|that|these|those|it)\b/,
];

/** "96% fat-free" is printed on some rows, so it's looked up instead. */
const asksLabel = (text: string) => {
  const rest = text.split(" ").filter((w) => !(w in CLAIMS)).join(" ");
  return LABEL.some((pattern) => pattern.test(rest));
};
/** Whole groups of food, by the words people use. */
const GROUP_WORDS = new Set(list("veg veggie vegetable fruit meat poultry seafood"));

/** In front of another food, these say what it's made of. */
const LEADS = new Set(list("beef pork chicken turkey fish seafood"));
/** Not on the list, and asked for as often as what is. */
const COLOR = /^(?:white|black|red|green|yellow|brown|fresh|frozen)$/;
const STAPLES = new Set(list("toast napkin milk bread cheese yogurt ketchup mustard flour coffee tea soda water cream jam jelly tofu tortilla bagel bun"));
const ANIMAL = ["meat", "poultry", "seafood"];
const MEATS = new Set(list("beef pork chicken turkey ham bacon fish seafood tuna sausage"));

/** Headings that are also in the name of some food. */
const LABELS = new Set(list("breakfast lunch dinner supper brunch snack dessert appetizer entree side main drink beverage deli bar salad soup sandwich pantry dry dairy bakery grocery produce fruit vegetable veggie meat poultry seafood protein starch grain can canned frozen fresh cold party plate tray dish bowl cup kitchen"));
/** Frozen vegetables and rice with one thing in them. */
const PLAIN = new Set(list("broccoli-florets-frozen carrots-frozen cut-green-beans-frozen peas-frozen whole-kernel-corn-frozen mini-corn-on-the-cob brown-rice-enriched"));
/** "#10", "no. 10" and "6/10" are the big can. "10 lb" is what the records say. */
const NUMBER_TEN = new RegExp(`(?:#|\\b(?:no|num|number)\\.?) ?10\\b|\\b\\d+ ?[/x×] ?#? ?10\\b(?! ?-?(?:${units}|#)\\b)`, "i");
/** None of these is in a bowl of soup. */
const SWEETS = new Set(list("raisin popcorn applesauce peach pear pineapple fruit apple banana grape melon watermelon cantaloupe honeydew kiwi orange oatmeal"));
/** No record says what's in a bag of mixed vegetables, a fruit cocktail or a fruit snack, so a no to any of these could be about it. */
const VEGETABLES = "bell sweet whole carrot pea corn bean green vegetable broccoli cauliflower onion scallion siboyas pepper celery cabbage lettuce romaine iceberg cucumber potato tomato mushroom olive spinach kale zucchini squash asparagus okra eggplant edamame lima radish turnip beet leek artichoke brussels sprout parsnip rutabaga pumpkin yam taro kangkong pechay ampalaya sitaw malunggay chard collard bok choy garlic shallot";
const FRUITS = "peach pear pineapple grape cherry fruit apple orange banana mango papaya melon watermelon cantaloupe honeydew kiwi strawberry blueberry raspberry blackberry cranberry berry lemon lime guava apricot plum nectarine coconut grapefruit tangerine lychee passionfruit pomegranate";
const BLENDED = "beef pork chicken turkey meat poultry";
const IN_CHILI = "bean beef pork tomato onion pepper meat corn";
/** Ground, breaded, or cooked with other things: no record says what else went in. */
const UNSAID_CUT = new Set(list("ground-turkey beef-patties chicken-patties turkey-roll corned-beef corned-beef-hash bologna-cooked salami-cooked frankfurters-8-inch-frozen luncheon-meat-lite-or-25-less-salt portuguese-sausage beef-hot-links pork-link-sausage chili-con-carne chili-with-beans"));
const NOT_GROUND = /\b(?:no|not|non|without|nothing|except|minus|skip)(?: the| any| for)* (?:ground|minced)(?: up)?(?:[ ,]+(beef|turkey|chicken|pork|meats?|cuts?|ones?|kinds?|types?|stuff)\b|(?=\s*(?:$|[,;.!?\n]|(?:and|please|pls|thanks)\b)))/gi;
const REGULAR = /\b(?:no|not|without|except|minus|skip)(?: the| any| your| for| just)* (?:regular|reg|normal|plain|ordinary) ([\p{L} ]{3,}?)(?=\s*(?:$|[,;.!?\n]|(?:and|or|but|please|pls|thanks|just|only|also|plus)\b))/giu;
const MADE_UP = new Set(list("chicken-patties fish-sticks bologna-cooked salami-cooked frankfurters-8-inch-frozen luncheon-meat-lite-or-25-less-salt portuguese-sausage beef-hot-links pork-link-sausage corned-beef-hash chili-con-carne chili-with-beans pork-and-beans cup-noodles-chicken cup-noodles-beef cup-noodles-shrimp beef-base chicken-base"));
/** What may be in a made food without being its name. "Anything" is a pack of several soups. */
/** What a row is, when neither its name nor its kind says so. "Snacks, no fruit" leaves the raisins out. */
const MADE_OF: Record<string, string> = table({ raisins: "fruit", cornstarch: "corn", "orange-juice-100-unsweetened": "fruit" });
const MAY_HOLD: Record<string, Set<string>> = table(
  Object.fromEntries(
    Object.entries({
      "mixed-vegetables-frozen": VEGETABLES,
      applesauce: "apple",
      raisins: "grape",
      mayonnaise: "egg oil",
      "beef-patties": "egg",
      "popcorn-lite-butter": "corn",
      "imitation-maple-syrup": "corn sugar",
      "baking-powder": "corn cornstarch starch",
      "powdered-sugar": "corn cornstarch starch",
      "vegetable-oil-5-gallon": "corn",
      "vegetable-oil-1-gallon": "corn",
      shortening: "corn pork",
      "fruit-cocktail": FRUITS,
      "fruit-snacks-individual-packs": `${FRUITS} corn`,
      "fruit-snacks-assorted": `${FRUITS} corn`,
      "soup-bowls-ready-to-eat-variety-pack": "anything",
      "chili-con-carne": IN_CHILI.replace("bean ", ""),
      "chili-with-beans": IN_CHILI,
      "pork-and-beans": "pork bacon bean tomato onion meat",
      "corned-beef-hash": "beef pork potato onion meat",
      "cup-noodles-chicken": "corn carrot pea onion bean pork",
      "cup-noodles-beef": "corn carrot pea onion bean pork",
      "cup-noodles-shrimp": "corn carrot pea onion bean pork",
      ...Object.fromEntries(["bologna-cooked", "salami-cooked", "frankfurters-8-inch-frozen", "luncheon-meat-lite-or-25-less-salt", "portuguese-sausage", "beef-hot-links"].map((id) => [id, BLENDED])),
      ...Object.fromEntries(["chicken-patties", "fish-sticks", "pork-link-sausage", "beef-base", "chicken-base"].map((id) => [id, ""])),
    }).map(([id, words]) => [id, new Set(list(`${words}${MADE_UP.has(id) ? " egg milk cheese butter onion garlic pepper" : ""}`))]),
  ),
);
/** Said this way, the row is only close. A can of "Tuna, water-packed" isn't ahi, and the record names one chili with beans without saying the other has none. */
const ALMOST: [RegExp, string][] = [
  [/\b(?:ahi|yellow ?fin|blue ?fin|big ?eye|skipjack|albacore|fresh) tuna\b/i, "tuna-water-packed"],
  [/\bchil+i(?:e?s)?,? (?:but )?(?:with )?(?:no|without|w\/o) (?:any |the )?beans?\b/i, "chili-con-carne"],
];
/** Things a kitchen orders by themselves that aren't on this list. "10 cs spam and no buns" is about what to send, not what's inside. */
const ON_ITS_OWN = new Set(list("bun bread bagel muffin tortilla chip cookie cake pie pizza donut salad soda coke cola coffee tea drink ice napkin cup plate fork spoon knife foil glove straw fry avocado eggplant asparagus zucchini mango papaya strawberry blueberry raspberry grapefruit lemon lime spinach kale lamb duck ramen spaghetti milk egg"));
/** A kitchen orders these by themselves, so a "no" to one is about the order. A "no" to nuts, wheat or soy never is, and neither is one to salt or sugar. */
const ORDERED = new Set(list("onion garlic pepper mayonnaise butter sauce pork meat poultry seafood fish shrimp prawn crab lobster squid clam egg milk cheese shortening cornstarch syrup oil"));
/** Mixed or prepared, so there's something in it to ask about. */
const MIXED = new Set(list("pullman-ham-cooked bacon-pre-cooked turkey-roll beef-patties mixed-vegetables-frozen mayonnaise fruit-cocktail fruit-snacks-individual-packs fruit-snacks-assorted soup-bowls-ready-to-eat-variety-pack popcorn-lite-butter peanut-butter tomato-sauce imitation-maple-syrup shortening").concat([...MADE_UP]));
/** One thing in a box, though there may be a little of another in it. */
const NAMED_ITSELF = new Set(list("imitation-maple-syrup baking-powder powdered-sugar vegetable-oil-5-gallon vegetable-oil-1-gallon shortening"));
/** One cut of one animal. */
const CUT = new Set(list("chicken-thighs-frozen chicken-wings-frozen beef-stew-meat-2-inch-cubes beef-top-round whole-turkey-16-to-20-lb ground-turkey"));
/** In so many made foods that a "no" to one is as likely about what's inside. */
const SEASONING = new Set(list("onion garlic pepper salt sugar oil starch cornstarch shortening mayonnaise syrup butter sauce vinegar msg spice seasoning breading alcohol liquor wine beer whiskey"));
/** Said no to, these sound like an allergy or a diet. */
const ALLERGENS = new Set(list("nut peanut almond cashew walnut pecan pistachio hazelnut macadamia egg milk dairy lactose cheese wheat gluten flour soy sesame fish shellfish shrimp prawn crab lobster clam oyster mussel scallop squid octopus seafood mustard sulfite gelatin alcohol meat poultry"));
const SEAFOOD = new Set(list("parrotfish swordfish monkfish reeffish surgeonfish unicornfish goatfish rabbitfish flyingfish triggerfish squirrelfish soldierfish needlefish butterfish filefish seafood shellfish fish shrimp prawn salmon ahi opah ono wahoo marlin mahi squid crab lobster tilapia cod pollock snapper mackerel sardine catfish halibut swai trout scallop clam octopus oyster mussel calamari grouper flounder sole bass herring anchovy guihan isda hipon uhang pusit"));
/** After another food, these are one thing with it: "coconut milk", "garlic bread". */
const SECOND = new Set(list("milk bread cheese sauce oil juice paste powder cream noodle water soda butter roll jam jelly tea cake soup chip"));
/**
 * Chat that says nothing about the food, though a word in it might in another sentence: "hey its Rosa from the snack bar", "call me back",
 * "can you hold 2 cases of bananas for me". Each one is matched whole.
 */
const CHAT = [
  /[™®©]|お願いします|おねがいします|下さい|ください|ありますか|欲しいです/g,
  /\bmix (?=[^,.\n]+ with other\b)/gi,
  // "Our usual guy is out, could you do 10 cs lettuce": a person is out, not a food.
  /\b(?:our|my|the) (?:usual |regular |normal |other )?(?:guy|driver|supplier|vendor|rep|distributor|cook|buyer|manager|boss)(?:['’]s| is| was) (?:out|off)(?: (?:today|sick|this week))?(?= *[,.;!\n])/gi,
  // What it's for, or who said so, isn't something they're asking to buy.
  /\b(?:cooking|baking|prepping|grilling) (?=(?:for|at|on|this|tomorrow|tonight) )|(?<=\b(?!who\b)\p{L}{3,} )says? (?=(?:to )?(?:get|order|buy|we|i|need|send|no|not|skip)\b)|\b(?:marine|army|navy) corps (?:dr(?:ive)?|base)\b\.?/giu,
  /\b(?:making|baking|frying) (?:some |our |fresh |homemade )?(?:donuts|doughnuts|cakes?|cupcakes|cookies|bread|pies?|pancakes|waffles|muffins|lumpia|pancit|kelaguen)\b(?=\W*$)|\b(?:stuff|things|ingredients|items) for (?:some |our |the |a |an )?(?:spaghetti(?: sauce)?|lasagna|sandwiches|salads?|chili|stew|soup|pizza|tacos|kelaguen|pancit|lumpia)(?= *[,:;.\n])/gi,
  /\b(?:is it|its|it['’]s|am i|are we|if it['’]?s|hope it['’]?s)(?: not)? too late to (?=(?:add|order|get|buy)\b)|\bboth (?=\p{L}{3,} (?:and|&|n) \p{L}{3,})/giu,
  /\bcan (?:you|u|ya)(?: guys)? keep up\b|\b(?:sorry|hate) (?:to|for) bother(?:ing)?(?: (?:you|u|ya|you guys))?\b/gi,
  /(?<=\bcorn on the cob\b[?!,.]? )(?:the )?(?:little|small|mini|short) ones?\b/gi,
  // "Is your ham actually cooked?" is no change of mind.
  /\bactually (?=(?:pre-?)?(?:cooked|thawed|heated|steamed|smoked|cured|baked|roasted|fried|frozen|fresh|canned|raw|sliced|boneless|skinless)\b)/gi,
  /(?<=\b(?:our|the|my|at) )bar\b(?! of)/gi,
  /^\W*(?:(?:hi+|he+y+|hello|yo|sup|(?:good )?(?:morning|day|afternoon|evening)|hafa adai|po|there)\W+)*(?:it['’]?s|this is|i['’]?m|my name is) [A-Z][a-z]+(?: [A-Z][a-z]+)?(?: (?:from|at|with) (?:the |a )?(?:[\p{L}'’]+ ?){1,3}(?=[,.\n])|(?=,| (?:from|here|at|with)\b))/u,
  /\b(?:call|text|email|message) (?:me|us) back\b|\bget back to (?:me|us)\b/gi,
  /,?\s*\bif (?:they['’]?re|they are|it['’]?s|it is) (?:ripe|good|nice|any good|ready|there)\b/gi,
  /\bif (?:that|it)(?:['’]?s| is) (?:cool|ok|okay|fine|alright|possible)\b/gi,
  /\b(?:just )?checking (?=(?:if|whether|to see)\b)/gi,
  /\bany chance (?=(?:you|u|ya|we|i)\b)/gi,
  /\bdoing (?=(?:an?|another|our|my) |[\p{L}]+ night\b)/giu,
  /\bwhatever (?=[\p{L} ]{3,24} (?:you|u|ya) (?:got|have)\b)|\bbump (?=[^\n.;]{3,40} up to \d)|\bis (?=\d+ cases? enough\b)|\bsaid (?=(?:you|u)(?: guys)? (?:have|got|sell|carry)\b)|\bcould (?:really )?use (?=(?:some|a|\d))/giu,
  /\b(?:that(?:['’]?s| is| are)|already) ready to eat\b|(?<=\b\d+ cases?) enough\b|\bquick one\b|\bso we can (?=(?:order|get|buy)\b)/gi,
  /\binstead of (?:the |our |my )?(?:usual|normal|regular)(?: \d+)?\b|\bin yet\b|\bmaybe \d{1,3}(?= *(?:$|[,.\n]))|\bforgot to (?:add|order|ask for|say|include)\b|\bover here\b|\bfeeds (?=(?:about |around )?\d)|\blunch plates\b/gi,
  // "Got any melons or nah": a question with its other answer on the end.
  /\bor (?:nah|no|not|nope)\b(?=\W*$)/gi,
  /\bswitch(?:ing)? from (?:our|my|the) (?:[\p{L}-]+ ){0,2}(?:suppliers?|vendors?|distributors?|guy|company)\b/giu,
  /(?<=\btuna\b[^.,;\n]{0,20})\bin (?:water or oil|oil or water)\b/gi,
  /^\W*(?:(?:hi+|he+y+|hello|good (?:morning|day|afternoon|evening)|hafa adai|po)\W+)*(?!(?:not|none|nothing|no)\b)\p{L}+ here(?=[,.!])/iu,
  /\b(?:before|after|by|at|around) \d{1,2}(?= *(?:[?.!,;\n]|$))|\b(?:mother|father|sister|brother)s?[- ]in[- ]laws?\b/gi,
  /\b(?:no (?:problem|prob|issue|worries)|(?:it['’]?s |that['’]?s )?(?:ok|okay|fine|cool)) if (?:it['’]?s |they['’]?re |they are |it is )?(?:frozen|fresh|canned)\b|\b(?:frozen|fresh|canned) is (?:ok|okay|fine|good|no problem)(?: too)?\b/gi,
  /\beither way\b/gi,
  /\byear[- ]round\b|\b(?:swing|stop) past\b|\bcan (?:i|we) mix\b|\blet['’]?s do\b|\blet me (?:get|order|have)\b|\bon base\b|\b(?:to|at|near|for|from|off|outside) (?:the|our|navy|andersen) base\b|\bpor favor\b|\bbut (?=only the \p{L}+ ones?\b)|\bchecking (?=(?:prices?|on|for)\b)|\b(?:swap|move|change|switch) (?:my|our|the) (?:order|delivery) to\b|\bits (?:so |really |super )?(?:hot|cold|rainy) out(?: here| there)?\b|\bto bug you\b|\bwrong number\b/giu,
  /\bpick(?:ing)? up\b|\b(?:spoke|talked) (?:with|to) (?:someone|somebody|you|you guys)\b|\bworking overtime\b/gi,
  /\b(?:swing|stop|drop|come|pass) by\b|\b(?:drive|come|head) over\b|\bsent me (?=to\b|for\b)|\bwe use (?=(?:about |around )?\d)|\bfollowing up\b|\bswitch(?:ing)? suppliers?\b|\bfeed (?=(?:the|my|our) )/gi,
  /\bjust moved here\b|\b(?:we|i) go through (?=(?:about |around )?\d)|\bfeed (?=(?:about |around )?\d)|\bfood bank\b|\bwith other (?:items|things|stuff)\b(?: on (?:one|the same) pallet)?/gi,
  /\bate all\b|\bcatering job\b|\b(?:don['’]?t|do not) forget\b|\b(?:i|we) can (?:grab|get|buy|order|pick up|use)\b/gi,
  /\b(?:(?:bridal|baby) shower|(?:movie|photo|film|video) shoot|break ?room|mini ?mart)\b|\b(?:group|wedding|class|party|crowd|team|crew|meeting|family) of \d+\b|\b\d+ of (?:them|us|those|these)\b/gi,
  /\b\d{1,3} of (?=\p{L}{3,}(?:[\s,.]|$))/giu,
  /\b(?:hold|save|(?:set|put) aside) (?=(?:\d+|an?|one|two|three|some) [^\n.;]{1,60}?\b(?:for (?:me|us|pickup)|(?:till?|until) (?:\d|i|we|tomorrow|(?:mon|tues?|wed|thurs?|fri|sat|sun)\w*))\b)/gi,
  /\bthat (?:will |can |would )?holds? up (?=in\b)/gi,
  /(?<=\b(?:our|an?|the|my|his|her|their|new|small|at|from|for) )(?:coffee|sandwich|snack|salad|juice|pizza|tea|burger|noodle|ramen|soup|taco|fruit|shave ice) (?:shop|bar|truck|house|stand|stall|place|shack|counter)\b/gi,
];
const withoutChat = (text: string) => {
  const left = CHAT.reduce((rest, chat) => rest.replace(chat, " "), text).replace(/ to go with (?=\p{L})/giu, ", ").replace(/ +(?=[?!.,])/g, "");
  return left.trim() ? left : text;
};
/** Ways to turn a food down that a sentence reader may not know: "yank bacon", "ayaw bacon". None of them can be a brand. */
const REJECTS = list(`no not non ni nein nada nyet nyo sin kein pas ayaw ayoko wala walang hindi huwag wag taya ti munga mungga never none nope nah nix nay zero zilch
  yank yeet chuck dump bin trash junk boot axe ax sack ban veto bar block halt pause purge evict erase delete void null undo reject refuse deny decline dismiss shun avoid ditch scrap scratch skip omit cut slash drop kill nuke zap toss lose quit cease stop end forget ignore exclude remove cancel cancelled minus except sans hold shelve postpone delay defer suspend snooze retire unsubscribe
  hate loathe detest despise abhor dislike boycott resent dread fear regret bye goodbye farewell adios ciao begone gone out off later eww ew ugh yuck yucky gross nasty bad rotten spoiled moldy expired stale recall sick tired overdone enough fewer less reduce lower trim return refund swap replace unwanted unneeded surplus excess leftover extra spare against anti`);
/** More of them, only when they're spelled right. A letter off, "done" is "dole" and "own" is anything. */
const ALSO_REJECTS = new Set(list(`subtract deduct eliminate withhold abandon forgo forego oppose resist bury burn trade sell sold bought had has have own wrong sorry over past done finished through plenty already full stocked covered thumbs riddance down nobody noone who says hardly barely seldom rarely unhappy mistake error oops stuck`));
const THROWN = new Set(list("bin adios begone ciao shun bye goodbye chuck"));
const THROWN_SLIPS = ["forget", "cancel", "remove", "delete", "avoid"];
/** "Skipp bacon" is "skip bacon", not the peanut butter. People get the first letter right, so "hein" is Heinz and not "nein". */
const saysSkip = (w: string) => REJECTS.some((no) => no === w || no === w.replace(/(.)\1+/g, "$1") || (w.length > 3 && no.length > 3 && no[0] === w[0] && Math.abs(no.length - w.length) < 2 && slips(w, no) <= 1));
const couldRefuse = (w: string): boolean => (/(.)\1/.test(w) && REJECTS.includes(w.replace(/(.)\1+/g, "$1"))) || /(?:ing|ed|less|nt)$/.test(w) || ALSO_REJECTS.has(w) || REJECTS.some((no) => no === w || single(no) === single(w) || (w.length > 3 && no.length > 3 && Math.abs(no.length - w.length) < 2 && slips(w, no) <= 1));
/** Words that can turn a sentence around, even when they're also in the name of some food or cut. */
const TURNS = new Set(list("go back less hold stay over was off out drop left leave keep toss can wait rest strip trim gum"));
/** Everyday words of people, places and chat that the kit doesn't know yet. Never one that can turn a sentence around. */
const SCENE = new Set(list("tourney regatta canoe chiller tita tito uh uhh um umm popped fast requesting reserve reserved shelf shelves squadron keys reply bento hola easiest firehouse cookoff gender gonna finally steady shipment shipments council budget til hiii hiiii heyy heyyy kinda sum fr lola lolo her his she he yesterday excited overtime function current mostly lol haha bro yo pax carinderia request requests program senior center centre camp theater theatre shelter homeless academy college university diner bistro star snow sakura"));
/** Everyday words on this list's own rows, and in the island's names for them. */
const NAMED = new Set(list("repolyo karots karot cobettes cobbettes bullion chix chikn chkn letus lettus letuce lettice lettace lettuse romain pantry siboyas chamorro oj healthy lean value dew ahi napa garbanzo mandarin star snow stix qtr qtrs o ty hormel stroganoff wellington quaker dole tartar stalk snap cuke sweetcorn suger filter grease kamba chandiha aga finu pipinu pina ripoyu maies ilotes llotes donne mames tumates dangkolo sibuyas bigas saging kamatis katne guihan isda mannok manok babui baboy"));
/** "Drop off Monday", "back door": nothing is dropped, and nothing goes back. */
const WHERE = /\bdrop[- ]?off(?=\s+(?:at|by|on|before|\d|mon|tue|wed|thu|fri|sat|sun))|\b(?:back|front|side) (?:door|gate|entrance)\b/gi;
/** Where to bring an order and who to call. */
const HANDOVER = /\b(?:deliver\w*|drop[- ]?off|loading|dock|door|gate|entrance|parking|driver|receiving|call|text|phone|invoice|receipt|sign)\b/i;
/** Another script, or a picture. The page doesn't guess what those say about a food. */
const UNREADABLE = /(?:(?!\p{Script=Latin}|\p{Script=Common}|\p{Script=Inherited})\p{L})+|[\p{Extended_Pictographic}]/gu;
/** Except "case" in Japanese, and pictures that are only cheerful, or of food. */
const FRIENDLY = /ケース|[🙏👍👌🤙😀😃😄😁😆😊🙂😉😍🥰😋🤤😎🤗🎉🎊🎂🎈🎁🎄🎃🎓❤♥💕💙✨🌟⭐🔥🌺🌴🌞☀🏝🏖🛒📦🚚📞☎📧✅✔]|[\u{1F32D}-\u{1F37F}\u{1F950}-\u{1F96F}\u{1F99E}\u{1F9AA}\u{1F9C0}-\u{1F9CB}\u{1FAD0}-\u{1FADB}]/gu;
/** The start of a plain request: an amount, "need", "can I get", "do you have". */
const ASKS_FOR = /^\W*(?:(?:ok|okay|so|hi|hey|hello|please|pls)\W+)*(?:\d|(?:lets|let['’]s) do\b|let me get\b|(?:requesting|reserve)\b|(?:i|we)(?: ?(?:['’]d|would))?(?: just)?(?: still)? (?:need|want|like|order)\b|(?:need|want|looking for|(?:pls |please )?(?:send|order))\b|(?:can|could|may) (?:i|we|you)(?: guys)?(?: please| pls)? (?:get|grab|have|order|buy|send|bring|deliver|quote)\b|(?:do|does) (?:you|u|ya|yall)(?: guys)? (?:have|carry|sell|got|get)\b|(?:i|we) can order\b|(?:whats?|whens?|what['’]s|when['’]s) (?:is |are )?(?:your|the) (?:next|price|cost|cheapest|best)\b)/i;
const POINTS_BACK = /\b(?:it|them|they|those|these|this|that|one|ones|any|all|everything|none|nothing)\b(?!\s+is\s+ready)/i;
