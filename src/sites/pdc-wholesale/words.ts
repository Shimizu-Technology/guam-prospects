import { FOODS as ALLERGY_FOODS } from "../../kit/diet";
import { fold } from "../../kit/search";

/** The words of this trade, on this island. What each means is checked against the catalog by tools/try-searches.mjs. */

export const stem = (word: string) => word.replace(/(?<=[oxz]|ch|sh)es$|(?<!s)s$/, "").replace(/ies?$|y$/, "i");

/** What a buyer calls a whole shelf. "Eggs" stays off dairy so it leads with eggs, not cheese. */
export const SHELF_WORDS: Record<string, string> = {
  fruit: "fruit produce",
  bananas: "banana fruit produce",
  "air-flown": "air flown produce",
  vegetables: "vegetable veggies produce",
  flowers: "garnish",
  dairy: "dairy",
  juice: "juice drink beverage",
  "ice-cream": "ice cream dessert",
  "frozen-veg": "",
  "frozen-meals": "",
  beef: "beef meat",
  pork: "pork meat",
  poultry: "meat",
  seafood: "seafood",
  philippine: "philippine filipino seafood",
  sauces: "condiment",
  bread: "bread bakery",
  cookies: "cookies biscuits snacks",
  chips: "chips crisps snacks",
  chocolate: "chocolate candy",
  candy: "candy sweets",
  gum: "",
  drinks: "drinks beverage",
};

/** Other names for the very same item. A name that only might be the same goes in MIGHT_BE. */
export const ALSO: [shelf: RegExp, name: RegExp, words: string][] = [
  [/vegetables/, /onion green/, "scallion spring onion"],
  [/fruit/, /apple granny/, "smith"],
  // "Only king size" is a size of bar, and never King's rolls
  [/./, /\bking (?:size|bar|coconut)/, "kingsize"],
  [/vegetables/, /bokchoy/, "pechay pak choi bok choi"],
  [/fruit|air-flown|frozen-veg/, /berry|berries/, "berries"],
  [/vegetables/, /cilantro/, "coriander"],
  [/vegetables/, /daikon|lobok/, "white radish labanos"],
  [/vegetables/, /chayote/, "sayote"],
  [/vegetables/, /jicama/, "singkamas"],
  [/vegetables/, /taro/, "gabi suni"],
  [/vegetables/, /potato sweet/, "camote kamote"],
  [/vegetables/, /beans french/, "haricots verts"],
  [/vegetables/, /kabocha/, "japanese pumpkin"],
  [/vegetables/, /mushroom portobello/, "portabella portabello"],
  [/vegetables/, /cabbage chinese/, "wombok"],
  [/air-flown/, /eggplant/, "talong aubergine"],
  [/air-flown/, /arugula/, "rocket"],
  [/vegetables/, /pepper (anaheim|jalapeno|poblanos|serrano|habanero)/, "chili chile chilies"],
  [/vegetables/, /pepper (jalapeno|serrano|habanero)/, "hot peppers sili donne donni"],
  [/vegetables/, /basil|bay leaves|cilantro|mint|parsley|rosemary|thyme/, "herbs"],
  [/fruit/, /cantaloupe|honeydew|watermelon/, "melon"],
  [/air-flown/, /berry|berries|mango|longan|papaya|lychee/, "fruit"],
  [/frozen-veg/, /mango|strawberr|pineapple|peaches|blueberr/, "fruit"],
  [/frozen-veg/, /broccoli|corn|beans|peas|okra|carrots|italian blend|oriental/, "vegetables veggies"],
  [/frozen-veg/, /corn/, "sweet"],
  [/fruit|air-flown|frozen-veg/, /strawberr|blackberr|blueberr|raspberr/, "berry"],
  [/beef/, /patties/, "burger hamburger beef patty"],
  [/beef/, /ground/, "hamburger burger meat mince"],
  [/bread/, /hamburger/, "burger buns"],
  [/beef/, /striploin/, "new york strip loin steak"],
  [/beef/, /ribeye|top sirloin/, "steak"],
  [/beef/, /franks/, "hot dog hotdog frankfurter"],
  [/pork/, /spareribs/, "ribs spare"],
  [/pork/, /babyback/, "baby back"],
  [/pork/, /baby back/, "babyback"],
  [/air-flown/, /endive belgium/, "belgian"],
  [/pork/, /hot links/, "sausage"],
  [/pork/, /belly/, "liempo"],
  [/pork/, /feet|ears|snout|stomach|hocks/, "pig"],
  [/poultry/, /party wings|midjoint wings|drumette/, "chicken wings"],
  [/poultry/, /fryer/, "whole chicken"],
  [/poultry/, /^(?!.*\blamb\b)/, "poultry"],
  [/poultry/, /bone in thigh/, "chicken"],
  [/seafood/, /shrimp/, "prawn"],
  // The list shortens these itself, and a buyer's short word is read as the whole one
  [/./, /\bchoco\b/, "chocolate"],
  [/ice-cream/, /\bpb\b/, "peanut butter"],
  [/seafood|pork/, /\bsm\b/, "small"],
  [/seafood/, /\bmed\b/, "medium"],
  [/seafood/, /ezp/, "easy peel"],
  [/seafood/, /pnd/, "peeled deveined"],
  [/seafood/, /mahi|tilapia|tuna|hamachi|parrot|pompano/, "fish"],
  [/seafood/, /hamachi/, "yellowtail"],
  [/philippine/, /prawns/, "shrimp"],
  [/philippine/, /^(?!prawns)/, "fish"],
  [/philippine/, /rabbit fish/, "siganid"],
  [/philippine/, /galunggong/, "galonggong round scad"],
  [/philippine/, /talakitok/, "talikitok jack"],
  [/philippine/, /tanigue/, "tangigue tangigi wahu"],
  [/./, /calamansi/, "kalamansi"],
  [/sauces/, /drizzle/, "dinanche denanche pepper"],
  [/sauces/, /ketchup/, "catsup"],
  [/sauces/, /mayonnaise/, "mayo"],
  [/sauces/, /dressing|vinaigrette/, "salad dressing"],
  [/sauces/, /^mars masterfoods pc /, "portion packets single serve individual portion control"],
  [/gum/, /mints/, "mints"],
  [/gum/, /^(?!.*mints)/, "gum"],
  [/gum/, /\bsf\b/, "sugar free sugarless"],
  [/drinks|ice-cream/, /zero sugar/, "sugar free sugarless"],
  [/dairy/, /cheddar|colby|monterey/, "cheese"],
  [/dairy/, /whipping cream/, "whip"],
  [/dairy/, /cheese (iws|sliced)/, "sliced cheese slices"],
  [/ice-cream/, /sherbet/, "sherbert"],
  [/ice-cream/, /baskin/, "br 31"],
  [/juice/, /./, "home grown"],
  [/dairy|ice-cream/, /yogurt/, "yoghurt"],
  [/juice|frozen-veg/, /^(?!.*mango).*orange juice/, "oj"],
];

/** Tagalog and CHamoru words for things the catalog lists. Read before any guess at spelling. */
const LOCAL_WORDS = {
  beff: "beef", chilli: "chili", chillis: "chili", chillies: "chili", mandarine: "mandarin", mandarines: "mandarin", mahimahi: "mahi", diary: "dairy", bawang: "garlic", sibuyas: "onion", luya: "ginger", kamatis: "tomato", repolyo: "cabbage", talong: "eggplant", patatas: "potato", karot: "carrots", kintsay: "celery", mais: "corn", kabute: "mushroom",
  mangga: "mango", pinya: "pineapple", pakwan: "watermelon", saging: "banana", ubas: "grapes", mansanas: "apple", kalabasa: "squash",
  manok: "chicken", mannok: "chicken", baboy: "pork", babui: "pork", baka: "beef", giniling: "ground", buntot: "tail", pakpak: "wings", atay: "liver",
  hipon: "shrimp", uhang: "shrimp", sugpo: "prawns", isda: "fish", guihan: "fish", itlog: "eggs", chada: "eggs", katne: "meat", chotda: "banana", aga: "banana", bigas: "rice", pugas: "rice", kanin: "rice", gatas: "milk", keso: "cheese", tinapay: "bread", kape: "coffee", toyo: "soy sauce", shoyu: "soy sauce",
  queso: "cheese", leche: "milk", pollo: "chicken",
  drum: "drumsticks", drums: "drumsticks", bnls: "boneless", bonless: "boneless", sknls: "skinless", brst: "breast", chix: "chicken", chkn: "chicken", chikn: "chicken", chckn: "chicken", chiken: "chicken", kama: "collars", romain: "romaine", romane: "romaine", zucini: "zucchini", zuchini: "zucchini", zuchinni: "zucchini", zuccini: "zucchini", courgette: "zucchini", courgettes: "zucchini", mozz: "mozzarella",
};
/** A map, so "constructor" is only a word. */
export const LOCAL = new Map(Object.entries(LOCAL_WORDS));

/** How an order shortens a word. Read as the whole word before anything else is, so "no choc" is no chocolate on every row. */
const SHORT: [short: RegExp, full: string][] = [
  [/\b(?:chocs?|choco|choccy|chocolat)\b/gi, "chocolate"],
  [/\bpb\b/gi, "peanut butter"],
  [/\b(?:chx|chix|chk|chkn|ckn|chckn|chikn)\b/gi, "chicken"],
  // "3 qtr inch" is a size.
  [/(?<!\d ?)\b(?:qtrs?|qrtrs?|qtrd)\b(?! ?(?:in|inch|pallet|case|cs|lb)\b)/gi, "quarters"],
  [/\b(?:brsts?|brests?)\b/gi, "breast"],
  [/\b(?:froz|frzn?|frzen)\b/gi, "frozen"],
  [/\bb\/s\b(?= )/gi, "boneless skinless"],
  [/\b(?:bnlss?|bnless|bonls|bls)\b(?: ?\/ ?(?=s))?(?:\.(?= ?[a-z]))?/gi, "boneless "],
  [/\b(?:sknlss?|sknless|sknl|skls)\b(?:\.(?= ?[a-z]))?/gi, "skinless"],
  [/\b(?:org|orgnc)\b(?:\.(?= ?[a-z]))?/gi, "organic"],
  [/\breg\b(?:\.(?= ?[a-z]))?/gi, "regular"],
  [/\b(?:lge?|lrg)\b(?:\.(?= ?[a-z]))?/gi, "large"],
  [/\bmed\b(?:\.(?= ?[a-z]))?/gi, "medium"],
  [/\bsml?\b(?:\.(?= ?[a-z]))?/gi, "small"],
];
/** A van is also what brings it, and a straw what it's drunk through. */
const FLAVOR_SHORT: typeof SHORT = [
  [/(?<!\b(?:the|a|my|our|your|by|delivery|cargo) )\bvan\b/gi, "vanilla"],
  [/\bstraw\b(?! ?mushrooms?)/gi, "strawberry"],
];
const HAS_FLAVORS = /\b(?:ice cream|yogh?urt|sherbet|coffee|cookies?|bagels?|okf|milk|drinks?|gum|candy|tim ?tams?|mentos|nerds|chocolate|bars?)\b|\bvan\b.*\bstraw\b|\bstraw\b.*\bvan\b/i;
/** Every short word in it, whole, with what it was, so the page can show them their own. */
export const shortWords = (text: string): typeof SHORT => (HAS_FLAVORS.test(text) ? [...SHORT, ...FLAVOR_SHORT] : SHORT);

/** Might be the same, but the listing doesn't say so. Shown apart, with the buyer's own word in the message for PDC to confirm. */
export const MIGHT_BE: [query: RegExp, instead: string][] = [
  [/\bnapp?a( cabbages?)?\b/, "cabbage chinese"],
  [/\b(whole|full cream|vitamin d) milk\b/, "homogenized milk"],
  [/\b(two percent|low ?fat|lowfat)( reduced fat)? milk\b/, "reduced fat milk"],
  [/\b(?:heavy (?:whip(?:ping|ped)? )?|whipped |whip )creams?\b/, "whipping cream"],
  [/\bred groupers?\b/, "lapu lapu red"],
  [/\bgroupers?\b/, "lapu lapu"],
  [/\b(boston butts?|pork shoulders?|pork boston butts?)\b/, "pork butt"],
  [/\b(kalbi|galbi)\b/, "beef short ribs"],
  [/^green beans?$/, "beans french"],
  [/^gg$/, "galunggong"],
  [/^(green|ripe|local|saba|lady finger) bananas?$/, "bananas"],
  [/^(green|ripe) mango(e?s)?$|^mango(e?s)? (green|ripe)$/, "mango"],
  [/^hydration drinks?$/, "prime hydration"],
  [/^whole (boneless )?pork loins?$/, "boneless pork loin"],
];

/** Not the same thing, but the catalog's nearest. */
export const NEAREST: [query: RegExp, instead: string[]][] = [
  [/^juice box(es)?$/, ["juice"]],
  [/^(sushi|short grain|medium grain|long grain|japanese|jasmine|basmati|brown|white|sticky|sweet) rice$/, ["calrose rice"]],
  [/^(almond|soy|non dairy|plant|plant based|rice) milk$/, ["oat milk"]],
  [/^(skim|skimmed|nonfat|non fat|fat free|1%) milk$/, ["reduced fat milk"]],
  [/^(ahi( tuna)?|tuna steaks?|canned tuna)$/, ["tuna loin"]],
  [/^(iced?|instant|ground|black|canned) coffee$/, ["coffee"]],
  [/^potato chips?$/, ["chips"]],
  [/^(hot ?dog buns?|(dinner|bread) rolls?|buns?)$/, ["hamburger bread", "hawaiian rolls"]],
  [/^turkey (breasts?|legs?|wings?|thighs?)$/, ["turkey"]],
  [/^lamb (chops?|racks?|shanks?|shoulders?)$/, ["lamb"]],
  [/^(crab ?(legs?|meat|clusters?|sticks?|cakes?)|(king|snow|blue|mud) crabs?( legs?)?|alimango|alimasag|panglao)$/, ["dungeness crab"]],
  [/^prime ribs?( roast)?$/, ["ribeye"]],
  [/^(beef )?((skirt|hanger|bavette|flat iron) steaks?|tri ?tips?( steaks?)?)$/, ["flank steak"]],
  [/^(beef )?(chuck (roasts?|steaks?|eyes?|meat|tenders?)|pot roasts?)$/, ["chuck roll"]],
  [/^chicken (tenders?|patty|patties|fingers?)$/, ["chicken nuggets"]],
  [/^(white|sourdough|rye|whole wheat|whole grain|multigrain) bread$/, ["wheat bread"]],
  [/^pumpkins?$/, ["kabocha"]],
  [/^(sweet|maui|vidalia) onions?$/, ["onion yellow", "onion white"]],
  [/^(beef )?sirloin (tips?|roasts?|caps?)$/, ["top sirloin"]],
  [/^gummy (bears?|worms?|sharks?|rings?|fish)$/, ["gummies"]],
  [/^(bottled|drinking|mineral|spring|sparkling) water$/, ["coconut water"]],
  [/^tomato sauce$/, ["tomato ketchup"]],
  [/^(canned|cream) corn$/, ["corn"]],
  [/^chili sauce$/, ["hot sauce"]],
  [/^(?:beef )?(?:filet|fillet) mignons?$|^tenderloins? steaks?$/, ["pork tenderloins"]],
];

/** Dishes: things that could go into one, never something PDC says it makes. */
export const DISHES: Record<string, string[]> = {
  kelaguen: ["chicken breast", "lemon", "onion green", "pepper jalapeno"],
  finadene: ["soy sauce", "lemon", "onion white", "hot peppers"],
  adobo: ["chicken thighs", "pork belly", "soy sauce", "garlic"],
  "lechon kawali": ["pork belly"],
  "kare kare": ["oxtail", "tripe", "bokchoy", "eggplant"],
  sinigang: ["spareribs", "tomato roma", "daikon", "taro root"],
  tinola: ["whole chicken", "ginger", "onion white"],
  lumpia: ["ground pork", "carrots", "cabbage green"],
  "french toast": ["wheat bread", "eggs", "homogenized milk"],
  bistek: ["beef striploin", "onion white", "soy sauce", "lemon"],
  poke: ["tuna loin", "onion green"],
  "beef stew": ["stew meat", "carrots", "potato russet"],
  "fruit salad": ["pineapple", "grapes", "melon"],
};

/** Words for a kind, a grade or a trade name. When no listing carries one, the plain item is shown to confirm. */
export const DESCRIBES = new Set(
  ("hass haas baby organic usda choice select prime grade graded aa aaa angus wagyu certified premium fancy quality jumbo large medium small mini xl extra super colossal local imported domestic australian zealand hawaiian californian mexican japanese " +
    "ripe unripe raw boneless bone skinless skin whole half lean fatty thick thin seedless salted unsalted sweet sweetened unsweetened plain original bulk loose individually wrapped cheap good best " +
    "kingsize wild farmed caught headless head peeled deveined tail on off in free range pasture grass fed natural pure trimmed cleaned boston st louis style cut korean new york quartered flanken assorted mixed regular classic")
    .split(" "),
);
/**
 * Kinds of a food by name. The list has the food and not that kind, so what's listed is only close. A word that isn't here waits
 * for a tap: "subtract brisket" looks just like "yellowfin tuna".
 */
export const VARIETIES = ("heirloom honeycrisp braeburn mcintosh ambrosia envy delicious campari kumato sungold concord muscat navel valencia satsuma clementine meyer persian ataulfo carabao vidalia cipollini pearl shallots bibb oakleaf lacinato tuscan savoy delicata enoki cremini crimini chanterelle " +
  "shishito padron tomahawk porterhouse tritip bavette picanha hanger kobe aged heritage kurobuta berkshire duroc iberico jidori muscovy argentine gulf maine spiny kumamoto kusshi koshihikari arborio nishiki cavendish bartlett bosc yellowfin bigeye bluefin skipjack albacore sockeye " +
  "dino dinosaur calypso kent keitt alphonso pippin cortland jonagold mutsu anjou comice seckel brandywine walla yukon fingerling kennebec idaho frisee butternut acorn kabocha pattypan maitake shimeji morel porcini poblano fresno anaheim cubanelle tangelo pomelo yuzu crenshaw galia thompson " +
  "reef denver coulotte mignon amish cornish coho chinook atlantic alaskan norwegian ecuadorian ecuador thai indonesian vietnamese peruvian maui kula okinawan").split(" ");
/** These change what the thing is, so what's listed is only close. */
export const CHANGES = new Set("canned smoked dried roasted pickled marinated breaded cooked precooked powdered shredded sliced grated crushed fermented toasted grilled baked steamed boiled".split(" ").concat(VARIETIES));

/** Everyday things the catalog has no line for, which a guess would turn into something else. */
export const NOT_LISTED =
  /^((french |steak |shoestring |frozen )*(fry|fries)|(leche )?halo halo( mix)?|coke|coca ?cola|pepsi|clams?|mussels?|calamari|scallops?|((beef|pork|soup|marrow|chicken) )?bones?|energy drinks?|chocolate milk|up|(ground |black |white |cracked )+pepper(corns?)?|cat litter|ice( cubes?)?|crushed ice|t bones?( steaks?)?|(whole )?milkfish|bangus|(frozen |fresh |chilled )?salmon( bell(y|ies)| collars?| heads?)( (not )?(frozen|fresh|chilled))?|(kraft )?mac(aroni)?( and| n)? (and )?cheese)$/;

/** Said about food here and on no listing: how it's cut or cooked, and brands buyers ask for by habit. None of these can turn a sentence into a "no". */
export const KITCHEN = ("eye presliced slider sliders shabu scoop scoops scooping precut vine napa liquid frying julienne dice custom kadon estufao eskabeche kbbq unfrozen heinz hellmanns kraft hunts dole delmonte bestfoods").split(" ");

/** Foods by name that aren't on the list, by what they could be in. A cucumber is in no candy bar, and an anchovy may be in a dressing. */
const ELSEWHERE = {
  fish: "salmon squid octopus shrimp snapper cod haddock halibut sardines anchovies herring trout catfish bass sole eel caviar pasteles bagoong tuyo tinapa bangus pusit tahong balut",
  meat: "bacon pepperoni salami prosciutto bologna longanisa tocino chorizo spam jerky veal venison goat mutton rabbit quail goose",
  starch: "pasta noodles spaghetti macaroni penne lasagna couscous quinoa barley beans lentils chickpeas edamame",
  vegetable: "breadfruit lemmai wintermelon sprouts artichoke okra turnip rutabaga endives cucumber cucumbers sitaw ampalaya kangkong malunggay",
  goods: "napkins towels tissue plates cups lids straws forks spoons knives containers trays foil wrap gloves soap bleach detergent sponge broom bucket candles",
  pantry:
    "oats oatmeal cereal granola flour yeast starch syrup molasses vinegar oil shortening lard margarine ghee tofu tempeh miso kimchi seaweed nori wasabi curry cumin paprika oregano nutmeg cloves " +
    "cardamom saffron sesame mustard relish pickles olives capers salsa guacamole hummus tahini gravy broth stock soup crackers pretzels popcorn nuts cashews walnuts pecans pistachios raisins " +
    "dates figs prunes apricots cranberries plums nectarines plantain durian jackfruit soursop guava frito wiener puree guldens beer wine vodka whiskey sake soju tequila cider lager liquor soda " +
    "sprite fanta gatorade powerade tea matcha cocoa peking burrito taco pizza sandwich waffle pancake muffin donut doughnut croissant pretzel brownie pie pudding custard jelly jam patis",
};
export type Elsewhere = keyof typeof ELSEWHERE;
const SHORE = /^(?:salmon|squid|octopus|calamari|clam|mussel|scallop|crawfish|anchovy|tuna|crab|lobster|oyster|prawn|shrimp)$/;
const ELSEWHERE_WORDS = new Map((Object.keys(ELSEWHERE) as Elsewhere[]).flatMap((kind) => ELSEWHERE[kind].split(" ").map((word) => [stem(word), kind] as const)));
/** What kind of food a word is, when nothing here has the name. */
export const elsewhere = (word: string): Elsewhere | undefined => (SHORE.test(word.replace(/s$/, "")) ? "fish" : ELSEWHERE_WORDS.get(stem(word)) ?? (VARIETIES.includes(word) ? "vegetable" : undefined));
/** One letter off, or two in a long word: "rasins" is raisins and "cucmbers" is cucumbers. In four letters, only one left out or two swapped: "core" isn't corn. */
const near = (a: string, b: string): boolean => {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 2) return false;
  let [before, row] = [[] as number[], Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? (before[j - 2] ?? 9) + 1 : 99;
      next.push(Math.min((row[j] ?? 9) + 1, (next[j - 1] ?? 9) + 1, (row[j - 1] ?? 9) + (a[i - 1] === b[j - 1] ? 0 : 1), swap));
    }
    [before, row] = [row, next];
  }
  if (a.length < 5 && a.length >= b.length && [...a].sort().join("") !== [...b].sort().join("")) return false;
  return (row[b.length] ?? 9) <= (Math.min(a.length, b.length) >= 8 ? 2 : 1);
};
const EDIBLE = [...new Set([...ALLERGY_FOODS, ...(Object.keys(ELSEWHERE) as Elsewhere[]).filter((kind) => kind !== "goods").flatMap((kind) => ELSEWHERE[kind].split(" "))])].filter((word) => word.length >= 4);
/** The food a word is plainly a slip for, or nothing. Only for a word nobody knows. */
export function foodSlip(typed: string): string {
  const one = typed.replace(/(?<!s)s$/, "");
  if (EDIBLE.includes(typed) || EDIBLE.includes(one)) return typed;
  if (typed.length < 4) return "";
  const food = EDIBLE.find((name) => near(typed, name)) ?? (one.length >= 4 ? EDIBLE.find((name) => near(one, name.replace(/(?<!s)s$/, ""))) : undefined) ?? "";
  return food && one !== typed && !food.endsWith("s") ? `${food}s` : food;
}
/** Known words, so never read as a slip for something listed. */
export const REAL_WORDS = new Set(
  (`${Object.values(ELSEWHERE).join(" ")} ` +
    // Everyday English a letter or two from something here: "minutes" isn't "mints"
    "bitter dated close what could check sports while plan better below popular done minutes apply levels late forms strong bring century protein battery external block heard minister shirt processes produced signed expert theme " +
    "portable theatre maintain battle bytes remain colors firms montana winner romance bits editing strange plane brings giant mining producer blind chairs burning passing serves cloudy maria sealed fred billy roles " +
    "shoot shore moments strap proceed tales mistake steering mins neutral ultimately bearing brad violent drunk starring tongue chains pitch mounting mario lover strain radius clouds absent spirits float monetary " +
    "butler fired chances reduces burton cheers monaco minus slides lindsay smell luis favors sewing munich dealt boating louise accent pockets sally whale radios mines groove blake tiles mambo blond wiley bored " +
    "ricky carb carbs " +
    "fee fees charge charges batteries charcoal paper bags boxes labels scale freezer cooler truck pallet cigarettes tobacco vitamins medicine shampoo diapers formula")
    .split(" "),
);

/** The sounds that carry a word: "brocolli" and "broccoli" share them, "bawang" and "batang" don't. */
const bones = (word: string) => word.replace(/ph/g, "f").replace(/c(?=[ei])/g, "s").replace(/ck|c|q/g, "k").replace(/z/g, "s").replace(/(?<=\w)[aeiouy]/g, "").replace(/(.)\1+/g, "$1");
/** One letter dropped, one too many, or two side by side swapped: "rasberry", "onnion", "onoin". */
function oneSlip(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let at = 0;
  while (at < a.length && a[at] === b[at]) at += 1;
  if (a.length === b.length) return a[at] === b[at + 1] && a[at + 1] === b[at] && a.slice(at + 2) === b.slice(at + 2);
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(at + 1) === short.slice(at);
}
/** Ordinary words one letter from something listed: "friends" isn't fried, and "trip" isn't tripe. */
const NOT_SLIPS = new Set("part will goods triple supper marine friend chuuk bitter bland trip niece waiter intern raffle shack halls lotte hear heat storing hubby hubbies rookie rookies spare reduce freed loaves".split(" "));
/** A listed word this is plainly a slip for, or nothing. A guess that lands on another food is worse than none. */
export function slip(typed: string, known: Set<string>): string {
  // A letter typed twice: "broccolii" is broccoli, not broccolini.
  for (let i = 1; i < typed.length; i += 1) {
    const once = typed.slice(0, i) + typed.slice(i + 1);
    if (/^[a-z]+$/.test(typed) && !REAL_WORDS.has(typed) && typed[i] === typed[i - 1] && once.length >= 4 && (known.has(once) || known.has(once.replace(/s$/, "")))) return once;
  }
  if (typed.length < 4 || /\d/.test(typed) || MADE.test(typed) || NOT_SLIPS.has(typed) || NOT_SLIPS.has(typed.replace(/s$/, "")) || REAL_WORDS.has(typed) || REAL_WORDS.has(typed.replace(/s$/, ""))) return "";
  const mine = bones(typed);
  let best = "";
  let top = 0;
  // "Rasberries" is measured against "raspberry", and "onoins" against "onion".
  const one = typed.replace(/ies$/, "y").replace(/(?<=[^s])s$/, "");
  if (one !== typed && one.length >= 4) {
    best = known.has(one) ? one : slip(one, known);
    if (best) return best;
  }
  for (const word of known) {
    if (word.length < 4 || word[0] !== typed[0] || Math.abs(word.length - typed.length) > 2) continue;
    const score = shared(typed, word) / Math.max(typed.length, word.length);
    const theirs = bones(word);
    const oneOff = Math.min(typed.length, word.length) >= 6 && Math.abs(mine.length - theirs.length) === 1 && shared(mine, theirs) === Math.min(mine.length, theirs.length);
    // "Arnots" and "arontt" are after "Arnott's"
    if (word.length >= 6 && word.endsWith("s") && typed.length >= 4 && !typed.endsWith("s") && oneSlip(typed, word.slice(0, -1)) && score >= top - 0.1) {
      [best, top] = [word, score];
      continue;
    }
    // "Carlos" isn't "Charlos", and "whit" could be anything: only longer words, and never a plural that's a word of its own
    if (word.length >= 5 && typed.length >= 5 && oneSlip(typed, word) && score >= top) {
      [best, top] = [word, score];
      continue;
    }
    const swapped = typed.length >= 5 && mine.length === theirs.length && [...mine].sort().join("") === [...theirs].sort().join("");
    if (score > top && (score >= 0.8 ? mine === theirs || oneOff || swapped : score >= 0.7 && typed.length >= 6 && mine === theirs)) [best, top] = [word, score];
  }
  return best;
}
/** "Mago", "appe", "prok": so few letters could be a name or a word of its own, so only when it's all they typed and only one food fits. */
export function shortSlip(typed: string, known: Set<string>): string {
  if (!/^[a-z]{4,5}$/.test(typed) || REAL_WORDS.has(typed)) return "";
  const near = [...known].filter((word) => (word.length === 4 || word.length === 5) && word[0] === typed[0] && oneSlip(typed, word));
  return near.length === 1 ? (near[0] ?? "") : "";
}
/** Letters two words share, in order. */
function shared(a: string, b: string): number {
  let row = Array<number>(b.length + 1).fill(0);
  for (const letter of a) {
    const next = [0];
    for (let j = 1; j <= b.length; j += 1) next.push(letter === b[j - 1] ? (row[j - 1] ?? 0) + 1 : Math.max(row[j] ?? 0, next[j - 1] ?? 0));
    row = next;
  }
  return row[b.length] ?? 0;
}

/**
 * Words that name a food here on their own, besides the produce and fish, which are read from the catalog. When a search
 * has a word nobody knows ("tanigue steaks", "ripe bananas green tip"), these are looked up without it.
 */
export const FOODS = new Set(
  ("banana papaya jalapeno habanero serrano poblano romaine iceberg pea okra corn mackerel shrimp prawn crab lobster oyster tuna hamachi mahi tilapia pompano wahoo trevally grouper scallion pechay camote portobello shiitake " +
    "beef pork chicken duck turkey lamb ribeye brisket oxtail striploin sirloin rib tripe tendon knuckle clod patti frank hotdog burger belli butt hock sparerib tenderloin ham wing drumette drumstick thigh gizzard liver fryer kalbi menudo pancit bulgogi " +
    "milk chees cheddar mozzarella colbi egg yogurt cream rice ketchup mayonnaise mayo ranch dressing shoyu nutella bread bagel cooki waffl nugget sherbet popsicl juice coffee lemonad gum mint candi chocolat snicker skittl twix mm chip berri fish seafood produce vegetabl fruit").split(" ").map(stem),
);
/** Said of a food, and not a food: "onions, red and white", "eggs, 30 dozen, large". */
export const KINDS_OF = new Set("red green yellow white purple golden black brown small medium large jumbo xl mini".split(" "));
/** Last in a phrase, it's the thing itself: "garlic powder" is no garlic, and "duck sauce" is no duck. */
export const MADE =
  /^(?:powder|sauce|paste|starch|mix|beans?|syrup|bits|chips|salt|oil|soda|beer|ale|soup|seasoning|cooker|rack|rolls?|rings?|tots|browns|hash|salad|sandwich(?:es)?|cakes?|pies?|spread|seeds?|sticks|balls|extract|vinegar|fries|flavou?r(?:ing)?|marinade|rub|dip|buns?|cups?|boxes|bags|tongue|bones?)$/;
/** What something comes in. It names no food: "ground beef 5 lb tubes" isn't candy in a tube. */
export const COMES_IN = /^(?:tubes?|chubs?|pouch(?:es)?|sleeves?|pails?|buckets?|jugs?|packets?|pkts?|loaf|loaves|bricks?|slabs?|flats?|tins?|portions?)$/;
const HEAT = /\b(?:spic(?:y|ed)|hot|chil[ie]|wasabi|mala|habanero|jalapeno|serrano|pepper|flamin|flaming|fuego|fire|korean)\b/i;

/** What a listing would say if it were hot. A bell pepper isn't. */
export const isHot = (name: string) => HEAT.test(name) && !/^\s*(?:bell pepper|pepper mini sweet)/i.test(name);

/** One word that fits many shelves: what a buyer most likely means goes first, and the rest keep their order. */
export const LEADS: [query: RegExp, shelf: RegExp, name: RegExp][] = [
  [/\bmilk$/, /dairy/, /^cal sunshine .*milk/],
  [/\bwings?$/, /poultry/, /wing|drumette/],
  [/\bthighs?\b/, /poultry/, /^(?!ground)/],
  [/^(oj|orange juice)$/, /juice/, /pure orange/],
  [/\bcheese slices?$/, /dairy/, /american/],
  [/^strawberr(y|ies)$/, /air-flown/, /^driscolls/],
  [/^(blue|rasp|black)berr(y|ies)$/, /fruit|air-flown/, /./],
  [/^(vegetables?|veggies)$/, /^vegetables$/, /./],
  [/^(fruits?|produce)$/, /^(fruit|air-flown)$/, /./],
  [/^chocolates?$/, /^chocolate$/, /./],
  [/^steaks?$/, /beef/, /ribeye|striploin|top sirloin/],
  [/^pork loin$/, /pork/, /pork loin$/],
  [/^lemonade$/, /drinks/, /./],
  [/\bham$/, /pork/, /chopped ham/],
  [/^peanut mms$/, /chocolate/, /peanut candy/],
  [/^((ham)?burger|ground) (meat|beef)$/, /beef/, /ground/],
  [/^((ham)?burger|beef) patt(y|ies)$/, /beef/, /patties/],
  [/^prawns?$/, /philippine/, /prawn/],
  [/^mints$/, /gum/, /mints/],
  [/^mustard$/, /sauces/, /american/],
  [/(?<!boneless )pork butt$/, /pork/, /pork butt bone in/],
  [/^cabbages?$/, /vegetables/, /green/],
  [/^squash(es)?$/, /vegetables/, /^squash/],
  [/^onions?$/, /vegetables/, /^onions? (?:yellow|red|white)/],
];

/** Foods that also turn up as a flavor, or in a name. When only these are typed, the flavored things come second, under their own heading. */
const FLAVORS =
  "strawberry blueberry raspberry blackberry berry watermelon melon mango peach pineapple kiwi orange lemon lime grape apple cherry pear guava pomegranate yuzu passion fruit vegetable coconut ginger turmeric honey corn steak beef chicken " +
  "wasabi chili truffle seaweed popcorn salt vinegar cream chive maple bacon garlic bread butter almond peanut hazelnut caramel cinnamon mint milk soda vanilla fudge sugar tortilla cake ice pepper hot calamansi kalamansi habanero tomato flower " +
  "fried sweet salad tea pumpkin punch lychee sour icing churros";
export const FLAVOR_STEMS = new Set(FLAVORS.split(" ").map(stem));
/** Shelves where a food's name is usually a flavor, not the food. */
export const FLAVORED = new Set(["cookies", "chips", "chocolate", "candy", "gum", "ice-cream", "drinks", "juice", "sauces", "frozen-meals"]);

/** The word is in the name, but it's another thing. */
export const IN_NAME_ONLY: [query: RegExp, shelf: RegExp, name: RegExp][] = [
  [/^(water)?melons?$/, /vegetables/, /radish/],
  [/^oranges?$/, /vegetables|frozen-veg/, /pepper|juice/],
  [/^(cherry|cherries|grapes?)$/, /vegetables|air-flown|frozen-veg/, /tomato|juice/],
  [/^apples?$/, /frozen-veg/, /juice/],
  [/^butter$/, /vegetables/, /lettuce/],
  [/^sugar$/, /vegetables/, /peas/],
  [/^oysters?$/, /vegetables/, /mushroom/],
  [/^broccoli$/, /vegetables/, /gai lan/],
  [/^((heavy|whipping|whipped|sour) )?cream$/, /dairy/, /cream cheese/],
  [/^(rabbits?|parrots?)$/, /philippine|seafood/, /./],
  [/^(dragons?|tigers?|spaghetti|water)$/, /./, /./],
  [/^milk$/, /dairy/, /oat milk/],
  [/^beef ?steaks?$/, /vegetables/, /tomato/],
  [/^((ham)?burgers?)$/, /bread|beef/, /bread|ground/],
  [/^(blueberr(y|ies)|strawberr(y|ies)|vanilla)$/, /bread|dairy/, /bagel|yogurt/],
  [/^(chicken )?wings?$/, /pork/, /./],
  [/^mustard$/, /chips/, /./],
  [/^(sliced )?breads?$/, /chips/, /./],
  [/^chips?$/, /^(?!chips)/, /./],
  [/^cook(y|ies?)$/, /ice-cream/, /./],
  [/^lemonades?$/, /candy/, /./],
  [/^prime$/, /pork/, /./],
  [/^coffee$/, /^(?!drinks)/, /./],
  [/^(gummy|gummies|cand(y|ies))$/, /ice-cream/, /./],
  [/^kings?$/, /^(?!bread)/, /./],
  [/^(oj|orange juice)$/, /juice/, /mango/],
  [/^top round$/, /bread/, /./],
  [/^short loins?$/, /beef/, /short ribs/],
  [/^(hot|chili|chile) peppers?$/, /sauces|chips/, /./],
  [/^sauces?$/, /^(?!sauces)/, /./],
  [/^mints$/, /^(?!gum)/, /./],
  [/^(ham)?burger meat$/, /beef/, /patties/],
  [/\bpork loins?$/, /pork/, /pork chop/],
  [/^(?!.*east green).*\bgreen\b/, /ice-cream/, /^east green/],
];

/** "Brown eggs" and "blue cheese": no such line, but the shelf is worth a look. Only for these, so "coffee beans" doesn't bring up French beans. */
export const LAST_RESORT =
  /^(eggs?|cheese|lettuce|apples?|potato(es)?|onions?|shrimps?|prawns?|yogurt|bagels?|mushrooms?|tomato(es)?|cabbages?|grapes?|mango(es)?|oranges?|lemons?|juice|cookies?|gum|lobsters?|oysters?|ribs|sherbet|carrots?|squash|avocados?|spinach|ribeyes?|briskets?|oxtails?|rice|mayo(nnaise)?|ketchup|ranch|bananas?|strawberr(y|ies)|(soy|hot) sauce|ice cream|ground beef|pork belly|coconut water|orange juice)$/;

const MONTHS = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const WEEKDAY = "mon(?:day)?s?|tues?(?:day)?s?|wed(?:nesday)?s?|thur?s?(?:day)?s?|fri(?:day)?s?|sat(?:urday)?s?|sun(?:day)?s?";
const NTH = "\\d{1,2}(?:st|nd|rd|th)";
const DAYS = [
  `(?:${MONTHS})\\.? \\d{1,2}(?:st|nd|rd|th)?(?:,? 20\\d\\d)?(?!\\d)`, `(?:the )?${NTH}(?: of (?:${MONTHS}))?`, `\\d{1,2} (?:${MONTHS})(?! \\d)`,
  `(?:this |next |coming )*(?:${WEEKDAY})(?: (?:morning|afternoon|evening|night|am|pm))?`, "(?:this|next) (?:week|weekend|month|morning|afternoon)", "the (?:weekend|end of (?:the )?(?:week|month))", "end of (?:the )?(?:week|month)",
  "today|tomorrow|tonight|asap|(?:this )?weekend|christmas(?: eve)?|valentine'?s?(?: day)?(?! [a-z])|(?:mother|father)'?s'? day|easter|thanksgiving|liberation day|new year'?s?(?: (?:eve|day))?", "in (?:\\d+|two|three|a few) (?:days|weeks)",
].join("|");
/** "12/31" is a day after "by", "for" or "on". Not "for 16/20 shrimp", and not "12/1L". */
const SLASHED = "(?:0?[1-9]|1[0-2])/(?:0?[1-9]|[12]\\d|3[01])(?:/(?:20)?\\d\\d)?(?![\\d/]|\\s?(?:ct|count|l|lb|oz|ml|g|size|shrimps?|prawns?)\\b)";
export const WHEN = new RegExp(`\\b(?:(?:needed |deliver(?:y|ed)? )?(?:by|for|before|on|until|till|from|starting) )?(?:every |each )?(?:${DAYS})\\b|\\b(?:by|before|on|for|until|till|from|due) ${SLASHED}`, "i");
/** A bare "12/31", which is only a day when nothing on the list has that size. */
export const MAYBE_DAY = new RegExp(`^${SLASHED}$`);
const PLACES = "marshalls|rmi|northern marianas|saipan|tinian|rota|cnmi|palau|koror|yap|chuuk|pohnpei|kosrae|majuro|kwajalein|ebeye|marshall islands|the marshalls|fsm|micronesia|tumon|tamuning|dededo|yigo|mangilao|barrigada|hag[aå]t[nñ]a|agana|hagatna|agat|santa rita|merizo|inarajan|talofofo|yona|piti|asan|sinajana|harmon|guam|andersen|hawaii|manila";
/** An island or a village typed on its own is a question about getting it there. */
export const WHERE_ALONE = new RegExp(`^\\s*(${PLACES})\\s*[?.!]*\\s*$`, "i");
export const WHERE = new RegExp(`\\b(?:(?:deliver(?:y|ed|s)?|ship(?:ping|ped|ment)?|sent|send)\\s+)?(?:to|in|for|on)\\s+(${PLACES})\\b|\\b(?:deliver(?:y|ed)?|ship(?:ping|ped)?)\\s+(${PLACES})\\b`, "i");

/**
 * Printed facts a listing has to say itself: sugar, salt, caffeine, and how it was grown. Allergies, diets, religious
 * rules and foods to leave out are read by the shared reader, not here.
 */
export const DIET = /\b((?:sugar|salt|sodium|fat|caffeine|calorie|preservative|cage|hormone|antibiotic)s?[ -]?free|keto|organic|grass[ -]?fed|free[ -]?range|pasture[ -]?raised|non[ -]?gmo|sugarless|zero sugar|low[ -](?:sodium|salt|carb|sugar|calorie|fat)(?! milk)|unsalted|unsweetened|decaf(?:feinated)?|diabetics?|sf|gf)\b/i;
export const DIET_PROOF: [need: RegExp, printed: RegExp][] = [
  [/gluten|\bgf\b|celiac|coeliac/, /\bGF\b|gluten free/i],
  [/^(sugar|sf$|zero sugar)/, /\bSF\b|zero sugar|sugar free/i],
  // "Zero Sugar" says nothing about another sweetener.
  [/^unsweetened/, /unsweetened/i],
  [/^low sugar/, /\bSF\b|(?:zero|low|less|reduced) sugar|sugar free/i],
  [/^(salt|sodium) free|^unsalted/, /unsalted|salt free|no salt/i],
  [/^low (salt|sodium)/, /unsalted|(?:low|less|reduced) (?:salt|sodium)/i],
  [/^fat free/, /fat free|non ?fat/i],
  [/^low fat/, /(?:low|less|reduced) fat|fat free|non ?fat/i],
  [/^(caffeine free|decaf)/, /decaf|caffeine free/i],
  [/^organic/, /\borganic\b/i],
];
/** Said every way, and read as one: "no sugar", "without any sugar", "sugarless", "less salt", "low in sodium". */
const LEAN = "sugars?|salt|sodium|fats?|caffeine|calories?";
const LEAN_NONE = new RegExp(`[\\s,]*\\b(?:(?:but |and )?(?:with )?(?:no|zero)|without|minus|free of)(?: any| added| extra)*\\s+(${LEAN})\\b(?! ?(?:snap|bab))(?: added)?((?:(?:,| or| and|/) ?(?:no |any )?(?:${LEAN})\\b)*)`, "gi");
const LEAN_LOW = new RegExp(`[\\s,]*\\b(?:(?:but |and )?(?:with )?)(?:low(?:er)?|less|reduced|light on|light)(?: in)?[ -]+(${LEAN})\\b(?! milk)`, "gi");
const each = (text: string) => text.toLowerCase().match(new RegExp(`\\b(?:${LEAN})\\b`, "g")) ?? [];
export const leanWords = (text: string) =>
  text
    .replace(LEAN_NONE, (_, one: string, more: string) => each(`${one} ${more}`).map((word) => ` ${word.replace(/s$/, "")} free`).join(""))
    .replace(LEAN_LOW, (_, one: string) => ` low ${one.toLowerCase().replace(/s$/, "")}`)
    .replace(new RegExp(`\\b(${LEAN})[ -]?less\\b`, "gi"), "$1 free")
    .trim();

/* ---- Questions for the office, not for the list ---- */

/** The three places PDC says it ships to, and the islands in each. It doesn't say which islands, so neither do we. */
const SHIPS_TO: [place: RegExp, group: string][] = [
  [/saipan|tinian|\brota\b|cnmi|marianas/i, "the CNMI"],
  [/yap|chuuk|pohnpei|kosrae|fsm|micronesia/i, "the Federated States of Micronesia"],
  [/majuro|kwajalein|ebeye|marshall|\brmi\b/i, "the Marshall Islands"],
];
const ON_GUAM = /guam|tumon|tamuning|dededo|yigo|mangilao|barrigada|hag[aå]t|agana|agat|santa rita|merizo|inarajan|talofofo|yona|piti|asan|sinajana|harmon|andersen/i;
const HOURS = "The office is open Monday to Friday, 8:00 am to 5:00 pm. It’s closed Saturday and Sunday.";
const ADDRESS = "We’re at 370 Mendioka St., Dededo, GU 96929.";

export interface Topic {
  title: string;
  /** What PDC has published about it. Empty when there's nothing, and the office is the one to ask. */
  answer: string;
  /** A food in the same search comes first: "minimum order for galunggong". */
  gives?: boolean;
  /** Not published, so calling is the quickest way to an answer. */
  call?: boolean;
}
/** Asked, and not published. */
export const OFFICE_ONE = "That’s one for the office.";
const topic = (title: string, answer: string): Topic => ({ title, answer, call: answer.startsWith(OFFICE_ONE) });
export function shipping(where?: string): Topic {
  if (!where) return topic("Delivery", "We run 17 delivery vehicles, and we ship to the CNMI, the Federated States of Micronesia and the Marshall Islands. Ask us about cost, days and smallest orders.");
  const group = SHIPS_TO.find(([place]) => place.test(where))?.[1];
  if (group) return topic(`Shipping to ${where}`, /cnmi|marianas|fsm|marshall|rmi|micronesia/i.test(where) ? `We ship to ${group}. Ask us about cost and smallest orders.` : `We ship to ${group}. Ask us about ${where}.`);
  if (ON_GUAM.test(where)) return topic(`Delivery to ${where}`, `We run 17 delivery vehicles. Ask us about delivery to ${where}, days and smallest orders.`);
  return topic(`Shipping to ${where}`, `We can’t tell from here whether we ship to ${where}. Ask us.`);
}
const PHONE = "Call (671) 472-1465 or write to orders@pdcwholesale.com.";
export const TOPICS: [asks: RegExp, about: (where?: string) => Topic][] = [
  [/^(?:hi |hello |so |ok )*(?:how|where) (?:do|can|could|does|would|should|to)(?: (?:i|we|you|one|someone|a restaurant|a store))?(?: (?:go about|start))?(?: (?:to|place|placing|make|put in|send|send in|submit))*(?: (?:an?|my|our|the))?(?: (?:new|first))? (?:orders?|ordering|buy)(?: (?:from|with) (?:you|pdc|here|yall|you guys))?(?: (?:online|here|things?|items?|food|stuff|groceries|wholesale|by phone|by email|please))*$|^(?:how to order|ordering|(?:i|we)? ?(?:want|need|like|would like|d like)? ?(?:to )?(?:place|make|put in) an? orders?|(?:i|we) (?:want|need|would like|d like) to order|(?:can|do) (?:i|we) (?:place an )?order (?:online|here|by phone|by email|by text|on (?:this|the|your) (?:site|website)))$/, () => ({ title: "How to order", answer: "Call (671) 472-1465 or email orders@pdcwholesale.com to order.", call: true })],
  [/\b(?:jobs?|hiring|careers?|employment|vacanc(?:y|ies)|work (?:for|with|at) (?:you|u|pdc))\b|\bapply (?:for|to)\b/, () => topic("Jobs", OFFICE_ONE)],
  [/\b(?:open(?:ing)?|set up|start|get|new|create|have|make|apply for|need|your|an?) (?:up )?(?:an? |our )?(?:new |wholesale |customer |business |credit )*accounts?\b|^(?:wholesale |credit )?accounts?$|\bcredit (?:terms|application|line)\b|^credit$|\bnet 30\b|\bpayment terms\b|\b(?:customer )?portal\b|\blog ?in\b/, () => topic("Accounts", "If you have an account, the customer portal is linked on our Contact page. For a new one, ask the office.")],
  [/\b(?:what time|(?:your|business|office|store|opening|pdc|what|the) hours|hours of operation|closing time|opening time)\b|^(?:hours?|open|closed|open (?:now|today))$|\b(?:are|r|is) (?:you|u|yall|pdc|the (?:office|warehouse|store)|we) (?:guys )?(?:open|closed)\b|\bwhen (?:do|does|are|is) (?:you|u|pdc|the (?:office|warehouse|store)) (?:open|close)/, () => topic("Hours", HOURS)],
  [/\bwhere (?:are|r|is) (?:you|u|yall|pdc|your|the (?:office|warehouse|store|building))\b|\bwhere (?:do|can) (?:i|we) (?:pick ?up|find you|go)\b|\b(?:your|the|pdc|store|warehouse|office) (?:address|location)\b|^(?:address|location|directions|map)$|\bdirections to\b|\blocated\b/, () => topic("Address", `${ADDRESS} ${HOURS}`)],
  [/\b(?:phone|telephone|contact|whatsapp|fax) (?:number|info|details)\b|^(?:phone|email|contact|call|telephone)$|\b(?:your|an?|the) email(?: address)?\b|\bwho (?:do|can|should) (?:i|we) (?:talk|speak|call|contact|email)\b|\btalk to (?:someone|somebody|a person|sales)\b/, () => topic("Phone and email", PHONE)],
  [/\bparts$|\b(?:repairs?|install(?:ation)?|spare parts?|parts for|maintenance|technician)\b/, () => topic("Repairs and parts", OFFICE_ONE)],
  [/^(?:your |a |the |current |full )*(?:price ?lists?|prices?|pricing|catalogu?e?s?|brochure|product list|specials?|deals?|discounts?|sale)$|^(?:hi |hello |hey |so |and )*(?:what(?:s| is| are| r)?|whats|how are|can (?:i|we) (?:get|see|have)|do you have|(?:please )?send me|need|show me|tell me|i need|we need) (?:your |ur |the |a |some |current |latest |wholesale )*(?:price ?lists?|prices?|pricing|costs?|rates?)(?: (?:like|now|today|please|list|here|for (?:everything|a case|cases|items|wholesale)))*$|^(?:hi |hello |so |and )*(?:how much|(?:what(?:s| is) the )?(?:price|cost))(?: (?:is|are|for|does|do|per|by|it|things|everything|a|an|one|the|your|each|cost|costs|stuff|items|case|cases|box|pallet|pound|lb))*$/, () => topic("Prices and catalog", "Prices aren’t on this site. Ask the office for the current catalog and prices.")],
  [/\b(?:minimum (?:order|delivery|purchase)s?|(?:order|delivery) minimum|smallest order|least i can order)\b|^(?:the |your |is there a )?minimum$/, () => ({ ...topic("Smallest orders", `${OFFICE_ONE} Fresh Philippine seafood needs a week and 25 lb or more, which can be mixed.`), gives: true })],
  [/\b(?:when|where) (?:is|are|will|s|does|do) (?:my|our|the) (?:orders?|deliver(?:y|ies)|shipment|truck|driver)\b|\b(?:track|cancel|change|check|status of) (?:on )?(?:my|our|an|the) (?:orders?|deliver(?:y|ies)|shipment)\b|\b(?:orders?|delivery) status\b/, () => ({ ...topic("Your order", OFFICE_ONE), gives: true })],
  [/^(?:your |a |the )*(?:invoices?|(?:can (?:i|we) )?(?:come )?pick ?up (?:my|our|an|the) orders?|returns?(?: policy)?|refunds?|pick ?up|will ?call|samples?|customer service)$|\b(?:your|a) return policy/, () => topic("Orders", OFFICE_ONE)],
  [new RegExp(`^(?:do |does |can |could |will |would |is |are |how |much |what |whats |when |where |your |the |you |u |pdc |guys |free |same day |next day |there |a |an |we |i |get |have |it |to |for |my |our |about |offer |days |on |cost |fees? |charge |orders? |home |house |restaurant |hotel |store )*(?:deliver(?:y|ies|ed|s)?|shipping|ships?|shipped|freight|export)(?: (?:fees?|costs?|charges?|schedules?|minimums?|days?|times?|orders?|on|to|my|our|the|a|house|home|address|hotel|restaurant|store|here|there|us|me|free|same day|for|much|is|how|included|available|please|guam|anywhere|you|do|out|off|islands?|other|every|day|week|weekends?))*$`), shipping],
];

/** About an order, a fee or the paperwork, and not a thing to buy. "We'll source it for you" is no answer to these. */
export const ABOUT_SERVICE =
  /\b(?:fees?|charges?|charged|my orders?|our orders?|orders? (?:number|arriv\w*)|arriv\w+|track\w*|invoices?|bill(?:ing|ed)?|pay|payments?|paying|paid|tax(?:es)?|cash|checks?|credit|cards?|refunds?|returns?|cancel\w*|drivers?|deliver\w*|routes?|cut ?off|deadline|pick ?up|tour|visit|warehouse|manager|sales ?(?:rep|person)|minimums?|terms|discounts?|public|licen[cs]e|permits?|website|app|password|complain\w*|missing|damaged|hours?|open|closed?|holidays?)\b/i;

export const plainMs = (text: string) => text.replace(/\bm\s?(?:&|n|and)\s?m['’]?s?\b/gi, "mms");
export const folded = (text: string) => fold(plainMs(text));
