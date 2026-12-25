// Searches a buyer might type, the answer each should give, and what the message to MBI should say.
// found: counted as matches. like: under "Not the same, but close". Everything else must stay away.
const BUTTER = ["anchor-pure-new-zealand-butter-unsalted", "anchor-original-soft-spreadable-butter", "anchor-food-professionals-lamination-butter-sheets-unsalted"];
const MILK = ["anchor-full-cream-milk-powder", "carnation-evaporated-milk", "anchor-uht-milk", "anchor-milk-small-carton", "anchor-flavored-milk"];
const CHEDDAR = ["kapiti-pakari-cheddar", "kapiti-te-tihi-premium-aged-cheddar"];
const CHEESE = [...CHEDDAR, "kapiti-kowhai-gruyere-style-cheese", "anchor-food-professionals-cream-cheese-traditional-style"];
const JUICE = ["sunkist-premium-juice", "sunkist-juice-small-carton"];
const ICED_COFFEE = ["coffee-mate-iced-coffee", "mammoth-original-fix-iced-coffee"];
const COFFEE = ["tasters-choice-instant-coffee", ...ICED_COFFEE];
const LAYS = ["lays-potato-chips", "lays-flavored-chips"];
const CHIPS = [...LAYS, "cheetos-crunchy-flamin-hot", "doritos-nacho-cheese"];
const MILK_TEA = ["t-grand-milk-tea-bottle", "t-grand-taro-milk-tea", "t-grand-milk-tea-carton"];
const TEA = ["t-grand-assam-black-tea", ...MILK_TEA, "t-grand-fruit-and-green-teas"];
const WATER = ["t-grand-assam-pure-water", "essentia-hydroboost-flavored-water"];
const MACS = ["mauna-loa-dry-roasted-macadamias-tub", "mauna-loa-dry-roasted-macadamias-jar", "mauna-loa-dry-roasted-macadamias-single-serve"];
const UBE = ["magnolia-gold-label-ube-ice-cream", "selecta-ube-royale"];
const DRUMSTICK = ["drumstick-variety-pack", "drumstick-lil-drums", "drumstick-cookies-n-cream", "drumstick-dulce-de-leche-cone"];
const OREO = ["oreo-frozen-dairy-dessert-cups", "oreo-frozen-dairy-dessert-bars"];
const ICE_CREAM = [...UBE, "nestle-ice-cream", "nestle-funfetti-light-ice-cream-cups", "nestle-toll-house-chocolate-chip-cookie-sandwich", "nestle-strawberry-shortcake-bar", ...OREO, ...DRUMSTICK];
const DISH = ["palmolive-dish-liquid", "ajax-ultra-triple-action-orange-dish-liquid"];
const HAND = ["dial-liquid-hand-soap", "dial-complete-antibacterial-liquid-hand-wash", "palmolive-antibacterial-hand-wash-lime"];
const BODY = ["dial-body-wash", "softsoap-body-wash", "irish-spring-charcoal-refresh-body-wash"];
const GERBER = ["gerber-pouches-and-jars", "gerber-getems", "gerber-puffs"];
const ABBOTT = ["ensure-original-shake", "glucerna-shake", "pediasure-grow-gain-shake", "similac-advance-infant-formula"];
const REESES = ["reeses-everyday-reeses", "reeses-white-miniatures"];
const GUM = ["wrigleys-gum", "eclipse-gum"];
const DETERGENT = ["purex-laundry-detergent-with-oxi"];
const KETCHUP = ["heinz-tomato-ketchup"];
const CORNED = ["ox-palm-corned-beef"];
const none = [];

const CLOSE = "Do you carry what I’m looking for? If not, is the closest one in right now, and in what sizes?";
const CUT = "Do you have what I’m looking for right now, and what does a case weigh?";
const STOCK = "Is this in right now? What sizes and case packs can I get?";
const SIZED = "Is this in right now, in the size or amount I’m looking for?";

/** [typed, found, like, the question the first result asks, whether the message repeats what was typed] */
export const CASES = [
  // the thing itself
  ["butter", BUTTER, none, STOCK, false],
  ["unsalted butter", [BUTTER[0], BUTTER[2]], none, STOCK, false],
  ["anchor butter", BUTTER, none, STOCK, false],
  ["butter sheets", [BUTTER[2]], none, STOCK, false],
  ["croissant butter", [BUTTER[2]], none, STOCK, true],
  ["whipping cream", ["anchor-whipping-cream"], none, STOCK, false],
  ["heavy cream", ["anchor-whipping-cream"], none, STOCK, true],
  ["cream cheese", ["anchor-food-professionals-cream-cheese-traditional-style"], none, STOCK, false],
  ["milk", MILK, none, STOCK, false],
  ["evaporated milk", ["carnation-evaporated-milk"], none, STOCK, false],
  ["powdered milk", ["anchor-full-cream-milk-powder"], none, STOCK, true],
  ["chocolate milk", ["anchor-flavored-milk", "selecta-moo-chocolate-drink"], none, STOCK, true],
  ["skim milk", ["anchor-uht-milk"], none, STOCK, true],
  ["cheese", CHEESE, none, STOCK, false],
  ["cheddar", CHEDDAR, none, STOCK, false],
  ["smoked cheddar", ["kapiti-pakari-cheddar"], none, STOCK, true],
  ["orange juice", JUICE, none, STOCK, true],
  ["mango juice", ["sunkist-juice-small-carton"], none, STOCK, true],
  ["coffee", COFFEE, none, STOCK, false],
  ["instant coffee", ["tasters-choice-instant-coffee"], none, STOCK, false],
  ["iced coffee", ICED_COFFEE, none, STOCK, false],
  ["coffee creamer", ["coffee-mate-powder-creamer", "coffee-mate-cold-foam"], none, STOCK, true],
  ["oatmeal", ["quaker-old-fashioned-oats"], none, STOCK, true],
  ["baby formula", ["similac-advance-infant-formula"], none, STOCK, true],
  ["baby food", GERBER, none, STOCK, true],
  ["ketchup", KETCHUP, none, STOCK, false],
  ["catsup", KETCHUP, none, STOCK, true],
  ["bbq sauce", ["heinz-bbq-sauce-original-sweet-thick"], none, STOCK, false],
  ["barbecue sauce", ["heinz-bbq-sauce-original-sweet-thick"], none, STOCK, true],
  ["corned beef", CORNED, none, STOCK, false],
  ["corn beef", CORNED, none, STOCK, true],
  ["cornbeef", CORNED, none, STOCK, true],
  ["spaghetti", ["fiesta-spaghetti"], none, STOCK, false],
  ["spaghetti sauce", ["fiesta-sweet-spaghetti-sauce-with-parmesan-cheese"], none, STOCK, false],
  ["macaroni", ["fiesta-elbow-macaroni"], none, STOCK, false],
  ["pasta", ["fiesta-spaghetti", "fiesta-elbow-macaroni"], none, STOCK, true],
  ["frozen pizza", ["digiorno-rising-crust-pizza-pepperoni"], none, STOCK, true],
  ["pepperoni pizza", ["digiorno-rising-crust-pizza-pepperoni"], none, STOCK, false],
  ["potato chips", LAYS, none, STOCK, false],
  ["chips", CHIPS, none, STOCK, false],
  ["spicy chips", ["cheetos-crunchy-flamin-hot", "lays-flavored-chips"], none, STOCK, true],
  ["black tea", ["t-grand-assam-black-tea"], none, STOCK, false],
  ["milk tea", MILK_TEA, none, STOCK, false],
  ["lemon tea", ["t-grand-fruit-and-green-teas"], none, STOCK, true],
  ["bottled water", WATER.slice(0, 1), none, STOCK, true],
  ["water", WATER, none, STOCK, false],
  ["macadamia nuts", MACS, none, STOCK, true],
  ["dark chocolate", ["cadbury-royal-dark"], none, STOCK, true],
  ["peanut butter cups", REESES, none, STOCK, true],
  ["gum", GUM, none, STOCK, false],
  ["lasagna", ["stouffers-lasagna-with-meat-sauce-party-size"], none, STOCK, false],
  ["ice cream", ICE_CREAM, none, STOCK, false],
  ["ube ice cream", UBE, none, STOCK, false],
  ["popsicles", ["outshine-fruit-bars"], none, STOCK, true],
  ["dish soap", DISH, none, STOCK, true],
  ["laundry detergent", DETERGENT, none, STOCK, false],
  ["floor cleaner", ["fabuloso-multi-purpose-cleaner"], none, STOCK, true],
  ["hand soap", HAND, none, STOCK, false],
  ["bar soap", ["dial-bar-soap"], none, STOCK, false],
  ["body wash", BODY, none, STOCK, false],
  ["shampoo", ["palmolive-luminous-oils-shampoo"], none, STOCK, false],
  ["toothpaste", ["colgate-toothpaste"], none, STOCK, false],

  // brands and makers
  ["Heinz", ["heinz-tomato-ketchup", "heinz-bbq-sauce-original-sweet-thick"], none, STOCK, false],
  ["Abbott", ABBOTT, none, STOCK, true],
  ["Kit Kat", ["hersheys-more-bars"], none, STOCK, true],
  ["kitkat", ["hersheys-more-bars"], none, STOCK, true],
  ["Doritos", ["doritos-nacho-cheese"], none, STOCK, false],
  ["Lay's", LAYS, none, STOCK, false],
  ["ox and palm", CORNED, none, STOCK, false],
  ["t grand", [...TEA, "t-grand-assam-pure-water"], none, STOCK, false],
  ["reeses", REESES, none, STOCK, false],
  ["gerber puffs", ["gerber-puffs"], none, STOCK, false],
  ["fabuloso lavender", ["fabuloso-multi-purpose-cleaner"], none, STOCK, true],
  ["oreo", OREO, none, STOCK, false],
  ["Funyuns", none, none],
  ["Spam", none, none],

  // sizes and amounts
  ["16 oz butter", [BUTTER[0]], none, SIZED, true],
  ["2 lb butter", none, BUTTER, CLOSE, true],
  ["butter 6 oz", none, BUTTER, CLOSE, true],
  ["ketchup 20 oz", none, KETCHUP, CLOSE, true],
  ["6.5 oz potato chips", ["lays-potato-chips"], none, SIZED, true],
  ["65 oz potato chips", none, LAYS, CLOSE, true],
  ["900g spaghetti", ["fiesta-spaghetti"], none, SIZED, true],
  ["90 oz lasagna", ["stouffers-lasagna-with-meat-sauce-party-size"], none, SIZED, true],
  ["9 oz lasagna", none, ["stouffers-lasagna-with-meat-sauce-party-size"], CLOSE, true],
  ["10 cases of ketchup", KETCHUP, none, SIZED, true],
  ["8 pack bar soap", ["dial-bar-soap"], none, SIZED, true],
  ["1.5 liter ice cream", ["selecta-ube-royale"], none, SIZED, true],
  ["50 lb rice", none, none],

  // a cut or a kind of fish: listed as a whole category, and the message keeps the cut
  ["chicken thighs", ["poultry"], none, CUT, true],
  ["boneless skinless chicken breast", ["poultry"], none, CUT, true],
  ["wings", ["poultry"], none, CUT, true],
  ["ground beef", ["us-beef"], none, CUT, true],
  ["ribeye", ["us-beef"], none, CUT, true],
  ["fish fillets", ["fish"], none, CUT, true],
  ["chicken", ["poultry"], none, CUT, true],
  ["10 lb chicken thighs", ["poultry"], none, CUT, true],
  ["salmon", none, ["fish"], CLOSE, true],
  ["mahi mahi", none, ["fish"], CLOSE, true],
  ["turkey", none, ["poultry"], CLOSE, true],

  // close, under its own heading
  ["salted butter", none, BUTTER, CLOSE, true],
  ["oat milk", none, MILK, CLOSE, true],
  ["pineapple juice", none, JUICE, CLOSE, true],
  ["mozzarella cheese", none, CHEESE, CLOSE, true],
  ["glass cleaner", none, ["fabuloso-multi-purpose-cleaner"], CLOSE, true],
  ["decaf coffee", none, COFFEE, CLOSE, true],
  ["ketchup packets", none, KETCHUP, CLOSE, true],
  ["wagyu beef", none, ["us-beef"], CLOSE, true],

  // a word on the label isn't the thing
  ["bleach", none, none],
  ["baking soda", none, none],
  ["toilet paper", none, none],
  ["toilet", none, none],
  ["onions", none, none],
  ["garlic", none, none],
  ["salt", none, none],
  ["honey", none, none],
  ["cooking oil", none, none],
  ["peanut butter", none, none],
  ["parmesan", none, none],
  ["ham", none, none],
  ["paper cups", none, none],
  ["chocolate chips", none, none],
  ["cinnamon", none, none],
  ["charcoal", none, none],
  ["hawaiian bread", none, none],
  ["fish sauce", none, none],
  ["chicken broth", none, none],
  ["hot sauce", none, none],
  ["coffee cups", none, none],
  ["tea bags", none, none],
  ["baby wipes", none, none],
  ["hand sanitizer", none, none],
  ["ice", none, none],
  ["baking powder", none, none],
  ["baby bottles", none, none],
  ["frozen fruit", none, none],
  ["fruit snacks", none, none],
  ["garlic butter", none, none],
  ["butter chicken", none, none],
  ["almonds", none, none],
  ["tomatoes", none, none],
  ["coconut milk", none, none],

  // not sold here
  ["pork chops", none, none],
  ["rice", none, none],
  ["eggs", none, none],
  ["shrimp", none, none],
  ["flour", none, none],
  ["coke", none, none],
  ["napkins", none, none],
  ["trash bags", none, none],
  ["dog food", none, none],
  ["asdfgh", none, none],

  // slips of the finger, and a word half typed
  ["macademia", [...MACS, "hawaiian-host-matcha-chocolate-macadamias", "mauna-loa-milk-chocolate-mountains"], none, STOCK, false, "respelled"],
  ["spagetti", ["fiesta-spaghetti", "fiesta-sweet-spaghetti-sauce-with-parmesan-cheese"], none, STOCK, false, "respelled"],
  ["lasanga", ["stouffers-lasagna-with-meat-sauce-party-size"], none, STOCK, false, "respelled"],
  ["ketch", KETCHUP, none, STOCK, false],
  ["ketsup", KETCHUP, none, STOCK, true],
  ["do you have corned beef?", CORNED, none, STOCK, false],

  // tried cold on December 26, 2026, before they were in this file
  ["unsalted butter 16 oz", [BUTTER[0]], none, SIZED, true],
  ["low fat milk", ["anchor-uht-milk", "anchor-milk-small-carton"], none, STOCK, true],
  ["vanilla shake", ["anchor-protein-shakes", "ensure-original-shake", "glucerna-shake"], none, STOCK, true],
  ["energy drinks", none, none],
  ["diet coke", none, none],
  ["lipton tea", none, TEA, CLOSE, true],
  ["peach tea", ["t-grand-fruit-and-green-teas"], none, STOCK, true],
  ["sea salt macadamia", MACS, none, STOCK, true],
  ["almond joy", ["hersheys-more-bars"], none, STOCK, true],
  ["kimchi", none, none],
  ["frozen lasagna", ["stouffers-lasagna-with-meat-sauce-party-size"], none, STOCK, true],
  ["beef short ribs", ["us-beef"], none, CUT, true],
  ["pork belly", none, none],
  ["tilapia fillet", none, ["fish"], CLOSE, true],
  ["soy sauce", none, none],
  ["paper towels", none, none],
  ["lemon dish soap", none, DISH, CLOSE, true],
  ["whole chicken", ["poultry"], none, CUT, true],
  ["cheddar 5 lb", none, CHEDDAR, CLOSE, true],
  ["gluten free pasta", none, ["fiesta-spaghetti", "fiesta-elbow-macaroni"], CLOSE, true],
  ["spring water", none, WATER, CLOSE, true],
  ["hersheys kisses", ["hersheys-kisses-and-hugs"], none, STOCK, false],
  ["cookies and cream ice cream", ["magnolia-gold-label-ube-ice-cream", "drumstick-cookies-n-cream"], none, STOCK, true],
  ["toothbrush", none, none],
  ["conditioner", none, none],
  ["dishwasher detergent", none, none],
  ["mop", none, none],
  ["sunkist apple", JUICE, none, STOCK, true],
  ["sweet spaghetti sauce 1kg", ["fiesta-sweet-spaghetti-sauce-with-parmesan-cheese"], none, SIZED, true],
  ["nestle", ["nestle-ice-cream", "nestle-funfetti-light-ice-cream-cups", "nestle-toll-house-chocolate-chip-cookie-sandwich", "nestle-strawberry-shortcake-bar"], none, STOCK, false],
  ["bibingka", ["white-king-bibingka-mix"], none, STOCK, false],
  ["condensed milk", none, MILK, CLOSE, true],
  ["laundry soap", DETERGENT, none, STOCK, true],
  ["strawberries", none, ["anchor-flavored-milk", "ensure-original-shake", "glucerna-shake", "t-grand-milk-tea-bottle", "t-grand-milk-tea-carton", "nestle-strawberry-shortcake-bar"], CLOSE, true],
  ["250ml milk", ["anchor-milk-small-carton"], none, SIZED, true],
  ["popcorn", none, none],
  ["cooking cream", ["anchor-whipping-cream"], none, STOCK, true],
  ["crystals", ["purex-crystals"], none, STOCK, false],
  ["mauna loa", [...MACS, "mauna-loa-milk-chocolate-mountains"], none, STOCK, false],
  ["ice cream cones", DRUMSTICK, none, STOCK, true],
  ["100% orange juice", JUICE, none, STOCK, true],
  ["taro milk tea 400ml", ["t-grand-taro-milk-tea"], none, SIZED, true],
  ["corned beef 12 oz can", none, CORNED, CLOSE, true],
  ["cool ranch doritos", none, ["doritos-nacho-cheese"], CLOSE, true],
  ["coffeemate french vanilla", ["coffee-mate-cold-foam", "coffee-mate-iced-coffee"], none, STOCK, true],
  ["pizza 12 inch", none, ["digiorno-rising-crust-pizza-pepperoni"], CLOSE, true],
  ["dawn dish soap", none, DISH, CLOSE, true],
  ["hot pockets ham cheddar", ["hot-pockets-hot-pockets"], none, STOCK, true],
  ["anchor uht skim 1L", none, ["anchor-uht-milk"], CLOSE, true],

  // a second cold run, the same day
  ["laminated butter", [BUTTER[2]], none, STOCK, true],
  ["2% milk", none, MILK, CLOSE, true],
  ["aged cheddar 170g", ["kapiti-pakari-cheddar"], none, SIZED, true],
  ["apple juice box", ["sunkist-juice-small-carton"], none, STOCK, true],
  ["quick oats", none, ["quaker-old-fashioned-oats"], CLOSE, true],
  ["similac 12.4 oz", none, ["similac-advance-infant-formula"], CLOSE, true],
  ["honey bbq sauce", none, ["heinz-bbq-sauce-original-sweet-thick"], CLOSE, true],
  ["linguine", none, none],
  ["pizza rolls", none, none],
  ["alkaline water", none, WATER, CLOSE, true],
  ["unsalted macadamias", ["mauna-loa-dry-roasted-macadamias-jar"], none, STOCK, true],
  ["cashew nuts", none, none],
  ["m&m", none, none],
  ["butterfinger", ["ferrero-us-candy"], none, STOCK, true],
  ["cherry popsicles", ["outshine-fruit-bars"], none, STOCK, true],
  ["lavender fabuloso 1 gallon", none, ["fabuloso-multi-purpose-cleaner"], CLOSE, true],
  ["dial antibacterial soap", ["dial-complete-antibacterial-liquid-hand-wash"], none, STOCK, true],
  ["colgate total", ["colgate-toothpaste"], none, STOCK, true],
  ["electric toothbrush", none, none],
  ["pork ribs", none, none],
];
