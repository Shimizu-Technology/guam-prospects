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
  "halo napa crisco hargow barbecue almond barley bouillon bran bulgur cardamom cashew chia chickpea chutney clove cloves couscous cumin farro flax ghee granola grits guacamole hazelnut hominy honey hummus kasha kimchi lentil macadamia malt maple millet " +
  "molasses muesli nutella oatmeal oats orzo pecan pesto pistachio polenta quinoa relish risotto saffron semolina sherbet sorbet stevia sumac tahini tapenade truffle turmeric vermouth waffle walnut cocoa brownie " +
  // Not food, but not slips either
  "apron ladle spatula parchment clorox degreaser ammonia mask masks placemat vacuum battery batteries diaper diapers receipt laundry simple tobacco candle candles kettle blender lighter matches magazine mirror pencil marker staple staples scissors ribbon balloon bucket mop broom dustpan plunger shaver razor lotion perfume deodorant toothbrush vitamin aspirin bandage";

const REAL = new Set(FOODS.split(" "));
const FOOD_LIST = [...REAL];

/** A real word, its plural, or the start of one still being typed ("calaman"). */
export function isRealWord(w: string): boolean {
  return (
    REAL.has(w) ||
    REAL.has(w.replace(/s$/, "")) ||
    REAL.has(w.replace(/es$/, "")) ||
    (w.length > 3 && FOOD_LIST.some((food) => food.startsWith(w)))
  );
}

/** Words that say what a thing is like, not what it is. A near match never goes by one of these alone. */
export const DESCRIBING = new Set(
  (
    "baby soft hard fresh frozen canned dried dry raw cooked whole large small medium big little mini jumbo extra thin thick long short hot cold sweet sour spicy mild salted unsalted black white red green yellow blue brown " +
    "golden dark light heavy clear plain regular original premium organic lean fat free low reduced sodium gluten bulk retail pack box bag can jar bottle tin case pail piece pieces cut cuts sliced slice shredded grated diced " +
    "chopped crushed ground minced cubed half full double single all purpose duty grade style flavor flavored natural local imported american asian japanese korean chinese filipino thai italian mexican hawaiian portuguese " +
    "smoked roasted fried steamed grilled baked breaded stuffed crispy crinkle tender meat shell skin bone head tail body leg wing side top bottom back loin rack chop chops steak steaks fillet fillets filet rib ribs roast patty patties " +
    "pet stir vacuum sauce sauces wine spice spices seasoning deli lunch box boxes leaf leaves bamboo tip tips tri stew stewing quarter quarters strip strips ring rings stick sticks ball balls flake flakes powder mix kitchen food water paper plastic foam disposable wrapped size inch count ounce pound gallon quart liter day new old young tall round " +
    "square flat wide deep good best cheap for with no and lb oz gal ct kg gm ml in"
  ).split(" ")
);
