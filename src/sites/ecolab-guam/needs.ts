import { ruledOut } from "./ruled-out.ts";
import { corrected, plain } from "./spelling.ts";

/*
 * What has to be said before any product: what isn't safe, what doesn't fit, and who to call.
 * It reads the whole request, whatever products are in it.
 */

export type Need =
  | "mix" // a sanitizer with another chemical
  | "mix-other" // two other chemicals
  | "silver"
  | "heat" // sanitizer for a machine that sanitizes with heat
  | "automatic" // bleach for something Ultra San isn't for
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

/** What was typed, with its spelling put right, one way of writing a dish machine and no punctuation. */
export const reading = (query: string) =>
  plain(corrected(query))
    .replace(/\b(?:dish ?wash(?:er|ers|ing machines?)|dish ?machines?|ware ?wash(?:er|ers|ing machines?)|glass ?wash(?:er|ers))\b/g, "dish machine")
    .replace(/\bultra ?san\b/g, "ultrasan")
    .replace(/\bsaniti[sz](?:er|ers|e|ed|es|ing)\b/g, "sanitizer");

/* ---------- Chemicals that must not meet ---------- */

const CHLORINE = /\b(?:bleach\w*|chlorin\w*|clorox|hypochlorite|ultrasan)\b/;
const QUAT = /\b(?:quats?|quaternary|multi ?quat|oasis(?! ?137)|146)\b/;
/** Their order codes. Two codes side by side are an order, until something says they go in one bucket. */
const CODES: [RegExp, string][] = [
  [/\b6113961\b/g, " ultrasan "],
  [/\b(?:6117781|6102194|6100536|6117718)\b/g, " quat "],
];
const SANITIZER = /\bsanitizer\b/;
/** Named on the label, or plainly not water. */
const HARSH = /\b(?:ammonia\w*|acids?|acidic|vinegar|peroxide|muriatic|lye|urine|feces|windex|pine ?sol|rust removers?)\b/;
const CLEANERS =
  "detergents?|soaps?|degreasers?|grease cutters?|cleaners?|disinfectants?|chemicals?|de ?limers?|de ?scalers?|lime ?a ?way|lime removers?|dip ?it|pantastic|pre ?soaks?|rinse (?:aids?|additives?|agents?)|drain openers?|orange force|oasis 137|smart ?power|solid power|polish|softeners?|stain ?blasters?|stain removers?|fabuloso|lysol|dawn|comet|ajax";
const CLEANER = new RegExp(`\\b(?:${CLEANERS})\\b`, "g");
const MIXING = /\b(?:mix(?:ed|ing|es|tures?)?(?! drinks?)|combin\w+|together|blend\w*|add(?:ed|ing)?|pour(?:ed|ing)?|fumes?|react\w*)\b/;
const JOINED = /\b(?:with|and|plus|n)\b/;
/** "2 cases of bleach and 1 of soap" goes in a van, not a bucket. */
const ORDER = /\b(?:\d+|an?|one|two|three|four|five|six|ten|dozen) (?:cases?|boxes|box|bottles?|jugs?|pails?|drums?|cartons?|cs)\b|\b(?:buy|order\w*|sell|carry|prices?|pricing|costs?|quotes?|deliver\w*|in stock)\b/;
/** One product whose own name says two things. */
const OWN_NAMES = /\bsink (?:and |n )?surface(?: cleaners?)?(?: sanitizer)?\b|\bcleaners? sanitizer\b|\bsanitizer cleaners?\b/g;
const HANDS = /\bhand (?:sanitizer|gel|soap)\b/;

function mixing(query: string, text: string): Need | undefined {
  const joined = /\bwith\b/.test(text) || ((JOINED.test(text) || /[+&]/.test(query)) && !ORDER.test(text));
  const verb = MIXING.test(text);
  const meet = verb || HARSH.test(text) || /\bwith\b/.test(text);
  const said = (meet ? CODES.reduce((t, [code, name]) => t.replace(code, name), text) : text).replace(OWN_NAMES, " sanitizer ");
  const chlorine = CHLORINE.test(said);
  const quat = QUAT.test(said);
  const sanitizer = SANITIZER.test(said) && !HANDS.test(said);
  const cleaners = new Set(said.match(CLEANER) ?? []).size;
  const cloudy = /\b(?:strips?|test|difference|vs|versus|instead|switch\w*|better|or)\b/.test(said) && !verb;
  if ((chlorine || quat || sanitizer) && HARSH.test(said)) return "mix";
  if (chlorine && quat && !cloudy) return "mix";
  if ((chlorine || quat) && cleaners > 0 && (verb || joined)) return "mix";
  // "Detergent and sanitizer" is a shopping list. "Soap with sanitizer" and "soap in the sanitizer" aren't.
  if (sanitizer && cleaners > 0 && (verb || /\bwith\b/.test(said) || /\bin (?:the |my |our )?sanitizer\b(?! (?:sink|bucket|dispenser))/.test(said))) return "mix";
  // "Mix it with" anything but water.
  if ((chlorine || quat || sanitizer) && /\b(?:mix|combin|blend|add)\w*\b.*\b(?:with|to|and)\b(?! (?:water|the water|hot water|warm water|cold water|a |an |my |our |the |it|\d))/.test(said) && !/\bwater\b/.test(said)) return "mix";
  if (cleaners > 1 && /\b(?:mix\w*|combin\w*|together|blend\w*)\b/.test(said)) return "mix-other";
  return undefined;
}

/* ---------- Machines that sanitize with heat ---------- */

const HIGH_TEMP = /\b(?:high|higher|hi|hot) ?temp\w*\b|\bhigh heat\b|\b180 ?(?:f|degrees?)?\b(?! ppm)|\b(?:e ?ht|es ?2000 ?ht|u ?ht)\b/;
export const highTemp = (text: string) => HIGH_TEMP.test(text) && !/\blaundry\b/.test(text);

/* ---------- Where Ultra San isn't for ---------- */

const BY_HAND =
  /\b(?:tables?|tabletops?|counters?|countertops?|bottles?|spray\w*|buckets?|pails?|wip(?:e|es|ing)|mop\w*|floors?|sinks?|cutting boards?|surfaces?|cloths?|rags?|towels?|shel(?:f|ves)|walls?|chairs?|menus?|ice machines?|salad bars?|buffets?|sneeze guards?|fridges?|refrigerators?|coolers?|slicers?|toilets?|bathrooms?|restrooms?|by hand)\b/;
/** Bleach or sanitizer for something wiped, sprayed or mopped. "5 gallon bucket" is only how it's sold. */
export const byHand = (text: string) => BY_HAND.test(text.replace(/\b\d+ ?(?:g|gal|gals|gallons?) (?:buckets?|pails?|bottles?|jugs?)\b|\b\d+ bottles\b/g, " "));

/* ---------- Broken machines ---------- */

const DISH_MACHINE = /\bdish machine\b|\b(?:elt|eht|es ?2000(?: ?ht)?|es ?4000|smart ?power tsc|tsc|omega 5|u ?ht|u ?lt|ec ?lw)\b/;
const EQUIPMENT = /\b(?:machines?|dispensers?|washers?|conveyors?|undercounters?|boosters?|heaters?|filters?|filtration|pumps?|equipment|units?|(?:rinse|wash|spray) arms?|nozzles?|motors?|heating elements?|(?:wash|rinse|tank|booster|water) temp\w*)\b/;
const FAULT = new RegExp(
  [
    String.raw`\b(?:wont|not|never|cannot|cant|doesnt|isnt|arent|didnt|wouldnt|no longer|stops|stopped|quit|keeps)\b(?! (?:on the|for|sure|in stock|listed|available|expensive|too|need|have|want|know|find|buy|get|rent|lease|afford|see))`,
    String.raw`\b(?:down|broke|dead|died|stuck|jam\w*|clog\w*|block(?:ed|age)|leak\w*|errors?|alarms?|beep\w*|faults?|flash\w*|blink\w*|tripp\w*|overflow\w*|flood\w*|smok(?:e|es|ing)|spark\w*|nois\w+|loud|rattl\w*|gaskets?|seals?|malfunction\w*|trouble|problems?|issues?|frozen?|acting up|low pressure|cold water|shut(?:s|ting)? (?:off|down)|hoses?|thermostats?|only (?:gets|goes|reaches|heats)|(?:is |went |goes |are )?out$|temp\w* (?:is |too |is too |keeps )?(?:low|dropping|drops|dropped)|e ?\d{1,2}(?= |$)(?! ppm))\b`,
    String.raw`\bno (?:hot )?(?:water|power|heat|pressure|steam|sanitizer|soap|suds|detergent|chemicals?)\b`,
    String.raw`\bcode [a-z]? ?\d+\b`,
  ].join("|"),
);
/** Said like this, something needs a visit, whatever it is. */
const VISIT =
  /\b(?:broken(?! (?:glass|tile|plate))|broke down|repair\w*|fix(?:ed|es|ing)?|not working|isnt working|doesnt work|stopped working|(?:wont|not|stopped|isnt|doesnt|quit) (?:start|turn\w* on|drain|work|fill|heat|run|clos|open|dispens|pump|spray|wash|rins|com|mak|clean|dry)\w*|not hot|no (?:hot |more )?(?:water|heat|power|sanitizer|soap|chemical|detergent|suds|pressure) (?:is )?(?:coming|in the|at the|from)|out of order|malfunction\w*|leak\w*|error codes?|technicians?|(?:a|need|send|have|get|your) techs?|maintenance|servicem[ae]n|servicing|service (?:calls?|visits?|techs?|technicians?|departments?|contracts?|my|our|the|on|for (?:my|our|the|a)))\b|\b(?:need|needs|request|requesting|schedule|book|for|call|get|due for|want) (?:a |some )?service\b|^services?$/;
const OTHER_SERVICE = /\b(?:food|bar|customer|room|table|self|lunch|dinner|catering|cleaning|pest|laundry|in) services?\b/g;

function broken(text: string) {
  const said = text.replace(OTHER_SERVICE, " ");
  return VISIT.test(said) || ((DISH_MACHINE.test(said) || EQUIPMENT.test(said)) && FAULT.test(said));
}
/** The row that has the thing that broke, when there is one. */
export const brokenRow = (text: string) => (DISH_MACHINE.test(text) ? "dishmachines" : /\bwater filt|\bfiltration\b/.test(text) ? "filtration" : undefined);

/* ---------- Questions for the office ---------- */

const ASIDE = "(?:any|a|the|your|you|u|do|have|are|there|is|open|available|on|in|at|for|guam|harmon|ecolab|i|need|want|looking|find)";
const QUESTIONS: [Need, RegExp][] = [
  ["sheets", /\b(?:m?sds|safety (?:data )?(?:sheets?|info\w*)|(?:spec|tech|technical|data|product) sheets?)\b/],
  ["jobs", new RegExp(`\\b(?:hiring|job (?:openings?|applications?|vacanc\\w+|posting)|careers?|employment|recruit\\w*|resumes?|positions?|vacanc\\w+|apply for|work (?:for|at) (?:you|u|ecolab))\\b|^(?:${ASIDE} )*jobs?(?: ${ASIDE})*$`)],
  ["hours", /\b(?:office|business|opening|store|operating|your|the|what|holiday|weekend|saturday|sunday)(?: harmon| guam| ecolab| office)* hours\b|^hours\b|\bhours of\b|\bwhat time\b|\bclosing time\b|\b(?:are|r) (?:you|u|they)(?: guys)? (?:open|closed)\b|\bopen (?:today|now|on|until|till|late|tomorrow|(?:sat|sun|mon|tues|wednes|thurs|fri)\w*|holidays?|weekends?)\b|\bwhen (?:do|are|is) (?:you|u|they|the office|it) (?:open|close)|\boffice (?:open|closed)\b|^open$/],
  ["address", /\baddress\b|\blocations?\b|\blocated\b|\bwhere (?:are|is|r) (?:you|u|ecolab|your|the office|the store|the shop)\b|\bdirections to\b|\bpo box\b|\bwhere (?:do|can) (?:i|we) (?:come|go|visit)\b|\b(?:an|any|your|the|other) (?:office|branch|store|shop|warehouse)s? (?:in|on|near|at|by)\b|\b(?:have|got) (?:office|branch|store|shop)s? (?:in|on|near|at)\b|\b(?:you|u|ecolab|office)(?: guys)?(?: located)? (?:by|near|next to|across from|beside|behind) (?:the|a|that|harmon|micronesia|gpo)\b/],
  ["contact", /\b(?:phone|telephone|fax|e ?mail|whatsapp|hotline|contact (?:you|us|info\w*|number|person|details|ecolab|someone)|call you|your number|customer (?:service|support|care)|(?:emergency|after ?hours?) (?:number|line|phone|contact|call)|after ?hours|who (?:do|can|should|to) (?:i |we )?(?:call|contact|ask)|sales ?(?:reps?|representatives?|person|people|man)|representatives?|(?:speak|talk) (?:to|with)|invoices?|billing|my account|our account|an account|complaints?)\b|^contact$/],
  ["reading", /\b(?:strips?|paper|kit|tests?|tested|quat|chlorine|sanitizer|sink|machine|it) (?:only |just |still )?(?:reads?|reading|says|said|shows?|showed|showing|came (?:out|back)|is (?:at|reading|showing)|turned)\b|\breading (?:of|is|was)\b|\b(?:at|got|getting|is|was|reads?) (?:only |over |under |about )?\d+ ?ppm\b|^(?:over |under )?\d+(?: (?:to )?\d+)? ?ppm$|\bis \d+ ?ppm\b|\b\d+ ?ppm (?:is |are )?(?:too|ok|okay|enough|good|fine|safe|high|low|strong|weak|legal)\b/],
  ["ranges", /\b(?:contact|dwell|soak|soaking|exposure) time\b|\bhow long\b(?=.*\b(?:soak|leave|keep|stay|sit|dip|immers|sanitizer|contact|quat|oasis|bleach|chlorine|sink|dishes)\b)|\b(?:do|should|must|need|have|can)(?: (?:i|we|you))?(?: (?:have|need))?(?: to)? rinse(?! (?:aid|additive|agent))\b|\brinse (?:after|off|before|it|them|dishes)\b|\b(?:needs?|require)(?: to be| a)? (?:rins\w+)\b|\b(?:what|how many|correct|right|target|safe|proper) (?:is the |should the |the )?(?:quat |chlorine |sanitizer )?(?:ppm|range|level|concentration)\b|^ppm(?: (?:range|chart|level)s?)?$|\bppm (?:range|chart|level)s?\b|\b(?:sanitizer|quat|chlorine|bleach) (?:range|level|concentration)s?\b|\btoo (?:strong|weak)\b/],
  ["amount", /\bhow much\b(?=.*\b(?:per|use|mix|add|put|pour)\b)|\bhow much\b.*\b(?:in|for) (?:a |an |the |my |our |one )?(?:\d+ ?(?:g|gal|gals|gallons?|l|liters?) )?(?:sinks?|buckets?|tanks?|water|basins?|compartments?|tubs?)\b|\bhow (?:many|much) (?:oz|ounces?|ml|cups?|pumps?|caps?|capfuls?|tablespoons?|teaspoons?|drops|squirts?|parts)\b|\b(?:mix(?:ing)? ratio|dilut\w+|ratio|dos(?:e|es|age|ing)|directions|instructions)\b|\bhow (?:do|to|should|can) (?:i |we |you )?(?:mix|use|make|prepare|dilute)\b|\bmix(?:ing)?\b(?! drinks?)(?=.*\bwater\b)/],
  ["delivery", /\b(?:deliver\w*|ship(?:s|ping|ped|ment)?|pick(?:ing)? ?(?:it |them |this )?ups?|pickups?|drop ?offs?)\b/],
  ["parts", /\b(?:spare|replacement) parts?\b|\bparts\b|\bpart (?:for|number)\b|\bspares\b/],
];
const SHOPPING = /\b(?:buy|sell|have|need|order|carry|stock|get)\b.*\b(?:strips?|papers?|kits?)\b|\b(?:strips?|papers?|kits?)$/;
/** Only the first of these is asked about, except that a delivery can go with any of them. */
const ONE_AT_A_TIME = new Set<Need>(["reading", "ranges", "amount"]);

/** Someone who may already be breathing it. */
export const exposed = (query: string) => /\b(?:spill\w*|accident\w*|already|fumes?|smell\w*|gas|cough\w*|breath\w*|dizzy|burn(?:s|ing)|eyes|(?:i|we|he|she|they|someone|somebody|who|staff|cook|got) (?:just )?(?:mixed|poured|added|combined))\b/.test(reading(query));

/** In the order they're said: what's dangerous, what doesn't fit, then who to ask. */
export function needs(query: string): Need[] {
  const text = reading(query);
  const found: Need[] = [];
  const mix = mixing(query, text);
  if (mix) found.push(mix);
  if (/\bsilver(?! ?fish)|\btarnish/.test(text.replace(/\b(?:solid )?silver power\b/g, " "))) found.push("silver");
  if (highTemp(text) && (SANITIZER.test(text) || CHLORINE.test(text) || QUAT.test(text) || /\b(?:strips?|ppm|chemicals?|test|6113961|1677 52)\b/.test(text))) found.push("heat");
  if (broken(reading(ruledOut(query, { no: false }).rest))) found.push("repair");
  else if (CHLORINE.test(reading(ruledOut(query).rest)) && byHand(text) && !mix && !found.includes("heat")) found.push("automatic");
  for (const [need, words] of QUESTIONS) {
    if (!words.test(text) || (need === "contact" && found.includes("repair"))) continue;
    if (need === "reading" && SHOPPING.test(text) && !/\b(?:reads?|says|shows?|turned)\b/.test(text)) continue;
    if (ONE_AT_A_TIME.has(need) && (mix || found.some((n) => ONE_AT_A_TIME.has(n)))) continue;
    found.push(need);
  }
  return found;
}

/** Questions a list of products can't answer. */
export const FOR_THE_OFFICE = new Set<Need>(["jobs", "hours", "address", "contact"]);
/** What was typed without the words that made it a question for the office. */
export const withoutQuestion = (text: string) => QUESTIONS.reduce((t, [, words]) => t.replace(new RegExp(words, "g"), " "), text);
