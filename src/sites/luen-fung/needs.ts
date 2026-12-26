/**
 * What someone can or can't eat, and claims like it: gluten free, sugar free, halal, organic.
 *
 * A wrong answer here can hurt somebody, so there's no guessing. A line only ever matches when the claim is
 * printed on it. Everything else is "not given", and says so. The words stay as printed: "less sodium" isn't
 * "low sodium".
 */
export interface Need {
  /** "gluten free" */
  says: string;
  printed: RegExp;
  /** Lines that plainly aren't it, so they're not even offered as something to ask about. */
  never?: RegExp;
  /** A claim that's nearly this one, in its own printed words. */
  nearly?: { says: string; printed: RegExp }[];
}
interface Rule extends Need {
  typed: RegExp;
}

const MEAT =
  /BEEF|PORK|CHICKEN|TURKEY|DUCK|LAMB|VEAL|GOAT|\bHAM\b|BACON|SAUSA|HOTDOG|FRANK(?!')|SALAMI|PEPPERONI|CHORIZO|LARD|HOG|CORNISH|OX|FISH|SHRIMP|SQUID|OCTOPUS|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|SALMON|TUNA|SARDINE|MACKEREL|SANMA|ANCHOV|PRAWN|EBI|BONITO|DASHI|SEAFOOD|ABALONE|ESCARGOT|GELATIN|SILK ?WORM|BULGOGI|GYUDON|KARAAGE/;
const DAIRY = /CHEESE|CHEDDAR|MOZZ|PARMESAN|BUTTER(?!FLY)|\bCREAM\b|YOG|WHIP|ICE BAR|^CUP VANILLA|^MILK (?!COCONUT)|MILK TEA|CUSTARD|HALF & HALF/;
const NOT = "(?:no|not|without|w\\/o|zero|non|free (?:of|from))[- ]?";
const free = (word: string) => new RegExp(`\\b${word}[- ]?(?:free|less|fre)\\b|\\b${NOT}${word}\\b`, "g");

const RULES: Rule[] = [
  {
    says: "gluten free",
    // Anyone who types "gluten" beside something else is asking about this. Only wheat gluten is a thing to buy.
    typed: /\bg?lut+[eai]n+s?[- ]?(?:free|less|fre|friendly|intoleran\w+|sensitiv\w+)\b|\b(?:no|not|without|w\/o|zero|non|free (?:of|from))[- ]?gluten\b|\bgf\b|\bc(?:o?e)liac\b|\bgluten\b(?! flour)(?<!wheat gluten)(?<!vital gluten)/g,
    printed: /GLUTEN[- ]?FREE/,
    never: /WHEAT|^FLOUR (?!CORN|SWEET RICE)|^BAKERS FLOUR|DURUM/,
  },
  {
    says: "no sugar added",
    typed: /\b(?:no|without|w\/o) (?:sugar added|added sugar)\b/g,
    printed: /NO SUGAR ADDED|NO ADDED SUGAR/,
    never: /^SUGAR/,
    nearly: [{ says: "sugar free", printed: /SUGAR[- ]?FREE/ }, { says: "unsweetened", printed: /UNSWEETENED/ }],
  },
  {
    says: "sugar free",
    typed: /\bsug[ae]r+[- ]?(?:free|less|fre)\b|\b(?:no|without|w\/o|zero|free (?:of|from))[- ]sugar\b|\bdiabetics?(?:[- ]friendly)?\b/g,
    printed: /SUGAR[- ]?FREE/,
    never: /^SUGAR|(?<!UN)SWEETENED|BROWN SUGAR/,
    nearly: [{ says: "unsweetened", printed: /UNSWEETENED/ }],
  },
  {
    says: "no salt",
    typed: /\b(?:no|without|w\/o|zero)[- ](?:added )?salt(?: added)?\b|\bsalt[- ]?(?:free|less)\b/g,
    printed: /NO SALT/,
    never: /^SPICE SALT|^SEA SALT|(?<!UN)SALTED/,
    nearly: [{ says: "unsalted", printed: /UNSALTED/ }, { says: "less sodium", printed: /LESS SODIUM/ }],
  },
  {
    says: "low sodium",
    typed: /\blow(?:er)?[- ]?(?:sodium|salt)\b/g,
    printed: /LOW SODIUM/,
    never: /^SPICE SALT|^SEA SALT/,
    nearly: [{ says: "less sodium", printed: /LESS SODIUM/ }, { says: "no salt", printed: /NO SALT/ }],
  },
  {
    says: "reduced sodium",
    typed: /\breduced?[- ]?(?:sodium|salt)\b/g,
    printed: /REDUCED SODIUM/,
    nearly: [{ says: "less sodium", printed: /LESS SODIUM/ }, { says: "no salt", printed: /NO SALT/ }],
  },
  { says: "less sodium", typed: /\bless(?:er)?[- ]?(?:sodium|salt)\b|\b(?:light|lite)[- ]?sodium\b/g, printed: /LESS SODIUM/ },
  {
    says: "sodium free",
    typed: free("sodium"),
    printed: /SODIUM FREE/,
    nearly: [{ says: "no salt", printed: /NO SALT/ }, { says: "less sodium", printed: /LESS SODIUM/ }],
  },
  { says: "organic", typed: /\borga?n+ic(?:ally)?(?: grown)?\b|\borganci\b/g, printed: /ORGANIC/ },
  { says: "halal", typed: /\bhal+[ae]l+\b/g, printed: /HALAL/, never: /PORK|\bHAM\b|BACON|LARD|\bHOG|SUCKLING|CHORIZO|SAUSAGE CH|PEPPERONI|MIRIN|\bWINE\b(?! VIN)/ },
  {
    says: "kosher",
    // Kosher salt is a kind of salt. Asking for kosher anything else is a different question.
    typed: /(?<!salt |coarse )\bkosher\b(?! (?:coarse )?salt)/g,
    printed: /KOSHER/,
    never: /PORK|\bHAM\b|BACON|LARD|\bHOG|SUCKLING|CHORIZO|SHRIMP|CRAB|LOBSTER|CLAM|MUSSEL|OYSTER|SCALLOP|SQUID|OCTOPUS/,
  },
  {
    says: "vegan",
    typed: /\bvegan\b/g,
    printed: /VEGAN/,
    never: new RegExp(`${MEAT.source}|${DAIRY.source}|\\bEGG\\b|HONEY|MAYO`),
    nearly: [{ says: "vegetarian", printed: /VEGETARIAN/ }],
  },
  { says: "plant based", typed: /\bplant[- ]?based\b/g, printed: /PLANT[- ]BASED/, never: MEAT, nearly: [{ says: "vegetarian", printed: /VEGETARIAN/ }] },
  { says: "vegetarian", typed: /\bvegetarian\b|\bmeat[- ]?(?:less|free)\b|\b(?:no|without) meat\b/g, printed: /VEGETARIAN/, never: MEAT },
  { says: "lactose free", typed: free("lactose"), printed: /LACTOSE FREE/, never: DAIRY },
  { says: "dairy free", typed: /\bdairy[- ]?(?:free|less)\b|\bnon[- ]?dairy\b|\b(?:no|without) (?:dairy|milk)\b/g, printed: /DAIRY FREE|NON[- ]?DAIRY/, never: DAIRY },
  { says: "peanut free", typed: free("peanuts?"), printed: /PEANUT FREE/, never: /PEANUT/ },
  { says: "nut free", typed: /\b(?:tree ?)?nuts?[- ]?free\b|\b(?:no|without) nuts?\b/g, printed: /\bNUT FREE/, never: /\bNUTS?\b|ALMOND|CASHEW|WALNUT|PECAN|PEANUT|MACADAMIA/ },
  { says: "egg free", typed: /\begg[- ]?(?:free|less)\b|\b(?:no|without) eggs?\b/g, printed: /EGG FREE|EGGLESS/, never: /\bEGG\b|MAYO/ },
  { says: "soy free", typed: free("soy"), printed: /SOY FREE/, never: /\bSOY|TOFU|SHOYU|EDAMAME|MISO/ },
  { says: "fat free", typed: /\bfat[- ]?free\b|\b(?:non|no|zero)[- ]?fat\b/g, printed: /FAT[- ]FREE|NON[- ]?FAT/, nearly: [{ says: "reduced fat", printed: /REDUCED FAT/ }] },
  { says: "low fat", typed: /\blow(?:er)?[- ]?fat\b/g, printed: /LOW[- ]FAT/, nearly: [{ says: "reduced fat", printed: /REDUCED FAT/ }] },
  { says: "reduced fat", typed: /\b(?:reduced?|less)[- ]?fat\b/g, printed: /REDUCED FAT/ },
  { says: "low carb", typed: /\blow[- ]?carbs?\b|\bketo\b/g, printed: /LOW[- ]CARB|KETO/ },
  { says: "low calorie", typed: /\b(?:low|zero|no)[- ]?cal(?:orie)?s?\b/g, printed: /LOW[- ]CAL|ZERO CAL/ },
  { says: "GMO free", typed: /\bnon[- ]?gmo\b|\bgmo[- ]?free\b|\b(?:no|without) gmos?\b/g, printed: /NON[- ]?GMO|GMO FREE/ },
  { says: "no MSG", typed: /\bmsg[- ]?(?:free|less)\b|\b(?:no|non|without|w\/o|zero)[- ]?msg\b/g, printed: /NO MSG/, never: /MSG SEASONING/ },
  { says: "decaf", typed: /\bdecaf+(?:einated|inated)?\b|\bcaf+ei?ne?[- ]?(?:free|less)\b|\b(?:no|without) caffeine\b/g, printed: /DECAF|CAFFEINE FREE/ },
  { says: "preservative free", typed: /\bpreservatives?[- ]?free\b|\b(?:no|without) preservatives?\b/g, printed: /PRESERVATIVE FREE|NO PRESERVATIVES/ },
  { says: "allergy safe", typed: /\b(?:safe for )?(?:\w+ )?allerg\w+(?:[- ](?:free|friendly|safe))?\b/g, printed: /ALLERG/ },
  { says: "grass fed", typed: /\bgrass[- ]?fed\b/g, printed: /GRASS[- ]?FED/ },
  { says: "cage free", typed: /\bcage[- ]?free\b|\bfree[- ]?range\b/g, printed: /CAGE FREE|FREE RANGE/ },
  { says: "hormone free", typed: free("hormones?"), printed: /HORMONE FREE|NO HORMONES/ },
  { says: "antibiotic free", typed: free("antibiotics?"), printed: /ANTIBIOTIC FREE|NO ANTIBIOTICS/ },
  { says: "wild caught", typed: /\bwild[- ]?caught\b/g, printed: /WILD[- ]CAUGHT/ },
];
/** Anything else free: latex free, BPA free. */
const ANY_FREE = /\b([a-z]{3,})[- ]free\b/g;

/** The claims in what was typed, and what's left without them. */
export function needsIn(typed: string): { needs: Need[]; rest: string } {
  let rest = typed.toLowerCase();
  const needs: Need[] = [];
  for (const rule of RULES) {
    const without = rest.replace(rule.typed, " ");
    if (without !== rest) needs.push(rule);
    rest = without;
  }
  rest = rest.replace(ANY_FREE, (_, what: string) => {
    const word = what.toUpperCase();
    needs.push({ says: `${what === "bpa" ? "BPA" : what} free`, printed: new RegExp(`\\b${word}[- ]?FREE`), never: new RegExp(`\\b${word}`) });
    return " ";
  });
  return { needs, rest: rest.replace(/\s+/g, " ").trim() };
}

/** "gluten free", "gluten free or vegan" */
export const allSay = (needs: Need[], word = "and") => needs.map((n) => n.says).join(` ${word} `);
