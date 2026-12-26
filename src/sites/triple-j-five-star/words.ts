import { fold } from "../../kit/search";
import { ITEMS } from "./data";

/**
 * What a buyer's words mean here. The page names ten cuts and thirteen brands, so every other word
 * matters mostly for what it rules out: a bun isn't a burger, and oat milk isn't milk.
 */
export type Sense =
  /** One of the ten cuts. `as` is what they called it when that isn't its name, and `near` is worth showing after it. */
  | { is: "cut"; ids: string[]; near?: string[]; as?: string }
  /** A dish from the series. `as` finishes "Do you have brisket for ...". */
  | { is: "dish"; ids: string[]; near?: string[]; as: string }
  | { is: "brand"; id: string }
  /** A food one of the brands is known for. */
  | { is: "kind"; kind: number }
  | { is: "beef" | "meat" | "steak" | "roast" | "cab" }
  /** Something to cook. With a cut beside it, the cut is what they want. */
  | { is: "use"; ids?: string[] }
  /** Food or goods this page doesn't name. `close` is the nearest thing it does. */
  | { is: "other"; close?: string[] }
  /** Another animal or breed, which changes the cut. */
  | { is: "animal" }
  | { is: "rival" }
  | { is: "spec"; say: string }
  | { is: "grade"; say: string }
  | { is: "diet"; say?: string }
  /** Describes, but doesn't decide. */
  | { is: "plain" }
  | { is: "lead"; price?: boolean }
  | { is: "service" }
  | { is: "island"; island: "Guam" | "Saipan" }
  | { is: "for" }
  | { is: "with" }
  | { is: "and" };

/** "eggs" and "egg", "berries" and "berry", "patties" and "patty" are one word. */
export function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|to)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}
export const keyOf = (words: string[]) => words.map(single).join("");

/** Foods a brand is known for. The brand is only suggested when every word fits: "chicken wings" does, "chicken broth" doesn't. */
export const KINDS: { brands: string[]; heads: string; with: Set<string> }[] = (
  [
    [["tyson"], "chicken|poultry|chicken wing|wing|chicken nugget|nugget|chicken thigh|chicken breast|drumstick|chicken tender|chicken strip|chicken patty|popcorn chicken|chicken leg|chicken leg quarter|leg quarter|chicken tenderloin|whole chicken|fried chicken", "breast thigh leg quarter tender tenderloin strip patty popcorn breaded skinless fried buffalo crispy spicy fillet filet party part piece battered hot honey bbq ground wing nugget chicken drumstick stick flat drumette halve breasts"],
    [["simplot"], "potato|fry|french fry|hash brown|tater tot|tot|potato wedge|steak fry|sweet potato fry|curly fry|waffle fry", "steakhouse steak cut crosscut battered frozen oven home style homestyle thick thin sweet wedge waffle curly crinkle shoestring seasoned skin on mashed diced baked straight coated russet french hash brown patty tot tater"],
    [["pauls", "california-sunshine"], "milk|dairy|whole milk|fresh milk|uht milk|long life milk", "whole skim low fat lowfat nonfat non reduced uht long life full cream 2 1 percent chocolate strawberry white shelf stable"],
    [["dreyers"], "ice cream|sherbet|frozen dessert", "vanilla bean chocolate strawberry cooky cookie and cream mint chip coffee mango rocky road butter pecan dough neapolitan french scoop flavor tub slow churned double fudge caramel cherry pistachio"],
    [["kraft"], "cheese|mayo|mayonnaise|mac and cheese|mac n cheese|mac cheese|macaroni and cheese|salad dressing|ranch dressing|cheese single|cheese slice|american cheese|cream cheese|parmesan", "american cheddar slice shredded grated cream parmesan mozzarella swiss block yellow white salad ranch italian caesar thousand island real light dressing single macaroni mac jack monterey pepper sharp mild"],
    [["hormel"], "spam|bacon|ham|pepperoni|black label", "slice sliced strip bit crumble spiral lite light classic turkey deli honey glazed low sodium thick cut black label applewood canadian pork cooked precooked hickory"],
    [["hormel", "pampangas"], "pork", "meat product"],
    [["hawaii-water"], "water|bottled water|drinking water|purified water|water bottle", "bottle bottled drinking purified pure still jug artesian"],
    [["pampangas"], "tocino|longganisa|longanisa|longaniza|longanissa|filipino sausage", "pork chicken sweet garlic skinless filipino hamonado"],
    [["saags"], "sausage|hot link|smoked link|sausage link|deli meat|cold cut|bratwurst|brat|italian sausage|lunch meat|kielbasa", "italian smoked beef pork breakfast link mild hot sweet polish german dinner deli patty chicken apple slice sliced"],
    [["nathans"], "hot dog|hotdog|beef hot dog|frank|beef frank|frankfurter|wiener|all beef hot dog", "beef all skinless foot long footlong natural casing bun length jumbo cocktail dog"],
  ] as [string[], string, string][]
).map(([brands, heads, mods]) => ({ brands, heads, with: new Set(mods.split(" ").map(single)) }));

const table = new Map<string, Sense>();
/** Every word in the table, so a real word is never "corrected" into another one. */
export const KNOWN = new Set<string>();
const put = (phrases: string, sense: Sense | ((phrase: string) => Sense)) => {
  for (const phrase of phrases.split("|")) {
    const words = fold(phrase).split(" ");
    words.forEach((w) => KNOWN.add(single(w)));
    table.set(keyOf(words), typeof sense === "function" ? sense(phrase) : sense);
  }
};
const cut = (id: string, names: string, near?: string[]) => put(names, { is: "cut", ids: [id], near });
/** Other names for a cut, and how each one is carried into the question. */
const alias = (id: string, names: string) => put(names, (as) => ({ is: "cut", ids: [id], as }));
const dish = (ids: string[], names: string, as?: string, near?: string[]) => put(names, (phrase) => ({ is: "dish", ids, near, as: as ?? phrase }));

/* ---------------------------------------------------------------- not on this page */
put(
  "bread|roll|dinner roll|bun|hot dog bun|hotdog bun|hamburger bun|burger bun|bagel|tortilla|croissant|pita|flatbread|focaccia bread|biscuit|cracker|pastry|pie|cake|cheesecake|cupcake|cooky|donut|muffin|pancake|waffle|cereal|oatmeal|granola|" +
    "rice|noodle|pasta|spaghetti|ramen|flour|sugar|salt|pepper|spice|rub|seasoning|marinade|yeast|cornstarch|honey|syrup|jam|jelly|peanut butter|butter|margarine|egg|yogurt|yoghurt|cream|sour cream|whipped cream|creamer|half and half|" +
    "hot sauce|bbq sauce|barbecue sauce|steak sauce|soy sauce|fish sauce|sauce|ketchup|mustard|relish|vinegar|oil|olive oil|gravy|broth|stock pot|beef stock|chicken stock|bouillon|beef broth|chicken broth|salsa|guacamole|hummus|dip|mix|powder|" +
    "oat milk|almond milk|soy milk|soymilk|coconut milk|goat milk|evaporated milk|condensed milk|powdered milk|milk powder|milk tea|milkshake|buttermilk|milkfish|bangus|formula|" +
    "coconut water|sparkling water|soda water|tonic water|water filter|water heater|water cooler|watermelon|water chestnut|ice|ice cream cone|ice cream machine|ice cream scoop|cone|popsicle|juice|soda|coffee|tea|beer|wine|vodka|rum|whiskey|liquor|energy drink|drink|" +
    "vegetable|veggie|fruit|onion|garlic|tomato|lettuce|cabbage|carrot|celery|cucumber|corn|bean|pea|broccoli|spinach|mushroom|avocado|apple|banana|orange|lemon|lime|pineapple|mango|papaya|strawberry|grape|ginger|cilantro|parsley|kimchi|pickle|olive|taro|yam|sweet potato|coconut|nut|peanut|almond|" +
    "chip|potato chip|tortilla chip|potato salad|potato starch|popcorn|pretzel|snack|candy|chocolate|dessert|gum|onion ring|" +
    "corned beef hash|canned beef|beef jerky|jerky|beef tallow|tallow|lard|liver|tongue|tripe|oxtail|cheek|beef cheek|heart|kidney|intestine|tendon|marrow|bone broth|marrow bone|soup bone|bone|gelatin|pastrami|prosciutto|salami|chorizo|chamorro sausage|" +
    "tofu|tempeh|seitan|corn dog|egg roll|spring roll|dumpling|gyoza|siopao|pizza|pizza dough|cheese sauce|cheese stick|cheese bread|cheese puff|ham hock|canned chili|chili con carne|chili bean|chili powder|bacon bit dressing|" +
    "paper towel|paper plate|napkin|toilet paper|paper|cup|plate|bowl|fork|spoon|knife|steak knife|knive|steak knive|glove|foil|container|to go box|takeout box|box|bag|tray|straw|lid|apron|detergent|soap|bleach|charcoal|wood chip|grill|smoker|oven|fryer|freezer|refrigerator|pan|pot|thermometer|gift card|dog food|cat food|pet food|baby food|" +
    "candle|tire|shirt|cigarette|vitamin|medicine|diaper|toy|flower|kraut|sauerkraut|wafer|batter|steam|brie|croqueta|poi",
  { is: "other" },
);
/** Beef cuts nobody has cooked in the series. */
put(
  "sirloin|top sirloin|sirloin steak|flank|flank steak|skirt|skirt steak|hanger steak|flat iron|flat iron steak|chuck|chuck roast|chuck eye|pot roast|rump|rump roast|round|eye of round|top round|bottom round|london broil|shank|beef shank|osso buco|picanha|coulotte|denver steak|bavette|teres major|stew meat|beef stew meat|steak tip|cube steak|beef cube|corned beef|carne asada meat|stir fry beef|beef strip|roast beef",
  { is: "other" },
);
put("ground beef|beef mince|mince|minced beef|hamburger meat|burger meat|ground chuck|ground meat|ground sirloin|meatball|slider|slider patty|meatloaf|salisbury steak", { is: "other", close: ["patties"] });
put("ribeye cap|rib eye cap|rib cap|ribeye cap steak|spinalis", { is: "other", close: ["ribeye"] });
put("porterhouse|porter house", { is: "other", close: ["t-bone"] });
put("cowboy steak|cowboy|cowboy cut", { is: "other", close: ["tomahawk", "ribeye"] });
put("delmonico|spencer steak", { is: "other", close: ["ribeye"] });
put("baby back rib|baby back|back rib|spare rib|sparerib|pork rib|st louis rib|rib tip|riblet|rack of rib|dino rib|beef back rib|plate rib", { is: "other", close: ["short-rib"] });
put("kraft paper|kraft bag|kraft box|kraft container|kraft bowl", { is: "other", close: ["kraft"] });
put("pork belly|belly|pork chop|chop|pork loin|pork shoulder|pork butt|pork cutlet|pulled pork|ground pork|pork hock|pork leg|lechon|suckling pig|whole pig|roast pig|pig|chicken foot|chicken feet|chicken liver|gizzard|chicken gizzard|chicken bone", { is: "other" });
put("macaroni|elbow macaroni|ice cream sandwich|ice cream bar|ice cream cake", { is: "other" });
put("saag paneer|palak paneer", { is: "other" });
put("turkey hot dog|chicken hot dog|veggie hot dog|vegan hot dog|turkey frank|turkey dog", { is: "other", close: ["nathans"] });
put(
  "pork|lamb|goat|mutton|veal|venison|deer|turkey|duck|bison|buffalo|elk|wagyu|kobe|a5|akaushi|fish|seafood|salmon|tuna|ahi|mahi|mahi mahi|marlin|cod|tilapia|bass|snapper|catfish|halibut|wahoo|parrotfish|poke|sashimi|sushi|shrimp|prawn|crab|lobster|squid|calamari|octopus|clam|mussel|oyster|scallop|eel|caviar|" +
    "vegan|vegetarian|veggie burger|veggie patty|plant based|plant base|meatless|impossible|beyond|beyond meat|horse|rabbit|quail",
  { is: "animal" },
);
put(
  "perdue|foster farm|pilgrim|pilgrims pride|ore ida|oreida|mccain|lamb weston|lay|frito lay|coke|coca cola|pepsi|sprite|7up|dr pepper|red bull|foremost|meadow gold|organic valley|haagen dazs|ben and jerry|blue bunny|breyers|breyer|velveeta|philadelphia|sargento|tillamook|borden|hellmann|hellmanns|best food mayo|hidden valley|" +
    "oscar mayer|bar s|ball park|hebrew national|sabrett|vienna beef|johnsonville|jimmy dean|hillshire|hillshire farm|farmer john|smithfield|boars head|tulip|purefoods|cdo|mekeni|fiji|evian|dasani|aquafina|snake river farm|swift|jbs|national beef|creekstone|ibp|excel|sterling silver|cargill|heinz|nestle|kirkland|costco|sysco|pricesmart|payless",
  { is: "rival" },
);

/* ---------------------------------------------------------------- how, how much, who for */
put("boneless|bone less|debone|deboned|no bone", { is: "spec", say: "boneless" });
put("bone in|bonein|on the bone|with bone|with the bone", { is: "spec", say: "bone-in" });
put("korean style|korean cut", { is: "spec", say: "Korean-style" });
put("skinless|skin off", { is: "spec", say: "skinless" });
put("boneless skinless|skinless boneless", { is: "spec", say: "boneless, skinless" });
put("portion cut|portion control", { is: "spec", say: "portion-cut" });
put("flanken|flanken cut|flanken style|la cut", { is: "spec", say: "flanken-cut" });
put("usda prime|prime grade|usda prime grade|prime", { is: "grade", say: "USDA Prime" });
put("usda choice|choice grade|choice", { is: "grade", say: "USDA Choice" });
put("usda select|select grade", { is: "grade", say: "USDA Select" });
put("usda", { is: "grade", say: "USDA" });
put("halal|kosher|organic|gluten free|glutenfree|celiac|dairy free|lactose free|nut free|sugar free|low sodium|no msg|msg free|non gmo|grass fed|grassfed|pasture raised|hormone free|antibiotic free|no antibiotic|nitrate free|uncured|keto|low carb|allergen|allergy|soy free|diabetic", { is: "diet" });
put(
  "fresh|frozen|raw|whole|ground|cooking|hawaiian|sliced|thick|thin|thick cut|thin cut|thick sliced|thinly sliced|cut|trimmed|untrimmed|cheap|cheapest|good|best|nice|big|large|small|medium|jumbo|mini|premium|quality|local|extra|lean|marbled|cubed|diced|shaved|shredded|vacuum packed|vacuum sealed|wrapped|cooked|smoked|grilled|seasoned|marinated|spicy|angel|individual|portion|portioned|center cut|end|flat|point|packer|full packer|" +
    "food|item|product|thing|stuff|style|hot|cold|new|famous|dry aged|aged|black|white|red|restaurant|hotel|cafe|kitchen|chef|store|party|family|event|wedding|fiesta|people|menu item|type|kind|other|different|special|slab|rack|piece|size|can|can of|canned|gallon|half gallon|by the gallon|bottle|jar|carton|pack|package|tin|pallet|box of|bag of|tray of|case of",
  { is: "plain" },
);
put(
  "do you have|do you guys have|do you all have|do u have|do you have any|do you carry|do you sell|do you stock|do you got|do you guys sell|do you guys carry|you have|you got|have you got|got any|got|have|has|any|anything|can i get|can i buy|can i order|can we get|can we buy|can we order|can you get|can you get me|could i get|could we get|may i order|where can i buy|where can i get|where can i find|where to buy|" +
    "i need|we need|need|needed|needing|i want|we want|want|id like|we would like|i would like|looking for|im looking for|i am looking for|we are looking for|were looking for|buy|buying|purchase|order|ordering|get|find|search|show me|give me|please|pls|thank|thank you|hi|hello|hafa adai|some|more|in stock|available|availability|stock|is there|are there|is|are|it|me|my|our|we|i|the|a|an|of|your|you|u|to|in|on|at|from|per|do|does|time|who|when|where|why|how|many|much|sells|" +
    "triple j|five star|triple j five star|5 star|wholesale|wholesaler|supplier|supply|bulk|do you know|what about|how about|what kind of|which|what|also|or|this|that|now|right now|currently|carry|sell",
  { is: "lead" },
);
put(
  "how much|how much is|how much are|how much for|how much is a|how much is the|how much do|how much does|how much would|price|prices|pricing|price of|price for|price on|price list|cost|costs|cost of|cost for|quote|quote for|quotation|rate|whats the price|whats the price of|what is the price of|what is the price|whats the cost of|per lb|per pound|a pound|per case|per kilo|per kg|by the pound|what do you charge|what do you charge for",
  { is: "lead", price: true },
);
put(
  "delivery|deliver|delivers|delivered|do you deliver|free delivery|shipping|ship|pickup|pick up|open|opening|hour|hours|business hours|closed|close time|hiring|hire|job|jobs|career|work|employment|address|location|located|where are you|directions|phone|phone number|number|email|contact|fax|account|credit|credit application|terms|minimum|minimum order|catering|cater|repair|parts|part|return|refund|coupon|discount|sale|sales|special offer|payment|pay|invoice|manager|owner|tour|website|sample|samples|donation|sponsor|class|recipe",
  { is: "service" },
);
put("guam|tamuning|dededo|hagatna|tumon|yigo|mangilao|barrigada", { is: "island", island: "Guam" });
put("saipan|garapan|cnmi", { is: "island", island: "Saipan" });
put("for", { is: "for" });
put("with", { is: "with" });
put("and|n|plus", { is: "and" });

/* ---------------------------------------------------------------- things to cook */
put(
  "kelaguen|red rice|kadon pika|kadon|finadene|finadenne|tinaktak|estufao|chalakiles|lumpia|pancit|adobo|sinigang|nilaga|bulalo|kare kare|caldereta|mechado|tapa|sisig|bistek|taco|burrito|quesadilla|fajita|carne asada|birria|barbacoa|curry|stew|beef stew|soup|chili|pho|bibimbap|bulgogi|stir fry|stroganoff|kebab|kabob|skewer|gyro|shawarma|salad|sub|wrap|cheesesteak|philly cheesesteak|french dip|lasagna|casserole|pot pie|hot pot|shabu shabu|sukiyaki|teriyaki|katsu|plate lunch|bento|french toast|breakfast|lunch|dinner|buffet|appetizer|poutine|tartare|carpaccio|surf and turf",
  { is: "use" },
);
put("bbq|barbecue|barbeque|bbq plate|chamorro bbq|chamorro barbecue", { is: "use", ids: ["brisket", "short-rib"] });
put("korean bbq|korean barbecue|korean", { is: "use", ids: ["strip", "tri-tip"] });
put("sandwich|bbq sandwich", { is: "use", ids: ["brisket"] });
put("japanese|hibachi", { is: "use", ids: ["ribeye"] });

/* ---------------------------------------------------------------- brands and what they're known for */
KINDS.forEach((k, kind) => {
  put(k.heads, { is: "kind", kind });
  k.with.forEach((w) => KNOWN.add(w));
});
put("beef", { is: "beef" });
put("meat|meats|beef cut|beef item|meat cut|cut of meat|protein", { is: "meat" });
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
put("filet|fillet|fillet steak|filet steak|beef filet|beef fillet", { is: "cut", ids: ["tenderloin"], as: "filets" });
alias("tenderloin", "filet mignon|chateaubriand");
cut("brisket", "brisket|beef brisket");
cut("tomahawk", "tomahawk|tomahawk steak|beef tomahawk|tomahawk chop");
put("tomahawk ribeye|tomahawk rib eye|tomahawk ribeye steak", { is: "cut", ids: ["tomahawk", "ribeye"] });
cut("patties", "beef patty|patty|beef burger patty|burger patty|hamburger patty");
alias("patties", "burgers|hamburgers|cheeseburgers|smash burgers|beef burgers|bacon cheeseburgers|bacon burgers");
cut("rib-roast", "ribeye roast|rib eye roast|rib roast|standing rib roast|beef rib roast");
alias("rib-roast", "prime rib|prime rib roast");
put("ribeye|rib eye|ribeye steak|rib eye steak|beef ribeye|rib steak", { is: "cut", ids: ["ribeye", "rib-roast"], near: ["tomahawk"] });
put("rib", { is: "cut", ids: ["short-rib", "ribeye", "rib-roast"], near: ["tomahawk"] });
put("beef rib", { is: "cut", ids: ["short-rib"], near: ["ribeye", "rib-roast", "tomahawk"] });
put("loin|beef loin", { is: "cut", ids: ["tenderloin", "strip"] });
cut("strip", "strip loin|striploin|strip|beef strip loin|strip loin steak|strip loin roast");
put("NY strip|NY strip steak|NY steak", { is: "cut", ids: ["strip"], as: "NY strips" });
put("New York strip|New York strip steak|New York steak|New York", { is: "cut", ids: ["strip"], as: "New York strips" });
put("strip steak", { is: "cut", ids: ["strip"], as: "strip steaks" });
cut("tri-tip", "tri tip|beef tri tip|tri tip steak|tri tip roast");
cut("t-bone", "t bone|t bone steak|beef t bone");
cut("short-rib", "short rib|beef short rib|short rib of beef");
dish(["tenderloin"], "holiday tenderloin", "a holiday roast");
dish(["tenderloin"], "beef Wellington|Wellington", "beef Wellington");
dish(["brisket"], "smoked brisket|bbq brisket|barbecue brisket", "smoking");
dish(["brisket"], "brisket on focaccia|focaccia|brisket focaccia|focaccia sandwich|focaccia brisket", "focaccia sandwiches");
dish(["brisket"], "muffuletta|muffaletta|brisket muffuletta", "muffuletta");
dish(["brisket"], "tinala katne|tinalak katne|tinalak|tinala|katne|tinalaktak|brisket tinala katne", "Tinala’ katne");
dish(["tomahawk"], "grilled tomahawk", "grilling");
dish(["patties"], "loco moco", "loco moco");
dish(["rib-roast"], "holiday rib roast|holiday prime rib", "the holidays");
dish(["ribeye"], "teppanyaki|tappanyaki|teppan|ribeye teppanyaki", "teppanyaki");
dish(["strip"], "strip loin kalbi|strip loin kalbi style|strip kalbi", "kalbi");
dish(["tri-tip"], "tri tip kalbi|tri tip galbi", "kalbi");
dish(["strip", "tri-tip"], "kalbi|galbi|la galbi|korean kalbi|kalbi style|beef kalbi|kalbi beef|korean galbi|kalbi marinated beef", "kalbi", ["short-rib"]);
dish(["t-bone"], "t bone over live fire|live fire|live fire t bone", "live fire");
dish(["short-rib"], "short rib bourguignon", "bourguignon");
dish(["short-rib"], "bourguignon|beef bourguignon|boeuf bourguignon", "bourguignon");

export const senseOf = (key: string) => table.get(key);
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

/** The names a buyer can read on this page, whole and in part: "tinala katne", "katne". */
const PRINTED = new Set(
  ITEMS.flatMap((i) => [i.name, ...(i.kind === "cut" ? i.dishes.map((d) => d.name) : [i.short])]).flatMap((name) => {
    const words = fold(name).split(" ");
    return words.flatMap((_, from) => words.slice(from).map((_, n) => keyOf(words.slice(from, from + n + 1))));
  }),
);

/**
 * The nearest printed name to a misspelling, if there's one near enough. Words this file only knows
 * behind the scenes are never offered: "chuck" is a cut, not a slip for "chicken".
 */
export function guess(typed: string): { sense: Sense; off: number } | undefined {
  if (typed.length < 4 || /\d/.test(typed)) return undefined;
  let found: { sense: Sense; off: number } | undefined;
  for (const [key, sense] of table) {
    if (!PRINTED.has(key)) continue;
    const allowed = Math.min(key.length, typed.length) >= 8 ? 2 : 1;
    if (key.length < 5 || key[0] !== typed[0] || Math.abs(key.length - typed.length) > allowed || sense.is === "lead" || sense.is === "plain") continue;
    const off = slips(typed, key);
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
