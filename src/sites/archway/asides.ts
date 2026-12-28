/** What a buyer says in an order that isn't about an item here: "no lids", "no straws needed". It's said back, and the rest of the order is read without it. */

const SORT = "(?:(?:any|more|extra|the|those|these|your|plastic|paper|foam|disposable|wooden|compostable|spare|cold|hot|printed|custom|branded|to[- ]?go|take ?out|take ?away|cup|boba|popping|cocktail|bottled|sparkling|machine|coffee(?= (?:cups?|lids?|sleeves?|filters?|mugs?|machines?|makers?|grinders?|stirrers?)))\\s+)*";
/** None of these is on the list, and none is a word on a label. Nothing here names an item, an ingredient, a brand or a size. */
const UNSOLD =
  "(?:lids?|straws?|napkins?|whipped cream|whip|toppings?|sprinkles|(?:sugar|sweetener|creamer) packets?|cups?|cup (?:sleeves?|carriers?|holders?)|sleeves?|carriers?|(?:cup )?holders|utensils?|cutlery|forks?|spoons?|knives|chopsticks|stirrers?|stir sticks|plates?|bowls?|trays?|bags?|shopping bags?|boxes|containers?|packaging|gift ?wrap(?:ping)?|ribbons?|ice(?! ?(?:d|cream|teas?|coffee|blended)\\b)|ice cubes|pumps?|labels?|stickers?|menus?|flyers?|brochures?|catalogu?es?|samples?|filters?|k-?cups?|pods?|capsules?|mugs?|tumblers?|glasses|jars|gloves?|aprons?|towels?|soap|detergent|sanitizers?|cleaners?|candles?|balloons?|umbrellas?|t-?shirts?|shirts|hats|merch(?:andise)?|gift ?cards?|machines?|equipment|blenders?|grinders?|brewers?|fridges?|freezers?|ovens?|microwaves?|kettles?|toasters?|(?:drinking )?water|water bottles?|sodas?|soft drinks?|coke|pepsi|sprite|beers?|wines?|liquor|kombucha|energy drinks?|lemonade|boba|chicken|beef|turkey|milkfish|burgers?|patties|buns?|tortillas?|(?:french )?fries|rice|noodles|pasta|lettuce|onions?|potato(?:es)?|cabbage|pizzas?|bobas|pearls?|tapioca pearls?|bubble teas?|jelly|jellies|pizzas?|burgers?|sandwich(?:es)?|donuts?|doughnuts?|muffins?|bagels?|croissants?|pastr(?:y|ies)|snacks?|ice creams?|gelato|fries|noodles?|ramen|hot dogs?|(?:paper )?receipts?|invoices?|paperwork|signatures?|contracts?|phone calls?)";
const ONE = `${SORT}${UNSOLD}(?!['’\\p{L}\\p{N}])`;
const SOME = `${ONE}(?:(?:\\s*(?:,\\s*(?:or|and|nor)?|/|&|\\bor\\b|\\band\\b|\\bnor\\b)\\s*(?:no\\s+)?|\\s+no\\s+)${ONE})*`;
const NOT = "(?:with (?:no|zero)|but (?:no|not)|no thanks? (?:on|to)|(?:there['’]?s |there is )?no need (?:for|of)|no|zero|not|without|w\\/ ?o(?:ut)?|skip|hold|omit|leave (?:out|off)|minus|(?:(?:we|i)(?:['’]?(?:ll|d)| will| would)? )?(?:do ?n['’]?t|do not|wo ?n['’]?t|will not|never|no longer) (?:need|want|send|include|add|use|give us|give me|bring|pack|carry|do)|(?:we|i)(?:['’]ve)? (?:make|have|got|use|bring|buy) (?:our|my) own)";
const FOR_IT = "(?:\\s+(?:for|with|on|in)\\s+(?:the |these |those |this |that |my |our |any of )?(?:cups?|order|drinks?|them|it|these|those|this(?: one| time| order)?|that|me|us|anything)(?![\\p{L}\\p{N}]))?";
const ENOUGH = "(?:\\s+(?:is |are )?(?:needed|necessary|required|wanted|this time|today|for now))?";
const ENDS = "(?=\\s*(?:$|[,;.!\\n)\\]]|[-–—:]\\s|(?:and|but|just|only|please|pls|plz|thanks?|thank|thx|tnx|ty|hi+|hello|hey|so|we|i|need|send|lol|haha\\p{L}*|btw|tho|though|this|today|for now|sorry)(?![\\p{L}\\p{N}])))";
const BEFORE = `(?<at>^|[,;.!?\\n(:]\\s*|\\s)(?<but>(?:and|but|also|just|with|plus|so|oh)\\s+)*`;
const REFUSED = new RegExp(`${BEFORE}(?<said>${NOT}\\s+(?:any |an? |the |those |more |our |my )*${SOME}${FOR_IT}${ENOUGH})${ENDS}`, "giu");
/** "Straws not needed", "lids: no". */
const REFUSED_LAST = new RegExp(`${BEFORE}(?<said>${SOME}(?:\\s*[:=]\\s*no|\\s+(?:is |are )?(?:not|n['’]?t|aren['’]?t|isn['’]?t) (?:needed|necessary|required|wanted)|\\s+no(?= ?[,;.\\n]| ?$)))${ENDS}`, "giu");
/** "We have no lids left" and "out of straws" ask for them. */
const RAN_LOW = /\b(?:have|has|had|got|there['’]?s|there is|there are|with us|left with|running|almost)\s*$/i;

export interface Aside { text: string; passed: string[] }
/** Takes out what they passed on that isn't sold here, in their own words. The order is what's left. Nothing changes when that would leave nothing. */
export function passing(text: string): Aside {
  const passed: [number, string][] = [];
  const take = (all: string, ...rest: unknown[]) => {
    const [at, whole, { at: mark, said }] = rest.slice(-3) as [number, string, { at: string; said: string }];
    // The coffee called Black Label isn't a label.
    if (/^labels?\b/i.test(said) && /\bblack\s*$/i.test(whole.slice(0, at + all.indexOf(said)))) return all;
    if (RAN_LOW.test(whole.slice(0, at)) || /^\s*(?:left|in stock|on hand|\?)/i.test(whole.slice(at + all.length))) return all;
    passed.push([text.indexOf(said), said.replace(/^(?:but|with) (?=no|not|zero)/i, "").trim()]);
    return `${/[.;!?\n(:]/.test(mark) ? mark.trimEnd() : ","} `;
  };
  const left = text.replace(REFUSED, take).replace(REFUSED_LAST, take);
  if (passed.length === 0) return { text, passed: [] };
  const rest = left
    .replace(/\(\s*[,;]?\s*\)/g, " ")
    .replace(/\s*,\s*(?:(?:and|but|also|so)\s+)?(?=[,;.!?\n)]|$)/gi, "")
    .replace(/^(?:[\s,;.:!)-]|(?:and|but|just|so|also)\b)+/i, "")
    .replace(/,(?:\s*,)+/g, ",")
    .replace(/,\s*(?:and|but)\s+/gi, ", ")
    .trim();
  return /\p{L}{2}/u.test(rest) && !/^(?:(?:please|pls|thanks?|thank you|thx|tnx|hi|hello|hey|we|i|need|want|order|for|with|it|them)[\s,.!]*)+$/i.test(rest)
    ? { text: rest, passed: passed.sort(([a], [b]) => a - b).map(([, said]) => said) }
    : { text, passed: [] };
}

/** "We'll pass on “no lids” and “no straws”." */
export const passLine = (passed: string[]) => `We’ll pass on ${[...new Set(passed)].map((said) => `“${said}”`).join(", ").replace(/, (?=[^,]*$)/, " and ")}.`;

const KIND = "(?:coffees?|teas?|espressos?|beans?|lattes?|frappes?|powders?|mixe?s?|syrups?|sauces?|smoothies?)";
const LAST_KIND = new RegExp(`(?:^|[^\\p{L}])(${KIND})(?=[^\\p{L}]*(?:$|[^\\p{L}]))(?!.*[^\\p{L}]${KIND}(?![\\p{L}]))`, "isu");
/** "Not flavored", "nothing flavored", "that isn't flavored", "flavorless". "Not flavored with nuts" is about the nuts. */
const NO_FLAVORED = /[\s,;(–-]*(?:\b(?:but|and|just|only|please|ones?|anything|something|stuff)\s+)*(?:\b(?:that|which)(?:['’]?s| is| are)?\s+)?\b(?:(?:do ?n['’]?t|do not) (?:want|need|send|like)(?: any(?:thing)?)?|is ?n['’]?t|are ?n['’]?t|not|nothing|no|never|without|skip|hold|except)\s+(?:(?:the|any|anything|too|added)\s+)*flavou?red(?!\s+(?:with|by|like)\b)(?:\s+(?:ones?|kinds?|stuff|types?|things?|versions?|please|pls))*\)?/gi;
const NO_FLAVORS = new RegExp(`(\\b(?:coffees?|espressos?|beans?|lattes?|powders?|teas?)\\b[^,;.\\n]*?)[\\s,;(–-]*(?:\\b(?:but|and|with)\\s+)*\\b(?:no|without|zero|with no)\\s+(?:any |added )?flavou?r(?:s|ing|ings)?\\b(?! ?(?:syrup|sauce|powder))\\)?`, "gi");
const UNFLAVORED = /\b(?:un-?|non[- ]?)flavou?red\b[\s,]*|\bflavou?rless\b[\s,]*/gi;
/** "Plain only", "just plain coffee". Plain Black Pekoe is a tea's name. */
const PLAIN_ONLY = /[\s,;(–-]*\b(?:(?:just|only|strictly)\s+(?:the\s+)?plain(?:\s+(?:ones?|kinds?|stuff|please|pls))*(?=\s*(?:$|[,;.!?\n)]))|(?:the\s+)?plain(?:\s+(?:ones?|kinds?|stuff))?\s+only\b)\)?/gi;
const PLAIN = new RegExp(`\\b(?:(?:just|only)\\s+)?plain\\s+(?=(?:(?:regular|ground|whole|bagged|iced|hot|latte|frappe|coffee|espresso|dark|medium|roast|bean)\\s+)*(?:coffees?|espressos?|beans?|lattes?|frappes?|powders?)\\b)|\\b(?:just|only)\\s+plain\\s+(?=(?:(?:iced|hot|tea)\\s+)*teas?\\b)`, "gi");
/** "Coffee, not flavored" is coffee, and nothing named for a flavor. The no goes last, with the kind of thing it's about. */
export function plainOnes(text: string): string {
  let found = false;
  let kind = "";
  const about = (before: string, after: string) => {
    found = true;
    kind ||= LAST_KIND.exec(before.split(/[;.\n]/).at(-1) ?? "")?.[1] ?? new RegExp(`^[^,;.\\n]*?\\b(${KIND})\\b`, "iu").exec(after)?.[1] ?? "";
  };
  const drop = (all: string, at: number, whole: string) => {
    about(whole.slice(0, at), whole.slice(at + all.length));
    return /^[\s,;(–-]*[,;]/.test(all) || /^\s*\p{L}/u.test(whole.slice(at + all.length)) ? " " : "";
  };
  const kept = (all: string, at: number, whole: string) => {
    // "Hazelnut syrup, no plain".
    if (/\b(?:no|not|without|except)\s*$/i.test(whole.slice(0, at))) return all;
    return drop(all, at, whole);
  };
  const left = text
    .replace(NO_FLAVORED, (all: string, at: number, whole: string) => {
      const next = new RegExp(`^\\s+${KIND}\\b`, "i").exec(whole.slice(at + all.length))?.[0];
      // "No flavored coffee": the kind goes with it, unless it's all they named.
      if (next && new RegExp(`\\b${KIND}\\b`, "i").test(whole.slice(0, at))) { found = true; kind = next.trim(); return `\uf8f0${next.length}\uf8f0`; }
      return drop(all, at, whole);
    })
    .replace(/\uf8f0(\d+)\uf8f0(\s*[^\s,;.!?]+)/g, "")
    .replace(NO_FLAVORS, (_all: string, thing: string) => { found = true; kind ||= LAST_KIND.exec(thing)?.[1] ?? ""; return thing; })
    .replace(UNFLAVORED, kept)
    .replace(PLAIN_ONLY, kept)
    .replace(PLAIN, kept);
  return found && /\p{L}{2}/u.test(left) ? `${left.replace(/[\s,;.!?]+$/, "")}, no flavored${kind ? ` ${single(kind)}` : ""}` : text;
}
const single = (word: string) => word.toLowerCase().replace(/(?:(mix)es|s)$/, "$1");
