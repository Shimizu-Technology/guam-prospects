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

/** Every village on Guam, in English and in CHamoru. The one list of them: search, delivery and spelling all read it. */
const VILLAGES =
  "agana heights|agana|hagatna|agat|hagat|assan?[- ]maina|assan|asan|maina|barrigada heights|barrigada|barigada|ordot[- ]chalan pago|chalan pago[- ]ordot|chalan pago|ordot|dededo|dedidu|harmon|inarajan|inalahan|mangilao|merizo|malesso'?|" +
  "mongmong[- ]toto[- ]maite|mongmong|toto|maite|piti|santa rita[- ]sumai|santa rita|sumai|sinajana|sinahanya|talofofo|talo'fo'fo|tamuning|tamuneng|tumon|tomhom|umatac|humatak|yigo|yona|yo'na|guam";
/** The islands past Guam, and the villages on them. */
const ISLANDS = "saipan|garapan|susupe|chalan kanoa|san roque|tinian|rota|cnmi|(?:northern )?marianas|palau|koror|chuuk|pohnpei|kosrae|yap|majuro|kwajalein|marshall islands|marshalls?|micronesia|fsm";
/** Every one of them, as words. */
export const PLACES_NAMED = `${VILLAGES}|${ISLANDS}`;
/** Ready to look for in text that's lowercase and without accents, so Hagåtña and Humåtak are read too. */
export const ON_GUAM = new RegExp(`\\b(?:${VILLAGES})(?![a-z])`);
export const ELSEWHERE_NAMED = new RegExp(`\\b(?:${ISLANDS}|(?:to|in) (?:hawaii|japan|korea|china|the (?:philippines|states|mainland)|manila))\\b`);
/** A place and whatever leads up to it: "in Yigo", "delivered to Tumon". */
export const PLACED_IN = new RegExp(
  `(?:\\b(?:over |up |down )?(?:to|in|at|from|near|around|for) )?(?:\\b(?:the )?village of )?\\b(?:${VILLAGES}|${ISLANDS})(?![a-z])(?:'s\\b)?(?:,? (?:village|guam)\\b)?|\\b(?:to|in) (?:hawaii|japan|korea|china|the (?:philippines|states|mainland)|manila)\\b`,
  "g"
);
const PLACE_WORDS = `${VILLAGES}|${ISLANDS}|hawaii|manila`.replace(/\(\?:|\[- \]|[)?|']/g, " ").replace(/\s+/g, " ").trim();

/** A list of words with nothing inherited, so "constructor" isn't in it. */
const table = (words: Record<string, string>): Record<string, string | undefined> => Object.assign(Object.create(null), words);
/** The commonest words in English. "Meet" isn't a slip for meat, and "slow" isn't snow crab. */
export const EVERYDAY = new Set(
  ("a able about above accept according account across act action active activity actual actually add address admit adult affect after afternoon again against age agency agent ago agree ahead air all allow " +
  "almost alone along already also although always amazing among amount ancient and anger angry animal another answer any anybody anymore anyone anything anyway anywhere apart apparently appear apply approach " +
  "area argue arm army around arrange arrive art article as ask asleep at attack attempt attend attention august autumn available average avoid aware away baby back bad balance ball bank bar base basic " +
  "basically be beach bear beat beautiful became because become bed bedroom been before began begin behind being believe belong below beside besides best better between beyond big bigger bill birth birthday " +
  "bit bite black blame blood blow blue board boat body bone book born borrow boss both bother bottom bought boy brain brave break breath breathe bridge brief bright bring broke broken brother brought brown " +
  "build building burn bus business busy but buy by call calm came camera camp can cancel cannot capital captain car card care careful carried carry case cash catch caught cause center central certain " +
  "certainly chain chance change character charge cheap cheaper check child children choice choose chose church circle citizen city claim class clean clear clearly climb clock close closer clothes cloud club " +
  "coach coast coat cold collect college color colour come comes comfort common community company compare complain complete completely computer concern condition confirm confused consider contact contain " +
  "continue control cool copy corner correct cost could council count country couple courage course court cousin cover crazy create credit crime cross crowd cry culture current currently customer cut daily " +
  "damage damaged dance danger dangerous dark data date daughter day dead deal dear death debate decade december decide decision deep degree delay deliver delivered demand depend describe desk despite detail " +
  "develop did die difference different difficult direct direction director dirty disappear discover discuss disease distance do doctor does dog dollar done door double doubt down draw dream dress drive " +
  "driver drop drove due during dust duty each ear early earn earth easily east easy edge education effect effort eight either electric else email emergency employee empty encourage end enemy energy engine " +
  "enjoy enough enter entire equal equipment escape especially even evening event eventually ever every everybody everyone everything everywhere evidence exact exactly example excellent except excited " +
  "exciting exist expect expensive experience expert explain extra eye face fact fail fair fall false familiar family famous far farm fast faster father fault favor favorite fear february feed feel feeling " +
  "feet fell felt few field fight figure fill film final finally find fine finger finish fire firm first fit five fix flat flew flight floor fly focus follow foot for force foreign forever forget forgot form " +
  "former forward found four free friday friend friendly from front full fun funny further future gain game garden gas gave general generally gentle get gift girl give given glad go goal god goes gone good " +
  "got government grade great green greet grew ground group grow growth guard guess guest guide guy had hair half hall hand handle hang happen happy hard hardly has hate have he head health healthy hear heard " +
  "heart heat heavy height held hello help her here herself hey hi hide high higher hill him himself his history hit hold hole holiday home honest hope hopefully horse hospital hot hotel hour house how " +
  "however huge human hundred hungry hurry hurt husband i idea if ignore ill imagine immediately important impossible improve in include including increase indeed indicate industry information inside instead " +
  "interest interested interesting into introduce invite involve is island issue it item its itself january job join joke journey july jump june just keep kept key kick kid kids kill kind king kitchen knee " +
  "knew knock know known lady land language large larger last late later laugh law lawyer lay lazy lead leader learn least leave led left leg legal length less lesson let letter level library lie life lift " +
  "light like likely line list listen little live living local lock long longer look lose loss lost lot loud love lovely low lower luck lucky machine made magic main maintain major make male man manage " +
  "manager many march mark market marry master match matter may maybe me mean meaning means meant measure media medical meet meeting member memory men mention message met method middle might mile million mind " +
  "mine minor minute miss missing mistake model modern moment monday money month moon more morning most mother mountain mouth move movie much music must my myself name narrow nation national natural nature " +
  "near nearby nearly necessary neck need neighbor neither nervous never new news next nice night nine nobody noise none nor normal normally north nose not note nothing notice november now number object " +
  "obvious obviously occur october odd of off offer office officer often oh okay old older on once one online only open opinion opportunity option or order ordinary organize original other others otherwise " +
  "ought our out outside over own owner page paid pain paint pair paper parent park part particular partner party pass past patient pattern pay peace people per perfect perhaps period person personal phone " +
  "photo phrase pick picture piece place plan plane plant play player please pleased plenty point police policy polite poor popular position positive possible possibly post power practice prefer prepare " +
  "present president press pressure pretty prevent previous price print private probably problem process produce product program project promise proper protect proud prove provide public pull purpose push put " +
  "quality quantity question quick quickly quiet quit quite race radio rain raise ran range rate rather reach read ready real realize really reason receive recent recently recommend record red reduce refuse " +
  "regular relationship relax remain remember remove rent repair repeat replace replacement reply report represent request require research rest restaurant result return rich ride right ring rise risk river " +
  "road rock role room rough round row rule run rush sad safe safety said sail salary sale same sat saturday save saw say scale scared schedule school science sea search season seat second secret section " +
  "security see seek seem seen sell send sense sent separate september series serious serve service serving set settle seven several shake shall shape share sharp she shine shirt shoot shop short shorter " +
  "should shoulder shout show shut sick side sight sign silent similar simple simply since sing single sir sister sit site situation six size skill sky sleep slept slow slowly small smaller smart smell smile " +
  "smooth so social society soft sold soldier some somebody somehow someone something sometimes somewhere son song soon sorry sort sound south space speak special speech speed spell spend spent spoke sport " +
  "spring stage stand standard star start state station stay steal step stick still stolen stone stood stop store storm story straight strange stranger street stress strike strong stronger student study stuff " +
  "stupid style subject succeed success such sudden suddenly suffer suggest suit summer sun sunday support suppose sure surface surprise surprised system table take taken talk tall taller task taste taught " +
  "tax teach teacher team tear tell ten term terrible test than thank thanks that the their them themselves then there therefore these they thick thin thing things think third thirsty this those though " +
  "thought thousand three threw through throw thursday tie tight till time tired title to today together told tomorrow tonight too took tooth top total touch tough toward town track trade traditional traffic " +
  "train transport travel treat tree trip trouble truck true trust truth try tuesday turn twelve twenty twice two type typical under understand unfortunately unit university unless until up upon upset urgent " +
  "us use used useful usual usually value various vehicle very view village visit voice wait wake walk wall want war warm warn was wash waste watch water wave way we weak wear weather wedding wednesday week " +
  "weekend weekly weigh weight welcome well went were west wet what whatever wheel when where whether which while white who whole whom whose why wide wife wild will win wind window winter wish with within " +
  "without woman women wonder wonderful wood word wore work worker world worried worry worse worst worth would write writer written wrong wrote yard year years yellow yes yesterday yet you young younger your " +
  "yours yourself zero ").trim().split(" ").concat(PLACE_WORDS.split(" ").filter((w) => w.length > 2))
);
export const isEveryday = (w: string) => EVERYDAY.has(w) || EVERYDAY.has(w.replace(/s$/, ""));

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
    "floret spear crinkle regular bulk retail individual individually powdered liquid ground center trimmed cleaned gutted scaled quality generic natural pure"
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
export const SHORT = table({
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
  qtr: "quarter",
  qtrs: "quarter",
});

/** Slips so common they're worth knowing by heart, where the letters alone would be too far off. */
export const SLIPS = table({
  oxtale: "oxtail",
  prwans: "prawns",
  prwan: "prawn",
  tounge: "tongue",
  donni: "donne",
  doni: "donne",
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
});
