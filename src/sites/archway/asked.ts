import { PRODUCTS } from "./data";

/* ---------- who's asking, and where it goes ---------- */

/** What a business is called, and never what's in the box. */
const PLACE = "(?:caf[eé]s?|coffee ?(?:shops?|house|bar|stand|truck|cart|kiosk)|tea ?(?:shop|house|room|bar)|shops?|house|hut|roasters?|beanery|bistro|restaurants?|hotels?|kitchen|grill|diner|deli|bakery|trucks?|stands?|kiosks?|bars?|stores?|markets?|offices?|lounge|corner|company|co\\.?|inc\\.?|llc|spot|place|location|business)";
const DRINKS = "(?:coffees?|teas?|espresso|java|boba|matcha|smoothies?)";
const GOES = "(?:(?:(?:to be |have (?:it|them) |get (?:it|them) |please |pls )*(?:sent|send|deliver(?:ed|y)?|ship(?:ped)?|shipping|bring|brought|drop(?:ped|ping)?(?: (?:it|them))?(?: off)?|going|headed)(?: (?:it|them|this|that|these|all|everything))?(?: (?:off|over|out|up|down))?(?:(?: (?:to|at|by)):?| ?:))|(?:for )?(?:delivery|ship(?:ping)?|deliver) ?(?:to|address)?:)";
const WORD = "[\\p{L}\\p{N}'’&.-]+";
const STREET = "(?:,? *(?:at )?#?\\d+[\\p{L}\\p{N} .'’-]{2,40}?\\b(?:st|street|rd|road|dr|drive|ave|avenue|rte|route|hwy|highway|blvd|ln|lane|way|loop|plaza|bldg|building)\\b\\.?)?";
const STOP = "(?=\\s*(?:$|[,.;:!?()\\n]|(?:in|on|at|by|near|please|pls|thanks?|thx|asap|today|tomorrow|this|next|before|if)\\b))";
const NO = /\b(?:no|not|never|without|except|cancel|stop|\p{L}+n['’]t|dont|cant|wont|didnt|doesnt)\b/iu;
const HELLO = "(?:(?:hi|hey|hello|hafa adai|good (?:morning|afternoon|evening|day))[\\s,.!]+(?:there[\\s,.!]+)?)?";

/** "Sent to our coffee shop in Mangilao". */
const OURS = new RegExp(`(?<lead>[\\s,;(]*)\\b${GOES} (?:our|my|the|a|this) (?:${WORD} ){0,3}?${PLACE}(?![\\p{L}])${STREET}`, "giu");
/** "Deliver to Island Coffee in Tamuning", "ship to: Tea Time Cafe, 123 Marine Drive". */
const NAMED = new RegExp(`(?<lead>[\\s,;(]*)\\b${GOES} (?!(?:us|me|you|him|her|them|guam|here|our|my|the|a|an|get|have)\\b)(?<name>(?:${WORD} ){0,4}?${WORD})${STOP}${STREET}`, "giu");
/** "1 case taro for Java Hut Cafe", "ship 2 mango to Boba House". */
const FOR = new RegExp(` (?:for|from|to|at|over at) (?<name>(?:\\p{Lu}[\\p{L}'’&.-]*|&|and|of|the)(?: (?:\\p{Lu}[\\p{L}'’&.-]*|&|and|of|the)){0,4})${STOP}${STREET}`, "gu");
/** "This is Maria from Coffee Beanery, need 2 taro", "Island Coffee here, need 2 taro". */
const CALLING = new RegExp(`^${HELLO}(?:(?:this is|it['’]?s|i['’]?m|i am|we['’]?re|we are|my name is) (?:(?:\\p{L}+ )(?:here )?(?:from|with|at|over at|of) )?(?:the )?(?<name>(?:${WORD} ){0,4}?${WORD})|(?:\\p{L}+ (?:from|with|at) )(?<at>(?:${WORD} ){0,4}?${WORD})|(?<here>(?:${WORD} ){0,4}?${WORD}) here)(?: (?:in|on|at) (?:${WORD} ?){1,2})?[,.!;\\n]+\\s*(?=\\S)`, "iu");

const ends = new RegExp(`(?:^|\\s)${PLACE}$`, "iu");
const drinks = new RegExp(`(?:^|\\s)${DRINKS}(?:\\s|$)`, "iu");
const capped = (name: string) => name.split(/\s+/).filter((word) => /^\p{Lu}/u.test(word)).length > 1;

/** Their words without their own name and address, so "Coffee" in it isn't looked for. The village stays, for delivery. */
export function withoutTheirs(text: string, ours: (words: string) => boolean): string {
  const isPlace = (name: string, sent: boolean) => {
    if (NO.test(name) || /^\d/.test(name)) return false;
    if (ends.test(name)) return sent || capped(name);
    if (!drinks.test(name) || !capped(name)) return false;
    // "Island Coffee" is a name. "Lavazza Coffee" is one of ours.
    return !ours(name.replace(new RegExp(DRINKS, "giu"), " ").trim());
  };
  let out = text;
  const calling = CALLING.exec(out);
  const who = calling?.groups?.name ?? calling?.groups?.at ?? calling?.groups?.here;
  if (who && drinks.test(who) && isPlace(who, false)) out = out.slice(calling![0].length);
  const sent = (all: string, lead: string) => (NO.test(all) ? all : `${lead.includes(",") || lead.includes(";") ? ", " : lead.includes("\n") ? "\n" : " "}delivered`);
  out = out.replace(OURS, (all, lead: string) => sent(all, lead));
  out = out.replace(NAMED, (...args) => {
    const { lead = "", name = "" } = args.at(-1) as Record<string, string>;
    return isPlace(name, true) ? sent(args[0] as string, lead) : (args[0] as string);
  });
  out = out.replace(FOR, (...args) => (isPlace((args.at(-1) as Record<string, string>).name ?? "", false) ? "" : (args[0] as string)));
  return out === text ? text : out.trim();
}

/* ---------- "case of 6 x 46 oz" ---------- */

/** How many of what size come in a case here: "46 oz bottles, 6 per case" is 6 of 46 oz. */
const CASES = PRODUCTS.flatMap((p) => {
  const per = /(\d+)\s(?:jars\s)?per\scase/i.exec(p.pack)?.[1] ?? /case\sof\s(\d+)/i.exec(p.pack)?.[1];
  return per ? [...p.pack.matchAll(/(\d+(?:\.\d+)?)[\s-]*(oz|lb|gal|kg|g|ml)\b/gi)].map(([, size = "", unit = ""]) => ({ per, size, unit: unit.toLowerCase() })) : [];
});
const NUMBERS: Record<string, string> = { two: "2", three: "3", four: "4", five: "5", six: "6", eight: "8", ten: "10", twelve: "12" };
const MANY = `(\\d{1,2}|${Object.keys(NUMBERS).join("|")})`;
const MEASURE = "(?: ?-?(oz|ounces?|lbs?|pounds?|gal(?:lon)?s?|kgs?|g|ml))?";
const IN_CASE = "(?:(?:cases?|cs|ctns?|cartons?|boxe?s?|packs?) (?:of |w\\/ ?|with )?)";
const EACH_IN = new RegExp(`(^|[^\\d.])(${IN_CASE}?)${MANY}( ?(?:x|×|\\*|\\/|ct\\.?(?: of)?(?= )|(?:pack|pk|count)(?: of)?(?= )|(?= ))) ?(\\d{1,2}(?:\\.\\d+)?)${MEASURE}(?![\\p{L}\\d./])(?: (?:bottles?|bags?|jugs?|jars?|boxes))?`, "giu");
const OF_EACH = new RegExp(`(^|[^\\d.])(\\d{1,2}(?:\\.\\d+)?)${MEASURE.slice(0, -1)}(?: (?:bottles?|bags?|jugs?|jars?))?,? ?(?:x|×|\\*|\\/|\\(?${IN_CASE}) ?${MANY}(?: ?(?:per case|per cs|\\/ ?cs|pack|pk|ct|count|a case)\\b)?\\)?(?![\\p{L}\\d./]| ?(?:oz|lbs?|gal|kg|ml)\\b)`, "giu");
/** Every way of writing a case the pages list, written one way. A pair no page lists is left as typed. */
export function casesOf(text: string): string {
  const put = (all: string, many: string, size: string, unit?: string) => {
    const per = NUMBERS[many.toLowerCase()] ?? many;
    const short = unit?.toLowerCase().replace(/^ounces?$/, "oz").replace(/^(?:lbs|pounds?)$/, "lb").replace(/^gal.*$/, "gal").replace(/^kgs$/, "kg");
    const one = CASES.find((kind) => kind.per === per && kind.size === size && (!short || kind.unit === short));
    return one ? `${per} x ${one.size} ${one.unit}` : all;
  };
  return text
    .replace(EACH_IN, (all, before: string, kase: string, many: string, by: string, size: string, unit?: string) => (kase || by.trim() ? before + put(all.slice(before.length), many, size, unit) : all))
    .replace(OF_EACH, (all, before: string, size: string, unit: string, many: string) => before + put(all.slice(before.length), many, size, unit));
}

/* ---------- words that only look misspelled ---------- */

/** Real words a slip or two from a flavor or a maker here. "Dont you dare" isn't "dark", and "grand opening" isn't "Gran". */
const REAL_WORDS = new Set(
  "allay altar arabian barry batter battler bead beak beam bend bended bitter blabber blacken bland blank blanked bleak bleed blended bless blessed blind blinded blink blinked block blond blonde blooded blotter blown blub blubber bluebird bluer bluffer blunt blunter blur blurb bluster bonanza boned bottler bounded bran brawn bread breakup bream brenda brow brown buster butcher butler butt capture carat chad chain chained chair champ chant chap chapter char chart charter chaste chat chatter chen chew chic chin chirp chop cindy class classical clip colon conceal concede concept concert confect congest consent contend content contents contest context convene convent convert cope cotton couch couple coupled crash crashed crasher crepe cress crest crime crisp cross crossed crouch crouched crude cruel cruise crumb crunch crusade crush crust crusted cultural cultured curt curtail curtain curtis dank dare darn dart dave deaf decal decay devil devin dirk disroot empress english express extremely fancy fashion filth fission french frozen grain grand grant greed greet greg groan harness harvey haze herbs honey honeybee jana jasmin jason lapel latter lattice leafy leap libel locus lots macaw macho mange mango mangy match matched matcher matchup mighty mina minty mist mitt mocha monitor mount mountainous mountains mounted mounting naturally nature neutral organ organic organism organist origin originally originate passive perch pin pine pined piney plaid plainly plan plate plea poach ponder powered preach premade probe prone prose protest prove purge purse radar ranch raspy rebus roast roaster robot robust roost root sapling sara sauce saucer saucy saute score scoring shane shanghai shank share shore slang slice snore snoring soar soaring sob son song sons sore sort span spare sparing spear spec spice spiced spicy spike spin spine spite spoke sport spot spray spree sprig spring springs sprint star stare staring sting stir stone storage store strainer strand strange stranger strangest string strings stroke stroll strong strongly strung sun super superb supper supreme surf surge syringe tact tara tarot tarp taste tasted tasty taut tease terrain thaw tier tiger toast toaster toasty topical trace trade trading trail train trained trainee trainer trait tram trap trash tray trigger trina trust twist twisted typical wager water watered watery waver weld whine whistle white wield wilt wily worldly".split(" "),
);
/** Said right after one of these it's something they do, not something they buy: "you dare send". */
const DOES = /(?:^|[^\p{L}])(?:i|you|u|we|they|he|she|it|to|will|would|can|could|should|must|may|might|dont|cant|wont|not|never|\p{L}+n['’]t|['’]ll|['’]d)\s+$/iu;
export const isRealWord = (word: string, before: string) => {
  const low = word.toLowerCase();
  return DOES.test(before) || [low, low.replace(/s$/, ""), low.replace(/es$/, ""), low.replace(/ed$/, ""), low.replace(/ed$/, "e"), low.replace(/ing$/, ""), low.replace(/ing$/, "e"), low.replace(/ly$/, "")].some((form) => REAL_WORDS.has(form));
};
