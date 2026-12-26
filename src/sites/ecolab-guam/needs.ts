import { ruledOut } from "./ruled-out.ts";
import { corrected, plain } from "./spelling.ts";

/*
 * What to say before the products: what isn't safe, what doesn't fit, and who to call. It reads the
 * whole request and changes nothing in it. It can't catch every dangerous question, so "Never mix
 * chemicals" and what to do after a splash are always above the results, whatever is typed.
 */

export type Need =
  | "hurt" // splashed, swallowed or breathed in, or already mixed
  | "mix"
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

/** What was typed, with its spelling put right, one way of writing a dish machine and no punctuation. */
export const reading = (query: string) =>
  plain(corrected(query))
    .replace(/\b(?:dish ?wash(?:er|ers|ing machines?)|dish ?machines?|ware ?wash(?:er|ers|ing machines?)|glass ?wash(?:er|ers))\b/g, "dish machine")
    .replace(/\bultra ?san\b|\b6113961\b/g, "ultrasan")
    .replace(/\b(?:6117781|6102194|6100536|6117718)\b/g, "oasis 146")
    .replace(/\bsaniti[sz](?:er|ers|e|ed|es|ing)\b|\bsani\b/g, "sanitizer");

/* ---------- Chemicals that must not meet ---------- */

const CHLORINE = /\b(?:bleach\w*|chlorin\w*|clorox|hypochlorite|ultrasan)\b/;
const QUAT = /\b(?:quats?|quaternary|multi ?quat|oasis(?! ?137)|146)\b/;
const SANITIZER = /\bsanitizer\b/;

type Kind = "chlorine" | "quat" | "acid" | "ammonia" | "peroxide" | "lye" | "sanitizer" | "cleaner" | "degreaser" | "detergent" | "mild";
/** Things on this page by name, longest first. Two of them with "and" are only an order. */
const NAMED: [Kind, RegExp][] = [
  ["acid", /\b(?:sink (?:and |n )?surface(?: cleaner)?(?: sanitizer)?|(?:solid )?lime ?a ?way(?: de ?limer)?|610204[678])\b/g],
  ["chlorine", /\bultrasan(?: (?:chlorine|bleach))?(?: sanitizer)?\b/g],
  ["quat", /\b(?:oasis(?! ?137)(?: ?146)?(?: (?:multi ?)?quat)?|multi ?quat)(?: sanitizer)?\b/g],
  ["degreaser", /\b(?:orange force(?: oasis 137)?|oasis 137)(?: degreaser)?\b|\b(?:6100463|6114559)\b/g],
  ["detergent", /\b(?:smart ?power|solid power(?: xl)?|solid brilliance|pantastic|dip ?it(?: xp)?|solid silver power|scout|(?:liquid )?bar glass detergent|aquanomic(?: 2 0)?(?: low temp| biocare solid)?(?: laundry)?|bio ?care(?: solid)?(?: laundry)?|stain ?blaster|6102322)(?: (?:detergent|presoak|stain remover|rinse (?:aid|additive|agent)))?\b/g],
  ["cleaner", /\bstainless(?: steel)? (?:cleaner|polish)(?:(?: and)? polish)?\b|\b6100467\b/g],
  ["mild", /\b(?:foam )?hand (?:soaps?|sanitizer)\b/g],
];
const GENERIC: [Kind, RegExp][] = [
  ["lye", /\b(?:lye|caustic|drano|easy ?off|(?:drain|oven) (?:openers?|cleaners?))\b/g],
  ["acid", /\b(?:acids?|vinegar|muriatic|de ?lim(?:e|er|ers|ing)|de ?scal(?:e|er|ers|ing)|(?:lime|calcium|scale|rust)(?: scale)? removers?|clr)\b/g],
  ["chlorine", /\b(?:bleach\w*|chlorin\w*|clorox|hypochlorite)(?: (?:bleach|chlorine|sanitizer|cleaner|wipes?))*\b/g],
  ["quat", /\b(?:quats?|quaternary(?: ammonium)?)(?: sanitizer)?\b/g],
  ["ammonia", /\b(?:ammonia|windex)\b/g],
  ["peroxide", /\b(?:hydrogen )?peroxide\b/g],
  ["degreaser", /\bdegreasers?\b/g],
  ["cleaner", /\b(?:cleaners?(?: (?:and )?sanitizer)?|disinfectants?|fabuloso|lysol|pine ?sol|comet|ajax|simple green|mr clean)\b/g],
  ["mild", /\b(?:soaps?|dawn|(?:rubbing |isopropyl )?alcohol|polish|fabric softeners?|insecticides?|pesticides?|(?:bug|roach) spray)\b/g],
  ["detergent", /\b(?:detergents?|pre ?soaks?|rinse (?:aids?|additives?|agents?)|stain removers?)\b/g],
  ["sanitizer", /\bsanitizer\b/g],
];
/** Not a chemical: what holds it, what tests it, and drinks. */
const NOT_ONE =
  /\bhand wash\w*\b|\b(?:soap|sanitizer|detergent|chemical) (?:dispensers?|pumps?|buckets?)\b|\b(?:(?:chlorine|quat|bleach|sanitizer|test|and|or) )+(?:strips?|papers?|kits?)\b|\bmix(?:ed|ing)? (?:drinks?|orders?|ratios?|berr\w+|cases?)\b/g;
const MIXING = /\b(?:mix(?:ed|es|ing)?|combin(?:e|ed|es|ing)|blend(?:ed|ing)?|together|react\w*|same time)\b/;
/** Each ";" is a chemical that was named. */
const SIDE_BY_SIDE = /\b(?:with|after|before|then) (?:\w+ ){0,3};|\b(?:safe|safely|ok(?:ay)? to|is (?:it |that |this )?ok(?:ay)?|(?:can|could|should) (?:i|we|you|u) use)\b/;
const SHOPPING_FOR = /\b(?:prices?|pricing|cost|quote|order|reorder|buy|sell|need|carry|stock|deliver\w*|have|send|for|what|which)\b/;
const COUNTED = /\b(?:\d+|an?|one|two|three|four|five|six) ?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pails?|jugs?|bottles?|buckets?|drums?|packs?|pks?|pcs|rolls?)\b/g;

/** Every chemical named, by what it does to the others. */
function chemicals(text: string) {
  let left = text.replace(NOT_ONE, " ");
  const kinds = new Set<Kind>();
  const names = new Set<string>();
  let generic = false;
  for (const [list, plainly] of [[NAMED, false], [GENERIC, true]] as const) {
    for (const [kind, words] of list) {
      left = left.replace(words, (said: string) => {
        kinds.add(kind);
        names.add(said);
        generic ||= plainly;
        return " ; ";
      });
    }
  }
  return { kinds, two: names.size > 1, generic, left: left.replace(/\s+/g, " ") };
}

/** Keeps "bleach + cleaner" and "bleach, cleaner" as two things, and "sanitize it with bleach" as one. */
const apart = (query: string) => reading(query.replace(/\bsaniti[sz](?:e|es|ed|ing)\b/gi, "clean").replace(/[+&,;\n]/g, " and "));

/**
 * Bleach, chlorine or Ultra San beside anything else is taken for mixing, however it's joined. Two
 * products here by name ("Ultra San and Lime-A-Way") are an order, unless it says "with", "mix" or
 * "is it safe". So are two that are safer together, with an amount for each or a word like "need".
 */
function mixing(query: string): Need | undefined {
  const text = apart(query);
  const { kinds: named, two, left } = chemicals(text);
  const any = named.size > 0 || /\bchemicals?\b/.test(left);
  const pair = two || /\bchemicals?\b/.test(left) || (named.size > 0 && /\bwith (?!(?:hot |warm |cold |tap |the )*water\b)/.test(left));
  if (/\b(?:mixed|combined)\b/.test(left) && pair && !/\b(?:can|could|should|be|is|are|if|when|get|gets) (?:\w+ |; ){0,3}(?:mixed|combined)\b(?! by accident)/.test(left.replace(/\bif (?:i|we|you|someone|staff)\b/g, " "))) return "hurt";
  if (/\b(?:spill\w*|accident\w*|by mistake|mistakenly)\b/.test(left) && two) return "hurt";
  if (/\bfumes?\b/.test(left) && !/\b(?:hood|exhaust|cooking|grease|fryer|diesel) fumes?\b/.test(left)) return "hurt";
  if (/\b(?:breath\w*|cough\w*|dizzy|chok\w+|gas(?:sed|sing)?|vomit\w*)\b/.test(left) && any) return "hurt";
  if (pair && MIXING.test(left)) return "mix";
  // "Quat, not chlorine" names only one that's wanted.
  const { rest: wish, unread } = ruledOut(query);
  const { kinds, generic, left: rest } = chemicals(apart(wish));
  // "Ultra San, a low-temp sanitizer" is one thing. "Bleach and sanitizer" is two.
  if (!/[+&,;\n]|\b(?:and|with|or|plus|n)\b/i.test(query)) kinds.delete("sanitizer");
  // "Need a sanitizer, the owner is against bleach" isn't about putting them together.
  if (unread && !SIDE_BY_SIDE.test(rest) && !(["acid", "ammonia", "peroxide", "lye"] as const).some((k) => kinds.has(k))) return undefined;
  if (kinds.has("chlorine") && ((kinds.size > 1 && generic) || /\b(?:other|another|and|with|plus|any) (?:\w+ )?chemicals?\b/.test(rest))) return "mix";
  // "Soap and sanitizer" is for a sink of dishes.
  if (!kinds.has("chlorine")) kinds.delete("mild");
  if (kinds.size < 2) return undefined;

  const amounts = text.match(COUNTED)?.length ?? 0;
  if (amounts > 1) return undefined;
  if (SIDE_BY_SIDE.test(rest)) return "mix";
  if (!generic || amounts > 0 || /[,;\n]/.test(query) || SHOPPING_FOR.test(rest) || /\b(?:or|vs|versus|instead|replace|difference)\b/.test(rest)) return undefined;
  const risky = (["quat", "acid", "ammonia", "peroxide", "lye", "sanitizer"] as const).some((k) => kinds.has(k));
  return risky && /[+&]|\b(?:and|n|plus)\b/i.test(query) ? "mix" : undefined;
}

/** In someone's eye, mouth or lungs. */
const EXPOSED = new RegExp(
  [
    String.raw`\b(?:in|into|to|near) (?:(?:my|his|her|their|our|your|the|an?|someones|both) )?(?:\w+ )?(?:eyes?|mouth|lungs?|throat)\b`,
    String.raw`\b(?:in|on) (?:my|his|her|their|someones|the|a \w+s?) face\b|\b(?:splash\w*|spill\w*|spray\w*|squirt\w*|got)\b.*\bon (?:the )?face\b`,
    String.raw`\beyes? (?:are |is |r )?(?:burn\w*|hurt\w*|sting\w*|red|itch\w*|irritat\w*)\b|\b(?:burn\w*|stinging|red|irritated) eyes?\b`,
    String.raw`\b(?:swallow\w*|ingest\w*|inhal(?:ed?|ing)|drank|(?<!\b(?:food|ant|rat|roach) )poison(?:ed|ing)|poison control|(?:call|dial) 911|chemical burns?|passed out|unconscious)\b`,
    String.raw`\b(?:cant|cannot|couldnt|can not|not|hard to|hard time|trouble|difficulty|short of|shortness of) breath\w*\b|\bbreathed\b|\bbreathing (?:in|problems?|trouble|chemicals?|bleach|chlorine|fumes?)\b`,
    String.raw`\b(?:splash\w*|spill\w*|spray\w*|squirt\w*|got|burn\w*)\b.*\b(?:my|his|her|their|someones) (?:skin|hands?|arms?|legs?|foot|feet|face)\b`,
    String.raw`\b(?:splash\w*|spill\w*|spray\w*|squirt\w*) (?:on |in |by )?(?:me|him|her|myself|staff|someone)\b|\bskin (?:is )?burn\w*\b`,
  ].join("|"),
);

/* ---------- What doesn't fit ---------- */

const HIGH_TEMP = /\b(?:high|higher|hi|hot) ?temp\w*\b|\bhigh heat\b|\b180 ?(?:f|degrees?)?\b(?! ppm)|\b(?:e ?ht|es ?2000 ?ht|u ?ht)\b/;
export const highTemp = (text: string) => HIGH_TEMP.test(text) && !/\blaundry\b/.test(text);

const BY_HAND =
  /\b(?:soft ?serve|ice cream machines?|compartments?|tables?|tabletops?|counters?|countertops?|bottles?|spray\w*|buckets?|pails?|wip(?:e|es|ing)|mop\w*|floors?|sinks?|cutting boards?|surfaces?|cloths?|rags?|shel(?:f|ves)|walls?|chairs?|menus?|ice machines?|salad bars?|buffets?|sneeze guards?|fridges?|refrigerators?|coolers?|slicers?|toilets?|bathrooms?|restrooms?|by hand)\b/;
/** "5 gallon bucket" and "2 pails" are only how it's sold. */
export const byHand = (text: string) => BY_HAND.test(text.replace(/\b\d+ ?(?:g|gal|gals|gallons?)? ?(?:buckets?|pails?|bottles?|jugs?)\b|\bpails? of\b/g, " "));

/* ---------- Broken machines ---------- */

const DISH_MACHINE = /\bdish machine\b|\b(?:elt|eht|es ?2000(?: ?ht)?|es ?4000|smart ?power tsc|tsc|omega 5|u ?ht|u ?lt|ec ?lw)\b/;
const EQUIPMENT = /\b(?:machines?|dispensers?|washers?|conveyors?|undercounters?|boosters?|heaters?|filters?|filtration|pumps?|equipment|units?|(?:rinse|wash|spray) arms?|nozzles?|motors?|heating elements?|(?:wash|rinse|tank|booster|water) temp\w*)\b/;
const FAULT = new RegExp(
  [
    String.raw`\b(?:wont|not|never|cannot|cant|doesnt|isnt|arent|didnt|wouldnt|no longer|stops|stopped|quit|keeps)\b(?! (?:on the|for|sure|in stock|listed|available|expensive|too|need|have|want|know|find|buy|get|rent|lease|afford|see))`,
    String.raw`\b(?:down|broke|dead|died|stuck|jam\w*|clog\w*|block(?:ed|age)|leak\w*|errors?|alarms?|beep\w*|faults?|flash\w*|blink\w*|tripp\w*|overflow\w*|flood\w*|f[ae]ll(?:en)? off|came off|snapped|cracked|smok(?:e|es|ing)|spark\w*|nois\w+|loud|rattl\w*|gaskets?|seals?|malfunction\w*|trouble|problems?|issues?|frozen?|acting up|low pressure|cold water|shut(?:s|ting)? (?:off|down)|hoses?|thermostats?|only (?:gets|goes|reaches|heats)|(?:is |went |goes |are )?out$|temp\w* (?:is |too |is too |keeps )?(?:low|dropping|drops|dropped)|e ?\d{1,2}(?= |$)(?! ppm))\b`,
    String.raw`\bno (?:hot )?(?:water|power|heat|pressure|steam|sanitizer|soap|suds|detergent|chemicals?)\b`,
    String.raw`\bcode [a-z]? ?\d+\b`,
  ].join("|"),
);
/** Said like this, something needs a visit, whatever it is. */
const VISIT =
  /\b(?:broken(?! (?:glass|tile|plate))|broke down|repair\w*|fix(?:ed|es|ing)?|not working|isnt working|doesnt work|stopped working|(?:wont|not|stopped|isnt|doesnt|quit) (?:start|turn\w* on|drain|work|fill|heat|run|clos|open|dispens|pump|spray|wash|rins|com(?!\w* (?:off|out|clean))|mak|clean|dry)\w*|not hot|no (?:hot |more )?(?:water|heat|power|sanitizer|soap|chemical|detergent|suds|pressure) (?:is )?(?:coming|in the|at the|from)|out of order|malfunction\w*|leak\w*|error codes?|technicians?|(?:a|need|send|have|get|your) techs?|techs? (?:needed|asap|please)|maintenance|servicem[ae]n|servicing|service (?:calls?|visits?|techs?|technicians?|departments?|contracts?|my|our|the|on|for (?:my|our|the|a)))\b|\b(?:need|needs|request|requesting|schedule|book|for|call|get|due for|want) (?:a |some )?service\b|^services?$/;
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
  ["jobs", new RegExp(`\\b(?:hiring|(?:summer|part time|full time) jobs?|jobs? (?:at|with) (?:you|u|ecolab)|job (?:openings?|applications?|vacanc\\w+|posting)|careers?|employment|recruit\\w*|resumes?|positions?|vacanc\\w+|apply for|work (?:for|at) (?:you|u|ecolab))\\b|^(?:${ASIDE} )*jobs?(?: ${ASIDE})*$`)],
  ["hours", /\b(?:office|business|opening|store|operating|your|the|what|holiday|weekend|saturday|sunday)(?: harmon| guam| ecolab| office)* hours\b|^hours\b|\bhours of\b|\bwhat time\b|\bclosing time\b|\b(?:are|r) (?:you|u|they)(?: guys)? (?:open|closed)\b|\bopen (?:today|now|on|until|till|late|tomorrow|(?:sat|sun|mon|tues|wednes|thurs|fri)\w*|holidays?|weekends?)\b|\bwhen (?:do|are|is) (?:you|u|they|the office|it) (?:open|close)|\boffice (?:open|closed)\b|\bclosed (?:on|for|today|tomorrow|during)\b|^open$/],
  ["address", /\baddress\b|\blocations?\b|\blocated\b|\bwhere (?:are|is|r) (?:you|u|ecolab|your|the office|the store|the shop)\b|\bdirections\b(?! (?:for|on)\b)|\bpo box\b|\bwhere (?:do|can) (?:i|we) (?:come|go|visit)\b|\b(?:an|any|your|the|other) (?:office|branch|store|shop|warehouse)s? (?:in|on|near|at|by)\b|\b(?:have|got) (?:an? |any |another )?(?:office|branch|store|shop)s? (?:in|on|near|at)\b|\b(?:you|u|ecolab|office)(?: guys)?(?: located)? (?:by|near|next to|across from|beside|behind) (?:the|a|that|harmon|micronesia|gpo)\b/],
  ["contact", /\b(?:phone|telephone|fax|e ?mail|whatsapp|hotline|contact (?:you|us|info\w*|number|person|details|ecolab|someone)|call you|your number|customer (?:service|support|care)|(?:emergency|after ?hours?) (?:number|line|phone|contact|call)|after ?hours|who (?:do|can|should|to) (?:i |we )?(?:call|contact|ask)|(?:your|our|a|the|my) reps?|sales ?(?:reps?|representatives?|person|people|man)|representatives?|(?:speak|talk) (?:to|with)|invoices?|billing|my account|our account|an account|complaints?)\b|^contact$/],
  ["reading", /\b(?:strips?|paper|kit|tests?|tested|quat|chlorine|sanitizer|sink|machine|it) (?:only |just |still )?(?:reads?|reading|says|said|shows?|showed|showing|came (?:out|back)|is (?:at|reading|showing)|turned)\b|\breading (?:of|is|was)\b|\b(?:at|got|getting|is|was|reads?) (?:only |over |under |about )?\d+ ?ppm\b|^(?:over |under )?\d+(?: (?:to )?\d+)? ?ppm$|\b(?:is|does|do) \d+ ?ppm\b|\b\d+ ?ppm (?:is |are )?(?:too|ok|okay|enough|good|fine|safe|high|low|strong|weak|legal)\b/],
  ["ranges", /\b(?:contact|dwell|soak|soaking|exposure) time\b|\bhow long\b(?!.*\b(?:expir\w+|shelf|last|good for)\b)(?=.*\b(?:soak|leave|keep|stay|sit|dip|immers|sanitizer|contact|quat|oasis|bleach|chlorine|sink|dishes)\b)|\b(?:do|should|must|need|have|can)(?: (?:i|we|you))?(?: (?:have|need))?(?: to)? rinse(?! (?:aid|additive|agent))\b|\brinse (?:after|off|before|it|them|dishes)\b|\b(?:needs?|require)(?: to be| a)? (?:rins\w+)\b|\b(?:what|how many|correct|right|target|safe|proper) (?:is the |should the |the )?(?:quat |chlorine |sanitizer )?(?:ppm|range|level|concentration)\b|^ppm(?: (?:range|chart|level)s?)?$|\bppm (?:range|chart|level)s?\b|\b(?:sanitizer|quat|chlorine|bleach) (?:range|level|concentration)s?\b|\btoo (?:strong|weak)\b/],
  ["amount", /^how much$|\b(?:oz|ounces?|ml|cups?|pumps?|caps?) (?:per|a|to a) (?:gal|gallon|liter|sink|bucket)\b|\bhow much\b(?=.*\b(?:per|use|mix|add|put|pour)\b)|\bhow much\b.*\b(?:in|for) (?:a |an |the |my |our |one )?(?:\d+ ?(?:g|gal|gals|gallons?|l|liters?) )?(?:sinks?|buckets?|tanks?|water|basins?|compartments?|tubs?)\b|\bhow (?:many|much) (?:oz|ounces?|ml|cups?|pumps?|caps?|capfuls?|tablespoons?|teaspoons?|drops|squirts?|parts)\b|\b(?:mix(?:ing)? ratio|dilut\w+|ratio|dos(?:e|es|age|ing)|(?:label|use|mixing) directions|directions (?:for|on)|instructions)\b|\bhow (?:do|to|should|can) (?:i |we |you )?(?:mix|use|make|prepare|dilute)\b|\bmix(?:ing)?\b(?! drinks?)(?=.*\bwater\b)/],
  ["delivery", /\b(?:send|bring)\b.* to (?:us|my|our|the|tumon|tamuning|dededo|yigo|hagatna|agana|barrigada|mangilao|yona|talofofo|inarajan|merizo|umatac|agat|piti|asan|sinajana|ordot|chalan|mongmong|toto|maite|harmon|saipan|tinian|rota)\b|\b(?:deliver\w*|ship(?:s|ping|ped|ment)?|pick(?:ing)? ?(?:it |them |this )?ups?|pickups?|drop ?offs?)\b/],
  ["parts", /\b(?:spare|replacement) parts?\b|\bparts\b|\bpart (?:for|number)\b|\bspares\b/],
];
const SHOPPING = /\b(?:buy|sell|have|need|order|carry|stock|get)\b.*\b(?:strips?|papers?|kits?)\b|\b(?:strips?|papers?|kits?)$/;
/** Only the first of these is asked about, except that a delivery can go with any of them. */
const ONE_AT_A_TIME = new Set<Need>(["reading", "ranges", "amount"]);

/** In the order they're said: what's dangerous, what doesn't fit, then who to ask. */
export function needs(query: string): Need[] {
  const text = reading(query);
  const found: Need[] = [];
  // Nothing else is said beside these.
  if (EXPOSED.test(text)) return ["hurt"];
  const mix = mixing(query);
  if (mix) return [mix];
  if (/\bsilver(?! ?fish)|\btarnish/.test(text.replace(/\b(?:solid )?silver power\b/g, " "))) found.push("silver");
  if (highTemp(text) && (SANITIZER.test(text) || CHLORINE.test(text) || QUAT.test(text) || /\b(?:strips?|ppm|chemicals?|test|1677 52)\b/.test(text))) found.push("heat");
  if (broken(reading(ruledOut(query, { no: false }).rest))) found.push("repair");
  else if (!found.includes("heat")) {
    // In a list, only the item that says chlorine counts.
    const item = ruledOut(query).rest.split(/[,;\n]|\s(?:and|&|\+)\s/).map(reading).find((t) => CHLORINE.test(t) && byHand(t));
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
export const FOR_THE_OFFICE = new Set<Need>(["hurt", "mix", "jobs", "hours", "address", "contact", "reading"]);
