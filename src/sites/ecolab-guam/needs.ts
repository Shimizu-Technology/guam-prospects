import { ENDS, endEach, ruledOut } from "./ruled-out.ts";
import { danger, reading } from "./safety.ts";

/*
 * What to say before the products: what isn't safe (safety.ts), what doesn't fit, and who to call. It
 * reads the whole request and changes nothing in it.
 */

export type Need =
  | "hurt" // splashed, swallowed or breathed in, or already mixed
  | "spill"
  | "mix"
  | "emergency" // wants the emergency number
  | "silver"
  | "heat" // sanitizer for a machine that sanitizes with heat
  | "counter" // chlorine for something wiped, sprayed or mopped
  | "sink" // chlorine for the third sink
  | "repair"
  | "sheets" // safety data sheets
  | "jobs"
  | "hours"
  | "address"
  | "contact"
  | "reading" // "my strip reads 0"
  | "ranges" // contact time, rinsing, ppm
  | "amount" // how much to use
  | "delivery"
  | "parts";

const CHLORINE = /\b(?:bleach\w*|chlorin\w*|clorox|hypochlorite|ultrasan)\b/;
const QUAT = /\b(?:quats?|quaternary|multi ?quat|oasis(?! ?137)|146)\b/;
const SANITIZER = /\bsanitizer\b/;

/* ---------- What doesn't fit ---------- */

const HIGH_TEMP = /\b(?:high|higher|hi|hot) ?temp\w*\b|\bhigh heat\b|\b180 ?(?:f|degrees?)?\b(?! ppm)|\b(?:e ?ht|es ?2000 ?ht|u ?ht)\b/;
/** With both kinds of machine in one order, each item says which it's for. */
const LOW_TEMP = /\blow(?:er)? ?temp\w*\b/;
export const highTemp = (text: string) => HIGH_TEMP.test(text) && !/\blaundry\b/.test(text);

const BY_HAND =
  /\b(?:soft ?serve|ice cream machines?|compartments?|tables?|tabletops?|counters?|countertops?|bottles?|spray\w*|buckets?|pails?|wip(?:e|es|ing)|mop\w*|floors?|sinks?|cutting boards?|surfaces?|cloths?|rags?|shel(?:f|ves)|walls?|chairs?|menus?|ice machines?|salad bars?|buffets?|sneeze guards?|fridges?|refrigerators?|coolers?|slicers?|toilets?|bathrooms?|restrooms?|by hand)\b/;
/** "5 gallon bucket" and "2 pails" are only how it's sold. */
export const byHand = (text: string) => BY_HAND.test(text.replace(/\bon (?:my|our|the|your) shel(?:f|ves)\b/g, " ").replace(/\b(?:\d+|one|two|three|four|five|six) ?(?:g|gal|gals|gallons?)? ?(?:buckets?|pails?|bottles?|jugs?)\b|\bpails? of\b/g, " "));

/** "4 oasis 2 orange force 1 stainless": every number starts a line, when there's more than one and nothing is measured. */
const STARTS = /(?<![\p{L}\p{N}.,/×x#-]|\bomega )(?!1(?:46|37)\b)\d{1,3}\s+(?!(?:x|by|and|or|for|with|the|to|per|gals?|gallons?|oz|ounces?|ppm|lbs?|inch(?:es)?|lit(?:er|re)s?|comp(?:artments?)?|bays?|basins?|sinks?|racks?|doors?|tanks?|degrees?|people|persons?|guests?|(?:bath|rest)?rooms?|kitchens?|restaurants?|stores?|machines?|days?|weeks?|months?|years?|percent|cases?|cs|ctns?|cartons?|boxe?s?|bx|ea|each|pcs|pieces?|packs?|pks?|pails?|buckets?|drums?|jugs?|bottles?|rolls?|dozens?|dz|doz)\b)(?=\p{L}{3})/giu;
/** The same, with what it comes in: "1 case of blue towel 1 case dry wipes 1 pail bleach". */
const CASES = /(?<![\p{L}\p{N}.,/×x#-])\d{1,3}\s*(?:cases?|cs|ctns?|cartons?|boxe?s?|bx|packs?|pks?|pails?|buckets?|drums?|jugs?|bottles?|rolls?)\s+(?:of\s+)?(?=\p{L}{3})/giu;
/** "Hand soap (2) sanitizer (4)", "(2) hand soap (4) sanitizer": how many, beside its item. Not "Oasis (146)". */
const IN_BRACKETS = /\(\s*(?:x\s?|qty\.?:?\s?)?(?!1(?:46|37)\b)(\d{1,3})\s?x?\s*\)(?!\s*(?:(?:comp|bay|basin|rack|door|tank)\w*|sinks?\b(?! (?:and|&|n) surface)))/gi;
const bracketed = (typed: string) => (/^\W*\(\s*x?\d{1,3}\s?x?\s*\)\s*\p{L}/u.test(typed) ? typed.replace(IN_BRACKETS, " $1 ") : typed.replace(new RegExp(String.raw`(?<=\p{L}[™®]?\s*|\d\s)${IN_BRACKETS.source}(\s*(?=\p{L}))?`, "giu"), (_, many: string, more?: string) => ` x${many}${more === undefined ? "" : "\n"}`));
export function eachNumber(asked: string) {
  const typed = bracketed(asked);
  if (typed.includes("\n") && !asked.includes("\n")) return typed;
  const text = typed.replace(/\s*\b(?:qty|quantity)\b\.?\s*:?\s*(?=\d{1,4}\b)/gi, " x").replace(ENDS, "$1\n");
  const ended = endEach(text);
  if (ended !== text) return ended;
  if (text.includes("\n") && !typed.includes("\n")) return text;
  const each = [STARTS, CASES].find((x) => [...text.matchAll(x)].length > 1);
  if (!each) return text;
  const starts = [...text.matchAll(each)];
  return !/\p{L}/u.test(text.slice(0, starts[0]!.index).replace(/\b(?:i|we|need|want|order|send|get|me|us|please|pls|hi|hello|reorder)\b/giu, "")) ? text.replace(each, "\n$&") : text;
}
/* ---------- Broken machines ---------- */

const DISH_MACHINE = /\bdish machine\b|\b(?:elt|eht|es ?2000(?: ?ht)?|es ?4000|smart ?power tsc|tsc|omega 5|u ?ht|u ?lt|ec ?lw)\b/;
const EQUIPMENT = /\b(?:machines?|dispensers?|washers?|conveyors?|undercounters?|boosters?|heaters?|filters?|filtration|pumps?|equipment|units?|(?:rinse|wash|spray) arms?|nozzles?|motors?|heating elements?|(?:wash|rinse|tank|booster|water) temp\w*)\b/;
const FAULT = new RegExp(
  [
    String.raw`\b(?:wont|not|never|cannot|cant|doesnt|isnt|arent|didnt|wouldnt|no longer|stops|stopped|quit|keeps)\b(?! (?:one of|liquid|powder|solid|gel|on the|for|sure|in stock|listed|available|expensive|too|need|have|want|know|find|buy|get|rent|lease|afford|see))`,
    String.raw`\b(?:down|broke|dead|died|stuck|jam\w*|clog\w*|block(?:ed|age)|leak\w*|errors?|alarms?|beep\w*|faults?|flash\w*|blink\w*|tripp\w*|overflow\w*|flood\w*|f[ae]ll(?:en)? off|came off|snapped|cracked|smok(?:e|es|ing)|spark\w*|nois\w+|loud|rattl\w*|gaskets?|seals?|malfunction\w*|trouble|problems?|issues?|frozen?|acting up|low pressure|cold water(?! (?:glass|wash|laundry|detergent|soap|machine|dish))|shut(?:s|ting)? (?:off|down)|hoses?|thermostats?|only (?:gets|goes|reaches|heats)|(?:is |went |goes |are )?out$|temp\w* (?:is |too |is too |keeps )?(?:low|dropping|drops|dropped)|e ?\d{1,2}(?= |$)(?! ppm))\b`,
    String.raw`\bburn(?:t|ing) (?:\w+ )?(?:smells?|odou?rs?)\b|\bsmell(?:s|ing|ed)? (?:like )?(?:its |it is |something )?burn(?:t|ing)?\b`,
    String.raw`\bno (?:hot )?(?:water(?! (?:filt|treat|soften))|power|heat|pressure|steam|sanitizer|soap|suds|detergent|chemicals?)\b`,
    String.raw`\bcode [a-z]? ?\d+\b`,
  ].join("|"),
);
/** "Dish machine detergent, no sanitizer" is an order. */
const GOODS = String.raw`dish machine (?:detergent|soap|chemicals?|sanitizer|presoak|rinse (?:aid|additive|agent))`;
const LEFT_OUT = String.raw`(?:(?:and|but|with) )?no (?:sanitizer|soap|detergent|chemicals?)`;
const AN_ORDER = new RegExp(`^(?:.* )?${GOODS} ${LEFT_OUT}$|^${LEFT_OUT} (?:.* )?${GOODS}$`);
/** Said like this, something needs a visit, whatever it is. */
const VISIT =
  /\b(?:broken(?! (?:glass|tile|plate))|broke down|repair\w*|fix(?:ed|es|ing)?|not working|isnt working|doesnt work|stopped working|(?:wont|not|stopped|isnt|doesnt|quit) (?:start|turn\w* on|drain|work|fill|heat|run|clos|open|dispens|pump|spray|wash|rins|com(?!\w* (?:off|out|clean))|mak|clean|dry)\w*|not hot|no (?:hot |more )?(?:water|heat|power|sanitizer|soap|chemical|detergent|suds|pressure) (?:is )?(?:coming|in the|at the|from)|out of order|malfunction\w*|leak\w*|error codes?|technicians?|(?:a|need|send|have|get|your) techs?|techs? (?:needed|asap|please)|maintenance|servicem[ae]n|servicing|service (?:calls?|visits?|techs?|technicians?|departments?|contracts?|my|our|the|on|for (?:my|our|the|a)))\b|\b(?:need|needs|request|requesting|schedule|book|for|call|get|due for|want) (?:a |some )?service\b|^services?$/;
const OTHER_SERVICE = /\b(?:food|bar|customer|room|table|self|lunch|dinner|catering|cleaning|pest|laundry|in) services?\b/g;

/** "Hand soap only, no sanitizer or dispensers", "soap, no dispensers or sanitizer": a list of what they don't want. "No soap from the dispenser" is a fault. */
const STUFF = String.raw`(?:(?:hand|foam|dish|wall|touch ?free|automatic|soap|sanitizer) )*(?:sanitizer|soap|detergents?|chemicals?|dispensers?|machines?|equipment|pumps?|filters?|rinse aid|presoak|wipes?|towels?|strips?)`;
const NOT_WANTED = new RegExp(String.raw`\b(?:no|not|without|skip) (?:the |any )?${STUFF}(?: (?:(?:and|or|nor) )?(?:no )?(?:the |any )?${STUFF})+(?= *$| (?:please|pls|thanks?|just|only|need|and|for)\b)`, "g");
/** "Dispensers only, no soap." */
const ONLY_NO = new RegExp(String.raw`\b(?:only|just)\b(?: \w+){0,4} (?:no|not|without) (?:the |any )?${STUFF}(?= *$| (?:please|pls|thanks?)\b)`, "g");

function broken(text: string) {
  // "Hand soap that won't dry skin."
  const said = text.replace(NOT_WANTED, " ").replace(/\bstains?\b.*\b(?:any|a) fix\b/g, "stains").replace(ONLY_NO, (all) => all.replace(/ (?:no|not|without) .*$/, " ")).replace(OTHER_SERVICE, " ").replace(/\b(?:isnt|not|wont|doesnt) cut(?:ting)? it\b/g, " ").replace(/\b(?:wont|doesnt|dont|not|isnt) dry(?:s|ing)? (?:out )?(?:\w+ ){0,2}?(?:skin|hands?)\b/g, " ");
  return VISIT.test(said) || ((DISH_MACHINE.test(said) || EQUIPMENT.test(said)) && !AN_ORDER.test(said) && FAULT.test(said));
}
/** The row that has the thing that broke, when there is one. */
export const brokenRow = (text: string) => (DISH_MACHINE.test(text) ? "dishmachines" : /\bwater filt|\bfiltration\b/.test(text) ? "filtration" : undefined);

/* ---------- Questions for the office ---------- */

const ASIDE = "(?:any|a|the|your|you|u|do|have|are|there|is|open|available|on|in|at|for|guam|harmon|ecolab|i|need|want|looking|find)";
const QUESTIONS: [Need, RegExp][] = [
  ["sheets", /\b(?:m?sds|safety (?:data )?(?:sheets?|info\w*)|(?:spec|tech|technical|data|product) sheets?)\b/],
  ["jobs", new RegExp(`\\b(?:hiring|(?:summer|part time|full time) jobs?|jobs? (?:at|with) (?:you|u|ecolab)|job (?:openings?|applications?|vacanc\\w+|posting)|careers?|employment|recruit\\w*|resumes?|positions?|vacanc\\w+|apply for|work (?:for|at) (?:you|u|ecolab))\\b|^(?:${ASIDE} )*jobs?(?: ${ASIDE})*$`)],
  ["hours", /\b(?:office|business|opening|store|operating|harmon|guam|ecolab|your|the|what|holiday|weekend|saturday|sunday)(?: harmon| guam| ecolab| office)* hours\b|^hours\b|\bhours of\b|\bwhat time\b|\bclosing time\b|\b(?:are|r) (?:you|u|they)(?: guys)? (?:open|closed)\b|\bopen (?:today|now|on|until|till|late|tomorrow|(?:sat|sun|mon|tues|wednes|thurs|fri)\w*|holidays?|weekends?)\b|\bwhen (?:do|are|is) (?:you|u|they|the office|it) (?:open|close)|\boffice (?:open|closed)\b|\bclosed (?:on|for|today|tomorrow|during)\b|^open$/],
  ["address", /\baddress\b|(?<!\b(?:our|my|new|this|same|other|second) )\blocations?\b|\blocated\b|\bwhere (?:are|is|r) (?:you|u|ecolab|your|the office|the store|the shop)\b|\bdirections\b(?! (?:for|on)\b)|\bpo box\b|\bwhere (?:do|can) (?:i|we) (?:come|go|visit)\b|\b(?:an|any|your|the|other) (?:office|branch|store|shop|warehouse)s? (?:in|on|near|at|by)\b|\b(?:have|got) (?:an? |any |another )?(?:office|branch|store|shop)s? (?:in|on|near|at)\b|\b(?:you|u|ecolab|office)(?: guys)?(?: located)? (?:by|near|next to|across from|beside|behind) (?:the|a|that|harmon|micronesia|gpo)\b/],
  ["contact", /\b(?:phone|telephone|fax|e ?mail|whatsapp|hotline|contact (?:you|us|info\w*|number|person|details|ecolab|someone)|call you|your number|customer (?:service|support|care)|(?:emergency|after ?hours?) (?:number|line|phone|contact|call)|after ?hours|(?<!\b(?:fl(?:y|ies)|roach\w*|cockroach\w*|ants?|rats?|mice|mouse|bugs?|termites?|pests?)\b.*)who (?:do|can|should|to) (?:i |we )?(?:call|contact|ask)|(?:your|our|a|the|my) reps?|sales ?(?:reps?|representatives?|person|people|man)|representatives?|(?:speak|talk) (?:to|with)|invoices?|billing|receipts?|refunds?|credit memos?|(?:past due|overdue|unpaid) \w+|(?:account|billing|monthly|my|our|last) statements?|statements? (?:for|of)|(?:pay|paying) (?:by|with|online|on|my|our|the)|(?:take|accept) (?:credit |debit )?(?:cards?|cash|checks?)|credit cards?|payment (?:terms?|options?|methods?|plans?)|net ?30|my account|our account|an account|complaints?)\b|^contact$/],
  ["reading", /\b(?:quats?|chlorine|bleach|clorox|ultrasan|oasis 146|oasis|sanitizer|third sink|sink) (?:sanitizer )?(?:is )?(?:at |is |level )?\d+ ?ppm\b|\b\d+ ?ppm (?:of )?(?:quat|chlorine|bleach|sanitizer|oasis)\b|\b(?:strips?|paper|kit|tests?|tested|quat|chlorine|sanitizer|sink|machine|it) (?:only |just |still )?(?:reads?|reading|says|said|shows?|showed|showing|came (?:out|back)|is (?:at|reading|showing)|turned)\b|\breading (?:of|is|was)\b|\b(?:at|got|getting|is|was|reads?) (?:only |over |under |about )?\d+ ?ppm\b|^(?:over |under )?\d+(?: (?:to )?\d+)? ?ppm$|\b(?:is|does|do) \d+ ?ppm\b|\b\d+ ?ppm (?:is |are )?(?:too|ok|okay|enough|good|fine|safe|high|low|strong|weak|legal)\b/],
  ["ranges", /\b(?:wall|sink|sanitizer|ppm|dish pit) (?:charts?|posters?|signs?)\b|\blog ?sheets?\b|\b(?:contact|dwell|soak|soaking|exposure) time\b|\bhow long\b(?!.*\b(?:expir\w+|shelf|last|good for)\b)(?=.*\b(?:soak|leave|keep|stay|sit|dip|immers|sanitizer|contact|quat|oasis|bleach|chlorine|sink|dishes)\b)|\b(?:do|should|must|need|have|can)(?: (?:i|we|you))?(?: (?:have|need))?(?: to)? rinse(?! (?:aid|additive|agent))\b|\brinse (?:after|off|before|it|them|dishes)\b|\b(?:needs?|require)(?: to be| a)? (?:rins\w+)\b|\b(?:what|how many|correct|right|target|safe|proper) (?:is the |should the |the )?(?:quat |chlorine |sanitizer )?(?:ppm|range|level|concentration)\b|^ppm(?: (?:range|chart|level)s?)?$|\bppm (?:range|chart|level)s?\b|\b(?:sanitizer|quat|chlorine|bleach) (?:range|level|concentration)s?\b|\btoo (?:strong|weak)\b/],
  ["amount", /^how much$|\b(?:oz|ounces?|ml|cups?|pumps?|caps?) (?:per|a|to a) (?:gal|gallon|liter|sink|bucket)\b|\bhow much\b(?=.*\b(?:per|use|mix|add|put|pour)\b)|\bhow much\b.*\b(?:in|for) (?:a |an |the |my |our |one )?(?:\d+ ?(?:g|gal|gals|gallons?|l|liters?) )?(?:sinks?|buckets?|tanks?|water|basins?|compartments?|tubs?)\b|\bhow (?:many|much) (?:oz|ounces?|ml|cups?|pumps?|caps?|capfuls?|tablespoons?|teaspoons?|drops|squirts?|parts)\b|\b(?:mix(?:ing)? ratio|dilut\w+|ratio|dos(?:e|es|age|ing)|(?:label|use|mixing) directions|directions (?:for|on)|instructions)\b|\bhow (?:do|to|should|can) (?:i |we |you )?(?:mix|use|make|prepare|dilute)\b|\bmix(?:ing)?\b(?! drinks?)(?=.*\bwater\b)/],
  ["delivery", /\b(?:send|bring)\b.* to (?:us|my|our|the|tumon|tamuning|dededo|yigo|hagatna|agana|barrigada|mangilao|yona|talofofo|inarajan|merizo|umatac|agat|piti|asan|sinajana|ordot|chalan|mongmong|toto|maite|harmon|saipan|tinian|rota)\b|\b(?:deliver\w*|ship(?:s|ping|ped|ment)?|pick(?:ing)? ?(?:it |them |this )?ups?|pickups?|drop ?offs?)\b/],
  ["parts", /\b(?:spare|replacement) parts?\b|\bparts\b|\bpart (?:for|number)\b|\bspares\b/],
];
const SHOPPING = /\b(?:buy|sell|have|need|order|carry|stock|get)\b.*\b(?:strips?|papers?|kits?)\b|\b(?:strips?|papers?|kits?)$/;
/** Only the first of these is asked about, except that a delivery can go with any of them. */
const ONE_AT_A_TIME = new Set<Need>(["reading", "ranges", "amount"]);

/** In the order they're said: what's dangerous, what doesn't fit, then who to ask. */
export function needs(query: string): Need[] {
  // "The bleach smell is too strong" isn't about its strength in the sink.
  const text = reading(query).replace(/\bsmells? (?:\w+ ){0,3}too (?:strong|much)\b/g, "smell");
  const found: Need[] = [];
  // Nothing else is said beside these.
  const first = danger(query);
  if (first) return [first.need];
  if (/\bsilver(?! ?fish)|\btarnish/.test(text.replace(/\b(?:solid )?silver power\b/g, " "))) found.push("silver");
  if (highTemp(text) && !LOW_TEMP.test(text) && (SANITIZER.test(text) || CHLORINE.test(text) || QUAT.test(text) || /\b(?:strips?|ppm|chemicals?|test|1677 52)\b/.test(text))) found.push("heat");
  if (broken(reading(ruledOut(query, { no: false }).rest))) found.push("repair");
  else if (!found.includes("heat")) {
    // In a list, only the item that says chlorine counts.
    const item = eachNumber(ruledOut(query).rest).split(/[,;\n+]|\s(?:and|&|or)\s/).map(reading).find((t) => CHLORINE.test(t) && byHand(t));
    if (item) found.push(byHand(item.replace(/\b(?:sinks?|compartments?)\b/g, " ")) ? "counter" : "sink");
  }
  for (const [need, words] of QUESTIONS) {
    if (!words.test(text) || (need === "contact" && found.includes("repair"))) continue;
    if (need === "reading" && SHOPPING.test(text) && !/\b(?:reads?|says|shows?|turned)\b/.test(text)) continue;
    if (ONE_AT_A_TIME.has(need) && found.some((n) => ONE_AT_A_TIME.has(n))) continue;
    found.push(need);
  }
  return found;
}

/** Questions a list of products can't answer. Only what's named is listed beside them. */
/** About what was already bought, whatever it names. */
const PAST = /\b(?:invoices?|receipts?|refunds?|statements?|bills?|billing|billed|charged|credit memos?|payments?|paid)\b(?=.*\b(?:for|on|of|from|last|my|our|copy|wrong|twice)\b)|\b(?:copy|copies) of (?:my|our|the|an?) (?:\w+ )?(?:invoices?|receipts?|statements?|bills?)\b/;
const BUYING = /\b(?:order|need|want|send(?! (?:me |us )?(?:a |an |the |my |our |another )?(?:copy|invoice|receipt|statement|bill))|deliver|buy|reorder)\b/;
export const aboutPaid = (query: string) => PAST.test(reading(query)) && !BUYING.test(reading(query));

export const FOR_THE_OFFICE = new Set<Need>(["hurt", "spill", "mix", "emergency", "jobs", "hours", "address", "contact", "reading"]);
