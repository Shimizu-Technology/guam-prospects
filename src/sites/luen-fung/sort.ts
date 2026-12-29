import { PAINTED } from "./facts";

/** One line of Luen Fung's published product list, exactly as they print it. */
export interface CatalogItem {
  id: string;
  itemNumber: string;
  description: string;
  brand: string;
  packSize: string;
  uom: string;
  category: string;
}

export type WordId = "seafood" | "beef" | "poultry" | "pork" | "produce" | "dry" | "household" | "personal" | "nonfood";
/** "rest" is everything none of the painted words clearly covers. */
export type PlaceId = WordId | "rest";

export interface Kind {
  id: string;
  label: string;
  is: RegExp;
  not?: RegExp;
}

export interface Place {
  id: PlaceId;
  /** As it's painted on the truck. */
  name: string;
  kinds: Kind[];
}

export const PLACES: Place[] = [
  {
    id: "seafood",
    name: PAINTED.seafood,
    kinds: [
      { id: "shrimp", label: "Shrimp", is: /^SHRIMP/ },
      { id: "fish", label: "Fish", is: /^(FISH|MILKFISH)/ },
      { id: "crab", label: "Crab", is: /CRAB/ },
      { id: "lobster", label: "Lobster and crayfish", is: /LOBSTER|CRAYFISH/ },
      { id: "shellfish", label: "Clams, mussels, oysters", is: /^(CLAM|MUSSEL|OYSTER|SCALLOP)/ },
      { id: "squid", label: "Squid and octopus", is: /SQUID|OCTOPUS|CUTTLE/ },
    ],
  },
  {
    id: "beef",
    name: PAINTED.beef,
    kinds: [
      { id: "steaks", label: "Steaks and loins", is: /RIBEYE|STRIPLOIN|SIRLOIN|TENDERLOIN|SHORTLOIN|STEAK/, not: /KNUCKLE/ },
      { id: "ground", label: "Ground and trimmings", is: /GROUND BEEF|TRIMMING/ },
      { id: "ribs", label: "Ribs", is: /RIBS|RIB FINGER/ },
      { id: "roasts", label: "Chuck, round, brisket", is: /CHUCK|\bROUND|KNUCKLE|BRISKET|CLOD|ROAST/, not: /RIBS/ },
      { id: "bones", label: "Shank, bones, offal", is: /SHANK|BONES|TENDON|TRIPE|TONGUE|INTESTINE|LIVER|FEET|TAILS/ },
      { id: "franks", label: "Franks and sausage", is: /FRANK|SAUSAG?E/ },
    ],
  },
  {
    id: "poultry",
    name: PAINTED.poultry,
    kinds: [
      { id: "wings", label: "Wings", is: /\bWINGS?\b/ },
      { id: "breast", label: "Breast and tenders", is: /BREAST|TENDER/ },
      { id: "thigh", label: "Thighs and legs", is: /THIGH|LEG|DRUMSTICK/ },
      { id: "whole", label: "Whole chicken", is: /^CHICKEN (WHOLE|CUT UP|STEWING)/, not: /LEG/ },
      { id: "turkey", label: "Turkey", is: /TURKEY/ },
      { id: "duck", label: "Duck and game hen", is: /^(DUCK|CORNISH)/ },
      { id: "backs", label: "Paws, gizzards, backs", is: /PAWS|GIZZARD|BACK BONES|TURKEY (NECK|TAIL)/ },
      { id: "franks", label: "Franks and sausage", is: /FRANKS|SAUSAGE/ },
    ],
  },
  {
    id: "pork",
    name: PAINTED.pork,
    kinds: [
      { id: "ribs", label: "Ribs", is: /RIBS/ },
      { id: "belly", label: "Belly and bacon", is: /BELL(Y|IES)|BACON/ },
      { id: "cuts", label: "Loin, butt, ground", is: /LOIN|BUTT|CHOP\b|GROUND/, not: /RIBS/ },
      { id: "ham", label: "Ham and sausage", is: /^HAM|SAUSAGE/ },
      { id: "pig", label: "Suckling pig", is: /SUCKLING/ },
      { id: "offal", label: "Hocks, feet, offal", is: /HOCK|FEET|NECK|LIVER|TONGUE|EARS|SNOUT|HEARTS|STOMACH|BUNG|CASING/ },
    ],
  },
  {
    id: "produce",
    name: PAINTED.produce,
    kinds: [
      { id: "vegetables", label: "Vegetables", is: /^FROZEN VEG/ },
      { id: "fruit", label: "Fruit", is: /BERR|MANGO|AVOCADO|GUACAMOLE|BANANA/ },
      { id: "roots", label: "Coconut, cassava, yam, taro", is: /COCONUT|CASSAVA|YAM|TARO/ },
    ],
  },
  {
    id: "dry",
    name: PAINTED.dry,
    kinds: [
      { id: "rice", label: "Rice and grains", is: /^RICE (JASMINE|GLUTINOUS|CALROSE)|QUINOA/ },
      { id: "noodles", label: "Noodles and pasta", is: /NOODLE|RAMEN|UDON|SOBA|SOMEN|SOOMEN|YAKISOBA|BEANTHREAD|VERMICELLI|^RICE STICK|RICE PAPER|RICE CAKE/, not: /SAUCE(?!,| F| \(ZAJ)|CRACKER/ },
      { id: "sauces", label: "Sauces, dressings, vinegar", is: /^(SAUCE|SOY SAUCE|KETCHUP|DRESSING|SALSA|BLACK SOY|DIJON|HONEY MUSTARD|MITSUKAN)|SAUCE|VINEGAR/, not: /^(TOMATO|SEASONING|CRANBERRY|TOPOKKI|CANNED)|NOODLE(?! (SAUCE|15334))/ },
      { id: "pastes", label: "Curry, chili, miso, bean paste", is: /CURRY|\bPASTE\b|MISO|TAMARIND|SAMBAL|WASABI (GREEN|IN)|PRESERVED (300|SALTED)/, not: /WITH JASMINE|READY TO EAT|MEAL KIT|TOMATO|NOODLE|RAMEN|NINNIKU|FURIKAKE|CRACKER|^SAUCE|^SOUP|SEASONING|SPICE CURRY|SNACK|MACKEREL|SABA|SARDINE|^BEEF|^CHICKEN/ },
      { id: "spices", label: "Spices, seasoning, soup base", is: /^(SPICE|SEASONING|SEA SALT|EXTRACT|FOOD COLOR|FURIKAKE|GARLIC|DRIED SLICED GARLIC|FRIED (GARLIC|ONION)|FIVE SPICE|STAR SPICE|CINNAM|LIQUORICE|ORANGE PEEL|RED CHILI|SZECHUAN|FRUCTUS|LOTUS LEAF|KAPURKACALI|\(FACHIEW|BACON BITS)|^(BEEF|CHICKEN|LOBSTER) BASE|CHICKEN POWDER|DASHI NO|DEMI GLAZE/ },
      { id: "milk", label: "Coconut milk, canned milk, creamer", is: /^MILK |^CREAMER|^COCONUT (CREAM|POWDER|MEAT|GEL)|^CREAM OF COCONUT/ },
      { id: "tomato", label: "Tomato, beans, tofu", is: /^TOMATO|BEANS\b|BEANEE|^TOFU|LIMA BEAN|GREEN BEAN CUT/, not: /ROASTED BEANS|SNACK|BLACK BEANS PRESERVED|USU PEA/ },
      { id: "fruitveg", label: "Canned fruit and vegetables", is: /^(FRUIT(?!US)|FIESTA|PINEAPPLE (C|S[LT]|T)|PEACH|PEAR|MANDARIN|LYCHEE|LONGAN|MANGO|CORN (W|C|Y)|MUSHROOM|BAMBOO SHOOT|WATER CHESTNUT|ASPARAGUS ALL|OLIVES|BEETS|PEAS|SAUERKRAUT|ARTICHOKE|JALAPENO|APPLE SLICED|CAPERS|CHERRY|HEARTS OF PALM|PEPPERONCINI|PIMENTOS|SPINACH|PUMPKIN|CRANBERRY|CHILI PEPPER|QUAIL)/ },
      { id: "fish", label: "Canned fish and meat", is: /TUNA|SARDINE|MACKEREL|SALMON|SANMA|VIENNA|CORNED BEEF|ANCHOVIE|ABALONE|^CLAM|ESCARGOT|BAI TOP SHELL|DRIED SMALL FISH/, not: /MEAL KIT/ },
      { id: "meals", label: "Canned meals, kits, soup", is: /RAVIOLI|^BEEFARONI|^LASAGNA|^MACARONI|^SPAGHETTI (&|W|ABC|RING|PASTA)|^CHILI (MAC|CON|W)|SOUP\b|^VARIETY PACK|^BAKED BEAN|^PORK & BEANS|MEAL KIT|WITH JASMINE RICE|READY TO EAT|STUFFING|TOPOKKI|SILK WORM/, not: /NOODLE|UDON/ },
      { id: "pickles", label: "Pickles, kimchi, seaweed", is: /PICKLE|KIMCH(I|EE)|KIM CHEE|TAKUWAN|ZUKE|RAKKYO|GINGER RED|SUSHI GINGER|RED GINGER|SEAWEED|\bNORI\b|KELP|NINNIKU|\bUME\b|KYUURI|PARIKKO|PRESERVED VEG/, not: /CHIP|CRACKER|FURIKAKE|NOODLE|BEETS/ },
      { id: "spreads", label: "Peanut butter, honey, jam", is: /^(PEANUT BUTTER|SIMPLY GROUND|HONEY (?!MUSTARD)|ASSORTED JAM|SYRUP)/ },
      { id: "oil", label: "Cooking oil", is: /^(OIL|OLIVE OIL|SESAME OIL|SHORTENING|LIQUID FRYING)/ },
      { id: "baking", label: "Flour, sugar, baking", is: /^(FLOUR|BAKERS FLOUR|SUGAR|BAKING|STARCH|YEAST|PANKO|MIX\b|PIE FILLING|FILLING|RICE FLOUR|GLUTINOUS RICE FLOUR|HOT CAKE|BATTER|AMMONIA|GELATIN|AG[AE]R? AG|AGAR|CUSTARD|TAPIOCA PEARL|MARSHMELLOW|REDI SPONGE|KATAKURI|BREAD CRUMBS|POTASSIUM)|PIE FILLING|FILLING MIX|GRAHAM CRACKER CRUMBS|DESICCATED|COCONUT FLAKES|COCONUT SWEETEND|PARMESAN|POTATO GRANULES/ },
      { id: "dried", label: "Nuts, seeds, dried goods", is: /^NUTS|^ALMONDS|^RAISIN|^DRIED (CRAN|SHRIMP)|SESAME SEED|SUNFLOWER|FUNGUS|BAMBOO LEAVES|(MAW|THREAD) DRIED|JELLY FISH/ },
      { id: "drinks", label: "Coffee, tea, drinks", is: /^(DRINK|JUICE|COFFEE|TEA|THAI (TEA|MILK)|MAXIM|COCOA|HOT COCOA|CALPI|COCONUT WATER|WATERMELON WATER|OAT MILK|ALMOND MILK|GREEN TEA|ROASTED BARLEY)|YOGULT DRINK|SALA DRINK/, not: /FILTER/ },
      { id: "snacks", label: "Snacks and sweets", is: /CRACKER|COOKIE|BISCUIT|\bCHIPS?\b|POCKY|PRETZ|CANDY|GUMMY|KITKAT|CHOCOLATE|CHOCO\b|PUDDING|SENB[EA]I|SENEBI|POPCORN|CARAMEL|GELS JUICY|ARARE|GONOMI|BAUM|ROANNE|MADELEINE|ALFORT|SAPPARO|SNACK|ASPARAGUS (MINI|SESAME)|MINI ASPARAGUS|BUBBLE GUM|EBI |PEANA|USU PEA|PEAS ROASTED|MAZE MAZE|ROASTED BEANS|KOZAKANA|DONTACOS/, not: /COCOA(?!\))|FLOUR|CRUMB/ },
      { id: "icecream", label: "Ice cream", is: /^(ICE BAR|CUP VANILLA)/ },
    ],
  },
  {
    id: "household",
    name: PAINTED.household,
    kinds: [
      { id: "bags", label: "Trash bags", is: /TRASH BAG/ },
      { id: "paper", label: "Paper towels and tissue", is: /TOWEL|TISSUE/ },
      { id: "cleaning", label: "Cleaning", is: /CLEANER|BLEACH LIQUID|POLISH|SCRUBBER|GRILL BRICK|RUBBER GLOVE|DISH WASHING/ },
      { id: "fire", label: "Charcoal, candles, fuel", is: /CHARCOAL|CANDLE|OIL LAMP|BUTANE|CHAFING/ },
    ],
  },
  { id: "personal", name: PAINTED.personal, kinds: [] },
  {
    id: "nonfood",
    name: PAINTED.nonfood,
    kinds: [
      { id: "cups", label: "Cups and lids", is: /\bCUP\b|^LID (SOUFFLE|PLASTIC)|^PLASTIC LID/ },
      { id: "trays", label: "Trays, plates, containers", is: /FOAM TRAY|PLATE|PLATTER|CONTAINER|BOWL|PIZZA BOX|TRAY PAPER/ },
      { id: "pans", label: "Pans and foil", is: /\bPAN\b|FOIL (AL|1|SH)/, not: /SPUNKMEYER - PAN/ },
      { id: "wrap", label: "Wrap and bags", is: /WRAP FILM|CLING|WAX PAPER|SLEEVES|ZIPPER|SANDWICH BAG|T-SHIRT|TSHIRT|PALLET WRAP/ },
      { id: "table", label: "Napkins, cutlery, straws", is: /NAPKIN|FORK|SPOON|KNIFE|CUTLERY|CHOPSTICK|SKEWER|TOOTHPICK|STRAW|STIRRER/ },
      { id: "gloves", label: "Gloves", is: /GLOVE/ },
    ],
  },
  {
    id: "rest",
    name: "Everything else",
    kinds: [
      { id: "dumplings", label: "Dumplings and buns", is: /DUMPLING|GYOZA|POTSTICKER|SHUMAI|SHAOMAI|\bBAO\b|STEAMED BUN|SPRING ROLL|WRAPPER|BUTTERFLY-SHAPE BUN/ },
      { id: "dairy", label: "Cheese, butter, eggs", is: /^(CHEESE|BUTTER|MARGARINE|EGG |COOL WHIP|WHIP N TOP)/, not: /BATTERED|NOODLE/ },
      { id: "bread", label: "Bread and pastry", is: /BREAD(?!ED)|BAGEL|MUFFIN|DANISH|COOKIE|CAKE|CHURRO|TORTILLA|CINNAMON ROLL|PASTRY|PIE SHELL/, not: /^DUCK/ },
      { id: "potato", label: "Fries, onion rings, sides", is: /FRIES|POTATO|HASH BROWN|ONION RING|STUFFED|MOZZARELLA STICK/, not: /FUNNEL/ },
      { id: "bowls", label: "Bowls, ramen, noodles", is: /BOWL|RAMEN|NOODLE|RICE STICK|TOPPING|^DON / },
      { id: "sausage", label: "Sausages and hot dogs", is: /SAUSA|HOTDOG|FRANK|CORN DOG|SALAMI|PEPPERONI|CHORIZO/ },
      { id: "lamb", label: "Lamb", is: /^LAMB/ },
    ],
  },
];

export const placeById = (id: string | null) => PLACES.find((p) => p.id === id);

const SEAFOOD = /^(SHRIMP|FISH|MILKFISH|(ROCK |SNOW |KING |DUNGENESS )?CRAB|CLAM|SQUID|OCTOPUS|LOBSTER|OYSTER|MUSSEL|SCALLOP|CRAYFISH|CUTTLE|SEAFOOD MIX)/;
const PREPARED = /DUMPLING|GYOZA|SHUMAI|TOPPING/;
const PRODUCE = /^(FROZEN VEG|RED RASPBERRY|BLUEBERRY|BLACKBERRY|STRAWBERRIES|CRANBERRIES|FRUIT BLEND|MANGO CHUNKS|AVOCADO|GUACAMOLE|COCONUT|CASSAVA|PURPLE YAM|TARO WHOLE|BANANA STEAMED)/;
/** Things printed in their dry goods table that nobody eats. */
const NOT_EATEN = /^(PLASTIC|PAPER TOWEL|DISH WASHING|COFFEE FILTER|PALLET WRAP|TRAY PAPER|BAMBOO CHOPSTICKS|FOOD CONTAINER)/;
const PERSONAL = /^(HAND SANITIZER|MOIST TOWELETTE|BABY POWDER|COOLING POWDER|POMADE|BATH TOWELS|SOFT FACIAL)/;
/** Could be an ingredient or not. They stay in the plain list. */
const UNCLEAR = /^(PLASTER OF PARIS|SALT WATER SOFTENING)/;
const HOUSE = /TRASH BAG|CLEANER|BLEACH LIQUID|POLISH|SCRUBBER|GRILL BRICK|TISSUE|PAPER TOWEL|HAND TOWEL|RUBBER GLOVE|CANDLE|OIL LAMP|BUTANE|CHAFING|CHARCOAL|DISH WASHING/;

/**
 * Which painted words an item belongs under. Luen Fung sorts its list only into frozen, dry and
 * non-food; this finer sorting is ours. When the text doesn't settle it, the item goes under none.
 */
export function wordsFor({ description: d, category }: CatalogItem): WordId[] {
  if (UNCLEAR.test(d)) return [];
  if (category === "Frozen") {
    // Paper sleeves, printed with the frozen churros they're for.
    if (/^CHURRO SLEEVES/.test(d)) return ["nonfood"];
    if (PREPARED.test(d)) return [];
    if (SEAFOOD.test(d)) return ["seafood"];
    if (/^(BEEF|GROUND BEEF|CORNED BEEF|ROAST BEEF)|^SAUSAG?E (LINK )?BEEF/.test(d)) return ["beef"];
    if (/^(CHICKEN|TURKEY|DUCKLING|CORNISH|KARAAGE)|^(SAUSAGE|HOTDOG) .*(TURKEY|CHICKEN)/.test(d)) return ["poultry"];
    if (/^(PORK|HAM|BACON)\b/.test(d) || /^SAUSAGE .*\bPORK\b/.test(d)) return ["pork"];
    if (PRODUCE.test(d)) return ["produce"];
    if (/^(ICE BAR|CUP VANILLA)/.test(d)) return ["dry"];
    return [];
  }
  const food = category === "Dry Goods" ? !NOT_EATEN.test(d) && !PERSONAL.test(d) : /^KOREAN CRACKER/.test(d);
  if (food) return ["dry"];
  const words: WordId[] = ["nonfood"];
  if (PERSONAL.test(d)) words.unshift("personal");
  else if (HOUSE.test(d)) words.unshift("household");
  return words;
}

export const isKind = (d: string, kind: Kind) => kind.is.test(d) && !kind.not?.test(d);
