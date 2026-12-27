import { ruledOut } from "./ruled-out.ts";
import { corrected, OTHER_MACHINES, plain } from "./spelling.ts";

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
    .replace(OTHER_MACHINES, "dish machine")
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
  // What gets eaten: "a dish tablet", "a sanitizer puck".
  ["detergent", /\b(?:(?:dish(?: machine)?|detergent|laundry|cleaning|sanitizer|rinse|cleaner|toilet|urinal|chemical|soap) )+(?:tablets?|tabs?|pods?|pucks?|capsules?|packets?|cakes?|blocks?|gel|fluid)\b/g],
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

const EYES = String.raw`(?:eyes?|eyeballs?|eyelids?|contact lens(?:es)?|(?<=(?:my|his|her|their) )contacts?(?! (?:number|info|person|name|list|details))|vision)`;
const SKIN = String.raw`(?:skin|hands?|fingers?|fingernails?|nails?|thumbs?|wrists?|palms?|knuckles?|arms?|forearms?|elbows?|shoulders?|legs?|thighs?|knees?|shins?|ankles?|foot|feet|toes?|necks?|face|cheeks?|forehead|head|scalp|hair|ears?|chin|lips?|body|chest|back|belly|lap|feet|tummy)`;
const WORN = String.raw`(?:clothes|clothing|shirts?|pants|trousers|gloves?|uniforms?|shoes?|boots?|socks?|sleeves?|apron)`;
const WHOSE = String.raw`(?:my|his|her|their|our|your|someones|somebodys|both|the \w+s|a \w+s)`;
const PERSON = String.raw`(?:me|myself|him|himself|her|herself|us|someone|somebody|everyone|staff|crew|workers?|co ?workers?|employees?|cooks?|chefs?|servers?|waiters?|waitress(?:es)?|bussers?|busboys?|bartenders?|cashiers?|janitors?|housekeepers?|maids?|managers?|boss|guys?|man|woman|men|women|lady|girls?|boys?|kids?|child|children|baby|babies|toddlers?|infants?|son|daughter|nephew|niece|cousin|brother|sister|mom|dad|mother|father|wife|husband|friend|uncle|aunt\w*|guests?|customers?|patrons?|visitors?|students?|dogs?|puppy|cats?|pets?|she|he|they)`;
const REACHED = String.raw`(?:splash\w*|splatter\w*|spatter\w*|squirt\w*|spray(?:ed|ing|s)?|spill\w*|spilt|drip\w*|leak\w*|pour\w*|dump\w*|flew|soaked|soaking|doused|drenched|covered|touch(?:ed|es|ing)|rubb(?:ed|ing)|got|get|gets|getting|went|landed|fell|threw|thrown|tossed)`;
const INJURY = String.raw`(?:burn(?:s|ed|t|ing)?|sting(?:s|ing)?|stung|blister\w*|rash(?:es)?|itch\w*|irritat\w*|peel(?:s|ed|ing)|hurt(?:s|ing)?|sore|pain\w*|numb|swollen|swelling|swelled|bleed\w*|raw|redness|on fire|(?:is|are|turned|went|got|looks?) (?:\w+ )?(?:red|white)|red)`;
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
  // What an order asks for, or asks to be kept away from.
  [/\b(?:no|non|not|without|zero|free of|never|dont (?:want|use|need)(?: any)?) (?:(?:any|rat|the|toxic|harsh) )?poison(?:s|ous)?\b(?! (?:control|cent|help|hotline))|\bpoison free\b/g, " "],
  [/\bspill (?:kits?|stations?)\b|(?<!\b(?:bleach|chlorine|acid|sanitizer|chemical|146|ultrasan|degreaser|detergent|cleaner|a|the|this|big) )\bspill (?:(?:clean ?up|control|response|absorbent|containment) )*(?:kits?|towels?|wipes?|supplies|absorbents?|powder|granules|socks?|mops?|buckets?|rags?|cloths?)\b/g, " "],
  [/\bburn(?:s|ed|t|ing)? through (?!(?:my|his|her|their|the|our|a) (?:\w+ )?(?:skin|gloves?|hands?|shirt|clothes|shoes?|boots?|sleeves?|pants|apron|floor)\b)|\bcough (?:drops?|syrup|medicine)\b|\b(?:out|off|home|call(?:s|ed|ing)? in) sick\b|\bemergency (?:orders?|deliver(?:y|ies)|restock\w*|refills?|suppl(?:y|ies)|back ?ups?|stock|spares?|quote|reorder|exits?|lights?|kits?)\b/g, " "],
  [/\b(?:dog|cat|pet) (?:kennels?|food|bowls?|area|friendly|park|shop|store|hotel|wash|grooming|beds?|smells?|hair)\b|\bpet safe\b|\b(?:fingerprints?|crumbs|mess(?:es)?|stains?|spills?|crayon|germs?) (?:left )?(?:from|by) (?:the |our )?(?:kids?|child|children|toddlers?|babies|dogs?|cats?|pets?|hands?|fingers?|hair)\b/g, " "],
  // "My kids used to love those" is about buying it again.
  [/\b(?:my |our |the )?(?:kids|children) used to (?:love|like|enjoy) (?:those|them|it|that|these|this)\b/g, " "],
  [/\barm (?:and |n )?hammer\b|\bhead (?:and |n )?shoulders\b|\beye ?level\b|\bskin ?(?:safe|friendly|care)\b|\bhands? ?safe\b/g, " "],
  [/\b(?:eye ?wash(?: station)?|safety (?:glasses|goggles)|face (?:shields?|masks?)|(?:rinse|wash|spray|spinner) arms?|mop heads?|sprayer heads?|hands? (?:free|held|towels?|dryers?|lotion|cream|dish\w*|wip(?:e|es)|rails?)|by hand|finger ?prints?|table legs?|chair legs?|bottle ?necks?|chicken \w+|back (?:door|bar|room|kitchen|area|order|up|in|on|to)|body wash|hair ?nets?|foot ?wear|first aid kits?|arm chairs?)\b/g, " "],
  [/\b(?:dish machine|machines?|dispensers?) (?:\w+ )?(?:eats?|eating|ate|drinks?|drinking|drank)\b|\b(?:drinking|drinks?) (?:water|glass(?:es)?|straws?|fountains?|dispensers?|machines?|cups?|stations?)\b|\bmixed drinks?\b/g, " "],
  [/\bburn(?:t|ed)?(?: on)? (?:pots?|pans?|grease|oil|food|cheese|rice|sugar|carbon|crust|trays?|sauce|meat|milk|residue|spots?|marks?|stuff|grill|oven|stove)\b|\b(?:pots?|pans?|grease|oil|food|cheese|rice|sugar|trays?|sauce|meat) (?:is |are |that |got )?burn(?:t|ed)?(?: on)?\b|\bburnt on\b|\bburners?\b|\bsun ?burn\w*\b/g, " "],
  // "Got any bleach on hand?" asks what's in stock, unless something hurts.
  [/\bany (?:\w+ ){1,5}on hand\b(?!.*\b(?:burn\w*|sting\w*|hurt\w*|itch\w*|rash\w*|red|peel\w*|blister\w*|help|pain\w*|skin|eyes?|now|got)\b)/g, " "],
  // "Soap that won't irritate hands."
  [/\b(?:doesnt|does not|dont|do not|wont|will not|isnt|not|without|no|never|less)(?! (?:stop|quit|breath|see|open)) (?:(?!stop|quit)\w+ ){0,2}(?:burn\w*|irritat\w*|hurt\w*|sting\w*|itch\w*|rash\w*|peel\w*|dry\w*)\b(?: (?:my|our|your|the|their))?(?: (?:skin|hands?|eyes))?/g, " "],
  [/\b(?:gentle|safe|soft|good|easy|kind|ok|okay|mild) (?:enough )?(?:on|for|to) (?:the |your |my |our )?(?:hands?|skin|staff|kids?|guests?|eyes|nails)(?: and (?:hands?|skin|eyes|nails|nose))?\b/g, " "],
  [/\b(?:gas (?:station|stove|grill|burner|range|oven|line|dryer)s?|propane gas|(?:rats?|ants?|roach\w*|mouse|mice|bugs?|cockroach\w*|flies|termites?) (?:ate|eat|eats|eating|drank|got into|poison\w*)|(?:rat|ant|roach|mouse|bug|food) poison\w*|ate (?:through|away)|chok(?:ing|e) hazards?)\b/g, " "],
  [/\b(?:low|no|less|without|zero|free of|remove\w*|kitchen|hood|exhaust|cooking|grease|fryer|diesel|vent\w*) (?:\w+ )?(?:fumes?|odors?|smells?)\b(?! (?:like|of|strong|so|really|toxic|bad)\b)|\bfumes? (?:hoods?|free|extract\w*|vents?|exhaust)\b/g, " "],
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
  String.raw`\b${HOLDS} (?:of ; |; )?(?:\w+ ){0,2}(?:tipped|tumbled|overturned|toppled|flipped|rolled off|slipped)\b`,
  String.raw`\b${HOLDS} (?:of ; |; )(?:\w+ ){0,2}(?:fell|falling|dropped(?! off)|punctured|crushed|knocked)\b`,
  String.raw`; (?:\w+ ){0,3}(?:exploded|burst|(?:sprayed|squirted|splashed|went|got|gushed) (?:everywhere|all over))\b|\b(?:exploded|burst) (?:\w+ ){0,3};`,
  String.raw`\bleak\w* (?:\w+ )?(?:all over|everywhere|onto|across)\b`,
  String.raw`; (?:is |are |was |has |just )*(?:running|pouring|dripping|flowing|seeping|pooling|pooled|spreading|everywhere)\b(?! (?:low|out|water))`,
  String.raw`; (?:\w+ ){0,2}leak\w* (?:\w+ ){0,2}(?:from|out of) (?:the |a |its )?${HOLDS}\b`,
  String.raw`\ball over (?:the |our |my )?(?:floor|kitchen|ground|counter|shelf|shelves|storeroom|truck|car|place|tile)\b`,
);
/** The thing on the wall, or the machine, that wants a visit. */
const PLUMBED = /\b(?:dish machine|dispensers?|machines?|pumps?|hoses?|es 2000|es 4000|elt|eht)\b/;

/** Any of these, and it isn't only an order. */
const ALARM =
  /\b(?:now|help|accident\w*|oops|mistake\w*|together|fumes?|gas|smok(?:e|es|ing)|cough\w*|dizzy|breath\w*|sick|headaches?|burn\w*|sting\w*|hurts?|eyes?|skin|throat|nose|everyone|everybody|emergency|911|safe|ok|okay|happens?|happened|react\w*|reaction|toxic|dangerous|same (?:bucket|sink|container|bottle)|evacuat\w*|(?:used|using|cleaned|mopped|sprayed|poured|opened|spilled|dropped|put|added|after) (?:the |some |too much |our |my )?(?=;))\b/;
/** Two things that make a gas. "Bleach with vinegar" is a warning even with nothing else said. */
const makesGas = (kinds: Set<Kind>) => kinds.has("chlorine") && ["acid", "ammonia", "peroxide", "quat", "lye", "degreaser", "cleaner", "any"].some((k) => kinds.has(k as Kind));
const PACKED = String.raw`(?:packs?|cases?|cs|box(?:es)?|cartons?|pallets?|bundles?|sets?|lots?|orders?|bags?|assortments?|variety|skids?|loads?|shipments?|deliver(?:y|ies)|samplers?|kits?|items?|products?|supplies)`;
/** A mixed case, a mix of things and one combined order are how things are bought. The words go, and what's named stays. */
function packing(left: string, kinds: Set<Kind>): string {
  if (ALARM.test(left)) return left;
  let t = left
    .replace(rx(String.raw`\b(?:mixed|assorted) (?:\w+ )?${PACKED}\b`), " ")
    .replace(rx(String.raw`\b(?:\d+|an?|one|two|three|four|five|six) ${PACKED} (?:each )?(?:mixed|mix|combined)\b(?! (?:with|in|into|up|by)\b)|\b(?:each|${PACKED}) mixed\b(?! (?:with|in|into|up|by)\b)`), " ")
    .replace(rx(String.raw`\b(?:combin\w*|consolidat\w*) (?:[\w;]+ ){0,8}(?:orders?|shipments?|deliver(?:y|ies)|invoices?|accounts?|purchases?|quotes?|bills?)\b(?! to\b)`), " ");
  if (!makesGas(kinds)) t = t.replace(/\b(?:an?|the|our|my|your|some|good|nice|usual|same) mix of\b/g, " ");
  return t;
}

/** Past tense: it has already happened. */
const MIXED = String.raw`(?:mixed|combined|blended)`;
const TOGETHER_WORDS = String.raw`(?:mix(?:ed|es|ing)?|combin(?:e|ed|es|ing)|blend(?:ed|s|ing)?|react\w*)`;
const NOT_MIXED = /\bmix (?:and|n) match\b|\bmix\w* (?:[\w;]+ ){1,7}?(?:on|in|onto|into) (?:one|a|the same|the|our|same|1) (?:pallet|case|box|carton|order|shipment|truck|delivery|invoice)\b|\b(?:mix|blend|combine)\w* (?:the |our |my |your )?(?:pric\w+|costs?|quotes?|discounts?)\b|\bmix(?:ed)? (?:on|onto|in|into) (?:one|a|an|the same|the|our|same) (?:pallet|box|case|order|truck|delivery|shipment|invoice)\b|\bmix(?:ed|ing)? (?:drinks?|orders?|ratios?|berr\w+|cases?|pallets?|loads?|up)\b(?! (?:the |two |our |my )*;)|\b(?:remix|mixers?)\b|\bmix\w* (?:\w+ ){0,2}?(?:with|in|into) (?:the |hot |warm |cold |tap |\d+ )*(?:gal\w* |oz )?(?:of )?water\b|\bmix\w* ; (?:with|in|into) (?:the |hot |warm |cold |tap |\d+ )*(?:gal\w* )?(?:of )?water\b/g;
const BY_MISTAKE = /\b(?:accident\w*|by mistake|mistakenly|oops|on accident)\b/;
const MAYBE = String.raw`\b(?:can|could|should|be|is|are|if|when|get|gets|never|dont|not)`;
/** An order, a price, a delivery. */
const SHOPPING = /\b(?:prices?|pricing|costs?|quote\w*|reorder\w*|orders?|ordering|buy|buying|purchase|sell|sells|need|needs|carry|stock|deliver\w*|ship\w*|have|send|bring|want|get|cheap\w*|invoice|bill|bills|sale|pickup|pick up|refills?)\b/;
const COUNTED = /\b(?:\d+|an?|one|two|three|four|five|six) ?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pails?|jugs?|bottles?|buckets?|drums?|packs?|pks?|pcs|rolls?)\b/;
const VESSEL = String.raw`(?!(?:one|a single) (?:pail|bucket|jug|tub|drum|bottle|container)s? (?:of )?;)(?:same|one|a single) (?:\w+ )?(?:drains?|buckets?|sinks?|containers?|bottles?|tanks?|pails?|basins?|compartments?|mops?|loads?|cycles?|rags?|water|rinse|jugs?|machines?|tubs?)`;

const matches = (text: string, ...all: string[]) => any(...all).test(text);

/** How it reached them, from everything said. */
function hurt(text: string, left: string, kinds: Set<Kind>): Route[] | undefined {
  const chem = kinds.size > 0;
  const strongChem = [...kinds].some((k) => k !== "mild");
  const routes = new Set<Route>();
  const injured = rx(String.raw`\b${INJURY}\b`).test(left);
  const reached = rx(String.raw`\b${REACHED}\b`).test(left);

  if (matches(left, String.raw`\b(?:in|into|to|near) (?:(?:${WHOSE}|the|an?) )?(?:\w+ )?${EYES}\b`, String.raw`\b${EYES}\b ${W(3)}${INJURY}\b`, String.raw`\b${EYES} (?:\w+ ){0,3}(?:water(?:ing|y)|tearing|tear up|puffy|shut|closed)\b(?! (?:sale|store|office))`, String.raw`\beye ?ful of\b`, String.raw`\b(?:burn\w*|sting\w*|red|irritated|itch\w*|sore|swollen|blurr\w*) ${EYES}\b`) || (chem && (reached || injured || /\b(?:open|see|blind)\b/.test(left)) && matches(left, String.raw`\b${EYES}\b`))) routes.add("eyes");

  const swallowed = String.raw`(?:drank|drunk|sipped|sip|chug\w*|guzzl\w*|downed|slurp\w*|gulp\w*|lick\w*|ate|eaten|chew\w*|tasted|consumed)`;
  if (
    // "Delimer in the ice machine, guests already had drinks."
    (chem && matches(left, String.raw`; (?:\w+ ){0,3}(?:in|into|on|onto) (?:the |some |our |a )?(?:ice|food|drinks?|soup|coffee|tea|juice|pitchers?|salad|water jug|cooler)\b`) && /\b(?:already|served|had|ate|drank|guests?|customers?|people)\b/.test(left) && !SHOPPING.test(left.replace(/\bhave\b/g, " "))) ||
    matches(left, String.raw`\b(?:in|into) (?:my|his|her|their|(?:the |my |our |a )?${PERSON}s) mouth\b`) ||
    matches(left, String.raw`\b(?:swallow\w*|ingest\w*)\b`, String.raw`\b${PERSON} (?:\w+ ){0,2}(?:drank|ate|licked|chewed|swallowed|sipped) (?:something|some stuff|stuff|what was|whatever)\b`, String.raw`\b(?:i|we|he|she|they|you|${PERSON}) (?:\w+ ){0,2}taste (?:the |like |some )?;`) ||
    (chem &&
      (matches(left, String.raw`\b${swallowed}\b(?! (?:like|at|here|there|outside|inside|lunch|dinner|breakfast|brunch|all day|together)\b)`, String.raw`\b(?:drinks?|drinking|eats?|eating) (?:from )?${W(3)};`, String.raw`\bserve[ds]? ${W(3)};(?! (?:on|to|for)\b)(?= |$).*(?:instead|by|to) `) ||
        matches(left, String.raw`; (?:\w+ ){0,4}(?:in|on|into|from|out of|around|by) (?:(?:${WHOSE}|the) )?(?:mouth|tongue|throat|lips?|teeth)\b`, String.raw`; (?:\w+ ){0,2}(?:in|into) (?:my|his|her|their|\w+s) (?:\w+ )?(?:cup|drink|food|glass|coffee|soup|plate|meal|soda|juice|lunch|water)\b`, String.raw`\bmouth ?(?:full? )of\b`, String.raw`\b(?:mouth|tongue|throat|stomach)\b ${W(3)}${INJURY}`) ||
        matches(left, String.raw`\b(?:vomit\w*|throw(?:ing)? up|threw up|puk\w+|nause\w+)\b`)))
  ) routes.add("swallowed");

  if (
    matches(left, String.raw`\binhal(?:e|ed|ing)\b`, String.raw`\b(?:cant|cannot|couldnt|can not|not|hard to|hard time|trouble|difficulty|short of|shortness of) breath\w*\b`, String.raw`\bbreathed\b|\bbreathing (?:in|problems?|trouble|hard|;|fumes?)`, String.raw`\b(?:passed out|unconscious|collapsed|fainted)\b`) ||
    matches(left, String.raw`\b(?:fumes?|mist|vapou?rs?)\b`, String.raw`\b(?:i|im|we|were|hes|shes|theyre|${PERSON}) (?:\w+ ){0,3}(?:cough\w*|wheez\w*|gasp\w*|dizzy|light ?headed|woozy|chok(?:es|ing|ed))\b`) ||
    (chem && matches(left, String.raw`\b(?:feel\w*|felt|got|getting|is|are|am|im) (?:\w+ )?(?:sick|ill|nauseous|queasy|faint|woozy)\b`, String.raw`\b(?:mak(?:e|es|ing)|made|ha(?:s|d|ve)|got) (?:me|us|him|her|them|everyone|(?:the |our )?${PERSON}) (?:\w+ )?(?:cry\w*|cough\w*|chok\w*|gag\w*|sick|dizzy|tear\w*|sneez\w*|puk\w*|faint)\b`)) ||
    (chem && matches(left, String.raw`\b(?:bubbl\w*|fizz\w*|hiss\w*|(?:a|yellow|green|white|toxic|gas) (?:cloud|smoke|gas|haze)|smoking|steaming)\b`, String.raw`; gas(?:es|sing)?\b`, String.raw`; (?:\w+ ){0,3}(?:up|in|into) (?:my|his|her|their) nose\b`)) ||
    (chem && matches(left, String.raw`\b(?:breath\w*|cough\w*|wheez\w*|gasp\w*|dizzy|light ?headed|chok\w+|gass(?:ed|ing)|nose|lungs?|chest is|headaches?)\b`)) ||
    // The room, not the glasses or the linens.
    matches(left.replace(rx(String.raw`.*\b(?:glass\w*|dish(?:es)?|plates?|cups?|linens?|towels?|sheets?|water|ice|laundry|mops?|drains?|traps?|rags?|cloths?|fridges?|coolers?|freezers?|trash|garbage|carpets?|bins?)\b(?! (?:pit|room|area)).*`), " "), String.raw`\b(?:strong|bad|weird|awful|toxic|burning|overpowering|heavy)\b ${W(3)}(?:smells?|odors?)\b`, String.raw`\bsmell\w* ${W(4)}(?:strong|toxic|bad|awful)\b`, String.raw`\bgas smell|\bsmell\w* (?:like |of )?(?:the )?gas\b`) && (chem || /\bgas\b/.test(left)) && !SHOPPING.test(text)
  ) {
    routes.add("breathed");
    if (matches(left, String.raw`\bthroat\b`)) routes.delete("swallowed");
  }

  if (
    (chem && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|to|across|under) (?:all over )?(?:${WHOSE} )?(?:\w+ )?skin\b`)) ||
    (chem && matches(left, String.raw`\b${SKIN}\b`) && (injured || (reached && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|across) (?:all over )?(?:(?:${WHOSE}|the|an?|\w+ing) )?(?:\w+ )?${SKIN}\b`)))) ||
    (strongChem && matches(left, String.raw`; (?:\w+ ){0,3}(?:on|in|over|onto|into|down|across) (?:all over )?${WHOSE} (?:\w+ )?${SKIN}\b`)) ||
    (chem && reached && matches(left, String.raw`\b(?:on|in|over|onto|into|down|through) ${WHOSE} (?:\w+ )?${WORN}\b`)) ||
    (chem && matches(left, String.raw`\b(?:splash\w*|squirt\w*|spray(?:ed|ing)|spill\w*|spilt|drip\w*|leaked|poured|dumped|threw|thrown|tossed|got|landed) ${W(4)}(?:on|at|in|over|onto|all over|by) (?:a |the |our |my |one of |another )?(?:\w+ )?${PERSON}\b`, String.raw`; (?:\w+ ){0,2}(?:on|all over) (?:me|myself|him|himself|her|herself)\b`)) ||
    (chem && matches(left, String.raw`\b(?:got|get|gets|getting|was|were|am|been|be) (?:\w+ )?(?:splashed|splattered|sprayed|squirted|doused|drenched|soaked)\b(?! (?:on|in|into|onto|over) (?:the |our |a )?(?:floors?|walls?|counters?|tables?|dishes|racks?|grill)\b)`, String.raw`; (?:\w+ ){0,3}(?:in|on|into) (?:the |my |his |her |a |an )?(?:open )?(?:cuts?|wounds?|scratch(?:es)?|scrapes?)\b`)) ||
    // "Bleach all down apron and legs."
    (chem && matches(left, String.raw`; (?:\w+ ){0,3}(?:on|in|over|onto|down) (?:(?:${WHOSE}|the) )?(?:${WORN}|${SKIN}) (?:and|or) (?:(?:${WHOSE}|the) )?(?:${WORN}|${SKIN})\b`)) ||
    // "It flew up at me", "a face full of it".
    (chem && matches(left, String.raw`\b(?:flew|popped|shot|blew|came|exploded|burst|foamed|bubbled|dropped|fell) ${W(4)}(?:at|on|in|over|onto|into) (?:(?:me|him|her|us|them)\b|(?:${WHOSE} )?${SKIN}\b)`, String.raw`\b(?:face|head|hand|arm) ?ful?l? of\b`, String.raw`\b${WHOSE} (?:\w+ )?${SKIN} (?:\w+ ){0,3}on fire\b`, String.raw`; (?:\w+ ){0,3}under (?:${WHOSE} )?(?:\w+ )?(?:finger)?nails?\b`)) ||
    (chem && matches(left, String.raw`; (?:\w+ ){0,3}(?:up|down|inside|under|through|into|in|on|onto|over) ${WHOSE} (?:\w+ )?${WORN}\b`)) ||
    // "Squirted my cheek", with nothing in between.
    (chem && matches(left, String.raw`\b(?:splash\w*|splatter\w*|squirt\w*|spray(?:ed|ing)|spill\w*|spilt|drip\w*|soak\w*|hit|burn(?:ed|t|s|ing)?|touch(?:ed|es)|scald\w*) (?:\w+ )?${WHOSE} (?:\w+ )?(?:${SKIN}|${WORN}|${EYES})\b`)) ||
    (chem && !SHOPPING.test(text) && /\bcuts? (?:my|him|her|them|our|his|their)\w*\b/.test(left)) ||
    // Whatever it was, it's on them: "splashed on arm".
    matches(left, String.raw`\b(?:splash\w*|squirted|sprayed) (?:on|in|onto|over|all over) (?:(?:${WHOSE}|the) )?(?:\w+ )?${SKIN}\b`) ||
    (chem && matches(left, String.raw`\b(?:rash(?:es)?|hives|blisters?|irritation|itch(?:y|ing)?|burns?) (?:\w+ ){0,2}(?:from|after|because of|caused by) ${W(3)};`)) ||
    (chem && matches(left, String.raw`\b${PERSON} (?:\w+ )?(?:splashed|sprayed|burned|burnt|soaked|doused|drenched|hurt|injured|blistered)\b`, String.raw`\b(?:burn(?:ed|t|s|ing)?|hurt|injured|splash\w*|spray(?:ed|ing)|squirt\w*|soak(?:ed|ing)|drench\w*|dous\w*) (?:our |my |the |a )?(?:\w+ )?${PERSON}\b`)) ||
    (chem && injured && matches(left, String.raw`; (?:\w+ ){0,2}(?:burn(?:s|ed|ing)?|stings?|stinging)\b(?! (?:off|out))`)) ||
    matches(left, String.raw`\b(?:my|his|her|their) ${SKIN} (?:is |are |was |were |got |just )*(?:burn\w*|blister\w*|itch\w*|sting\w*|peel\w*)\b`, String.raw`\bchemical burns?\b`, String.raw`\bskin (?:is )?burn\w*`) ||
    /\bchemical burns?\b/.test(text)
  ) {
    if (routes.size === 0 || matches(left, String.raw`\b(?:skin|hands?|arms?|face|neck|legs?)\b`)) routes.add("skin");
    // "Rubbed my eyes with degreaser on my hands."
  }
  // In the face is as likely in the eyes, and those are the first to rinse.
  if (routes.has("skin") && /\b(?:splash\w*|spray\w*|squirt\w*|flew|popped|shot|blew|mist) (?:\w+ ){0,5}face\b|\bface ?ful?l? of\b/.test(left)) return ["eyes", ...[...routes].filter((r) => r !== "eyes")];
  if (routes.size > 0) return [...routes];
  // "The dog got into the roach bait."
  if (!SHOPPING.test(text) && matches(text, String.raw`\b${SMALL} (?:\w+ )?(?:got (?:into|in|hold of)|found|opened|has|had|chewed(?: on| up)?) (?:\w+ ){0,4}(?:baits?|poisons?|rodenticides?|insecticides?|pesticides?|bait stations?)\b`)) return ["swallowed"];
  if (chem && matches(left, String.raw`\b${SMALL} (?:\w+ )?(?:got into|playing with|opened|found|had)\b`, String.raw`\b${SMALL} (?:is |was )?(?:has|got|have|holding|grabbed|reached|with) (?:the |a |an |some |our |my )?(?:open )?;`)) return [];
  // "Bleach accident", but not a case ordered by accident.
  if (chem && !SHOPPING.test(text) && !COUNTED.test(text) && /\b(?:accidents?|911|nine one one|ambulance|emergency room)\b/.test(left)) return [];
  // A person, their body and a chemical, and nobody is shopping: better to show the steps than to miss it.
  if (
    chem && !SHOPPING.test(text) && !COUNTED.test(text) && !/\b(?:strips?|papers?|dispensers?|kids? (?:tables?|clubs?|menus?|area|room|pools?|programs?))\b/.test(text) &&
    !/\b(?:for|safe|gentle|sensitive|soft|kind|clean|cleans|wash|which|recommend)\b/.test(left) &&
    matches(left, String.raw`\b(?:my|his|her|their|someones|everyones|${PERSON}s) (?:${SKIN}|${EYES}|mouth|tongue|nose|stomach|lungs?)\b`, String.raw`(?<!\bon )\b(?:${EYES}|skin|hands?|fingers?|thumbs?|wrists?|arms?|elbows?|legs?|knees?|foot|feet|toes?|neck|face|cheeks?|forehead|scalp|hair|lips?|chest|lap|stomach|tummy|tongue|throat|nose|mouth)\b`, String.raw`\b(?:kids?|child|children|baby|babies|toddlers?|infants?|puppy)\b`, String.raw`\b(?:hospital|clinic|urgent care|doctor)\b`)
  ) return [];
  if (/\blips? (?:\w+ ){0,2}blue\b|\bturn(?:ed|ing) blue\b|\bnot breathing\b|\bfoam\w* at the mouth\b|\b(?:(?:got|has|have|gave \w+) the runs|diarrhea|stomach (?:aches?|cramps?|pains?))\b|\bwont wake\b|\bseizure\b/.test(left) && !SHOPPING.test(left)) return [];
  if (/\b(?:poison(?:ed|ing)?|(?:call|dial) 911|injured|(?:someone|somebody|staff|cook|he|she) (?:is |got |was )?hurt)\b/.test(left) && (chem || /\bpoison(?:ed|ing)?\b(?! (?:ivy|bait))|\b911\b/.test(left))) return [];
  return undefined;
}

/** Two chemicals, and words for putting them together. A list, an amount, a price, "or" and "both" are an order. */
function joined(query: string, text: string): boolean {
  const all = chemicals(text.replace(/\b(?<!hand )(?:clean|sanitizer) (?:it |them |that |this |the \w+ |(?:sinks?|floors?|tables?|counters?|dishes|cups|glasses) )?with\b/g, "using"));
  const left = packing(all.left.replace(NOT_MIXED, " "), all.kinds);
  const pair = all.two || (all.kinds.size > 0 && rx(String.raw`\b${TOGETHER_WORDS}\b ${W(4)}(?:with|and|into|in) (?!(?:hot |warm |cold |tap |the )*water\b)\w`).test(left));
  if (!pair) return false;
  if (matches(left, String.raw`\b${TOGETHER_WORDS}\b`, String.raw`\b${VESSEL}\b`)) return true;
  // What they said no to isn't being added.
  const wished = chemicals(reading(ruledOut(query).rest.replace(/[,;\n]/g, " and ")));
  if (!wished.two) return false;
  const wish = wished.left;
  const only = /\b(?:or|vs|versus|instead|than|both|either)\b/.test(wish) || /\b(?:separate|one|same|my|our|the|a|this|next) (?:\w+ )?(?:invoices?|bills?|receipts?|trucks?|vans?|pallets?|accounts?|quotes?|carts?|lists?|orders?|deliver(?:y|ies))\b/.test(left) || /\b(?:strips?|papers?|kits?|labels?|signs?)\b/.test(left) || (/\b(?:replac\w*|prefer\w*|swap\w*|switch\w*|substitut\w*|upgrad\w*|trad(?:e|ing)|rather)\b/.test(left) && !/\b(?:half|part|some) (?:of )?/.test(left));
  // "Ultra San with detergent", and nothing else said.
  if (all.kinds.has("detergent") && !makesGas(all.kinds) && !ALARM.test(left) && /^(?:[\w]+ )?; with (?:\w+ )?;$/.test(left)) return false;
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

/** "Sanitizer, the bleach smell is too strong" is why they want another one. Only when nothing says they're breathing it now. */
function besidesTheSmell(query: string, text: string): string {
  const all = chemicals(text);
  if (!all.two || ALARM.test(all.left) || /\b(?:room|kitchen|pit|area|bathroom|building|here|in the|call|who|what|why)\b/.test(all.left)) return text;
  const pieces = query.split(/[,.;:\n]|\b(?:because|cause|cuz|since|as|but)\b/i).map((p) => reading(inEnglish(p)));
  const asks = pieces.filter((p) => !/\bsmell/.test(p) && chemicals(p).kinds.size > 0);
  return asks.length > 0 && asks.length < pieces.length ? text.replace(/\b(?:the |that |this )?(?:\w+ )?smells?(?: (?:is|are|its|of|from|way|just|too|so|really|kinda|a|bit|\w+))* (?:strong|bad|much|awful|harsh|heavy)\b/g, " ") : text;
}

const TAKEN = String.raw`(?:ate|eat|eats|eating|eaten|drank|drink|drinks|drinking|drunk|lick\w*|swallow\w*|chew\w*|sip(?:s|ped|ping)?|tast(?:ed|ing)|bit|biting|sucked|sucking|gulp\w*|chug\w*|guzzl\w*|slurp\w*|had a bite of|put)`;
/** A person or a pet, then what they took, and nothing in between that starts something else. */
const ATE = new RegExp(
  String.raw`\b${PERSON} (?:(?!and\b|or\b|need\w*\b|who\b)\w+ ){0,3}${TAKEN} (?:(?!and\b|or\b|so\b|then\b|need\w*\b|want\w*\b|with\b|at\b|here\b|by\b|while\b|like\b|before\b|after\b)\w+ ){0,4}?(?:tablets?|tabs?|pods?|pucks?|capsules?|pellets?|bait\w*|traps?|poison\w*|repellents?|wax|bleach\w*|chlorin\w*|ultrasan|oasis|quat|sanitizer|detergents?|degreasers?|de ?limers?|lime a way|cleaners?|soaps?|polish|presoak|rinse (?:aid|additive|agent)|softener|chemicals?|powder|concentrate|solution|smart ?power|solid (?:power|brilliance)|orange force|pantastic|scout|dip ?it|aquanomic|bio ?care|stain ?blaster|sink (?:and )?surface|mop (?:bucket|water|sink)|buckets?|spray bottles?|dry wipes?|wet wipes?|wipes?)\b(?! (?:station|line|sink))`,
);
const PUT = /\bput\b/;

function read(query: string): Danger | undefined {
  const took = ATE.exec(reading(inEnglish(query)).replace(/\b(?:rats?|mice|mouse|ants?|roach\w*|cockroach\w*|bugs?|flies|termites?)\b(?= (?:\w+ ){0,2}(?:ate|eat|eats|eating|got))/g, "it"))?.[0];
  if (took && (!PUT.test(took) || /\b(?:in|into) (?:her|his|their|my) mouth\b/.test(query))) return { need: "hurt", routes: ["swallowed"] };
  const text = FINE.reduce((t, [fine, to]) => t.replace(fine, to), reading(inEnglish(query))).replace(/\s+/g, " ").trim();
  const { kinds, two, left } = chemicals(besidesTheSmell(query, text));
  const plural = /\b(?:cleaners|chemicals|sanitizers|products|soaps|detergents|them|stuff|bottles|jugs)\b/.test(plain(query));

  // Already together: "mixed the bleach and acid", "poured bleach on delimer".
  const already =
    (two || plural || (kinds.size > 0 && /\bwith (?!(?:hot |warm |cold |tap |the )*water\b)/.test(left))) &&
    rx(String.raw`\b${MIXED}\b`).test(packing(left.replace(NOT_MIXED, " "), kinds)) &&
    !rx(String.raw`${MAYBE} (?:\w+ |; ){0,3}${MIXED}\b(?! by accident)`).test(left.replace(/\bif (?:i|we|you|someone|staff)\b/g, " "));
  const poured = two && matches(left, String.raw`\b(?:i|we|he|she|they|guy|someone|somebody|staff|${PERSON}) (?:\w+ ){0,2}(?:poured|dumped) ${W(3)}; .*;`, String.raw`\b(?:poured|added|dumped|spilled|splashed) ${W(4)}; ${W(4)}(?:in|into|on|onto|to|over|with|and|together) ${W(4)};?`, String.raw`\b(?:poured|pouring|dumped) (?:them|it|both) together\b`) && !/\b(?:order|invoice|cart|list)\b/.test(left);
  const put = two && !rx(String.raw`${MAYBE} (?:\w+ ){0,2}put\b`).test(left) && matches(left, String.raw`\b(?:someone|somebody|he|she|they|guy|staff|cook|i|we) (?:\w+ )?put ${W(2)}; ${W(2)}(?:in|into|on|with) ${W(2)};`);
  const slipped = BY_MISTAKE.test(left) && (two || rx(String.raw`\b${TOGETHER_WORDS}\b`).test(left.replace(NOT_MIXED, " ")));
  const gas: Route[] = already || poured || put || slipped ? ["breathed"] : [];

  const routes = hurt(text, left, kinds);
  if (routes || gas.length > 0) return { need: "hurt", routes: [...new Set([...(routes ?? []), ...gas])] };

  // "The last case leaked in the box, can you send another."
  const again = /\b(?:another|replacements?|replaced?|refund|credit|new one|exchange)\b/.test(left) && !/\b(?:floor|ground|everywhere|all over|help|how|clean\w*|what|now|under|puddle|carpet|truck|car)\b/.test(left);
  const spilt = again ? "" : left.replace(NOT_A_SPILL, " ");
  if (kinds.size > 0 && ((SPILLED.test(spilt) && !(PLUMBED.test(text) && !/\bspill/.test(spilt))) || /^; on (?:the |our |my )?(?:floor|ground|tile|carpet)s?$/.test(spilt))) return { need: "spill", routes: [] };
  if (joined(query, text)) {
    // "Went down the drain together", "what's that gas": it has happened, so somebody may be breathing it.
    const happened = !/\b(?:if|can|could|should|does|do|will|would|is it|ok|okay)\b/.test(left) && /\b(?:went (?:in|into|down)|got (?:in|into)|topped (?:off|up)|(?:that|the|this|some) gas|stinks?|reeks?)\b/.test(left);
    return happened ? { need: "hurt", routes: ["breathed"] } : { need: "mix", routes: [] };
  }
  if (EMERGENCY.test(text) && !/\b(?:repair\w*|fix\w*|broken|leak\w*|tech\w*|plumb\w*)\b/.test(text)) return { need: "emergency", routes: [] };
  return undefined;
}
