import { fold } from "../../kit/search";
import { ITEMS } from "./data";
import { ISLANDS, PLACES, type Island } from "./island";

/**
 * What a buyer's words mean here, for finding things. It never changes what they wrote: the message
 * is their own text, exactly (see ask.ts).
 */
export type Sense =
  /** One of the ten cuts. `near` is worth showing after it. A `loose` word leads to it without naming it. */
  | { is: "cut"; ids: string[]; near?: string[]; loose?: true }
  /** A dish from the series. */
  | { is: "dish"; ids: string[]; near?: string[] }
  | { is: "brand"; id: string }
  /** A food one of the brands is known for. */
  | { is: "kind"; kind: number }
  | { is: "beef" | "meat" | "steak" | "roast" | "cab" }
  /** All of the brands. */
  | { is: "brands" }
  /** Something to cook. With a cut beside it, the cut is what they want. */
  | { is: "use"; ids?: string[]; beef?: true; meal?: true }
  /** Food or goods this page doesn't name. `close` is the nearest thing it does. For `beef` cuts and dishes, the ten cuts are a fair place to start. */
  | { is: "other"; close?: string[]; goods?: true; beef?: true }
  /** Another animal, which changes the cut. A `breed` of cattle is still near it. */
  | { is: "animal"; breed?: true }
  | { is: "rival" }
  /** Bone-in, boneless, two-bone: what sales would otherwise ask. */
  | { is: "spec"; trim?: true }
  /** Something this page can't confirm, such as "organic". Allergies and diets never get this far: the kit reads those first. */
  | { is: "claim" }
  /** Says something, but not which thing. Sizes, grades and small words in any language. */
  | { is: "plain" }
  /** How many, or what they come in. A `size` such as "16 oz" is plain: it's part of what they want. */
  | { is: "number" | "unit" | "date" }
  /** Asks for something without saying anything about it. */
  | { is: "filler" }
  /** A question for the office. */
  | { is: "service"; see?: "office" | "supply" }
  | { is: "island"; island: Island }
  | { is: "for" }
  | { is: "with" }
  | { is: "and" };

/** "eggs" and "egg", "berries" and "berry", "patties" and "patty" are one word. */
export function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /[^s]ses$|[^z]zes$/.test(word)) return word.slice(0, -1);
  if (word.length > 4 && /(?:[sxz]|ch|sh|to)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
export const keyOf = (words: string[]) => words.map(single).join("");

/** How a kitchen shortens a word on an order. Only for finding things: the message keeps the way they wrote it. */
const SHORT = new Map(
  Object.entries({
    chicken: "chix chkn chx chik chikn chickn ckn chiken chikken chickin checken",
    brisket: "brskt brskts brsket briskt",
    tenderloin: "tloin",
    breast: "brst brsts",
    thigh: "thgh thghs",
    quarter: "qtr qtrs qrtr qtrd",
    wing: "wngs wng",
    boneless: "bnls bnlss bls",
    bonein: "bnin",
    skinless: "sknls sknlss",
    frozen: "frzn frz",
    ground: "grnd",
    steak: "stk stks",
    bacon: "bacn baken",
    burgers: "brgr brgrs hmbrgr",
    sausage: "ssg sausg",
    cheese: "chz chs",
    potato: "pots",
    smoked: "smkd",
  }).flatMap(([word, short]) => short.split(" ").map((s) => [s, word] as const)),
);
/** "MB4", "BMS 6+" and "MS5" grade the marbling. */
const GRADE = /^(?:mb|ms|bms|mbs|aus)\d{1,2}$/;
export const inFull = (word: string) => (GRADE.test(word) ? "grade" : (SHORT.get(word) ?? word));

/** Foods a brand is known for. The brand is only suggested when every word fits: "chicken wings" does, "chicken broth" doesn't. */
export const KINDS: { brands: string[]; heads: string; with: Set<string> }[] = (
  [
    [["tyson"], "chicken|manok|mannok|mannuk|poultry|chicken wing|wing|chicken nugget|nugget|chicken thigh|chicken breast|drumstick|chicken tender|chicken strip|chicken patty|popcorn chicken|chicken leg|chicken leg quarter|leg quarter|chicken quarter|quarter leg|chicken tenderloin|whole chicken|fried chicken", "breast thigh leg quarter tender tenderloin strip patty popcorn breaded skinless fried buffalo crispy spicy fillet filet party part piece battered hot honey bbq ground wing nugget chicken drumstick stick flat drumette halve breasts"],
    [["simplot"], "potato|fry|french fry|hash brown|tater tot|tot|potato wedge|wedge|steak fry|sweet potato fry|curly fry|waffle fry", "steakhouse steak cut crosscut battered frozen oven home style homestyle thick thin sweet wedge waffle curly crinkle shoestring seasoned skin on mashed diced baked straight coated russet french hash brown patty tot tater"],
    [["pauls", "california-sunshine"], "milk|gatas|dairy|whole milk|fresh milk|uht milk|long life milk", "whole skim low fat lowfat nonfat non reduced uht long life full cream 2 1 percent chocolate strawberry white shelf stable"],
    [["dreyers"], "ice cream|drumstick ice cream|ice cream drumstick|drumstick ice cream cone|drumstick cone|sherbet|frozen dessert|cookies and cream|cookies n cream|cookies and creme|mint and chip|strawberries and cream|peaches and cream|berries and cream|rum and raisin|chocolate and peanut butter|peanut butter and chocolate", "vanilla bean chocolate strawberry cooky cookie and cream mint chip coffee mango rocky road butter pecan dough neapolitan french scoop flavor tub slow churned double fudge caramel cherry pistachio"],
    [["kraft"], "cheese|mayo|mayonnaise|mac and cheese|mac n cheese|mac cheese|macaroni and cheese|salad dressing|ranch dressing|cheese single|cheese slice|american cheese|cream cheese|parmesan|mozzarella|cheddar|cheddar cheese|mozzarella cheese", "american cup cheddar slice shredded grated cream parmesan mozzarella swiss block yellow white salad ranch italian caesar thousand island real light dressing single macaroni mac jack monterey pepper sharp mild"],
    [["hormel"], "spam|bacon|ham|pepperoni|black label", "slice sliced strip bit crumble spiral lite light classic turkey deli honey glazed low sodium thick cut black label applewood canadian pork cooked precooked hickory"],
    [["hormel", "pampangas"], "pork|baboy|babui", "meat product"],
    [["hawaii-water"], "water|bottled water|drinking water|purified water|water bottle", "bottle bottled drinking purified pure still jug artesian"],
    [["pampangas"], "tocino|tosino|longganisa|longanisa|longaniza|longanissa|filipino sausage", "pork chicken sweet garlic skinless filipino hamonado spicy jalapeno"],
    [["saags"], "sausage|hot link|smoked link|sausage link|deli meat|cold cut|bratwurst|brat|italian sausage|lunch meat|kielbasa", "italian smoked beef pork breakfast link mild hot sweet polish portuguese german dinner deli patty chicken apple slice sliced jalapeno spicy cheddar"],
    [["nathans"], "hot dog|hotdog|beef hot dog|frank|beef frank|frankfurter|wiener|all beef hot dog", "beef all skinless foot long footlong natural casing bun length jumbo cocktail dog"],
  ] as [string[], string, string][]
).map(([brands, heads, mods]) => ({ brands, heads, with: new Set(mods.split(" ").map(single)) }));

const table = new Map<string, Sense>();
/** Every word in the table, so a real word is never "corrected" into another one. */
export const KNOWN = new Set<string>();
/** Small words that only count when they're typed as one, so "no T-bone" isn't "not bone". */
const ALONE = new Set<string>();
const put = (phrases: string, sense: Sense | ((phrase: string) => Sense)) => {
  for (const phrase of phrases.split("|").flatMap((p) => (/ and /.test(p) ? [p, p.replace(/ and /g, " n ")] : [p]))) {
    const words = fold(phrase).split(" ");
    words.forEach((w) => KNOWN.add(single(w)));
    if (words.length === 1 && typeof sense !== "function" && /^(?:plain|filler|number|unit|date)$/.test(sense.is)) ALONE.add(keyOf(words));
    table.set(keyOf(words), typeof sense === "function" ? sense(phrase) : sense);
  }
};
const cut = (id: string, names: string, near?: string[]) => put(names, { is: "cut", ids: [id], near });
const dish = (ids: string[], names: string, near?: string[]) => put(names, { is: "dish", ids, near });

/* ---------------------------------------------------------------- not on this page */
put(
  "bread|roll|dinner roll|bun|hot dog bun|hotdog bun|hamburger bun|burger bun|bagel|tortilla|croissant|pita|flatbread|focaccia bread|biscuit|cracker|pastry|pie|cake|cheesecake|cupcake|cooky|donut|muffin|pancake|waffle|cereal|oatmeal|granola|" +
    "rice|noodle|pasta|spaghetti|ramen|flour|sugar|salt|pepper|spice|rub|seasoning|marinade|yeast|cornstarch|honey|syrup|jam|jelly|peanut butter|butter|margarine|egg|yogurt|yoghurt|cream|sour cream|whipped cream|creamer|half and half|" +
    "hot sauce|bbq sauce|barbecue sauce|steak sauce|soy sauce|fish sauce|sauce|ketchup|mustard|relish|vinegar|oil|olive oil|gravy|broth|stock pot|beef stock|chicken stock|bouillon|beef broth|chicken broth|salsa|guacamole|hummus|dip|mix|powder|" +
    "oat milk|almond milk|soy milk|soymilk|coconut milk|goat milk|evaporated milk|condensed milk|powdered milk|milk powder|milk tea|milkshake|buttermilk|milkfish|bangus|formula|" +
    "coconut water|sparkling water|soda water|tonic water|water filter|water heater|water cooler|watermelon|water chestnut|ice|ice cream cone|ice cream machine|ice cream scoop|cone|popsicle|juice|soda|coffee|tea|beer|wine|vodka|rum|whiskey|liquor|energy drink|drink|" +
    "vegetable|veggie|fruit|onion|garlic|tomato|lettuce|cabbage|carrot|celery|cucumber|corn|bean|pea|broccoli|spinach|mushroom|avocado|apple|banana|orange|lemon|lime|pineapple|mango|papaya|strawberry|grape|ginger|cilantro|parsley|kimchi|pickle|olive|taro|yam|sweet potato|coconut|nut|peanut|almond|" +
    "chip|potato chip|tortilla chip|potato salad|potato starch|popcorn|pretzel|snack|candy|chocolate|dessert|gum|onion ring|" +
    "corned beef hash|canned beef|beef jerky|jerky|beef tallow|tallow|lard|liver|heart|kidney|intestine|marrow|bone broth|marrow bone|soup bone|gelatin|pastrami|prosciutto|salami|chorizo|chamorro sausage|" +
    "tofu|tempeh|seitan|corn dog|egg roll|spring roll|dumpling|gyoza|siopao|pizza|pizza dough|cheese sauce|cheese stick|cheese bread|cheese puff|ham hock|canned chili|chili con carne|chili bean|chili powder|bacon bit dressing|" +
    "kraut|sauerkraut|wafer|batter|brie|croqueta|poi|" +
    "au jus|jus|demi glace|demiglace|chimichurri|bearnaise|bearnaise sauce|hollandaise|hollandaise sauce|horseradish|au poivre|peppercorn sauce",
  { is: "other" },
);
/** Things nobody eats. */
put(
  "paper towel|paper plate|napkin|toilet paper|paper|cup|plate|bowl|fork|spoon|knife|steak knife|knive|steak knive|glove|foil|container|to go box|takeout box|box|bag|tray|straw|lid|apron|detergent|soap|bleach|charcoal|wood chip|grill|smoker|oven|fryer|freezer|refrigerator|pan|pot|thermometer|gift card|dog food|cat food|pet food|baby food|" +
    "candle|tire|shirt|cigarette|vitamin|medicine|diaper|toy|flower|steam",
  { is: "other", goods: true },
);
/** Beef cuts with no row here. */
put(
  "beef bone|bones for soup|bones for broth|dog bone|sirloin|sirloin steak|ground sirloin steak|top sirloin|top sirloin steak|flank steak|flank|beef flank|skirt steak|skirt|outside skirt|inside skirt|hanger steak|hanger|flat iron steak|flat iron|chuck|beef chuck|chuck eye|chuck steak|chuck roast|pot roast|rump roast|rump|round|beef round|eye of round|eye of round roast|top round|top round roast|bottom round|bottom round roast|" +
    "london broil|beef shank|shank|osso buco|picanha|coulotte|denver steak|bavette|teres major|stew meat|beef stew meat|beef cube|cube steak|corned beef|roast beef|oxtail|ox tail|beef oxtail|beef tongue|tongue|lengua|tripe|beef tripe|tuwalya|beef cheek|cheek|beef tendon|tendon|steak tip|carne asada meat|stir fry beef|beef strip",
  { is: "other", beef: true },
);
put("ground beef|beef mince|mince|minced beef|hamburger meat|burger meat|ground chuck|ground meat|ground sirloin|meatball|slider|slider patty|meatloaf|salisbury steak", { is: "other", close: ["patties"] });
put("ribeye cap|rib eye cap|rib cap|ribeye cap steak|spinalis", { is: "other", close: ["ribeye"] });
put("porterhouse|porter house", { is: "other", close: ["t-bone"] });
put("cowboy steak|cowboy|cowboy cut", { is: "other", close: ["tomahawk", "ribeye"] });
put("delmonico|spencer steak", { is: "other", close: ["ribeye"] });
put("baby back rib|baby back|back rib|spare rib|sparerib|pork rib|st louis rib|rib tip|riblet|rack of rib|dino rib|beef back rib|plate rib", { is: "other", close: ["short-rib"] });
put("kraft paper|kraft bag|kraft box|kraft container|kraft bowl|brown kraft", { is: "other" });
put("pork belly|belly|pork chop|chop|pork loin|pork shoulder|pork butt|pork cutlet|pulled pork|ground pork|pork hock|pork leg|lechon|suckling pig|whole pig|roast pig|pig|chicken foot|chicken feet|chicken liver|gizzard|chicken gizzard|chicken bone", { is: "other" });
put("vienna sausage|vienna", { is: "other", close: ["saags"] });
put("california roll|cali roll", { is: "other" });
put("macaroni|elbow macaroni|ice cream sandwich|ice cream bar|ice cream cake", { is: "other" });
put("saag paneer|palak paneer", { is: "other" });
put("turkey hot dog|chicken hot dog|veggie hot dog|vegan hot dog|turkey frank|turkey dog", { is: "other", close: ["nathans"] });
put(
  "lamb|goat|mutton|veal|venison|deer|turkey|duck|fish|seafood|salmon|tuna|ahi|mahi|mahi mahi|marlin|cod|tilapia|bass|snapper|catfish|halibut|wahoo|parrotfish|poke|sashimi|sushi|shrimp|prawn|crab|lobster|squid|calamari|octopus|clam|mussel|oyster|scallop|eel|caviar|" +
    "vegan|vegetarian|veggie burger|veggie patty|plant based|plant base|meatless|impossible|beyond|beyond meat|horse|rabbit|quail",
  { is: "animal" },
);
put("wagyu|kobe|a5|akaushi|bison|buffalo|elk", { is: "animal", breed: true });
put(
  "edy|perdue|foster farm|pilgrim|pilgrims pride|ore ida|oreida|mccain|lamb weston|lay|frito lay|coke|coca cola|pepsi|sprite|7up|dr pepper|red bull|foremost|meadow gold|organic valley|haagen dazs|ben and jerry|blue bunny|breyers|breyer|velveeta|philadelphia|sargento|tillamook|borden|hellmann|hellmanns|best food mayo|hidden valley|" +
    "oscar mayer|bar s|ball park|hebrew national|sabrett|vienna beef|johnsonville|jimmy dean|hillshire|hillshire farm|farmer john|smithfield|boars head|tulip|purefoods|cdo|mekeni|fiji|evian|dasani|aquafina|snake river farm|swift|jbs|national beef|creekstone|ibp|excel|sterling silver|cargill|heinz|nestle|kirkland|costco|sysco|pricesmart|payless",
  { is: "rival" },
);

/* ---------------------------------------------------------------- everything around the thing */
put("boneless|bone less|deboned|bone in|bonein|on the bone|one bone|two bone|single bone|double bone", { is: "spec" });
/* What the kit's own reader leaves to each site: claims about how a food was made or what was left out of it. */
put(
  "organic|sugar free|low sodium|low salt|no salt|no salt added|unsalted|non gmo|grass fed|grassfed|pasture raised|hormone free|no hormone|antibiotic free|no antibiotic|nitrate free|less sodium|reduced sodium|lower sodium|low in sodium|lite sodium|light sodium|less salt|reduced salt|lower salt|low sugar|less sugar|reduced sugar|uncured|keto|low carb|diabetic",
  { is: "claim" },
);
/* Short on purpose. "Per", "every", "price", "how much" and "in stock" all say something, so they stay in the message. */
put(
  "u got|u have|u carry|u sell|ya got|yall got|yall have|yall carry|yall sell|do yall have|do yall have any|do yall carry|do yall sell|do yall got|do yall stock|do u have any|do u carry|do u sell|do u got|do u stock|can u send|can u get|can u send me|can u get me|can you send|can you get|can you send me|can you get me|could u send|r u selling|" +
    "do you have|do you guys have|do you all have|do u have|do you have any|do you guys have any|do you have some|do you have the|do you carry|do you sell|do you stock|do you got|do you guys sell|do you guys carry|you have|you got|have you got|got any|have|any|" +
    "can i get|can i buy|can i order|can we get|can we buy|can we order|can i have|can we have|could i get|could we get|may i have|may i order|id like|i would like|we would like|i need|we need|need|i want|we want|want|looking for|im looking for|i am looking for|we are looking for|were looking for|" +
    "please|pls|thank|thank you|hi|hello|hafa adai|some|i|we|the|a|an|of|no later than|not later than|no rush|no hurry|no worries|not urgent|whenever|when you can|when you get a chance",
  { is: "filler" },
);
put(
  "how much|how much is|how much are|how|much|many|price|prices|pricing|cost|costs|quote|quotation|rate|charge|per|oz|ounce|" +
    "usda|prime|choice|select|usda prime|usda choice|usda select|prime grade|choice grade|grade|flanken|flanken cut|korean style|skinless|" +
    "though|although|muscle|whole muscle|fresh|frozen|raw|whole|ground|cooking|hawaiian|sliced|slice|thick|thin|cut|trimmed|untrimmed|cheap|cheapest|good|best|nice|big|large|small|medium|jumbo|mini|premium|quality|local|extra|lean|marbled|cubed|diced|shaved|shredded|vacuum packed|vacuum sealed|wrapped|cooked|smoked|grilled|seasoned|marinated|spicy|individual|portion|center cut|end|flat|point|packer|lip on|lip|" +
    "food|item|product|thing|stuff|style|hot|cold|new|famous|dry aged|aged|black|white|red|menu|job|feature|featuring|restaurant|hotel|cafe|kitchen|chef|store|party|family|event|wedding|fiesta|people|guest|plate lunch special|type|kind|brand|other|different|special|size|canned|half gallon|liter|litre|ltr|ml|gram|quart|qt|pint|pt|count|ct|inch|" +
    "non|dnt|dnot|donot|than|in place of|in lieu of|alternative|alternatives|substitute|substitutes|replacement|replacements|equivalent|no|not|without|except|minus|contain|contains|containing|bone|you|u|your|us|me|my|our|it|they|them|is|are|was|be|will|would|could|may|might|do|does|did|get|got|go|come|came|in|on|at|to|from|by|about|around|or|if|so|but|also|too|only|just|this|that|these|those|there|here|what|which|when|where|who|why|every|each|both|all|more|most|less|per week|" +
    "now|day|daily|weekly|monthly|year|last|after|between|event|dont|cant|wont|doesnt|didnt|isnt|arent|wasnt|im|ill|weve|ive|its|thats|out|off|then|than|very|really|again|still|yet|instead|same|well|also|ok|okay|yes|hey|good morning|good afternoon|like|love|lets|let|know|think|total|keep|leave|avoid|omit|skip|exclude|nothing|anything|everything|something|free|" +
    "in stock|stock|available|availability|buy|buying|order|ordering|sell|sells|sold|carry|supply|bulk|wholesale|find|search|show|give|made|use|used|" +
    "ng|na|ba|kayo|po|may|meron|mayroon|mayron|magkano|ang|sa|para|pang|gusto|ko|namin|kami|wala|ni|sang|yan|yung|un|guaha|guaha hao|hao|hamyo|kao|gi|ya|yan",
  { is: "plain" },
);
put("mb|bms|mbs|marble score|marbling score", { is: "plain" });
put("strictly|solely|exclusively", { is: "plain" });
/* A flavor with "and" in it is one name. */
put("salt and pepper|salt n pepper|salt and vinegar|salt n vinegar|sour cream and onion|cheddar and sour cream|sweet and sour|sweet n sour|sweet and spicy|sweet n spicy|sweet and salty|hot and spicy|hot n spicy|garlic and herb|herb and garlic|garlic and parmesan|garlic and butter|honey and garlic|honey and mustard|lemon and pepper|lemon and herb|butter and garlic|chili and lime|chile and lime|onion and chive|chive and onion|black and white", { is: "plain" });
put("waiter|waitress|server|new supplier|switch supplier|switching supplier|change supplier|changing supplier", { is: "plain" });
/* How a butcher trims it. "No chain" is a way to buy tenderloin, not a "no" to it. */
const TRIMS = "chain|side muscle|lip|cap|fat cap|deckle|silver skin|silverskin|flat|point|point end|flat end|tail|tail end|membrane|sinew|spinalis|bark|extra fat|excess fat|rind".split("|");
for (const part of TRIMS) {
  const said = ["on", "off", "removed", "only", "out", "attached"].map((how) => `${part} ${how}`);
  const lead = ["no", "without", "without the", "without a", "minus", "minus the", "less the", "not the", "not", "non", "non the", "with the", "just the", "only the", "leave the", "remove the", "trim the", "take off the", "keep the", "no the"].map((how) => `${how} ${part}`);
  put([...said, ...lead].join("|"), { is: "spec", trim: true });
}
put("chain|side muscle|fat cap|deckle|silver skin|silverskin|lipless|denuded|fully denuded|peeled|untrimmed|frenched|flat cut|point cut|packer cut|flat end|point end|leave the fat cap on|trim the fat|trimmed of fat|fat trimmed|fat trimmed off", { is: "spec", trim: true });
put("lb|lbs|pound|kilo|kg|case|cs|ctn|carton|box|bx|bag|tray|dozen|doz|piece|pcs|pc|pack|package|pallet|slab|rack|can|bottle|jar|tin|gallon|gal", { is: "unit" });
put("one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|half|half a|couple|a couple|a couple of|few|a few", { is: "number" });
put(
  "today|tomorrow|tonight|week|weekend|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|" +
    "christmas|thanksgiving|easter|new year|asap|soon|morning|afternoon|noon",
  { is: "date" },
);
put(
  "delivery|deliver|delivers|delivered|free delivery|shipping|ship|pickup|pick up|open|opening|hour|hours|business hours|closed|close time|hiring|hire|job|jobs|career|work|employment|address|location|located|directions|phone|phone number|number|email|contact|fax|account|credit|credit application|terms|minimum|minimum order|catering|cater|repair|parts|part|return|refund|coupon|discount|sale|sales|payment|pay|invoice|manager|owner|tour|website|sample|donation|sponsor|class|recipe",
  { is: "service", see: "office" },
);
put("public|sell to the public|open to the public|customer|customers|retail|retailer|individual customer|military|government|commissary|the commissary|andersen|andersen afb|naval base|navy exchange|base exchange", { is: "service", see: "supply" });
for (const island of ISLANDS) put(PLACES[island].join("|"), { is: "island", island });
put("for", { is: "for" });
put("with", { is: "with" });
put("and|n|plus|at saka", { is: "and" });

/* ---------------------------------------------------------------- things to cook */
put(
  "steak frite|surf n turf|taco|burrito|fajita|carne asada|birria|barbacoa|stew|beef stew|chili|pho|bibimbap|bulgogi|stir fry|stroganoff|kebab|kabob|skewer|gyro|shawarma|cheesesteak|philly cheesesteak|french dip|pot pie|hot pot|shabu shabu|sukiyaki|tartare|surf and turf",
  { is: "use", beef: true },
);
put("to grill|for the grill|on the grill|for grilling|to bbq|to barbecue|to smoke|for smoking", { is: "plain" });
/* Local dishes made with beef, or named with it. */
put(
  "beef kelaguen|kelaguen beef|kelaguen katne|katne kelaguen|kelaguen guaka|tinaktak katne|beef tinaktak|estufao katne|beef estufao|kadon katne|katne kadon|kadun katne|kadu katne|katne kadu|beef kadu|" +
    "bulalo|beef bulalo|nilagang baka|beef nilaga|beef caldereta|calderetang baka|kalderetang baka|beef kaldereta|kaldereta baka|kare kareng baka|beef kare kare|bistek|bistek tagalog|beef bistek|tapa|beef tapa|tapang baka|tapsilog|beef mechado|mechadong baka|beef adobo|adobong baka|beef sinigang|sinigang na baka|beef pares|pares",
  { is: "use", beef: true },
);
/* Dishes, sides and sauces that aren't beef, or often aren't. */
put(
  "red rice|finadene|finadenne|chalakiles|lumpia|pancit|sisig|quesadilla|curry|soup|salad|sub|wrap|casserole|teriyaki|katsu|plate lunch|bento|kelaguen|tinaktak|estufao|estufado|kadon|kadun|kadu|kadu pika|kadon pika|kadun pika|nilaga|nilagang|caldereta|kaldereta|kare kare|mechado|adobo|sinigang|" +
    "titiyas|empanada|apigigi|bonelos aga|eskabeche|gollai appan lemai|kelaguen uhang|kelaguen binadu|coconut candy|latiya|potu",
  { is: "use" },
);
put("french toast|poutine|egg benedict|eggs benedict", { is: "use" });
put("breakfast|lunch|dinner|buffet|appetizer|brunch|supper", { is: "use", meal: true });
put("bbq|barbecue|barbeque|bbq plate|chamorro bbq|chamorro barbecue", { is: "use", ids: ["brisket", "short-rib"] });
put("korean bbq|korean barbecue|korean", { is: "use", ids: ["strip", "tri-tip"] });
put("sandwich|bbq sandwich", { is: "use", ids: ["brisket"] });
put("japanese|hibachi", { is: "use", ids: ["ribeye"] });

/* ---------------------------------------------------------------- brands and what they're known for */
KINDS.forEach((k, kind) => {
  put(k.heads, { is: "kind", kind });
  k.with.forEach((w) => KNOWN.add(w));
});
put("groceries|grocery|grocery item|grocery brand|food brand|all brand|any brand|every brand|all your brand|all the brand|any of your brand|all of your brand|all of the brand|your brand|the brand|brand list|other brand|all other brand|any other brand", { is: "brands" });
put("grocery store|retail grocery store|supermarket", { is: "service", see: "supply" });
put("beef|baka|guaka|baca|karne ng baka|karne baka|katne guaka|katnen guaka|kahtne guaka", { is: "beef" });
put("katne|karne|kahtne|katni|meat|meats|beef cut|beef item|meat cut|cut of meat|protein", { is: "meat" });
put("steak|beef steak", { is: "steak" });
put("roast|beef roast|holiday roast", { is: "roast" });
put("certified angus beef|certified angus|cab|angus|angus beef|black angus|black angus beef|anguss|anguss beef|angas|angas beef|angis|angis beef|angous", { is: "cab" });
for (const [id, names] of [
  ["simplot", "simplot"],
  ["hereford", "hereford"],
  ["pauls", "pauls|paul"],
  ["california-sunshine", "california sunshine milk|california sunshine|sunshine milk|california milk|california|cali sunshine|cali sunshine milk|cali milk|cali|calif sunshine milk|calif sunshine|calif milk|calif|ca sunshine milk|ca sunshine|cal sunshine milk|cal sunshine"],
  ["tyson", "tyson|tyson foods"],
  ["dreyers", "dreyers|dreyer"],
  ["kraft", "kraft|kraft foods"],
  ["hormel", "hormel foods|hormel"],
  ["hawaii-water", "hawaii water|hawaiian water|hawaii bottled water"],
  ["pampangas", "pampangas best|pampanga best|pampangas|pampanga"],
  ["saags", "saags|saag|sags"],
  ["nathans", "nathans famous hotdogs|nathans famous hot dogs|nathans famous|nathans|nathan"],
] as const)
  put(names, { is: "brand", id });

/* ---------------------------------------------------------------- the ten cuts, last so nothing overwrites them */
cut("tenderloin", "t loin|tenderloin|beef tenderloin|tenderloin steak|tenderloin roast|tender loin");
cut("tenderloin", "psmo|pismo|whole psmo|whole pismo|eye fillet");
cut("tenderloin", "filet|fillet|fillet steak|filet steak|beef filet|beef fillet|filet mignon|chateaubriand");
cut("brisket", "brisket|beef brisket|brisquet|brisquette|briskette");
cut("tomahawk", "tomahawk|tomahawk steak|beef tomahawk|tomahawk chop");
put("tomahawk ribeye|tomahawk rib eye|tomahawk ribeye steak", { is: "cut", ids: ["tomahawk", "ribeye"] });
cut("patties", "beef patty|patty|pattie|pattee|patti|beef burger patty|burger patty|hamburger patty");
cut("patties", "burgers|hamburgers|beef burgers");
put("patty melt|cheeseburgers|smash burgers|bacon cheeseburgers|bacon burgers", { is: "cut", ids: ["patties"], loose: true });
cut("ribeye", "ribeye cap off|rib eye cap off|ribeye cap on|rib eye cap on");
cut("rib-roast", "ribeye roast|rib eye roast|rib roast|standing rib roast|beef rib roast|beef ribeye roast|beef rib eye roast");
cut("rib-roast", "prime rib|prime rib roast");
put("ribeye|rib eye|ribeye steak|rib eye steak|beef ribeye|rib steak", { is: "cut", ids: ["ribeye", "rib-roast"], near: ["tomahawk"] });
put("rib", { is: "cut", ids: ["short-rib", "ribeye", "rib-roast"], near: ["tomahawk"], loose: true });
put("beef rib", { is: "cut", ids: ["short-rib"], near: ["ribeye", "rib-roast", "tomahawk"] });
put("loin|beef loin", { is: "cut", ids: ["tenderloin", "strip"], loose: true });
cut("strip", "strip loin|striploin|strip|beef strip loin|strip loin steak|strip loin roast");
cut("strip", "NY strip|NY strip steak|NY steak|NY striploin|NY strip loin|striploin NY|strip loin NY|strip NY|New York striploin|New York strip loin|striploin New York|strip loin New York|strip New York");
cut("strip", "New York strip|New York strip steak|New York steak|New York");
cut("strip", "strip steak");
cut("tri-tip", "tri tip|beef tri tip|tri tip steak|tri tip roast");
cut("t-bone", "t bone|t bone steak|beef t bone");
cut("short-rib", "short rib|beef short rib|short rib of beef");
dish(["carpaccio"], "carpaccio|beef carpaccio");
dish(["lasagna"], "lasagna|lasagne|beef lasagna|lasagna al dente");
dish(["t-bone"], "florentine|steak florentine|florentine steak");
dish(["tenderloin"], "holiday tenderloin");
dish(["tenderloin"], "beef Wellington|Wellington");
dish(["brisket"], "burnt ends|smoked brisket|bbq brisket|barbecue brisket|brisket on focaccia|brisket focaccia|focaccia brisket|brisket muffuletta|brisket tinala katne");
dish(["brisket"], "focaccia|focaccia sandwich");
dish(["brisket"], "muffuletta|muffaletta");
/* Katne is any meat. Only the whole name is the dish. */
dish(["brisket"], "tinala katne|tinalak katne");
dish(["brisket"], "tinalaktak");
dish(["brisket"], "tinala|tinalak");
dish(["tomahawk"], "grilled tomahawk|two bone tomahawk");
dish(["patties"], "loco moco");
dish(["rib-roast"], "holiday rib roast|holiday prime rib");
dish(["ribeye"], "teppanyaki|tappanyaki|teppan|tepan|tepanyaki|teppanaki|tepanaki|teppenyaki|tepenyaki");
dish(["ribeye"], "ribeye teppanyaki");
dish(["strip"], "strip loin kalbi|strip loin kalbi style|strip kalbi");
dish(["tri-tip"], "tri tip kalbi|tri tip galbi");
dish(["strip", "tri-tip"], "kalbi|kalbi style|kalbee|kalbe|kalbie|galbee|galbie|calbi", ["short-rib"]);
dish(["strip", "tri-tip"], "galbi|la galbi|korean kalbi|beef kalbi|kalbi beef|korean galbi|kalbi marinated beef", ["short-rib"]);
dish(["t-bone"], "t bone over live fire|live fire|live fire t bone");
dish(["short-rib"], "short rib bourguignon|beef bourguignon|boeuf bourguignon");
dish(["short-rib"], "bourguignon");

/** Something a buyer could ask to leave out. Salt, sugar and ice are for the claims above, not for this. */
const FOOD: Sense["is"][] = ["cut", "kind", "beef", "meat", "steak", "roast", "animal", "use"];
export const isFood = (word: string) => {
  const sense = table.get(single(word));
  return sense !== undefined && !/^(?:salt|sugar|ice|rub)$/.test(word) && (FOOD.includes(sense.is) || (sense.is === "other" && !sense.goods));
};

/** A word this page knows, so a part of an order holding one it doesn't can stay out. */
export const plainWord = (word: string) => KNOWN.has(single(word)) || table.has(single(word));

export const senseOf = (key: string, words = 1) => (words > 1 && ALONE.has(key) ? undefined : table.get(key));
export const LONGEST = 6;

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
export function slips(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    const last = rows[i - 1] as number[];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min((last[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (rows[i - 2]?.[j - 2] ?? 0) + 1);
      row.push(best);
    }
    rows.push(row);
  }
  return rows[a.length]?.[b.length] ?? 0;
}

/** The names a buyer can read on this page, whole and in part. */
const PRINTED = new Set(
  ["primerib", ...ITEMS.flatMap((i) => [i.name, ...(i.kind === "cut" ? i.dishes.map((d) => d.name) : i.kind === "brand" ? [i.short] : [])]).flatMap((name) => {
    const words = fold(name).split(" ");
    return words.flatMap((_, from) => words.slice(from).map((_, n) => keyOf(words.slice(from, from + n + 1))));
  })],
);
/** "Saaag" and "pual": a letter doubled, or two swapped. */
const doubled = (typed: string, key: string) => typed !== key && (typed.replace(/(.)\1+/g, "$1") === key.replace(/(.)\1+/g, "$1") || (typed.length === key.length && slips(typed, key) === 1 && [...typed].sort().join() === [...key].sort().join()));

/** One letter for a doubled one, and "k" for "ck": "brisckit" is "briskit", and "tocinno" is "tocino". */
export const sound = (word: string) => word.replace(/ck/g, "k").replace(/(.)\1+/g, "$1");
/**
 * The nearest printed name to a misspelling, if there's one near enough. Words this file only knows
 * behind the scenes are never offered: "chuck" is a cut, not a slip for "chicken".
 */
export function guess(typed: string): { sense: Sense; off: number } | undefined {
  if (typed.length < 4 || /\d/.test(typed)) return undefined;
  // Two slips in a short word is too many for a guess, but this one is common.
  if (typed === "brisquet") return { sense: table.get("brisket") as Sense, off: 1 };
  let found: { sense: Sense; off: number } | undefined;
  for (const [key, sense] of table) {
    // "Longanesa" isn't printed, though it's what someone calls one of the foods here. It has to be a longer word, or the same but for a doubled letter.
    if (!PRINTED.has(key)) {
      if (sense.is !== "kind" || key.length < 4 || key[0] !== typed[0] || Math.abs(key.length - typed.length) > 2) continue;
      const near = slips(sound(typed), sound(key));
      if (near === 0 || (near === 1 && key.length >= 7)) {
        if (1 + near < (found?.off ?? 9)) found = { sense, off: 1 + near };
      }
      continue;
    }
    // "Tomahok" is two slips from an eight-letter name.
    const allowed = key.length >= 8 && typed.length >= 7 ? 2 : 1;
    // A short name is one letter from too many other words, so only a doubled or swapped letter counts there.
    if (key.length === 4 && (sense.is !== "brand" || !doubled(typed, key))) continue;
    // "Risket" and "yomahawk" miss the first letter of a long name.
    if (key.length < 4 || (key[0] !== typed[0] && (key.length < 7 || typed.length < 6 || slips(typed, key) > 1)) || Math.abs(key.length - typed.length) > allowed || /^(?:filler|plain|number|unit|date)$/.test(sense.is)) continue;
    const off = Math.min(slips(typed, key), key.length > 5 ? Math.max(1, slips(sound(typed), sound(key))) : 9);
    if (off <= allowed && off < (found?.off ?? 9)) found = { sense, off };
  }
  return found;
}

/** Everything that starts this way, for a word that's still being typed. */
export function begins(typed: string): Sense[] {
  const found: Sense[] = [];
  for (const [key, sense] of table) {
    // Typing "b" means brisket or beef patties, not everything that can be called beef.
    if (!key.startsWith(typed) || ("beef".startsWith(typed) && key.startsWith("beef") && key !== "beefpatty")) continue;
    if (sense.is === "cut" || sense.is === "brand" || sense.is === "dish" || ((sense.is === "kind" || sense.is === "cab") && typed.length > 2)) found.push(sense);
  }
  return found;
}
