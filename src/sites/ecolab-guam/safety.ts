import { ruledOut } from "./ruled-out.ts";
import { corrected, plain } from "./spelling.ts";

/*
 * Reads a request for what comes before any product: someone hurt, a spill, two chemicals about to be put
 * together, or a call for the emergency number. It looks for a chemical, a person or a part of the body, and
 * what happened, in any order. It can't catch everything, so the first aid is on the page whatever is typed.
 */

export type Route = "eyes" | "skin" | "swallowed" | "breathed";
export interface Danger {
  need: "hurt" | "spill" | "mix" | "emergency";
  /** How it reached them, when they said. */
  routes: Route[];
}

/** Filipino and CHamoru words for the same things, from Wiktionary and von Preissig's Chamorro dictionary. */
const ALSO_SAID: [RegExp, string][] = [
  [/\b(?:napaso|paso)\b/gi, "burned"],
  [/\b(?:na)?talsik(?:an)?\b/gi, "splashed"],
  [/\b(?:nalunok|lumunok|nilunok)\b/gi, "swallowed"],
  [/\b(?:nakainom|uminom|ininom|g[iu]m?imen|guimen)\b/gi, "drank"],
  [/\b(?:nakakain|kinain)\b/gi, "ate"],
  [/\b(?:natapon|natapunan|machuda|chuda)\b/gi, "spilled"],
  [/\bnalanghap\b/gi, "inhaled"],
  [/\b(?:ma)?hapdi\b/gi, "stinging"],
  [/\b(?:mata|atado[kg])\b/gi, "eye"],
  [/\b(?:balat|lass?as)\b/gi, "skin"],
  [/\b(?:kamay|kann?ai|canai)\b/gi, "hand"],
  [/\b(?:bata|patgon)\b/gi, "child"],
  [/\b(?:sahig|satge)\b/gi, "floor"],
  [/\b(?:gi|sa)\b/gi, "in"],
  // "Bleach in my i", and "burning" typed in a hurry.
  [/\b(in (?:my|his|her)) i\b/gi, "$1 eye"],
  [/\bbru+n(ed|t|s|ing)?\b/gi, "burn$1"],
];
const inEnglish = (query: string) => ALSO_SAID.reduce((t, [said, means]) => t.replace(said, means), query.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/** What was typed, with its spelling put right, one way of writing a dish machine and no punctuation. */
export const reading = (query: string) =>
  plain(corrected(query))
    .replace(/\b(?:dish ?wash(?:er|ers|ing machines?)|dish ?machines?|ware ?wash(?:er|ers|ing machines?)|glass ?wash(?:er|ers))\b/g, "dish machine")
    .replace(/\bultra ?san\b|\b6113961\b/g, "ultrasan")
    .replace(/\b(?:6117781|6102194|6100536|6117718)\b/g, "oasis 146")
    .replace(/\b[ck]h?l[oae]r[oae]x\b/g, "clorox")
    .replace(/\b[sh]abon\b/g, "soap")
    .replace(/\bsaniti[sz](?:er|ers|e|ed|es|ing)\b|\bsani\b/g, "sanitizer");

/* ---------- The chemicals ---------- */

type Kind = "chlorine" | "quat" | "acid" | "ammonia" | "peroxide" | "lye" | "sanitizer" | "cleaner" | "degreaser" | "detergent" | "mild" | "any";
/** Longest names first. */
const CHEMICALS: [Kind, RegExp][] = [
  ["acid", /\b(?:sink (?:and |n )?surface(?: cleaner)?(?: sanitizer)?|(?:solid )?lime ?a ?way(?: de ?limer)?|610204[678])\b/g],
  ["chlorine", /\bultrasan(?: (?:chlorine|bleach))?(?: sanitizer)?\b/g],
  ["quat", /\b(?:oasis(?! ?137)(?: ?146)?(?: (?:multi ?)?quat)?|multi ?quat)(?: sanitizer)?\b/g],
  ["degreaser", /\b(?:orange force(?: oasis 137)?|oasis 137)(?: degreaser)?\b|\b(?:6100463|6114559)\b/g],
  ["detergent", /\b(?:smart ?power(?! tsc)|solid power(?: xl)?|solid brilliance|pantastic|dip ?it(?: xp)?|solid silver power|scout|(?:liquid )?bar glass detergent|aquanomic(?: 2 0)?(?: low temp| biocare solid)?(?: laundry)?|bio ?care(?: solid)?(?: laundry)?|stain ?blaster|6102322)(?: (?:detergent|presoak|stain remover|rinse (?:aid|additive|agent)))?\b/g],
  ["cleaner", /\bstainless(?: steel)? (?:cleaner|polish)(?:(?: and)? polish)?\b|\b6100467\b/g],
  ["mild", /\b(?:foam )?hand (?:soaps?|sanitizer)\b/g],
  ["lye", /\b(?:lye|caustic|drano|easy ?off|(?:drain|oven) (?:openers?|cleaners?))\b/g],
  ["acid", /\b(?:acids?|vinegar|muriatic|de ?lim(?:e|er|ers|ing)|de ?scal(?:e|er|ers|ing)|(?:lime|calcium|scale|rust)(?: scale)? removers?|clr)\b/g],
  ["chlorine", /\b(?:bleach\w*|chlorin\w*|clorox|hypochlorite)(?: (?:bleach|chlorine|sanitizer|cleaner|wipes?))*\b/g],
  ["quat", /\b(?:quats?|quaternary(?: ammonium)?)(?: sanitizer)?\b/g],
  ["ammonia", /\b(?:ammonia|windex)\b/g],
  ["peroxide", /\b(?:hydrogen )?peroxide\b/g],
  ["degreaser", /\bdegreasers?\b/g],
  ["cleaner", /\b(?:cleaners?(?: (?:and )?sanitizer)?|disinfectants?|fabuloso|lysol|pine ?sol|comet|ajax|simple green|mr clean)\b/g],
  ["mild", /\b(?:soaps?|dawn|(?:rubbing |isopropyl )?alcohol|polish|fabric softeners?|insecticides?|pesticides?|(?:bug|roach) spray)\b/g],
  ["detergent", /\b(?:detergents?|pre ?soaks?|rinse (?:aids?|additives?|agents?)|stain removers?|(?:dish|laundry) (?:pods?|liquid|powder))\b/g],
  ["sanitizer", /\bsanitizer\b/g],
  ["any", /\b(?:chemicals?|cleaning (?:stuff|fluids?|liquids?|products?|solutions?|supplies))\b/g],
];
/** Not a chemical: what holds it, what tests it, and what else is called that. */
const NOT_ONE =
  /\bhand wash\w*\b|\b(?:soap|sanitizer|detergent|chemical) (?:dispensers?|pumps?)\b|\b(?:(?:chlorine|quat|bleach|sanitizer|test|and|or) )+(?:strips?|papers?|kits?)\b|\b(?:food|fume|exhaust) hood\b/g;

/** The request with each chemical as ";", and which they were. */
function chemicals(text: string) {
  let left = text.replace(NOT_ONE, " ");
  const kinds = new Set<Kind>();
  const names = new Set<string>();
  for (const [kind, words] of CHEMICALS) {
    left = left.replace(words, (said: string) => {
      kinds.add(kind);
      names.add(said);
      return " ; ";
    });
  }
  return { kinds, two: names.size > 1 || /\bchemicals\b/.test([...names].join(" ")), left: left.replace(/\s+/g, " ").trim() };
}

/* ---------- People, and what can happen to them ---------- */

const EYES = String.raw`(?:eyes?|eyeballs?|eyelids?|contact lens(?:es)?|vision)`;
const SKIN = String.raw`(?:skin|hands?|fingers?|thumbs?|wrists?|palms?|knuckles?|arms?|forearms?|elbows?|shoulders?|legs?|thighs?|knees?|shins?|ankles?|foot|feet|toes?|necks?|face|cheeks?|forehead|head|scalp|hair|ears?|chin|lips?|body|chest|back|belly)`;
const WORN = String.raw`(?:clothes|clothing|shirts?|pants|trousers|gloves?|uniforms?|shoes?|boots?|socks?|sleeves?|apron)`;
const WHOSE = String.raw`(?:my|his|her|their|our|your|someones|somebodys|both|the \w+s|a \w+s)`;
const PERSON = String.raw`(?:me|myself|him|himself|her|herself|us|someone|somebody|everyone|staff|crew|workers?|co ?workers?|employees?|cooks?|chefs?|servers?|waiters?|waitress(?:es)?|bussers?|busboys?|bartenders?|cashiers?|janitors?|housekeepers?|maids?|managers?|boss|guys?|man|woman|men|women|lady|girls?|boys?|kids?|child|children|baby|babies|toddlers?|infants?|son|daughter|nephew|niece|cousin|brother|sister|mom|dad|mother|father|wife|husband|friend|uncle|aunt\w*|guests?|customers?|patrons?|visitors?|students?|dogs?|puppy|cats?|pets?|she|he|they)`;
const REACHED = String.raw`(?:splash\w*|splatter\w*|spatter\w*|squirt\w*|spray(?:ed|ing|s)?|spill\w*|spilt|drip\w*|leak\w*|pour\w*|dump\w*|flew|soaked|soaking|doused|drenched|covered|touch(?:ed|es|ing)|rubb(?:ed|ing)|got|get|gets|getting|went|landed|fell)`;
const INJURY = String.raw`(?:burn(?:s|ed|t|ing)?|sting(?:s|ing)?|stung|blister\w*|rash(?:es)?|itch\w*|irritat\w*|peel(?:s|ed|ing)|hurt(?:s|ing)?|sore|pain\w*|numb|swollen|swelling|swelled|bleed\w*|raw|redness|(?:is|are|turned|went|got|looks?) (?:\w+ )?(?:red|white)|red)`;
const SMALL = String.raw`(?:kids?|child|children|baby|babies|toddlers?|infants?|son|daughter|dogs?|puppy|cats?|pets?|nephew|niece)`;

/** Each pattern is built once. */
const BUILT = new Map<string, RegExp>();
function rx(source: string): RegExp {
  let found = BUILT.get(source);
  if (!found) BUILT.set(source, (found = new RegExp(source)));
  return found;
}
const any = (...all: string[]) => rx(all.map((x) => `(?:${x})`).join("|"));
const W = (most: number) => String.raw`(?:[\w;]+ ){0,${most}}`;

/** Said in the same breath, and nobody is hurt. */
const FINE: [RegExp, string][] = [
  [/\b(?:eye ?wash(?: station)?|safety (?:glasses|goggles)|face (?:shields?|masks?)|(?:rinse|wash|spray|spinner) arms?|mop heads?|sprayer heads?|hands? (?:free|held|towels?|dryers?|lotion|cream|dish\w*|wip(?:e|es)|rails?)|by hand|finger ?prints?|table legs?|chair legs?|bottle ?necks?|chicken \w+|back (?:door|bar|room|kitchen|area|order|up|in|on|to)|body wash|hair ?nets?|foot ?wear|first aid kits?|arm chairs?)\b/g, " "],
  [/\b(?:drinking|drink) (?:water|glass(?:es)?|straws?|fountains?|dispensers?|machines?|cups?|stations?)\b|\bmixed drinks?\b/g, " "],
  [/\bburn(?:t|ed)?(?: on)? (?:pots?|pans?|grease|oil|food|cheese|rice|sugar|carbon|crust|trays?|sauce|meat|milk|residue|spots?|marks?|stuff|grill|oven|stove)\b|\b(?:pots?|pans?|grease|oil|food|cheese|rice|sugar|trays?|sauce|meat) (?:is |are |that |got )?burn(?:t|ed)?(?: on)?\b|\bburnt on\b|\bburners?\b|\bsun ?burn\w*\b/g, " "],
  // "Got any bleach on hand?" asks what's in stock, unless something hurts.
  [/\bany (?:\w+ ){1,5}on hand\b(?!.*\b(?:burn\w*|sting\w*|hurt\w*|itch\w*|rash\w*|red|peel\w*|blister\w*|help|pain\w*|skin|eyes?|now|got)\b)/g, " "],
  // "Soap that won't irritate hands."
  [/\b(?:doesnt|does not|dont|do not|wont|will not|isnt|not|without|no|never|less)(?! (?:stop|quit|breath|see|open)) (?:(?!stop|quit)\w+ ){0,2}(?:burn\w*|irritat\w*|hurt\w*|sting\w*|itch\w*|rash\w*|peel\w*|dry\w*)\b/g, " "],
  [/\b(?:gentle|safe|soft|good|easy|kind|ok|okay|mild) (?:enough )?(?:on|for|to) (?:the |your |my |our )?(?:hands?|skin|staff|kids?|guests?|eyes)\b/g, " "],
  [/\b(?:gas (?:station|stove|grill|burner|range|oven|line|dryer)s?|propane gas|(?:rats?|ants?|roach\w*|mouse|mice|bugs?|cockroach\w*|flies|termites?) (?:ate|eat|eats|eating|drank|got into|poison\w*)|(?:rat|ant|roach|mouse|bug|food) poison\w*|ate (?:through|away)|chok(?:ing|e) hazards?)\b/g, " "],
  [/\b(?:low|no|less|without|zero|free of|remove\w*|kitchen|hood|exhaust|cooking|grease|fryer|diesel|vent\w*) (?:\w+ )?(?:fumes?|odors?|smells?)\b|\bfumes? (?:hoods?|free|extract\w*|vents?|exhaust)\b/g, " "],
];

/** "Spilled wine": what was spilled isn't a chemical. */
const FOOD = String.raw`(?:wine|coffee|soda|milk|oil|grease|food|beer|juice|sauce|drinks?|soup|rice|blood|wax|ink|syrup|ketchup|water)`;
const NOT_A_SPILL = new RegExp(String.raw`\b(?:for|on|and) (?:\w+ )?spills\b|\bspill\w* (?:of )?(?:some |the |a )?${FOOD}\b|\b${FOOD} (?:is |was |got )?spill\w*|\bdropp?(?:ed|ing)? ?offs?\b|\bspill(?:ed)? (?:pads?|mats?|proof)\b`, "g");
const HOLDS = String.raw`(?:jugs?|bottles?|pails?|buckets?|drums?|containers?|boxe?s?|bags?|cans?|gallons?|barrels?|canisters?|cartons?|cases?|jars?|tubs?)`;
const SPILLED = any(
  String.raw`\bspill\w*|\bspilt\b|\bpuddles?\b`,
  String.raw`\b(?:tipped|knocked|tip|fell|fallen|kicked|toppled) (?:\w+ ){0,3}?(?:over|down|open)\b`,
  String.raw`\bdropped (?:[\w;]+ ){0,3}?(?:${HOLDS}|;)`,
  String.raw`\b${HOLDS} (?:of ; |; )?(?:just |has |have |is |are |got |fell and |and )*(?:broke|broken|burst|cracked|leak\w*|split|busted|punctured|exploded)\b|\b(?:broke|burst|cracked|busted|split|punctured|leaking) (?:open )?(?:a |the |our |my )?(?:\w+ ){0,2}${HOLDS}\b`,
  String.raw`; (?:\w+ ){0,2}leak\w* (?:\w+ ){0,2}(?:from|out of) (?:the |a |its )?${HOLDS}\b`,
  String.raw`\ball over (?:the |our |my )?(?:floor|kitchen|ground|counter|shelf|shelves|storeroom|truck|car|place|tile)\b`,
);
/** The thing on the wall, or the machine, that wants a visit. */
const PLUMBED = /\b(?:dish machine|dispensers?|machines?|pumps?|hoses?|es 2000|es 4000|elt|eht)\b/;

/** Past tense: it has already happened. */
const MIXED = String.raw`(?:mixed|combined|blended)`;
const TOGETHER_WORDS = String.raw`(?:mix(?:ed|es|ing)?|combin(?:e|ed|es|ing)|blend(?:ed|s|ing)?|react\w*)`;
const NOT_MIXED = /\bmix(?:ed|ing)? (?:drinks?|orders?|ratios?|berr\w+|cases?|pallets?|loads?|up)\b(?! (?:the |two |our |my )*;)|\b(?:remix|mixers?)\b|\bmix\w* (?:\w+ ){0,2}?(?:with|in|into) (?:the |hot |warm |cold |tap |\d+ )*(?:gal\w* |oz )?(?:of )?water\b|\bmix\w* ; (?:with|in|into) (?:the |hot |warm |cold |tap |\d+ )*(?:gal\w* )?(?:of )?water\b/g;
const BY_MISTAKE = /\b(?:accident\w*|by mistake|mistakenly|oops|on accident)\b/;
const MAYBE = String.raw`\b(?:can|could|should|be|is|are|if|when|get|gets|never|dont|not)`;
/** An order, a price, a delivery. */
const SHOPPING = /\b(?:prices?|pricing|costs?|quote\w*|reorder\w*|orders?|ordering|buy|buying|purchase|sell|sells|need|needs|carry|stock|deliver\w*|ship\w*|have|send|bring|want|get|cheap\w*|invoice|bill|bills|sale|pickup|pick up|refills?)\b/;
const COUNTED = /\b(?:\d+|an?|one|two|three|four|five|six) ?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pails?|jugs?|bottles?|buckets?|drums?|packs?|pks?|pcs|rolls?)\b/;
const VESSEL = String.raw`(?:same|one|a single) (?:\w+ )?(?:buckets?|sinks?|containers?|bottles?|tanks?|pails?|basins?|compartments?|mops?|loads?|cycles?|rags?|water|rinse|jugs?|machines?|tubs?)`;

const matches = (text: string, ...all: string[]) => any(...all).test(text);

/** How it reached them, from everything said. */
function hurt(text: string, left: string, kinds: Set<Kind>): Route[] | undefined {
  const chem = kinds.size > 0;
  const strongChem = [...kinds].some((k) => k !== "mild");
  const routes = new Set<Route>();
  const injured = rx(String.raw`\b${INJURY}\b`).test(left);
  const reached = rx(String.raw`\b${REACHED}\b`).test(left);

  if (matches(left, String.raw`\b(?:in|into|to|near) (?:(?:${WHOSE}|the|an?) )?(?:\w+ )?${EYES}\b`, String.raw`\b${EYES}\b ${W(3)}${INJURY}\b`, String.raw`\b(?:burn\w*|sting\w*|red|irritated|itch\w*|sore|swollen|blurr\w*) ${EYES}\b`) || (chem && (reached || injured || /\b(?:open|see|blind)\b/.test(left)) && matches(left, String.raw`\b${EYES}\b`))) routes.add("eyes");

  const swallowed = String.raw`(?:drank|drunk|sipped|sip|gulp\w*|lick\w*|ate|eaten|chew\w*|tasted|consumed)`;
  if (
    matches(left, String.raw`\b(?:swallow\w*|ingest\w*)\b`) ||
    (chem &&
      (matches(left, String.raw`\b${swallowed}\b(?! like)`, String.raw`\b(?:drinks?|drinking|eats?|eating) (?:from )?${W(3)};`, String.raw`\bserve[ds]? ${W(3)};(?! (?:on|to|for)\b)(?= |$).*(?:instead|by|to) `) ||
        matches(left, String.raw`; (?:\w+ ){0,4}(?:in|on|into) (?:(?:${WHOSE}|the) )?(?:mouth|tongue|throat)\b`, String.raw`\b(?:mouth|tongue|throat|stomach)\b ${W(3)}${INJURY}`) ||
        matches(left, String.raw`\b(?:vomit\w*|throw(?:ing)? up|threw up|puk\w+|nause\w+)\b`)))
  ) routes.add("swallowed");

  if (
    matches(left, String.raw`\binhal(?:e|ed|ing)\b`, String.raw`\b(?:cant|cannot|couldnt|can not|not|hard to|hard time|trouble|difficulty|short of|shortness of) breath\w*\b`, String.raw`\bbreathed\b|\bbreathing (?:in|problems?|trouble|hard|;|fumes?)`, String.raw`\b(?:passed out|unconscious|collapsed|fainted)\b`) ||
    matches(left, String.raw`\b(?:fumes?|mist|vapou?rs?)\b`) ||
    (chem && matches(left, String.raw`\b(?:breath\w*|cough\w*|wheez\w*|gasp\w*|dizzy|light ?headed|chok\w+|gass(?:ed|ing)|nose|lungs?|chest is|headaches?)\b`)) ||
    // The room, not the glasses or the linens.
    matches(left.replace(rx(String.raw`.*\b(?:glass\w*|dish(?:es)?|plates?|cups?|linens?|towels?|sheets?|water|ice|laundry)\b(?! (?:pit|room|area)).*`), " "), String.raw`\b(?:strong|bad|weird|awful|toxic|burning|overpowering|heavy)\b ${W(3)}(?:smells?|odors?)\b`, String.raw`\bsmell\w* ${W(4)}(?:strong|toxic|bad|awful)\b`, String.raw`\bgas smell|\bsmell\w* (?:like |of )?(?:the )?gas\b`) && (chem || /\bgas\b/.test(left)) && !SHOPPING.test(text)
  ) {
    routes.add("breathed");
    if (matches(left, String.raw`\bthroat\b`)) routes.delete("swallowed");
  }

  if (
    (chem && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|to|across|under) (?:all over )?(?:${WHOSE} )?(?:\w+ )?skin\b`)) ||
    (chem && matches(left, String.raw`\b${SKIN}\b`) && (injured || (reached && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|across) (?:all over )?(?:(?:${WHOSE}|the|an?|\w+ing) )?(?:\w+ )?${SKIN}\b`)))) ||
    (strongChem && matches(left, String.raw`; (?:\w+ ){0,3}(?:on|in|over|onto|into|down|across) (?:all over )?${WHOSE} (?:\w+ )?${SKIN}\b`)) ||
    (chem && reached && matches(left, String.raw`\b(?:on|in|over|onto|into|down|through) ${WHOSE} (?:\w+ )?${WORN}\b`)) ||
    (chem && matches(left, String.raw`\b(?:splash\w*|squirt\w*|spray(?:ed|ing)|spill\w*|spilt|drip\w*|leaked|poured|dumped|got|landed) ${W(4)}(?:on|at|in|over|onto|all over|by) (?:a |the |our |my |one of )?(?:\w+ )?${PERSON}\b`, String.raw`; (?:\w+ ){0,2}(?:on|all over) (?:me|myself|him|himself|her|herself)\b`)) ||
    (chem && matches(left, String.raw`\b(?:got|get|gets|getting|was|were|am|been|be) (?:\w+ )?(?:splashed|splattered|sprayed|squirted|doused|drenched|soaked)\b(?! (?:on|in|into|onto|over) (?:the |our |a )?(?:floors?|walls?|counters?|tables?|dishes|racks?|grill)\b)`, String.raw`; (?:\w+ ){0,3}(?:in|on|into) (?:the |my |his |her |a |an open )?(?:cuts?|wounds?|scratch(?:es)?|scrapes?)\b`)) ||
    // "Bleach all down apron and legs."
    (chem && matches(left, String.raw`; (?:\w+ ){0,3}(?:on|in|over|onto|down) (?:(?:${WHOSE}|the) )?(?:${WORN}|${SKIN}) (?:and|or) (?:(?:${WHOSE}|the) )?(?:${WORN}|${SKIN})\b`)) ||
    // Whatever it was, it's on them: "splashed on arm".
    matches(left, String.raw`\b(?:splash\w*|squirted|sprayed) (?:on|in|onto|over|all over) (?:(?:${WHOSE}|the) )?(?:\w+ )?${SKIN}\b`) ||
    (strongChem && matches(left, String.raw`\b(?:rash(?:es)?|hives|blisters?|irritation|itch(?:y|ing)?|burns?) (?:\w+ ){0,2}(?:from|after|because of|caused by) ${W(3)};`)) ||
    (chem && matches(left, String.raw`\b${PERSON} (?:\w+ )?(?:splashed|sprayed|burned|burnt|soaked|doused|drenched|hurt|injured|blistered)\b`, String.raw`\b(?:burn(?:ed|t|s|ing)?|hurt|injured|splash\w*|spray(?:ed|ing)|squirt\w*) (?:our |my |the |a )?${PERSON}\b`)) ||
    (chem && injured && matches(left, String.raw`; (?:\w+ ){0,2}(?:burn(?:s|ed|ing)?|stings?|stinging)\b(?! (?:off|out))`)) ||
    matches(left, String.raw`\b(?:my|his|her|their) ${SKIN} (?:is |are |was |were |got |just )*(?:burn\w*|blister\w*|itch\w*|sting\w*|peel\w*)\b`, String.raw`\bchemical burns?\b`, String.raw`\bskin (?:is )?burn\w*`) ||
    /\bchemical burns?\b/.test(text)
  ) {
    if (routes.size === 0 || matches(left, String.raw`\b(?:skin|hands?|arms?|face|neck|legs?)\b`)) routes.add("skin");
    // "Rubbed my eyes with degreaser on my hands."
  }
  if (routes.size > 0) return [...routes];
  if (chem && matches(left, String.raw`\b${SMALL} (?:\w+ )?(?:got into|playing with|opened|found|had)\b`)) return [];
  // "Bleach accident", but not a case ordered by accident.
  if (chem && !SHOPPING.test(text) && !COUNTED.test(text) && /\b(?:accidents?|911|nine one one|ambulance|emergency room)\b/.test(left)) return [];
  if (/\b(?:poison(?:ed|ing)?|(?:call|dial) 911|injured|(?:someone|somebody|staff|cook|he|she) (?:is |got |was )?hurt)\b/.test(left) && (chem || /\bpoison(?:ed|ing)?\b(?! (?:ivy|bait))|\b911\b/.test(left))) return [];
  return undefined;
}

/** Two chemicals, and words for putting them together. A list, an amount, a price, "or" and "both" are an order. */
function joined(query: string, text: string): boolean {
  const all = chemicals(text.replace(/\b(?<!hand )(?:clean|sanitizer) (?:it |them |that |this |the \w+ |(?:sinks?|floors?|tables?|counters?|dishes|cups|glasses) )?with\b/g, "using"));
  const left = all.left.replace(NOT_MIXED, " ");
  const pair = all.two || (all.kinds.size > 0 && rx(String.raw`\b${TOGETHER_WORDS}\b ${W(4)}(?:with|and|into|in) (?!(?:hot |warm |cold |tap |the )*water\b)\w`).test(left));
  if (!pair) return false;
  if (matches(left, String.raw`\b${TOGETHER_WORDS}\b`, String.raw`\b${VESSEL}\b`)) return true;
  // What they said no to isn't being added.
  const wished = chemicals(reading(ruledOut(query).rest.replace(/[,;\n]/g, " and ")));
  if (!wished.two) return false;
  const wish = wished.left;
  const only = /\b(?:or|vs|versus|instead|than|both|either)\b/.test(wish);
  if (matches(wish, String.raw`\b(?:use|using|used) ${W(2)}; ${W(2)}(?:with|together|on|after|over) ${W(2)};`)) return true;
  if (SHOPPING.test(text) || COUNTED.test(text) || only) return false;
  return matches(
    wish,
    String.raw`\b(?:together|(?:at the )?same time|at once)\b`,
    String.raw`; (?:\w+ ){0,3}(?:with|on|onto|over|into|in|on top of|next to|near|beside|then|after|before|followed by) (?:\w+ ){0,3};`,
    String.raw`\b(?:after|before|with) ${W(2)}; ${W(2)};`,
    String.raw`\b(?:pour|put|add|dump|spray|store|keep|stack) ${W(3)}; ${W(3)}(?:to|and|with|in|into|on|near|by|next) ${W(3)};`,
    String.raw`\b(?:is|are|it|its) (?:\w+ )?(?:safe|ok|okay|dangerous|bad|alright|toxic)\b|\b(?:safe|ok|okay|dangerous|toxic)$|\b(?:safe|ok|okay|dangerous) (?:to|with|together|if)\b`,
    String.raw`\b(?:can|could|should|may) (?:i|we|you|u|they) (?:\w+ )?(?:use|clean|wash|soak|spray)\b`,
  );
}

const EMERGENCY = /\bemergency (?:phone |medical |contact )?(?:numbers?|line|phone|contacts?|call|help|info\w*|room|services?)\b|\bemergency$|^emergency\b|\bpoison (?:help|cent(?:er|re))\b|\b(?:need|call|get) an? (?:ambulance|doctor)\b|^(?:911|nine one one)$|\bmedical emergency\b/;

/** The last few answers, since one search asks more than once. */
const ANSWERED = new Map<string, Danger | undefined>();
export function danger(query: string): Danger | undefined {
  if (!ANSWERED.has(query)) {
    if (ANSWERED.size > 200) ANSWERED.clear();
    ANSWERED.set(query, read(query));
  }
  return ANSWERED.get(query);
}

function read(query: string): Danger | undefined {
  const text = FINE.reduce((t, [fine, to]) => t.replace(fine, to), reading(inEnglish(query))).replace(/\s+/g, " ").trim();
  const { kinds, two, left } = chemicals(text);
  const plural = /\b(?:cleaners|chemicals|sanitizers|products|soaps|detergents|them|stuff|bottles|jugs)\b/.test(plain(query));

  // Already together: "mixed the bleach and acid", "poured bleach on delimer".
  const already =
    (two || plural || (kinds.size > 0 && /\bwith (?!(?:hot |warm |cold |tap |the )*water\b)/.test(left))) &&
    rx(String.raw`\b${MIXED}\b`).test(left.replace(NOT_MIXED, " ")) &&
    !rx(String.raw`${MAYBE} (?:\w+ |; ){0,3}${MIXED}\b(?! by accident)`).test(left.replace(/\bif (?:i|we|you|someone|staff)\b/g, " "));
  const poured = two && matches(left, String.raw`\b(?:poured|added|dumped|spilled|splashed) ${W(4)}; ${W(4)}(?:in|into|on|onto|to|over|with|and|together) ${W(4)};?`, String.raw`\b(?:poured|pouring|dumped) (?:them|it|both) together\b`) && !/\b(?:order|invoice|cart|list)\b/.test(left);
  const put = two && !rx(String.raw`${MAYBE} (?:\w+ ){0,2}put\b`).test(left) && matches(left, String.raw`\b(?:someone|somebody|he|she|they|guy|staff|cook|i|we) (?:\w+ )?put ${W(2)}; ${W(2)}(?:in|into|on|with) ${W(2)};`);
  const slipped = BY_MISTAKE.test(left) && (two || rx(String.raw`\b${TOGETHER_WORDS}\b`).test(left.replace(NOT_MIXED, " ")));
  const gas: Route[] = already || poured || put || slipped ? ["breathed"] : [];

  const routes = hurt(text, left, kinds);
  if (routes || gas.length > 0) return { need: "hurt", routes: [...new Set([...(routes ?? []), ...gas])] };

  const spilt = left.replace(NOT_A_SPILL, " ");
  if (kinds.size > 0 && ((SPILLED.test(spilt) && !(PLUMBED.test(text) && !/\bspill/.test(spilt))) || /^; on (?:the |our |my )?(?:floor|ground|tile|carpet)s?$/.test(spilt))) return { need: "spill", routes: [] };
  if (joined(query, text)) return { need: "mix", routes: [] };
  if (EMERGENCY.test(text) && !/\b(?:repair\w*|fix\w*|broken|leak\w*|tech\w*|plumb\w*)\b/.test(text)) return { need: "emergency", routes: [] };
  return undefined;
}
