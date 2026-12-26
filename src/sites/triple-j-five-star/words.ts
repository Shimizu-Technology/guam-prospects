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
  /** Something to cook. With a cut beside it, the cut is what they want. */
  | { is: "use"; ids?: string[]; called?: string }
  /** Food or goods this page doesn't name. `close` is the nearest thing it does. `called` is a beef cut or dish the page can say has no episode. */
  | { is: "other"; close?: string[]; goods?: true; called?: string }
  /** Another animal, which changes the cut. A `breed` of cattle is still near it. */
  | { is: "animal"; breed?: true }
  | { is: "rival" }
  /** Bone-in, boneless, two-bone: what sales would otherwise ask. */
  | { is: "spec" }
  /** Something this page can't confirm, such as "organic". Allergies and diets never get this far: the kit reads those first. */
  | { is: "claim" }
  /** Says something, but not which thing. Sizes, dates, grades and small words in any language. */
  | { is: "plain" }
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

/** Foods a brand is known for. The brand is only suggested when every word fits: "chicken wings" does, "chicken broth" doesn't. */
export const KINDS: { brands: string[]; heads: string; with: Set<string> }[] = (
  [
    [["tyson"], "chicken|manok|mannok|mannuk|poultry|chicken wing|wing|chicken nugget|nugget|chicken thigh|chicken breast|drumstick|chicken tender|chicken strip|chicken patty|popcorn chicken|chicken leg|chicken leg quarter|leg quarter|chicken tenderloin|whole chicken|fried chicken", "breast thigh leg quarter tender tenderloin strip patty popcorn breaded skinless fried buffalo crispy spicy fillet filet party part piece battered hot honey bbq ground wing nugget chicken drumstick stick flat drumette halve breasts"],
    [["simplot"], "potato|fry|french fry|hash brown|tater tot|tot|potato wedge|steak fry|sweet potato fry|curly fry|waffle fry", "steakhouse steak cut crosscut battered frozen oven home style homestyle thick thin sweet wedge waffle curly crinkle shoestring seasoned skin on mashed diced baked straight coated russet french hash brown patty tot tater"],
    [["pauls", "california-sunshine"], "milk|gatas|dairy|whole milk|fresh milk|uht milk|long life milk", "whole skim low fat lowfat nonfat non reduced uht long life full cream 2 1 percent chocolate strawberry white shelf stable"],
    [["dreyers"], "ice cream|sherbet|frozen dessert", "vanilla bean chocolate strawberry cooky cookie and cream mint chip coffee mango rocky road butter pecan dough neapolitan french scoop flavor tub slow churned double fudge caramel cherry pistachio"],
    [["kraft"], "cheese|mayo|mayonnaise|mac and cheese|mac n cheese|mac cheese|macaroni and cheese|salad dressing|ranch dressing|cheese single|cheese slice|american cheese|cream cheese|parmesan", "american cheddar slice shredded grated cream parmesan mozzarella swiss block yellow white salad ranch italian caesar thousand island real light dressing single macaroni mac jack monterey pepper sharp mild"],
    [["hormel"], "spam|bacon|ham|pepperoni|black label", "slice sliced strip bit crumble spiral lite light classic turkey deli honey glazed low sodium thick cut black label applewood canadian pork cooked precooked hickory"],
    [["hormel", "pampangas"], "pork|baboy|babui", "meat product"],
    [["hawaii-water"], "water|bottled water|drinking water|purified water|water bottle", "bottle bottled drinking purified pure still jug artesian"],
    [["pampangas"], "tocino|longganisa|longanisa|longaniza|longanissa|filipino sausage", "pork chicken sweet garlic skinless filipino hamonado"],
    [["saags"], "sausage|hot link|smoked link|sausage link|deli meat|cold cut|bratwurst|brat|italian sausage|lunch meat|kielbasa", "italian smoked beef pork breakfast link mild hot sweet polish german dinner deli patty chicken apple slice sliced"],
    [["nathans"], "hot dog|hotdog|beef hot dog|frank|beef frank|frankfurter|wiener|all beef hot dog", "beef all skinless foot long footlong natural casing bun length jumbo cocktail dog"],
  ] as [string[], string, string][]
).map(([brands, heads, mods]) => ({ brands, heads, with: new Set(mods.split(" ").map(single)) }));

const table = new Map<string, Sense>();
/** Every word in the table, so a real word is never "corrected" into another one. */
export const KNOWN = new Set<string>();
/** Small words that only count when they're typed as one, so "no T-bone" isn't "not bone". */
const ALONE = new Set<string>();
const put = (phrases: string, sense: Sense | ((phrase: string) => Sense)) => {
  for (const phrase of phrases.split("|")) {
    const words = fold(phrase).split(" ");
    words.forEach((w) => KNOWN.add(single(w)));
    if (words.length === 1 && typeof sense !== "function" && (sense.is === "plain" || sense.is === "filler")) ALONE.add(keyOf(words));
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
    "kraut|sauerkraut|wafer|batter|brie|croqueta|poi",
  { is: "other" },
);
/** Things nobody eats. */
put(
    "paper towel|paper plate|napkin|toilet paper|paper|cup|plate|bowl|fork|spoon|knife|steak knife|knive|steak knive|glove|foil|container|to go box|takeout box|box|bag|tray|straw|lid|apron|detergent|soap|bleach|charcoal|wood chip|grill|smoker|oven|fryer|freezer|refrigerator|pan|pot|thermometer|gift card|dog food|cat food|pet food|baby food|" +
    "candle|tire|shirt|cigarette|vitamin|medicine|diaper|toy|flower|steam",
  { is: "other", goods: true },
);
/** Beef cuts nobody has cooked in the series. */
/** Beef cuts and local dishes with no episode, each as "Sirloin isn't in our videos" would say it. */
const called = (is: "other" | "use", name: string, also = "") => put([name, also].filter(Boolean).join("|"), { is, called: name });
for (const line of [
  "Sirloin|sirloin steak|ground sirloin steak", "Top sirloin|top sirloin steak", "Flank steak|flank|beef flank", "Skirt steak|skirt|outside skirt|inside skirt", "Hanger steak|hanger", "Flat iron steak|flat iron", "Chuck|beef chuck|chuck eye|chuck steak", "Chuck roast",
  "Pot roast", "Rump roast|rump", "Round|beef round", "Eye of round|eye of round roast", "Top round|top round roast", "Bottom round|bottom round roast", "London broil", "Beef shank|shank", "Osso buco", "Picanha", "Coulotte", "Denver steak", "Bavette", "Teres major", "Stew meat|beef stew meat|beef cube",
  "Cube steak", "Corned beef", "Roast beef", "Oxtail|ox tail|beef oxtail", "Beef tongue|tongue|lengua", "Tripe|beef tripe|tuwalya", "Beef cheek|cheek", "Beef tendon|tendon",
])
  called("other", line.split("|")[0] as string, line.split("|").slice(1).join("|"));
put("steak tip|carne asada meat|stir fry beef|beef strip", { is: "other" });
put("ground beef|beef mince|mince|minced beef|hamburger meat|burger meat|ground chuck|ground meat|ground sirloin|meatball|slider|slider patty|meatloaf|salisbury steak", { is: "other", close: ["patties"] });
put("ribeye cap|rib eye cap|rib cap|ribeye cap steak|spinalis", { is: "other", close: ["ribeye"] });
put("porterhouse|porter house", { is: "other", close: ["t-bone"] });
put("cowboy steak|cowboy|cowboy cut", { is: "other", close: ["tomahawk", "ribeye"] });
put("delmonico|spencer steak", { is: "other", close: ["ribeye"] });
put("baby back rib|baby back|back rib|spare rib|sparerib|pork rib|st louis rib|rib tip|riblet|rack of rib|dino rib|beef back rib|plate rib", { is: "other", close: ["short-rib"] });
put("kraft paper|kraft bag|kraft box|kraft container|kraft bowl|brown kraft", { is: "other" });
put("pork belly|belly|pork chop|chop|pork loin|pork shoulder|pork butt|pork cutlet|pulled pork|ground pork|pork hock|pork leg|lechon|suckling pig|whole pig|roast pig|pig|chicken foot|chicken feet|chicken liver|gizzard|chicken gizzard|chicken bone", { is: "other" });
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
  "perdue|foster farm|pilgrim|pilgrims pride|ore ida|oreida|mccain|lamb weston|lay|frito lay|coke|coca cola|pepsi|sprite|7up|dr pepper|red bull|foremost|meadow gold|organic valley|haagen dazs|ben and jerry|blue bunny|breyers|breyer|velveeta|philadelphia|sargento|tillamook|borden|hellmann|hellmanns|best food mayo|hidden valley|" +
    "oscar mayer|bar s|ball park|hebrew national|sabrett|vienna beef|johnsonville|jimmy dean|hillshire|hillshire farm|farmer john|smithfield|boars head|tulip|purefoods|cdo|mekeni|fiji|evian|dasani|aquafina|snake river farm|swift|jbs|national beef|creekstone|ibp|excel|sterling silver|cargill|heinz|nestle|kirkland|costco|sysco|pricesmart|payless",
  { is: "rival" },
);

/* ---------------------------------------------------------------- everything around the thing */
put("boneless|bone less|deboned|bone in|bonein|on the bone|one bone|two bone|single bone|double bone", { is: "spec" });
/* What the kit's own reader leaves to each site: claims about how a food was made or what was left out of it. */
put(
  "organic|sugar free|low sodium|low salt|no salt|no salt added|unsalted|non gmo|grass fed|grassfed|pasture raised|hormone free|no hormone|antibiotic free|no antibiotic|nitrate free|uncured|keto|low carb|diabetic",
  { is: "claim" },
);
/* Short on purpose. "Per", "every", "price", "how much" and "in stock" all say something, so they stay in the message. */
put(
  "do you have|do you guys have|do you all have|do u have|do you have any|do you guys have any|do you have some|do you have the|do you carry|do you sell|do you stock|do you got|do you guys sell|do you guys carry|you have|you got|have you got|got any|have|any|" +
    "can i get|can i buy|can i order|can we get|can we buy|can we order|can i have|can we have|could i get|could we get|may i have|may i order|id like|i would like|we would like|i need|we need|need|i want|we want|want|looking for|im looking for|i am looking for|we are looking for|were looking for|" +
    "please|pls|thank|thank you|hi|hello|hafa adai|some|i|we|the|a|an|of",
  { is: "filler" },
);
put(
  "how much|how much is|how much are|how|much|many|price|prices|pricing|cost|costs|quote|quotation|rate|charge|per|lb|lbs|pound|kilo|kg|oz|ounce|" +
    "usda|prime|choice|select|usda prime|usda choice|usda select|prime grade|choice grade|grade|flanken|flanken cut|korean style|skinless|" +
    "fresh|frozen|raw|whole|ground|cooking|hawaiian|sliced|slice|thick|thin|cut|trimmed|untrimmed|cheap|cheapest|good|best|nice|big|large|small|medium|jumbo|mini|premium|quality|local|extra|lean|marbled|cubed|diced|shaved|shredded|vacuum packed|vacuum sealed|wrapped|cooked|smoked|grilled|seasoned|marinated|spicy|individual|portion|center cut|end|flat|point|packer|lip on|lip|" +
    "food|item|product|thing|stuff|style|hot|cold|new|famous|dry aged|aged|black|white|red|restaurant|hotel|cafe|kitchen|chef|store|party|family|event|wedding|fiesta|people|guest|plate lunch special|type|kind|brand|other|different|special|slab|rack|piece|pcs|size|can|bottle|jar|carton|pack|package|tin|pallet|canned|gallon|half gallon|gal|liter|litre|ltr|ml|gram|quart|qt|pint|pt|count|ct|inch|case|box|bag|tray|dozen|" +
    "no|not|without|except|minus|contain|contains|containing|bone|you|u|your|us|me|my|our|it|they|them|is|are|was|be|will|would|could|may|might|do|does|did|get|got|go|come|came|in|on|at|to|from|by|about|around|or|if|so|but|also|too|only|just|this|that|these|those|there|here|what|which|when|where|who|why|every|each|both|all|more|most|less|per week|" +
    "today|tomorrow|tonight|now|day|week|weekend|month|year|daily|weekly|monthly|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|january|february|march|april|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|christmas|thanksgiving|easter|new year|asap|soon|next|last|until|before|after|between|morning|afternoon|noon|" +
    "in stock|stock|available|availability|buy|buying|order|ordering|sell|sells|sold|carry|supply|bulk|wholesale|find|search|show|give|made|use|used|" +
    "ng|na|ba|kayo|po|may|meron|mayroon|mayron|magkano|ang|sa|para|pang|gusto|ko|namin|kami|wala|ni|sang|yan|yung|un|guaha|guaha hao|hao|hamyo|kao|gi|ya|yan",
  { is: "plain" },
);
put(
  "delivery|deliver|delivers|delivered|free delivery|shipping|ship|pickup|pick up|open|opening|hour|hours|business hours|closed|close time|hiring|hire|job|jobs|career|work|employment|address|location|located|directions|phone|phone number|number|email|contact|fax|account|credit|credit application|terms|minimum|minimum order|catering|cater|repair|parts|part|return|refund|coupon|discount|sale|sales|payment|pay|invoice|manager|owner|tour|website|sample|donation|sponsor|class|recipe",
  { is: "service", see: "office" },
);
put("public|sell to the public|open to the public|customer|customers|retail|retailer|individual customer|military|government", { is: "service", see: "supply" });
for (const island of ISLANDS) put(PLACES[island].join("|"), { is: "island", island });
put("for", { is: "for" });
put("with", { is: "with" });
put("and|n|plus|at saka", { is: "and" });

/* ---------------------------------------------------------------- things to cook */
put(
  "red rice|finadene|finadenne|chalakiles|lumpia|pancit|sisig|taco|burrito|quesadilla|fajita|carne asada|birria|barbacoa|curry|stew|beef stew|soup|chili|pho|bibimbap|bulgogi|stir fry|stroganoff|kebab|kabob|skewer|gyro|shawarma|salad|sub|wrap|cheesesteak|philly cheesesteak|french dip|lasagna|casserole|pot pie|hot pot|shabu shabu|sukiyaki|teriyaki|katsu|plate lunch|bento|french toast|breakfast|lunch|dinner|buffet|appetizer|poutine|tartare|carpaccio|surf and turf",
  { is: "use" },
);
for (const line of [
  "Kelaguen|beef kelaguen|kelaguen beef", "Kelaguen katne|katne kelaguen|kelaguen guaka", "Tinaktak|tinaktak katne|beef tinaktak", "Estufao|estufao katne|beef estufao", "Estufado", "Kadon katne|katne kadon", "Kadun katne", "Kadon", "Kadun", "Kadon pika", "Kadun pika",
  "Bulalo|beef bulalo", "Nilaga|nilagang baka|beef nilaga|nilagang", "Caldereta|beef caldereta|calderetang baka", "Kaldereta|kalderetang baka|beef kaldereta|kaldereta baka", "Kare kare|kare kareng baka|beef kare kare", "Bistek|bistek tagalog|beef bistek", "Tapa|beef tapa|tapang baka|tapsilog", "Mechado|beef mechado|mechadong baka",
  "Adobo|beef adobo|adobong baka", "Sinigang|beef sinigang|sinigang na baka", "Pares|beef pares",
])
  called("use", line.split("|")[0] as string, line.split("|").slice(1).join("|"));
put("bbq|barbecue|barbeque|bbq plate|chamorro bbq|chamorro barbecue", { is: "use", ids: ["brisket", "short-rib"] });
put("korean bbq|korean barbecue|korean", { is: "use", ids: ["strip", "tri-tip"] });
put("sandwich|bbq sandwich", { is: "use", ids: ["brisket"] });
put("japanese|hibachi", { is: "use", ids: ["ribeye"] });

/* ---------------------------------------------------------------- brands and what they're known for */
KINDS.forEach((k, kind) => {
  put(k.heads, { is: "kind", kind });
  k.with.forEach((w) => KNOWN.add(w));
});
put("beef|baka|guaka|baca|karne ng baka|karne baka|katne guaka|katnen guaka|kahtne guaka", { is: "beef" });
put("katne|karne|kahtne|katni|meat|meats|beef cut|beef item|meat cut|cut of meat|protein", { is: "meat" });
put("steak|beef steak", { is: "steak" });
put("roast|beef roast|holiday roast", { is: "roast" });
put("certified angus beef|certified angus|cab|angus|angus beef|black angus|black angus beef", { is: "cab" });
for (const [id, names] of [
  ["simplot", "simplot"],
  ["hereford", "hereford"],
  ["pauls", "pauls|paul"],
  ["california-sunshine", "california sunshine milk|california sunshine|sunshine milk|california milk"],
  ["tyson", "tyson|tyson foods"],
  ["dreyers", "dreyers|dreyer"],
  ["kraft", "kraft|kraft foods"],
  ["hormel", "hormel foods|hormel"],
  ["hawaii-water", "hawaii water|hawaiian water|hawaii bottled water"],
  ["pampangas", "pampangas best|pampanga best|pampangas|pampanga"],
  ["saags", "saags|saag"],
  ["nathans", "nathans famous hotdogs|nathans famous hot dogs|nathans famous|nathans|nathan"],
] as const)
  put(names, { is: "brand", id });

/* ---------------------------------------------------------------- the ten cuts, last so nothing overwrites them */
cut("tenderloin", "tenderloin|beef tenderloin|tenderloin steak|tenderloin roast|tender loin");
cut("tenderloin", "psmo|eye fillet");
cut("tenderloin", "filet|fillet|fillet steak|filet steak|beef filet|beef fillet|filet mignon|chateaubriand");
cut("brisket", "brisket|beef brisket");
cut("tomahawk", "tomahawk|tomahawk steak|beef tomahawk|tomahawk chop");
put("tomahawk ribeye|tomahawk rib eye|tomahawk ribeye steak", { is: "cut", ids: ["tomahawk", "ribeye"] });
cut("patties", "beef patty|patty|beef burger patty|burger patty|hamburger patty");
cut("patties", "burgers|hamburgers|beef burgers");
put("cheeseburgers|smash burgers|bacon cheeseburgers|bacon burgers", { is: "cut", ids: ["patties"], loose: true });
cut("rib-roast", "ribeye roast|rib eye roast|rib roast|standing rib roast|beef rib roast");
cut("rib-roast", "prime rib|prime rib roast");
put("ribeye|rib eye|ribeye steak|rib eye steak|beef ribeye|rib steak", { is: "cut", ids: ["ribeye", "rib-roast"], near: ["tomahawk"] });
put("rib", { is: "cut", ids: ["short-rib", "ribeye", "rib-roast"], near: ["tomahawk"], loose: true });
put("beef rib", { is: "cut", ids: ["short-rib"], near: ["ribeye", "rib-roast", "tomahawk"] });
put("loin|beef loin", { is: "cut", ids: ["tenderloin", "strip"], loose: true });
cut("strip", "strip loin|striploin|strip|beef strip loin|strip loin steak|strip loin roast");
cut("strip", "NY strip|NY strip steak|NY steak");
cut("strip", "New York strip|New York strip steak|New York steak|New York");
cut("strip", "strip steak");
cut("tri-tip", "tri tip|beef tri tip|tri tip steak|tri tip roast");
cut("t-bone", "t bone|t bone steak|beef t bone");
cut("short-rib", "short rib|beef short rib|short rib of beef");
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
dish(["ribeye"], "teppanyaki|tappanyaki|teppan");
dish(["ribeye"], "ribeye teppanyaki");
dish(["strip"], "strip loin kalbi|strip loin kalbi style|strip kalbi");
dish(["tri-tip"], "tri tip kalbi|tri tip galbi");
dish(["strip", "tri-tip"], "kalbi|kalbi style", ["short-rib"]);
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

export const senseOf = (key: string, words = 1) => (words > 1 && ALONE.has(key) ? undefined : table.get(key));
export const LONGEST = 6;

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
function slips(a: string, b: string): number {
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

/** The names a buyer can read on this page, whole and in part, with the spelling printed there. */
export const PRINTED = new Map(
  ITEMS.flatMap((i) => [i.name, ...(i.kind === "cut" ? i.dishes.map((d) => d.name) : [i.short])]).flatMap((name) => {
    const words = fold(name).split(" ");
    const said = name.replace(/[®,]/g, "").split(/[\s-]+/);
    return words.flatMap((_, from) => words.slice(from).map((_, n): [string, string] => [keyOf(words.slice(from, from + n + 1)), said.slice(from, from + n + 1).join(" ")]));
  }),
);

/**
 * The nearest printed name to a misspelling, if there's one near enough. Words this file only knows
 * behind the scenes are never offered: "chuck" is a cut, not a slip for "chicken".
 */
export function guess(typed: string): { sense: Sense; key: string; off: number } | undefined {
  if (typed.length < 4 || /\d/.test(typed)) return undefined;
  // Two slips in a short word is too many for a guess, but this one is common.
  if (typed === "brisquet") return { sense: table.get("brisket") as Sense, key: "brisket", off: 1 };
  let found: { sense: Sense; key: string; off: number } | undefined;
  for (const [key, sense] of table) {
    if (!PRINTED.has(key)) continue;
    const allowed = Math.min(key.length, typed.length) >= 8 ? 2 : 1;
    if (key.length < 5 || key[0] !== typed[0] || Math.abs(key.length - typed.length) > allowed || sense.is === "filler" || sense.is === "plain") continue;
    const off = slips(typed, key);
    if (off <= allowed && off < (found?.off ?? 9)) found = { sense, key, off };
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
