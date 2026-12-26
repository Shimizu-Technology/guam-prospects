/**
 * Food words a Guam kitchen types that may not be on the list. They're real words, so they're never
 * "corrected" into something else: if nothing matches, the page says so and offers to ask.
 */
const FOODS =
  // Filipino and Chamorro
  "achote achiote achuete adobo afritada alamang ampalaya atay atchara bagnet bagoong balut banana bangus batuan bibingka bihon bicol binagoongan bistek bopis buko bulalo calamansi calamondin camote " +
  "champorado chicharon chicharron daing dalag dilis dinuguan donne eskabeche escabeche estufao fina finadene ginataan ginisang gulaman guso inihaw inun itlog kadon kalabasa kalamansi kaldereta kamatis " +
  "kamote kangkong kare karekare kasim kelaguen kesong kinilaw labanos laing latik latiya latundan lechon lengua liempo limon longanisa luya macapuno malunggay manok mechado menudo mongo munggo " +
  "paksiw palabok pancit pandesal pandan patis patola pechay pinakbet pinangat pinipig puto puso saba saging sampalok sayote sibuyas sigarilyas sili singkamas sinigang sisig sitaw suka suman sumang " +
  "taho talong tapa tawilis titiyas tilapia tinapa tinaktak tinala tocino tokwa toyo tuyo ube ubod ulam upo vigan " +
  // Japanese
  "agedashi aji aonori bonito bora bento daigo daikon dashi donburi ebi edamame furikake gari gobo gyudon gyoza hamachi hijiki hondashi ikura inari kabocha kaki kani karaage kare katsu katsuobushi kinako kinoko " +
  "komatsuna kombu konbu konnyaku maguro matcha masago mentaiko menma mirin miso mitsuba mizuna mochi nameko nappa natto negi nikujaga nori oden okonomiyaki okara onigiri panko ponzu ramen renkon rakkyo saba " +
  "sake sanma sashimi shabu shichimi shimeji shirataki shiso shoga shoyu soba somen sukiyaki sushi takoyaki tako takuan takuwan tarako tamago tempura teriyaki tobiko togarashi tonkatsu tonkotsu udon ume umeboshi " +
  "unagi uni wagyu wakame wasabi yakitori yakisoba yuzu " +
  // Korean
  "banchan bibimbap bulgogi buldak danmuji ddukbokki doenjang dubu galbi gim gimbap gochugaru gochujang jajangmyeon japchae jeotgal jjajang jjigae kalbi kimbap kimchee kimchi kkakdugi mandu miyeok myeolchi naengmyeon " +
  "samgyetang samgyupsal sikhye soju ssamjang sundae sundubu tteok tteokbokki topokki yukgaejang " +
  // Chinese and Southeast Asian
  "bokchoy choy choi chowmein congee dimsum doubanjiang fishball galangal gailan hoisin jook kecap laksa larb lapcheong lemongrass lychee mapo maggi nampla nuocmam pandan pho rambutan rendang sambal satay shaoxing " +
  "shumai siomai siopao siracha sriracha tikka tempeh wonton yam yuca yuba youtiao zongzi zhajiang " +
  // Vegetables, fruit, herbs
  "alfalfa apricot artichoke arugula asparagus avocado basil bean beet beets bitter blackberry blueberry broccolini brussels cabbage cantaloupe carrot cassava cauliflower celery chard cherry chestnut chicory chive " +
  "chives cilantro coconut coriander corn cress cucumber currant dill dragonfruit durian eggplant endive escarole fennel fig garlic ginger gourd grape grapefruit guava honeydew horseradish jackfruit jicama kale kiwi " +
  "kohlrabi leek lemon lettuce lime mango melon mint mushroom mustard nectarine okra olive onion orange oregano papaya parsley parsnip passionfruit peach pear peas pepper persimmon pineapple plantain plum pomegranate " +
  "pomelo potato prune pumpkin quince radish raspberry rhubarb romaine rosemary rutabaga sage scallion shallot sorrel soursop spinach squash starfruit strawberry tangerine tarragon thyme tomatillo tomato turnip " +
  "watercress watermelon yam zucchini " +
  // Meat, fish, dairy, pantry
  "anchovy bacon barracuda bass bison bluefish boar bologna bratwurst brisket catfish caviar chorizo cod conch cod crab duck eel elk flounder goat goose grouper haddock halibut ham hamachi herring hotdog kielbasa lamb " +
  "langoustine liver lobster mackerel marlin mortadella mussel mutton ostrich oyster pancetta pastrami perch pheasant pike pollock pork prosciutto quail rabbit salami salmon sardine sausage scallop shank shark shrimp " +
  "snapper sole spam squab squid steak swordfish tilapia tripe trout tuna turbot turkey veal venison wahoo walleye whitefish " +
  "brie buttermilk camembert cheddar cheese colby cream feta gorgonzola gouda gruyere halloumi havarti mascarpone milk paneer pecorino queso ricotta yogurt " +
  "poke halo napa crisco hargow barbecue almond barley bouillon bran bulgur cardamom cashew chia chickpea chutney clove cloves couscous cumin farro flax ghee granola grits guacamole hazelnut hominy honey hummus kasha kimchi lentil macadamia malt maple millet " +
  "molasses muesli nutella oatmeal oats orzo pecan pesto pistachio polenta quinoa relish risotto saffron semolina sherbet sorbet stevia sumac tahini tapenade truffle turmeric vermouth waffle walnut cocoa brownie " +
  // Not food, but not slips either
  "apron ladle spatula parchment clorox degreaser lysol ammonia mask masks placemat vacuum battery batteries diaper diapers receipt laundry simple tobacco candle candles kettle blender lighter matches magazine mirror pencil marker staple staples scissors ribbon balloon bucket mop broom dustpan plunger shaver razor lotion perfume deodorant toothbrush vitamin aspirin bandage " +
  "soda tuba poke wine net nets foie gras luncheon commercial oven donne sali diet coke cola pepsi sprite beer whiskey vodka coconut dragon fresh steak rice bread meat pasta " +
  "sandwich pizza burger taco burrito cereal pancake donut croissant lunch dinner grape latex vinyl nitrile foil shelf shelves uniform shoe shoes hat bottle " +
  "cooker rice fryer freezer fridge refrigerator thermometer scale tongs whisk grater peeler opener cart trolley tank hose pipe bulb cord wok table chair umbrella menu register paint tape glue rope string bucket mop broom " +
  "dustpan hanger pillow blanket sheet shampoo conditioner deodorant razor comb brush lotion sunscreen vitamin aspirin bandage cotton formula cosmetics perfume toy balloon card envelope folder notebook printer ink label";

const REAL = new Set(FOODS.split(" "));
const FOOD_LIST = [...REAL];

/** A real word or its plural, whole. */
export const isWholeWord = (w: string) => REAL.has(w) || REAL.has(w.replace(/s$/, "")) || REAL.has(w.replace(/es$/, ""));

/** A real word, its plural, or the start of one still being typed ("calaman"). */
export function isRealWord(w: string): boolean {
  return isWholeWord(w) || (w.length > 3 && FOOD_LIST.some((food) => food.startsWith(w)));
}

/**
 * How a thing is prepared, or what sort it is. If a line can't meet one of these the thing itself still
 * can be there, so the page keeps the thing and says which of these it couldn't find.
 */
export const HOW = new Set(
  (
    "raw cooked uncooked fresh frozen chilled dried dry smoke slice shred grate dice chop crush cube mince whole full halve split peeled unpeeled deveined pitted " +
    "breaded batter marinated stuffed seasoned salted unsalted sweetened unsweetened fried deep steamed grilled baked roast blanched boiled " +
    "light mini small medium large jumbo baby extra thin thick long short premium choice prime angus wagyu kosher " +
    "spicy mild hot plain disposable wrapped clear lean canned can bottled instant imported local usda extravirgin heavyduty commercial boneless skinless " +
    "floret spear crinkle regular bulk retail individual powdered liquid ground center trimmed cleaned gutted scaled quality generic natural pure"
  ).split(" ")
);
/** Words about the carton, which say nothing about what's in it. */
export const CARTON = new Set("case cs carton pail sack each ea pkg package pack bulk order lbs wholesale brand product style best good cheap great size per price cheaper cheapest affordable grade around approximately roughly check come comes biggest bigger smallest smaller largest larger usual anything something everything stuff option options kind type".split(" "));
/** Left out when they come with something to eat: a "bag of rice" is rice. */
export const HOLDS = new Set("bag box jar bottle tin tub bucket jug drum pouch tray".split(" "));

export const ANIMALS = new Set(
  (
    "beef pork chicken turkey lamb duck goat veal shrimp squid calamari octopus crab lobster salmon tilapia cod snapper mahi mackerel tuna milkfish swai mullet " +
    "pomfret croaker sole fish"
  ).split(" ")
);
export const CUTS = new Set(
  (
    "wing leg thigh breast drumstick rib shoulder belly loin tenderloin shank cheek neck tail foot steak fillet roast chop cutlet cube strip patty liver heart tongue " +
    "kidney brain head collar jowl rump round chuck brisket flank skirt plate flap bone rack portion collar claw leg ring tube tentacle roe skin quarter stick tip butt " +
    "hock ear snout gizzard 1tender ground trim fat loaf shortrib sparerib ribeye striploin sirloin"
  ).split(" ")
);
/** Too wide a word to send anyone off to look at. */
export const VAGUE = new Set(
  (
    "salad fruit meat food mix drink sauce powder stick ball cup bag box paper oven leaf water lite light red green black white blue yellow brown sweet sour hot cream dish " +
    "plate tray ring roll hair bar base spread style commercial liquid jelly gel kit flake special mixed wine dessert steak bean pack lid strip chunk island skin shell bowl container"
  ).split(" ")
);

/** Shorthand a buyer writes on an order sheet. */
export const SHORT: Record<string, string> = {
  chix: "chicken",
  chkn: "chicken",
  chk: "chicken",
  chick: "chicken",
  chic: "chicken",
  bf: "beef",
  prk: "pork",
  frz: "frozen",
  frzn: "frozen",
  brst: "breast",
  shrmp: "shrimp",
  veg: "vegetable",
  cheez: "cheese",
  mozz: "mozzarella",
  parm: "parmesan",
  pwdr: "powder",
  alum: "aluminum",
  mayo: "mayo",
  lge: "large",
  xl: "jumbo",
  sm: "small",
  bnls: "1boneless",
  sknls: "1skinoff",
  togo: "togo",
};

/** Slips so common they're worth knowing by heart, where the letters alone would be too far off. */
export const SLIPS: Record<string, string> = {
  peper: "pepper",
  vinager: "vinegar",
  vineger: "vinegar",
  viniger: "vinegar",
  ketsup: "ketchup",
  tomatoe: "tomato",
  potatoe: "potato",
  calimari: "calamari",
  calamri: "calamari",
  parmesean: "parmesan",
  mozarela: "mozzarella",
  mozerella: "mozzarella",
  mozarella: "mozzarella",
  worchester: "worcestershire",
  worcester: "worcestershire",
  worchestershire: "worcestershire",
  worchestishire: "worcestershire",
  brocoli: "broccoli",
  brocolli: "broccoli",
  sirracha: "sriracha",
  siracha: "sriracha",
  shrip: "shrimp",
  chikin: "chicken",
  chiken: "chicken",
  beaf: "beef",
  porc: "pork",
  sardin: "sardine",
  tumeric: "turmeric",
  letuce: "lettuce",
  napken: "napkin",
  margerine: "margarine",
  spagetti: "spaghetti",
  spagheti: "spaghetti",
  macoroni: "macaroni",
  mayonase: "mayonnaise",
  mayonaise: "mayonnaise",
  cinammon: "cinnamon",
  chopstix: "chopstick",
  jalepeno: "jalapeno",
  jalapino: "jalapeno",
  salman: "salmon",
  salomn: "salmon",
};
