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
  [/vegetables/, /bokchoy/, "pechay pak choi"],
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
  [/vegetables/, /pepper (jalapeno|serrano|habanero)/, "hot peppers sili"],
  [/vegetables/, /basil|bay leaves|cilantro|mint|parsley|rosemary|thyme/, "herbs"],
  [/fruit/, /cantaloupe|honeydew|watermelon/, "melon"],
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
  [/pork/, /hot links/, "sausage"],
  [/pork/, /belly/, "liempo"],
  [/pork/, /feet|ears|snout|stomach|hocks/, "pig"],
  [/poultry/, /party wings|midjoint wings|drumette/, "chicken wings"],
  [/poultry/, /fryer/, "whole chicken"],
  [/poultry/, /bone in thigh/, "chicken"],
  [/seafood/, /shrimp/, "prawn"],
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
  [/sauces/, /drizzle/, "dinanche denanche donne pepper"],
  [/sauces/, /ketchup/, "catsup"],
  [/sauces/, /mayonnaise/, "mayo"],
  [/sauces/, /dressing|vinaigrette/, "salad dressing"],
  [/sauces/, /^mars masterfoods pc /, "portion packets"],
  [/gum/, /mints/, "mints"],
  [/gum/, /^(?!.*mints)/, "gum"],
  [/gum/, /\bsf\b/, "sugar free sugarless"],
  [/drinks|ice-cream/, /zero sugar/, "sugar free sugarless"],
  [/dairy/, /cheddar|colby|monterey/, "cheese"],
  [/dairy/, /cheese (iws|sliced)/, "sliced cheese slices"],
  [/ice-cream/, /sherbet/, "sherbert"],
  [/ice-cream/, /baskin/, "br 31"],
  [/juice/, /./, "home grown"],
  [/dairy|ice-cream/, /yogurt/, "yoghurt"],
  [/juice|frozen-veg/, /^(?!.*mango).*orange juice/, "oj"],
];

/** Tagalog and CHamoru words for things the catalog lists. Read before any guess at spelling. */
export const LOCAL: Record<string, string> = {
  bawang: "garlic", sibuyas: "onion", luya: "ginger", kamatis: "tomato", repolyo: "cabbage", talong: "eggplant", patatas: "potato", karot: "carrots", kintsay: "celery", mais: "corn", kabute: "mushroom",
  mangga: "mango", pinya: "pineapple", pakwan: "watermelon", saging: "banana", ubas: "grapes", mansanas: "apple", kalabasa: "squash",
  manok: "chicken", mannok: "chicken", baboy: "pork", babui: "pork", baka: "beef", giniling: "ground", buntot: "tail", pakpak: "wings", atay: "liver",
  hipon: "shrimp", uhang: "shrimp", sugpo: "prawns", isda: "fish", guihan: "fish", itlog: "eggs", chada: "eggs", bigas: "rice", pugas: "rice", kanin: "rice", gatas: "milk", keso: "cheese", tinapay: "bread", kape: "coffee", toyo: "soy sauce", shoyu: "soy sauce",
  queso: "cheese", leche: "milk", pollo: "chicken",
};

/** Might be the same, but the listing doesn't say so. Shown apart, with the buyer's own word in the message for PDC to confirm. */
export const MIGHT_BE: [query: RegExp, instead: string][] = [
  [/\bnapp?a( cabbages?)?\b/, "cabbage chinese"],
  [/\b(whole|full cream|vitamin d) milk\b/, "homogenized milk"],
  [/\b(two percent|low ?fat|lowfat)( reduced fat)? milk\b/, "reduced fat milk"],
  [/\bheavy (whipping )?cream\b/, "whipping cream"],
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
  poke: ["tuna loin", "onion green"],
  "beef stew": ["stew meat", "carrots", "potato russet"],
  "fruit salad": ["pineapple", "grapes", "melon"],
};

/** Words for a kind, a grade or a trade name. When no listing carries one, the plain item is shown to confirm. */
export const DESCRIBES = new Set(
  ("hass haas baby organic usda choice select prime grade graded aa aaa angus wagyu certified premium fancy quality jumbo large medium small mini xl extra super colossal local imported domestic australian zealand hawaiian californian mexican japanese " +
    "ripe unripe raw boneless bone skinless skin whole half lean fatty thick thin seedless salted unsalted sweet sweetened unsweetened plain original bulk loose individually wrapped cheap good best " +
    "wild farmed caught headless head peeled deveined tail on off in free range pasture grass fed natural pure trimmed cleaned boston st louis style cut new york quartered assorted mixed regular classic")
    .split(" "),
);
/** These change what the thing is, so what's listed is only close. */
export const CHANGES = new Set("canned smoked dried roasted pickled marinated breaded cooked precooked powdered shredded sliced grated crushed fermented toasted grilled baked steamed boiled".split(" "));

/** Everyday things the catalog has no line for, which a guess would turn into something else. */
export const NOT_LISTED =
  /^((french |steak |shoestring |frozen )*(fry|fries)|coke|coca ?cola|pepsi|clams?|mussels?|calamari|scallops?|((beef|pork|soup|marrow|chicken) )?bones?|energy drinks?|chocolate milk|up|(ground |black |white |cracked )+pepper(corns?)?|cat litter|ice( cubes?)?|crushed ice|t bones?( steaks?)?|(whole )?milkfish|bangus)$/;

/** Known words, so never read as a slip for something listed. */
export const REAL_WORDS = new Set(
  ("salmon squid octopus shrimp snapper cod haddock halibut sardines anchovies herring trout catfish bass sole eel caviar pasta noodles spaghetti macaroni penne lasagna couscous quinoa barley oats oatmeal cereal granola flour yeast starch syrup molasses " +
    "vinegar oil shortening lard margarine ghee tofu tempeh miso kimchi seaweed nori wasabi curry cumin paprika oregano nutmeg cloves cardamom saffron sesame mustard relish pickles olives capers salsa guacamole hummus tahini gravy broth stock soup " +
    "crackers pretzels popcorn nuts cashews walnuts pecans pistachios raisins dates figs prunes apricots cranberries plums nectarines plantain breadfruit lemmai durian jackfruit soursop guava " +
    "beer wine vodka whiskey sake soju tequila cider lager liquor soda sprite fanta gatorade powerade tea matcha cocoa napkins towels tissue plates cups lids straws forks spoons knives containers trays foil wrap gloves soap bleach detergent sponge broom bucket candles " +
    "bacon pepperoni salami prosciutto bologna longanisa tocino chorizo spam jerky veal venison goat mutton rabbit quail goose peking burrito taco pizza sandwich waffle pancake muffin donut doughnut croissant pretzel brownie pie pudding custard jelly jam " +
    "beans lentils chickpeas edamame sprouts artichoke okra turnip rutabaga endives cucumber cucumbers pasteles bagoong patis sitaw ampalaya kangkong malunggay tuyo tinapa bangus pusit tahong balut " +
    "batteries charcoal paper bags boxes labels scale freezer cooler truck pallet cigarettes tobacco vitamins medicine shampoo diapers formula")
    .split(" "),
);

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
  [/(?<!east )\bgreen\b/, /ice-cream/, /^east green/],
];

/** "Brown eggs" and "blue cheese": no such line, but the shelf is worth a look. Only for these, so "coffee beans" doesn't bring up French beans. */
export const LAST_RESORT =
  /^(eggs?|cheese|lettuce|apples?|potato(es)?|onions?|shrimps?|prawns?|yogurt|bagels?|mushrooms?|tomato(es)?|cabbages?|grapes?|mango(es)?|oranges?|lemons?|juice|cookies?|gum|lobsters?|oysters?|ribs|sherbet|carrots?|squash|avocados?|spinach|ribeyes?|briskets?|oxtails?|rice|mayo(nnaise)?|ketchup|ranch|bananas?|strawberr(y|ies)|(soy|hot) sauce|ice cream|ground beef|pork belly|coconut water|orange juice)$/;

const DAYS = "mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thur?s?(?:day)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|today|tomorrow|tonight|asap|(?:this|next) (?:week|weekend|month|\\w+day)|the weekend|christmas|new year'?s?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.? \\d{1,2}(?:st|nd|rd|th)?|the \\d{1,2}(?:st|nd|rd|th)";
export const WHEN = new RegExp(`\\b(?:(?:by|for|before|on|until) )?(?:${DAYS})\\b|\\b(?:by|before|on) \\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b`, "i");
const PLACES = "saipan|tinian|rota|cnmi|palau|koror|yap|chuuk|pohnpei|kosrae|majuro|kwajalein|ebeye|marshall islands|the marshalls|fsm|micronesia|tumon|tamuning|dededo|yigo|mangilao|barrigada|hag[aå]t[nñ]a|agana|hagatna|agat|santa rita|merizo|inarajan|talofofo|yona|piti|asan|sinajana|harmon|guam|hawaii|manila";
export const WHERE = new RegExp(`\\b(?:(?:deliver(?:y|ed|s)?|ship(?:ping|ped|ment)?|sent|send)\\s+)?(?:to|in|for)\\s+(${PLACES})\\b|\\b(?:deliver(?:y|ed)?|ship(?:ping|ped)?)\\s+(${PLACES})\\b`, "i");

/** Words that say what kind of diet or allergy it's for. A listing has to say so itself. */
export const DIET = /\b((?:gluten|sugar|dairy|lactose|(?:tree ?)?nut|peanut|egg|soy|wheat|fat|msg|caffeine|preservative|cage|hormone|antibiotic|allergen|allergy|pork|alcohol)s?[ -]?free|vegan|vegetarian|halal|kosher|keto|organic|non[ -]?gmo|sugarless|low[ -](?:sodium|salt|carb|sugar|calorie)|no (?:sugar|salt|msg)(?: added)?|diabetic|plant[ -]based|gf|sf)\b/i;
export const DIET_PROOF: [need: RegExp, printed: RegExp][] = [
  [/^(gluten|gf)/, /\bGF\b|gluten free/i],
  [/^(sugar|sf$|no sugar)/, /\bSF\b|zero sugar/i],
  [/^organic/, /\borganic\b/i],
];
/** What plainly can't be it, so it isn't offered even as a maybe. */
export const DIET_CLASH: [need: RegExp, shelf: RegExp, name: RegExp][] = [
  [/^(vegan|vegetarian|plant)/, /beef|pork|poultry|seafood|philippine|frozen-meals/, /./],
  [/^(vegan|plant|dairy|lactose)/, /dairy|ice-cream/, /^(?!.*oat milk)/],
  [/^(vegan|egg)/, /dairy/, /eggs/],
  [/^(gluten|gf|wheat)/, /bread|cookies|frozen-meals/, /./],
  [/^(tree|nut|peanut)/, /./, /nut|almond|snickers|m&m|musketeers/i],
  [/^(sugar|sf$|no sugar|low[ -]sugar|diabetic|keto)/, /candy|chocolate|ice-cream|cookies|juice|frozen-meals/, /./],
  [/^(halal|kosher|pork)/, /pork/, /./],
];

/** Where PDC says it ships. No need to ask whether it does. */
const SHIPS_TO = /saipan|tinian|rota|cnmi|yap|chuuk|pohnpei|kosrae|majuro|kwajalein|ebeye|marshall|fsm|micronesia/i;
const askDelivery = (_: string, where = "us") => (SHIPS_TO.test(where) ? `What does shipping to ${where} cost, and what’s the smallest order?` : `Do you deliver to ${where}, and what’s the smallest order?`);

/** Questions for the office, not for the list. */
export const TOPICS: [asks: RegExp, title: string, question: (typed: string, where?: string) => string][] = [
  [/^(?:are you |is pdc )?(jobs?|job (openings?|application)|hiring|careers?|employment|vacanc(y|ies)|work (for|with|at) (you|pdc)|apply( for (a )?job)?|(driver|warehouse) jobs?)$/, "Ask about jobs", () => "Are you hiring, and how do I apply?"],
  [/^(free )?(deliver(y|ies)?|delivered|shipping|ship|freight)( (fees?|costs?|schedule|minimum|days?))?$/, "Ask about delivery", askDelivery],
  [/\bparts$|\b(repairs?|install(ation)?|spare parts?|parts for|maintenance|technician)\b/, "Ask the office", (typed) => `Can you help with “${typed}”, or tell us who can?`],
  [/^(price ?lists?|prices?|pricing|catalogu?e?s?|brochure|product list|specials?|deals?|discounts?|sale)$/, "Ask for prices", () => "Can you send us your current catalog and prices?"],
  [/^((open|opening|set up|new) (an? )?(wholesale )?account|accounts?|credit( terms| application)?|net 30|payment terms|minimum orders?|order minimum|invoices?|returns?( policy)?|refunds?|pick ?up|will ?call|samples?|customer service)$/, "Ask the office", (typed) => `I have a question about “${typed}”. Who should I talk to?`],
];

export const plainMs = (text: string) => text.replace(/\bm\s?(?:&|n|and)\s?m['’]?s?\b/gi, "mms");
export const folded = (text: string) => fold(plainMs(text));
