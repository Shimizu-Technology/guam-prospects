/**
 * Words for how something's made that cover others on this list. "Not spicy" is a no to HOT, JALAPENO and ZING,
 * and "not breaded" is a no to karaage, whatever word is printed.
 */
interface Sense {
  /** The word they said no to. */
  said: RegExp;
  /** What's printed on the lines it covers. */
  covers: RegExp;
  /** Printed on the lines it's surely not. Without one, a line that doesn't say is only close. */
  unless?: RegExp;
  /** The list doesn't say which lines aren't, so only a line that prints `unless` can answer. */
  mustSay?: boolean;
}

const COATED = "BREADED|BATTER|TEMPURA|\\bFRIED\\b|KARAAGE|FRITTER|NUGGET|CRISPY|DIPT|KATSU\\b|CORN DOG|POPCORN STYLE|PANKO|ONION RING|WING DING|ZING|SPRING ROLL|EGG ROLL";
const HEAT =
  "\\bHOT\\b(?! (?:CAKE|COCOA|CHOC|DOG|CUP|DRINK))|SPICY|\\bSPICE\\b|CHILI|CHILE|JALAPENO|BUFFALO|ZING|ZESTY|CAYENNE|CAJUN|SRIRACHA|SAMBAL|TABASCO|WASABI|CHIPOTLE|HABANERO|TOBAN|SZECHUAN|SICHUAN|KIM ?CH|CURRY|SALSA|TACO|PEPPERONI|CHORIZO|TOPOKKI|MASSAMAN|LAAB|TOM YUM|(?<!BELL |SWEET )PEPPER";
const COOKED = "(?<!UN)COOKED|\\bCKD\\b|BOILED|STEAMED|ROASTED|GRILLED|BAKED|SMOKED|SNAP & EAT|READY TO EAT|KABAYAKI|FOR SUSHI|SURIMI|\\bIMIT|FRANK|HOTDOG|CORN DOG|\\bBALLS?\\b|CANNED|BRINE|\\bFRIED\\b|KARAAGE|FRITTER|DIPT";

const re = (words: string) => new RegExp(words);
const SENSES: Sense[] = [
  { said: /^(?:spic(?:y|e|es|ed)|heat|hot|zing|zesty|fiery|chil(?:i|li|e|es|is|lies)|peppery)$/, covers: re(HEAT) },
  { said: /^(?:bread(?:ed|ing|s)?|batter(?:ed)?|fried|fry|coat(?:ed|ing|s)?|crispy|crunchy|crusted|crust|tempura|karaage|fritters?|nuggets?|dredged|floured)$/, covers: re(`${COATED}|\\bBREAD\\b`) },
  { said: /^(?:cook(?:ed)?|precooked|ckd|boil(?:ed)?|preboiled)$/, covers: re(COOKED) },
  { said: /^raw$/, covers: /\bRAW\b|UNCOOKED/, unless: /(?<!UN)COOKED|\bCKD\b|BOILED|STEAMED|ROASTED|BAKED|SMOKED|READY TO EAT|SNAP & EAT/, mustSay: true },
  { said: /^(?:smok(?:e|ed|ey|y)|hickory)$/, covers: /SMOKE|HICKORY|BACON|KIELBASA/ },
  { said: /^season(?:ed|ing|ings)?$/, covers: re(`${HEAT}|SEASON|MARINAT|FLAVOR|BBQ|TERIYAKI|GARLIC|ADOBO|${"KARAAGE|DIPT|MAPLE"}`) },
  { said: /^(?:marinat(?:e|ed|ing)|marinade)$/, covers: /MARINAT|TERIYAKI|BBQ|ADOBO|KABAYAKI|KARAAGE|BASTED/ },
  { said: /^flavou?r(?:ed|ing|s)?$/, covers: re(`${HEAT}|(?<!UN)FLAVOR|MAPLE|TERIYAKI|BBQ|SEASONED`) },
  { said: /^salted$/, covers: /(?<!UN)SALTED|BRINE|CORNED/, unless: /UNSALTED|NO SALT/, mustSay: true },
  { said: /^sweeten(?:ed)?$/, covers: /(?<!UN)SWEET(?! POTATO)|SYRUP|SUGAR|CONDENSED/, unless: /UNSWEET|NO SUGAR/, mustSay: true },
  { said: /^sweet$/, covers: /(?<!UN)SWEET(?! POTATO)|HONEY|MAPLE|SUGAR|SYRUP|TERIYAKI/ },
  { said: /^powder(?:ed|y)?$/, covers: /POWDER/, unless: /POWDER[- ]?FREE|^(?!.*(?:GLOVE|POWDER))/, mustSay: true },
  { said: /^(?:frozen|freezer)$/, covers: /^(?:FROZEN|SHRIMP (?:WHITE|B\/T))/ },
  { said: /^(?:can(?:s|ned)?|tin(?:s|ned)?)$/, covers: /CANNED|\bCAN\b|BRINE|#10/, unless: /(?!)/, mustSay: true },
  { said: /^(?:dried|dry|dehydrated|freezedried)$/, covers: /DRIED|\bDRY\b|POWDER|FLAKES/ },
  { said: /^(?:imitation|imit|fake|artificial|surimi)$/, covers: /\bIMIT|\bIMMIT|SURIMI|CRAB (?:STICK|FLAKE)/ },
  { said: /^(?:slic(?:e|es|ed)|presliced)$/, covers: /SLICE|\bSLC|PLATTER|SHAVED/ },
  { said: /^(?:shred(?:ded|s)?|grat(?:e|ed))$/, covers: /SHRED|GRATED/ },
  { said: /^(?:dic(?:e|ed)|cub(?:e|ed|es)|chop(?:ped)?|minc(?:e|ed))$/, covers: /DICED|CUBE|CHOPPED|MINCED/ },
  { said: /^(?:ground|patt(?:y|ies))$/, covers: /GROUND|MINCED|PATT(?:Y|IES)|BURGER/ },
  { said: /^(?:stuff(?:ed|ing)|fill(?:ed|ing))$/, covers: /STUFFED|FILLED|FILLING/ },
  { said: /^clean(?:ed)?$/, covers: /(?<!UN)CLEAN|GUTTED|G&G|\bRING\b|FLOWER|\bP&D\b/, unless: /UNCLEANED/, mustSay: true },
  { said: /^(?:gut(?:ted)?)$/, covers: /GUT|CLEANED|FILLET/ },
  { said: /^split$/, covers: /(?<!UN)SPLIT/ },
  { said: /^(?:styrofoam|styro|foam|polystyrene)$/, covers: /FOAM/ },
  { said: /^plastic$/, covers: /PLASTIC|\bPET\b|\bPOLY|\bPP\b|CLEAR|H\/L\b/ },
  { said: /^(?:latex|rubber)$/, covers: /LATEX|RUBBER/ },
];

const senseOf = (word: string) => SENSES.find((s) => s.said.test(word));
/** Whether a word they said no to covers this line, though another word's printed on it. */
export const alsoMeans = (word: string, description: string) => !!senseOf(word)?.covers.test(description);
/** Said by itself, a no that a line has to print an answer to. Null when what's left off the line is answer enough. */
export function mustSay(words: string[]): ((description: string) => boolean) | null {
  const [only] = words;
  const sense = only !== undefined && words.length === 1 ? senseOf(only) : undefined;
  return sense?.mustSay && sense.unless ? (d) => !!sense.unless?.test(d) : null;
}

/** Whether it says how something is made: "coated", though nothing on the list prints the word. */
export const saysHow = (word: string): boolean => SENSES.some(({ said }) => said.test(word));

/** "Unbreaded", "uncooked", "unsmoked": the word they said no to. "Unsalted" and "unsplit" are printed, so those are looked up. */
export const UN = /\bun-?(breaded|battered|coated|fried|crusted|cooked|smoked|seasoned|spiced|marinated|stuffed|filled|sliced|diced|shredded|grated|gutted|frozen|canned|dried|powdered)\b/g;
/** Bare words that say it isn't something: "naked wings", "real crab". */
export const PLAIN_OF: [typed: RegExp, not: string][] = [
  [/\bnaked (?=[a-z])/g, "breaded"],
  [/\b(?:real|genuine|true) (?=(?:[a-z]+ )?crab)/g, "imitation"],
];

/** Pairs where asking for one rules out the other. Each line that prints one has its mark. */
export const COOKED_MARK = re(`${COOKED}|SHUMAI|DUMPLING|GYOZA`);
export const HOT_MARK = re(HEAT);
