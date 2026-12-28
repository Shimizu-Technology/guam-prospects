import { inEnglish, sounds } from "./accident-words.ts";
import { changesAnOrder, ruledOut } from "./ruled-out.ts";
import { corrected, OTHER_MACHINES, plain, BURNED_ON } from "./spelling.ts";

/*
 * Reads a request for what comes before any product. There are three answers:
 * 1. Somebody is hurt, said plainly: who, and what happened. Only the first aid is shown (`danger`).
 * 2. It could be about an accident, and it isn't clear. The search runs as usual, with the first aid open
 *    above it (`couldBe`). Any word in accident-words.ts is enough, and when in doubt it's this one.
 * 3. Nothing of the kind.
 * A spill, two chemicals about to be put together and a call for the emergency number are in here too.
 */

export type Route = "eyes" | "skin" | "swallowed" | "breathed";
export interface Danger {
  need: "hurt" | "spill" | "mix" | "emergency";
  /** How it reached them, when they said. */
  routes: Route[];
}

/** "Our dishwasher has burns on both arms", "the dishwasher took a sip of bleach": somebody, not the machine. */
const A_PERSON = [
  /\bdish ?washers?(?= (?:(?!machines?|cycles?|racks?|detergent|sanitizer|soap)\w+ ){0,4}?(?:(?:drank|ate)(?! (?:up|through|all|\d+|two|three|our|my|the (?:plates?|dishes|silver\w*|cups?|glass\w*))\b)|drunk|swallow\w*|lick\w*|sipp?\w*|chug\w*|tasted|downed|gulp\w*|inhal\w*|breath\w*|cough\w*|chok(?:ed|ing)|faint\w*|passed out|vomit\w*|threw up|throwing up|dizzy|sick|(?:took|had|taking) (?:a |an |some )?(?:\w+ )?(?:drink|sip|swig|gulp|swallow|mouthful|taste|lick)s?|blister\w*|rash(?:es)?|scalded|injured|bleeding|crying|cant (?:breathe|see)|got into|(?:has|have|had|got|with) (?:[\w]+ ){0,3}burns(?! (?:marks?|spots?)\b))\b)/g,
  /\bdish ?washers?(?= (?:\w+ ){0,8}?(?:his|her|their|(?:on|in) (?:both|the)) (?:(?!wash|spray|rinse|robot)\w+ )?(?:skin|hands?|fingers?|wrists?|arms|arm|face|eyes?|mouth|legs?|feet|foot|neck|lips?|throat)\b)/g,
  /\bdish ?washers(?= (?:\w+ )?(?:skin|hands?|fingers?|wrists?|face|eyes?|mouth|legs?|feet|foot|neck|lips?|throat)\b)/g,
];
/** What was typed, with its spelling put right, one way of writing a dish machine and no punctuation. */
export const reading = (query: string) =>
  A_PERSON.reduce((text, person) => text.replace(person, "worker"), plain(corrected(query)))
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
const PERSON = String.raw`(?:me|myself|him|himself|her|herself|us|someone|somebody|everyone|staff|crew|workers?|co ?workers?|employees?|cooks?|chefs?|servers?|waiters?|waitress(?:es)?|bussers?|busboys?|bartenders?|cashiers?|janitors?|housekeepers?|maids?|managers?|boss|guys?|man|woman|men|women|lady|girls?|boys?|kids?|child|children|baby|babies|toddlers?|infants?|son|daughter|nephew|niece|cousin|brother|sister|mom|dad|mother|father|wife|husband|friend|uncle|aunt\w*|guests?|customers?|patrons?|visitors?|students?|people|persons?|grand(?:ma|pa|mother|father|son|daughter|kids?|child)|stewards?|stewardess|barbacks?|baristas?|hostess|porters?|trainees?|teammates?|helpers?|drivers?|tenants?|residents?|patients?|neighbou?rs?|new hires?|teenagers?|dogs?|puppy|cats?|pets?|she|he|they)`;
const REACHED = String.raw`(?:wiped|splash\w*|splatter\w*|spatter\w*|squirt\w*|spray(?:ed|ing|s)?|spill\w*|spilt|drip\w*|leak\w*|pour\w*|dump\w*|flew|soaked|soaking|doused|drenched|covered|touch(?:ed|es|ing)|rubb(?:ed|ing)|got|get|gets|getting|went|landed|fell|threw|thrown|tossed)`;
const INJURY = String.raw`(?:burn(?:s|ed|t|ing)?|sting(?:s|ing)?|stung|blister\w*|rash(?:es)?|itch\w*|irritat\w*|peel(?:s|ed|ing)|hurt(?:s|ing)?|sore|pain\w*|numb|swollen|swelling|swelled|bleed\w*|raw|redness|on fire|(?:is|are|turned|went|got|looks?) (?:\w+ )?(?:red|white)|red)`;
const SMALL = String.raw`(?:kids?|child|children|baby|babies|toddlers?|infants?|son|daughter|dogs?|puppy|cats?|pets?|nephew|niece)`;

const SMALL_ONE = String.raw`\b${SMALL}\b(?! (?:tables?|clubs?|menus?|area|room|pools?|programs?|seats?|chairs?|high chairs?|proof|safe|friendly|care|shop|store|wash|grooming|food|beds?))`;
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
  // "Cigar smoke on bar counter": something to clean, with no chemical, no mixing and nobody breathing it.
  [/^(?!.*\b(?:mix\w*|combin\w*|together|chem\w*|bleach\w*|chlor\w*|acid|ammonia|vinegar|sanitizer|quats?|oasis|ultrasan|delimer|limeaway|detergent|fumes?|gas|cough\w*|breath\w*|inhal\w*|dizzy|sick|eyes?|throat|lungs?|burn\w*|fire|flames?|buckets?|sinks?|drains?|machines?|motors?|coming|came|rising|started?|help|911|yellow|green|white|toxic)\b)((?:.* )?)(?:(?:cigars?|cigarettes?|tobacco) smok(?:e|y|ing)(?: (?:smells?|odou?rs?|stains?|film|residue))?|smok(?:e|y)(?: (?:smells?|odou?rs?|stains?|film|residue))?(?= (?:on|off) (?:(?:the|our|my|a) )?(?:\w+ )?(?:bars?|counters?|countertops?|walls?|tables?|ceilings?|windows?|surfaces?|hoods?|stainless|glass|tiles?|chairs?|booths?)\b))/g, "$1"],
  [/\bbaby showers?\b|\b(?:dog|cat|pet) (?:kennels?|food|bowls?|area|friendly|park|shop|store|hotel|wash|grooming|beds?|smells?|hair)\b|\bpet safe\b|\b(?:fingerprints?|crumbs|mess(?:es)?|stains?|spills?|crayon|germs?) (?:left )?(?:from|by) (?:the |our )?(?:kids?|child|children|toddlers?|babies|dogs?|cats?|pets?|hands?|fingers?|hair)\b/g, " "],
  // "My kids used to love those" is about buying it again.
  [/\b(?:my |our |the )?(?:kids|children) used to (?:love|like|enjoy) (?:those|them|it|that|these|this)\b/g, " "],
  [/\bover my dead body\b|\bbr(?:oke|eak|eaking) up\b|\bswallow\w* (?:my|his|her|our|their|your) pride\b|\bchok(?:e|ed|es|ing) on (?:the |these |our |my |your )?(?:costs?|prices?|pricing|bills?|debt|rent|fees?|quotes?)\b|\barm (?:and |n )?hammer\b|\bhead (?:and |n )?shoulders\b|\beye ?level\b|\bskin ?(?:safe|friendly|care)\b|\bhands? ?safe\b/g, " "],
  [/\b(?:eye ?wash(?: station)?|safety (?:glasses|goggles)|face (?:shields?|masks?)|(?:rinse|wash|spray|spinner) arms?|mop heads?|sprayer heads?|hands? (?:free|held|towels?|dryers?|lotion|cream|dish\w*|wip(?:e|es)|rails?)|by hand|finger ?prints?|table legs?|chair legs?|bottle ?necks?|chicken \w+|back (?:door|bar|room|kitchen|area|order|up|in|on|to)|body wash|hair ?nets?|foot ?wear|first aid kits?|arm chairs?)\b/g, " "],
  [/\b(?:dish machine|machines?|dispensers?) (?:\w+ )?(?:eats?|eating|ate|drinks?|drinking|drank)\b|\b(?:drinking|drinks?) (?:water|glass(?:es)?|straws?|fountains?|dispensers?|machines?|cups?|stations?)\b|\bmixed drinks?\b/g, " "],
  [/\bburn(?:t|ed)?(?: on)? (?:pots?|pans?|grease|oil|food|cheese|rice|sugar|carbon|crust|trays?|sauce|meat|milk|residue|spots?|marks?|stuff|grill|oven|stove)\b|\b(?:pots?|pans?|grease|oil|food|cheese|rice|sugar|trays?|sauce|meat) (?:is |are |that |got )?burn(?:t|ed)?(?: on)?\b(?! (?:my|his|her|their|our|me|him|us|the \w+s)\b)|\bburnt on\b|\bburners?\b|\bsun ?burn\w*\b/g, " "],
  // Burned on, or burning it off, is kitchen soil. On somebody it isn't.
  [new RegExp(String.raw`\bburn(?:t|ed|ing|s)?(?: on| off| up)?(?: to| the| our| my)? ${BURNED_ON}\b(?! (?:\w+ ){0,2}(?:on|in|into|over|at|hit|got) (?:my|his|her|their|our|me|him|us|them|the \w+s)\b)`, "g"), " "],
  [/\bburn(?:t|ed) on\b(?! (?:my|his|her|their|our|the|contact|me|him|her|us|them|a|an|skin|hands?|arms?|fingers?|face|eyes?|legs?|feet|wrists?|necks?|lips?)\b)/g, " "],
  // A machine that smells hot wants a visit.
  [/\bburn(?:t|ing) (?:\w+ )?(?:smells?|odou?rs?)\b(?=.*\b(?:machines?|motors?|pumps?|dispensers?|boosters?|heaters?|fans?|conveyors?|outlets?|plugs?|wir(?:es?|ing)|glasswashers?)\b)|(?<=\b(?:machines?|motors?|pumps?|dispensers?|boosters?|heaters?|fans?|conveyors?|outlets?|plugs?|wir(?:es?|ing)|glasswashers?)\b.*)(?:\bburn(?:t|ing) (?:\w+ )?(?:smells?|odou?rs?)\b|\bsmell(?:s|ing|ed)? (?:like )?(?:its |it is |something )?burn(?:t|ing)?\b)/g, " "],
  // "Got any bleach on hand?" asks what's in stock, unless something hurts.
  [/\bany (?:\w+ ){1,5}on hand\b(?!.*\b(?:burn\w*|sting\w*|hurt\w*|itch\w*|rash\w*|red|peel\w*|blister\w*|help|pain\w*|skin|eyes?|now|got)\b)/g, " "],
  // "Soap that won't irritate hands."
  [/\b(?:doesnt|does not|dont|do not|wont|will not|isnt|not|without|no|never|less)(?! (?:stop|quit|breath|see|open)) (?:(?!stop|quit)\w+ ){0,2}(?:burn\w*|irritat\w*|hurt\w*|sting\w*|itch\w*|rash\w*|peel\w*|dry\w*)\b(?: (?:my|our|your|the|their))?(?: (?:skin|hands?|eyes))?/g, " "],
  [/\b(?:gentle|safe|soft|good|easy|kind|ok|okay|mild) (?:enough )?(?:on|for|to) (?:the |your |my |our )?(?:hands?|skin|staff|kids?|guests?|eyes|nails)(?: and (?:hands?|skin|eyes|nails|nose))?\b/g, " "],
  [/\b(?:gas (?:station|stove|grill|burner|range|oven|line|dryer)s?|propane gas|(?:rats?|ants?|roach\w*|mouse|mice|bugs?|cockroach\w*|flies|termites?) (?:ate|eat|eats|eating|drank|got into|poison\w*)|(?:rat|ant|roach|mouse|bug|food) poison\w*|ate (?:through|away)|chok(?:ing|e) hazards?)\b/g, " "],
  [/\b(?:low|no|less|without|zero|free of|remove\w*|kitchen|hood|exhaust|cooking|grease|fryer|diesel|vent\w*) (?:\w+ )?(?:fumes?|odors?|smells?)\b(?! (?:like|of|strong|so|really|toxic|bad)\b)|\bfumes? (?:hoods?|free|extract\w*|vents?|exhaust)\b/g, " "],
];

/** What gets on a shirt or a tablecloth and washes out. */
const STAINS = String.raw`(?:(?:red|white|black|iced?|hot|cold|soy|bbq|barbecue|tomato|hot|fish|pasta|spaghetti|teriyaki|finadene|cooking|olive|fryer|motor|orange|grape|cherry|fruit|chicken|beef|chocolate|ice|baby|pizza|some|greasy|sticky) )*(?:coffees?|teas?|boba|wines?|beers?|sodas?|coke|pepsi|juices?|milk|milkshakes?|smoothies?|cocktails?|liquor|kool ?aid|lemonade|ketchup|catsup|mustard|mayo|mayonnaise|sauces?|salsa|gravy|soups?|ramen|curry|dressing|syrup|jelly|jam|honey|chocolate|butter|oil|grease|eggs?|yolk|rice|food|cream|yogurt|finadene|kimchee|kimchi|kelaguen|adobo|blood|sweat|ink|makeup|lipstick|foundation|mascara|sunscreen|sunblock|lotion|mud|dirt|grass|crayons?|wax|gum|cake|frosting|icing|spaghetti|noodles|pasta|chili)`;
const CLOTH = String.raw`(?:clothes|clothing|shirts?|t ?shirts?|polos?|blouses?|dress(?:es)?|skirts?|suits?|ties?|jackets?|sweaters?|pants|trousers|jeans|shorts|uniforms?|aprons?|sleeves?|chef coats?|coats?|whites|linens?|table ?cloths?|table ?linens?|napkins?|sheets?|bed ?sheets?|pillow ?cases?|bedding|blankets?|comforters?|duvets?|towels?|rags?|carpets?|rugs?|curtains?|couch(?:es)?|sofas?|chairs?|cushions?|upholstery|mattress(?:es)?|floors?|tables?|counters?|menus?|tiles?|walls?)`;
const LANDED = String.raw`(?:spill\w*|spilt|splash\w*|splatter\w*|drip\w*|dropp?(?:ed|ing)?|dump\w*|pour\w*|smear\w*|got|get|gets|getting|knocked|rubbed)`;
/** "I spilled coffee on my shirt": a stain. Only what's eaten, drunk or worn, only on cloth or a floor, and the rest of what they said still counts. */
const A_STAIN = [
  new RegExp(String.raw`\b(?:(?:i|we|he|she|they|someone|somebody|${PERSON}) (?:just |accidentally )?)?(?:${LANDED} )?(?:(?:a|the|my|his|her|their|our|some|of|cup|glass|bottle|bowl|plate|tray|bit|lot|over) )*${STAINS}(?: stains?| spots?)? (?:(?:is|are|was|got|went|fell|dripped|leaked|spilled|splashed|all|down|just|that) )*(?:on|onto|over|in|into|from|out of|off) (?:(?:to|the|my|his|her|their|our|a|an|some|one|of|\w+s|\w+) ){0,3}?${CLOTH}\b`, "g"),
  new RegExp(String.raw`\b(?:(?:my|his|her|their|our|the|a|\w+s) )?(?:\w+ )?${CLOTH} (?:has|have|had|got|is|are|was|were|with|covered|stained|soaked|full|splashed) (?:(?:all|been|covered|soaked|stained|splashed|spilled|with|in|by|of|some|a|the|dried|old|big) )*${STAINS}(?: (?:spilled|splashed|dripped|all over|on))?(?: (?:it|them))?\b(?: stains?| spots?)?`, "g"),
];
const BY_HAND = /\b(?:by|on|off) hand\b|\bhand (?:soaps?|sanitizer|towels?|wash\w*)\b|\bhead (?:chef|cook)\b/g;
/** Then it's no laundry question. */
const ON_SOMEBODY = new RegExp(String.raw`\b(?:burn(?!t? on)\w*|scald\w*|sting\w*|stung|blister\w*|rash\w*|itch\w*|hurt\w*|bleeding|cut|swallow\w*|drank|cough\w*|dizzy|breath\w*|vomit\w*|sick|poison\w*|emergency|911|${SKIN.slice(3, -1).replace("|head|", "|")}|${EYES.slice(3, -1)}|mouth)\b`);

const withoutStain = (text: string) => (ON_SOMEBODY.test(text.replace(BY_HAND, " ")) ? text : A_STAIN.reduce((t, stain) => t.replace(stain, " "), text));
/** A stain on something that goes in the wash. */
export const inTheWash = (query: string) => {
  const text = reading(inEnglish(query));
  const left = withoutStain(text);
  return left !== text && !/\b(?:carpets?|rugs?|floors?|tables?|counters?|walls?|tiles?|couch\w*|sofas?|chairs?|cushions?|upholstery|mattress\w*|menus?)\b/.test(text);
};

/** "Spilled wine": what was spilled isn't a chemical. */
const FOOD = String.raw`(?:wine|coffee|soda|milk|oil|grease|food|beer|juice|sauce|drinks?|soup|rice|blood|wax|ink|syrup|ketchup|water)`;
const NOT_A_SPILL = new RegExp(String.raw`\b(?:for|on|and) (?:\w+ )?spills\b|\bspill\w* (?:of )?(?:some |the |a )?(?:(?:cooking|frying|fryer|olive|vegetable|canola) )?${FOOD}\b(?! (?:and|n|with|plus) (?:the |some |our )?;)|\b${FOOD} (?:is |was |got )?spill\w*|\bdropp?(?:ed|ing)? ?offs?\b|\bspill(?:ed)? (?:pads?|mats?|proof)\b`, "g");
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
    .replace(rx(String.raw`\b(?:mixed|assorted) (?!(?:an?|the|our|my|two|\d+) )(?:\w+ )?${PACKED}\b`), " ")
    .replace(rx(String.raw`\b(?:\d+|an?|one|two|three|four|five|six) ${PACKED} (?:each )?(?:mixed|mix|combined)\b(?! (?:with|in|into|up|by)\b)|\b(?:each|${PACKED}) mixed\b(?! (?:with|in|into|up|by)\b)`), " ")
    .replace(rx(String.raw`\b(?:combin\w*|consolidat\w*) (?:[\w;]+ ){0,8}(?:orders?|shipments?|deliver(?:y|ies)|invoices?|accounts?|purchases?|quotes?|bills?)\b(?! to\b)`), " ");
  t = t.replace(rx(String.raw`\bmix of (?=\d+ ${PACKED}\b)`), " ");
  if (!makesGas(kinds)) t = t.replace(/\b(?:an?|the|our|my|your|some|good|nice|usual|same) mix of\b/g, " ");
  return t;
}

/** Past tense: it has already happened. */
const MIXED = String.raw`(?:mixed|combined|blended)`;
const TOGETHER_WORDS = String.raw`(?:mix(?:ed|es|ing)?|combin(?:e|ed|es|ing)|blend(?:ed|s|ing)?|react\w*)`;
const NOT_MIXED = /\bmix (?:and|n) match\b|\bmix\w* (?:[\w;]+ ){1,7}?(?:on|in|onto|into) (?:one|a|the same|the|our|same|1) (?:pallet|case|box|carton|order|shipment|truck|delivery|invoice)\b|\b(?:mix|blend|combine)\w* (?:the |our |my |your )?(?:pric\w+|costs?|quotes?|discounts?)\b|\bmix(?:ed)? (?:on|onto|in|into) (?:one|a|an|the same|the|our|same) (?:pallet|box|case|order|truck|delivery|shipment|invoice)\b|\bmix(?:ed|ing)? (?:drinks?|orders?|ratios?|berr\w+|cases?|pallets?|loads?|stations?|up)\b(?! (?:the |two |our |my )*;)|\b(?:remix|mixers?)\b|\bmix\w* (?:\w+ ){0,2}?(?:with|in|into) (?:the |hot |warm |cold |tap |or |and |\d+ )*(?:gal\w* |oz )?(?:of )?water\b|\bmix\w* ; (?:with|in|into) (?:the |hot |warm |cold |tap |or |and |\d+ )*(?:gal\w* )?(?:of )?water\b/g;
const BY_MISTAKE = /\b(?:accident\w*|by mistake|mistakenly|oops|on accident)\b/;
const MAYBE = String.raw`\b(?:can|could|should|be|is|are|if|when|get|gets|never|dont|not)`;
/** An order, a price, a delivery. */
const SHOPPING = /\b(?:prices?|pricing|costs?|quote\w*|reorder\w*|orders?|ordering|buy|buying|purchase|sell|sells|need|needs|carry|stock|deliver\w*|ship\w*|have|send|bring|want|get|cheap\w*|invoice|bill|bills|sale|pickup|pick up|refills?)\b/;
const COUNTED = /\b(?:\d+|an?|one|two|three|four|five|six) ?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pails?|jugs?|bottles?|buckets?|drums?|packs?|pks?|pcs|rolls?)\b/;
const VESSEL = String.raw`(?!(?:one|a single) (?:pail|bucket|jug|tub|drum|bottle|container)s? (?:of )?;)(?:same|one|a single) (?:\w+ )?(?:drains?|buckets?|sinks?|containers?|bottles?|tanks?|pails?|basins?|compartments?|mops?|loads?|cycles?|rags?|water|rinse|jugs?|machines?|tubs?)`;

const matches = (text: string, ...all: string[]) => any(...all).test(text);

const BEVERAGE = String.raw`(?:coffee|beers?|wine|sodas?|juice|milk|tea|smoothies?|cocktails?|liquor|vodka|whiskey|margaritas?|coke|lemonade)`;
/** Somebody, or a part of them: "my eye", "coworker", "we". */
const WHO = rx(String.raw`\b(?:i|im|ive|we|weve|${PERSON})\b|\b(?:my|his|her|their|our|someones|\w+s) (?:\w+ )?(?:${SKIN}|${EYES}|mouth|throat|lungs?|tongue|nose|stomach)\b`);
/** It has happened, whoever it was. */
const HAPPENED = String.raw`(?:drank|swallowed|ate|licked|sipped|inhaled|breathed|splashed|splattered|squirted|sprayed|spilled|dripped|leaked|flew|got|went|burn(?:ed|t)|burning|stinging|fainted|passed out|collapsed|unconscious|coughing|choking|vomiting|throwing up|threw up|swollen|blistered|dizzy|(?:cant|cannot|can not|couldnt|hard to|trouble|difficulty) breath\w*|^(?:chemical|;) burns?|^breathing)`;
/** "So nothing gets in their eyes", "if it touches skin", "do you sell masks for fumes": nobody is hurt yet. */
const NOT_YET = /\b(?:so (?:nothing|that|it|they|nobody|we|i|no one|none)|to (?:keep|stop|prevent|protect|avoid)|for when|in case|if|when|whenever|prevent\w*|protect\w*|avoid\w*|safe (?:to|for|on|if)|does|will|would|(?<!\b(?:what|now|should|can) )do (?:you|u|we|i|they)|are (?:there|these|those|they|your)|which)\b/;
const BY_SOMEBODY = rx(String.raw`\b(?:i|we|he|she|they|${PERSON}) (?:(?!if\b|to\b|when\b)\w+ ){0,3}${HAPPENED}\b`);
/** Whether it's a plain report: somebody, and what happened to them. */
const plainly = (left: string) => (!NOT_YET.test(left) && IN_SHORT.test(left)) || (NOT_YET.test(left) || /\bneeds?\b(?! (?:help|a doctor|an ambulance|to know|poison))|\b(?:orders?|prices?|quotes?|cases?)\b/.test(left) ? BY_SOMEBODY.test(left) : WHO.test(left) || rx(String.raw`\b${HAPPENED}\b`).test(left));

/** Said short, and still a report: "sanitizer in eye", "rash on hands from Oasis 146", "drunk cleaner". */
const IN_SHORT = any(
  String.raw`; (?:\w+ ){0,3}(?:in|into|inside|near|on) (?:(?:${WHOSE}|the|an?|one) )?(?:\w+ )?(?:${EYES}|mouth|nose|throat)\b`,
  String.raw`^(?:\w+ )?(?:; ${EYES}|${EYES} ;)$`,
  // "Splash in the eye from Ultra San".
  String.raw`^(?:(?:an?|got|some|small|big|chemical|help) )*(?:splash(?:ed|es)?|squirt(?:ed)?|spray(?:ed)?|splatter(?:ed)?|drops?) (?:\w+ )?(?:in|into|on) (?:(?:${WHOSE}|the|an?|one|both) )?(?:\w+ )?(?:${EYES}|${SKIN}|mouth)(?: (?:from|by|with|of) (?:the |some |our )*;)?$`,
  String.raw`\b(?:rash(?:es)?|hives|blisters?|welts|burns?|itch(?:y|ing)|stinging|irritation|redness|swelling) (?:\w+ ){0,3}(?:from|after|by|because of) ${W(3)};`,
  String.raw`\b(?:rash(?:es)?|hives|blisters?|welts|burns?|itch(?:y|ing)|stinging|irritation|redness|swelling) (?:\w+ ){0,2}(?:on|all over|over) (?:(?:${WHOSE}|the) )?(?:\w+ )?${SKIN} (?:\w+ ){0,2};`,
  // "Eye hurts from sanitizer", "eyes burning", "red eyes from bleach".
  String.raw`\bred ${EYES} (?:from|after|because of) ${W(3)};`,
  String.raw`(?:^|\b(?:my|his|her|their|one|left|right|both) )${EYES} (?:(?!glass\w*|level|catching)\w+ ){0,2}${INJURY}\b`,
  String.raw`\bdrunk (?:(?:the|some|a|of|from|bottle|cup|bit|little) )*;`,
  String.raw`^(?:\w+ )?; (?:all )?(?:on|over|in) (?:(?:${WHOSE}|the) )?(?!hand$)${SKIN}(?: (?:help|please|what now|now))?$`,
);

/** Bought, sent or billed by mistake is about an order. What they did with it, or who it touched, isn't. */
const WRONG_ORDER = /\b(?:re ?)?(?:ordered|ordering|bought|purchased|sent|shipped|delivered|received|billed|charged|invoiced|quoted|picked up|got the wrong|added (?:[\w;]+ ){1,5}to (?:my|our|the) (?:order|cart|list))\b/;
const HANDLED = /\b(?:mix\w*|combin\w*|blend\w*|pour\w*|used|using|put|dump\w*|spray\w*|splash\w*|spill\w*|spilt|touch\w*|together|drank|drink\w*|drunk|ate|eat\w*|swallow\w*|tast\w*|serv\w*|smell\w*|fumes?|gas|cough\w*|dizzy|vomit\w*|threw up|burn\w*|sting\w*|rash\w*|itch\w*|hurt\w*|sick|help)\b/;
/** "Got degreaser by mistake, need to return it": it's going back. */
const GOING_BACK = /\b(?:return(?:ing)?|exchang(?:e|ing)|refund\w*|credit|(?:send|sending|take|taking|sent) (?:[\w;]+ ){0,3}back)\b/;
/** "Got it in the quat", "into the bleach tank" is where it went, not an order. */
const WENT_IN = /\b(?:in|into|onto|inside|on|over) (?!(?:(?:the|our|my|this|that|your|last|an?) )*(?:\w+ )?(?:orders?|cart|list|invoice|bill|delivery|shipment|truck|account|box|case|stock|error|time|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d+)\b)/;
const orderMistake = (text: string) => {
  // "Hand soap" is something to buy, not a hand.
  const said = text.replace(/\bhand (?=(?:soaps?|saniti[sz]ers?|wash|gel|towels?|care|dish\w*)\b)/g, " ");
  return BY_MISTAKE.test(text) && (WRONG_ORDER.test(said) || GOING_BACK.test(said)) && !HANDLED.test(said) && !WENT_IN.test(said) && !rx(String.raw`\b(?:${SKIN}|${EYES}|mouth|throat|nose|lungs?|stomach|tongue)\b`).test(said);
};
const onOrder = (text: string) =>
  orderMistake(text) ? text.replace(/\b(?:accident\w*|by accident|on accident|by mistake|mistakenly|mistake|oops)\b/g, " ") : text;
/** "Sick of the old soap" is tired of it. A child, a pet, or nothing being asked for could still be somebody ill. */
const fedUp = (text: string) => (rx(String.raw`\b${SMALL}\b`).test(text) || !SHOPPING.test(text) ? text : text.replace(/\b(?:(?:got|get|getting|is|are|am|im|were|was) )?(?:so |really |just )?sick (?:and tired )?of\b/g, " "));

/** Asking for something, or about it. */
const BUYING = /\b(?:price\w*|pricing|quot\w*|costs?|orders?|ordered|ordering|reorder\w*|need(?:s|ed|ing)?|wants?|wanted|looking|interested|recommend\w*|sell|carry|stock|restock\w*|buy\w*|deliver\w*|deliveries|ship\w*|send|bring|drop|pick ?up|lease\w*|leasing|rent\w*|install\w*|invoices?|bill(?:s|ed|ing)?|accounts?|appointments?|schedul\w*|visits?|service\w*|reps?|hours|open|closed|address|cases?|cs|\d+ \w+|boxes|refills?|available|availability|have any|do you|do u|can you|can u|could you|could u|which|what (?!do i do|now|to do|happens|happened|should i do)|got any|do they|how (?:do|much|many|often|can|long|to)|where|when do|please|pls|thanks|thank you|asap|or something)\b/;
const DID = String.raw`(?:\w{3,}ed|was|were|got|went|came|fell|left|threw|put|cut|hit|ran|had|took|felt|broke|blew|flew|gave|drank|ate|did|used|says|said|has|is|cant|couldnt|wont|keeps?|just)`;
/**
 * Something being told, not asked for: somebody, and what they did or how they are, or a thing that went wrong.
 * Nobody searches that way, so it may be an accident in words that aren't listed anywhere.
 */
const TOLD = any(
  String.raw`\b(?:i|we|he|she|they|it|${PERSON}) (?:[\w;]+ ){0,3}${DID}\b`,
  String.raw`\b(?:his|her|their|my) \w+ (?:is|are|was|were|has|got|went|feels?|looks?)\b`,
  String.raw`(?:;|\b(?:the|a|an|some|this|that|our) \w+(?: \w+)?(?: \w+)?) (?:just )?(?:came|went|got|hit|fell|flew|burst|blew|popped|exploded|broke|made|sprayed|squirted|leaked|spilled|dripped|started|knocked|melted)\b`,
  String.raw`^(?:please )?(?:help|sos)(?: please| me)*$`,
);
/** "The hose burst and got everyone." */
const HIT = any(String.raw`\b(?:hit|got|onto|on|at|over|made) (?:\w+ ){0,2}${PERSON}\b`, String.raw`\b(?:nobody|no one) (?:can|could)\b`);
/** How somebody is, or what somebody has done, in any words at all. */
const ABOUT_SOMEBODY = any(String.raw`\b(?:im(?! (?:trying|on a|opening|calling|asking|writing|the|a|an|with|from|out|looking|new|in)\b)|hes|shes|theyre|he|she|him|his|her)\b`, String.raw`\b(?!(?:asked|called|emailed|texted|told|charged|billed|helped|recommended|referred|visited|owed|promised|offered|quoted|showed|named|informed|trained)\b)\w{3,}ed (?:me|him|her|us)\b`, String.raw`\b(?:kitchen|line|room|shift|place|team) (?:is|are|got|went|started|keeps?)\b`, String.raw`\b${PERSON} (?:\w+ ){0,1}(?:cant|wont|is|are|has|got|found|bit|put|looks?|feels?|keeps?)\b`);
/** "Everything we got last time", "same as last month". */
const AGAIN = /\b(?:everything|all|same|whatever|what) (?:\w+ ){0,5}(?:last|usual|before|previous)\b/;
const telling = (text: string, left: string) => !BUYING.test(text) && !AGAIN.test(text) && (HIT.test(left) || (TOLD.test(left) && !PLUMBED.test(text)) || ABOUT_SOMEBODY.test(left));

/** Ill, and from the cleaning or the smell of it: "throwing up after cleaning the kitchen", "headache from the smell". */
const ILL = /\b(?:vomit(?:ed|ing|s)?|throw(?:ing|s)? up|threw up|puk(?:e|ed|es|ing)|barf(?:ed|ing)|nause\w+|queasy|woozy|sick|headaches?|migraine|light ?headed|dizzy|faint(?:ed|ing)?)\b/;
const TEARY = rx(String.raw`\b(?:watery|teary|puffy|red) ${EYES}\b|\b${EYES} (?:\w+ ){0,3}(?:water(?:ing|y)|tear(?:ing|y)|red)\b`);
const FROM_CLEANING = /\b(?:after|since|while|from|during|when) (?:(?!need|want|order)\w+ ){0,3}?(?:clean(?:ed|ing)|mopp(?:ed|ing)|scrubb(?:ed|ing)|sanitiz(?:ed|ing)|disinfect(?:ed|ing)|sprayed|spraying|degreas(?:ed|ing)|bleach(?:ed|ing))\b|\b(?:from|because of|with|by|after) (?:the |that |this |all )*(?:\w+ )?(?:smells?|fumes?|odou?rs?|vapou?rs?|mist)\b/;
const illFromCleaning = (text: string): Route[] => (!FROM_CLEANING.test(text) ? [] : [...(TEARY.test(text) ? (["eyes"] as const) : []), ...(ILL.test(text) ? (["breathed"] as const) : [])]);

/** How it reached them, from everything said. */
function hurt(text: string, left: string, kinds: Set<Kind>): Route[] | undefined {
  const chem = kinds.size > 0;
  const strongChem = [...kinds].some((k) => k !== "mild");
  const routes = new Set<Route>();
  const injured = rx(String.raw`\b${INJURY}\b`).test(left);
  const reached = rx(String.raw`\b${REACHED}\b`).test(left);

  if (matches(left, String.raw`\b(?:in|into|to|near) (?:(?:${WHOSE}|the|an?) )?(?:\w+ )?${EYES}\b`, String.raw`\b${EYES}\b ${W(3)}${INJURY}\b`, String.raw`\b${EYES} (?:\w+ ){0,3}(?:water(?:ing|y)|tearing|tear up|puffy|shut|closed)\b(?! (?:sale|store|office))`, String.raw`\beye ?ful of\b`, String.raw`^(?:; ${EYES}|${EYES} ;)$`, String.raw`\b(?:burn\w*|sting\w*|red|irritated|itch\w*|sore|swollen|blurr\w*) ${EYES}\b`) || (chem && (reached || injured || /\b(?:open|see|blind)\b/.test(left)) && matches(left, String.raw`\b${EYES}\b`)) || (chem && /\b(?:cant|cannot|couldnt|can not|hard to|trouble) see(?:ing)?\b|\bblind(?:ed)?\b(?! (?:spots?|clean\w*))/.test(left) && WHO.test(left))) routes.add("eyes");

  const swallowed = String.raw`(?:drank|drunk|sipped|sip|chug\w*|guzzl\w*|downed|slurp\w*|gulp\w*|lick\w*|ate|eaten|chew\w*|tasted|consumed)`;
  if (
    // "Took a swig of it", "drank the blue stuff under the sink".
    matches(left, String.raw`\b(?:took|had|takes?|taking) (?:a |an |some |one |\w+ )?(?:big |small |little |good )?(?:swig|sip|gulp|swallow|mouthful|taste|lick)s?\b(?!.*\b${BEVERAGE}\b)`) ||
    (matches(left, String.raw`\b(?:i|we|he|she|they|${PERSON}|child) (?:(?!need|want|and\b|who\b|that\b)\w+ ){0,3}(?:drank|drunk|licked|sipped|gulped|chugged)\b(?! (?:us|too|a lot|all night|here|last night)\b)`) && !rx(String.raw`\b${BEVERAGE}\b`).test(left) && !SHOPPING.test(text)) ||
    // "He took a drink from a bottle of sanitizer."
    (chem && matches(left, String.raw`\b(?:took|had|takes?|taking|having) (?:a |an |some |one |\w+ )?(?:big |small |little |good |long |quick )?drinks? (?:of|from|out of|off) ${W(5)};`)) ||
    // "Delimer in the ice machine, guests already had drinks."
    (chem && matches(left, String.raw`; (?:\w+ ){0,3}(?:in|into|on|onto) (?:the |some |our |a )?(?:ice|food|drinks?|soup|coffee|tea|juice|pitchers?|salad|water jug|cooler)\b`) && /\b(?:already|served|had|ate|drank|guests?|customers?|people)\b/.test(left) && !SHOPPING.test(left.replace(/\bhave\b/g, " "))) ||
    matches(left, String.raw`\b(?:in|into) (?:my|his|her|their|(?:the |my |our |a )?${PERSON}s) (?:${EYES} (?:and|or) )?mouth\b`) ||
    // "Drank it by mistake", with nobody and nothing named.
    (BY_MISTAKE.test(left) && matches(left, String.raw`\b(?:drank|drunk|ate|sipped|licked|tasted) (?:it|some|this|that|them)\b`)) ||
    matches(left, String.raw`\b(?:swallow\w*|ingest\w*)\b`, String.raw`\b${PERSON} (?:\w+ ){0,2}(?:drank|ate|licked|chewed|swallowed|sipped) (?:something|some stuff|stuff|what was|whatever)\b`, String.raw`\b(?:i|we|he|she|they|you|${PERSON}) (?:\w+ ){0,2}taste (?:the |like |some )?;`) ||
    (chem &&
      (matches(left, String.raw`\b${swallowed}\b(?! (?:like|at|here|there|outside|inside|lunch|dinner|breakfast|brunch|all day|together)\b)`, String.raw`\b(?:drinks?|drinking|eats?|eating) (?:from )?${W(3)};`, String.raw`\bserve[ds]? ${W(3)};(?! (?:on|to|for)\b)(?= |$).*(?:instead|by|to) `) ||
        matches(left, String.raw`; (?:\w+ ){0,4}(?:in|on|into|from|out of|around|by) (?:(?:${WHOSE}|the) )?(?:mouth|tongue|throat|lips?|teeth)\b`, String.raw`; (?:\w+ ){0,2}(?:in|into) (?:my|his|her|their|\w+s) (?:\w+ )?(?:cup|drink|food|glass|coffee|tea|soup|plate|meal|soda|juice|lunch|water)\b`, String.raw`\b(?:gave|served|handed) (?:the |a |our |my |some |one )?${PERSON} ${W(5)};`, String.raw`; (?:\w+ ){0,3}(?:in|into) (?:the |a |some )?(?:coffee|tea|drinking|drinks?|ice|juice|soup) ?(?:pots?|cups?|urn|pitchers?|water|machine)? .*\b(?:served|drank|gave)\b`, String.raw`\bmouth ?(?:full? )of\b`, String.raw`\b(?:mouth|tongue|throat|stomach)\b ${W(3)}${INJURY}`) ||
        matches(left, String.raw`\b(?:vomit\w*|throw(?:ing)? up|threw up|puk\w+|nause\w+)\b`)))
  ) routes.add("swallowed");

  if (
    matches(left, String.raw`\b(?:my|his|her|their|our) (?:lungs?|chest|throat) (?:\w+ ){0,3}(?:${INJURY}|tight)\b`) ||
    matches(left, String.raw`\binhal(?:e|ed|ing)\b`, String.raw`\b(?:cant|cannot|couldnt|can not|not|hard to|hard time|trouble|difficulty|short of|shortness of) breath\w*\b`, String.raw`\bbreathed\b|\bbreathing (?:in|problems?|trouble|hard|;|fumes?)`, String.raw`\b(?:passed out|unconscious|collapsed|fainted)\b(?!.*\b(?:shelf|shelves|racks?|box(?:es)?|tent|table)\b)`) ||
    matches(left, String.raw`\b(?:fumes?|mist|vapou?rs?)\b`, String.raw`\b(?:i|im|we|were|hes|shes|theyre|${PERSON}) (?:\w+ ){0,3}(?:cough\w*|wheez\w*|gasp\w*|dizzy|light ?headed|woozy|chok(?:es|ing|ed))\b`) ||
    (chem && matches(left, String.raw`\b(?:feel\w*|felt|got|getting|is|are|am|im) (?:\w+ )?(?:sick|ill|nauseous|queasy|faint|woozy)\b`, String.raw`\b(?:mak(?:e|es|ing)|made|ha(?:s|d|ve)|got) (?:me|us|him|her|them|everyone|(?:the |our )?${PERSON}) (?:\w+ )?(?:cry\w*|cough\w*|chok\w*|gag\w*|sick|dizzy|tear\w*|sneez\w*|puk\w*|faint)\b`)) ||
    (chem && matches(left, String.raw`\b(?:bubbl\w*|fizz\w*|hiss\w*|(?:a|yellow|green|white|toxic|gas) (?:cloud|smoke|gas|haze)|smoking|steaming)\b`, String.raw`; gas(?:es|sing)?\b`, String.raw`; (?:\w+ ){0,3}(?:up|in|into) (?:my|his|her|their) nose\b`)) ||
    (chem && matches(left, String.raw`\b(?:breath\w*|cough\w*|wheez\w*|gasp\w*|dizzy|light ?headed|chok\w+|gass(?:ed|ing)|nose|lungs?|chest is|headaches?)\b`)) ||
    // The room, not the glasses or the linens.
    matches(left.replace(rx(String.raw`.*\b(?:glass\w*|dish(?:es)?|plates?|cups?|linens?|towels?|sheets?|water|ice|laundry|mops?|drains?|traps?|rags?|cloths?|fridges?|coolers?|freezers?|trash|garbage|carpets?|bins?)\b(?! (?:pit|room|area)).*`), " "), String.raw`\b(?:strong|bad|weird|awful|toxic|burning|overpowering|heavy)\b ${W(3)}(?:smells?|odors?)\b`, String.raw`\bsmell\w* ${W(4)}(?:strong|toxic|bad|awful)\b`, String.raw`\bgas smell|\bsmell\w* (?:like |of )?(?:the )?gas\b`) && (chem || /\bgas\b/.test(left)) && !SHOPPING.test(text)
  ) {
    routes.add("breathed");
  }

  // A burn is a burn, whatever did it: "burned my hand on the grill", "it's burning my eyes".
  if (matches(left, String.raw`\b(?:burn(?:ed|t|s|ing)?|scald\w*) (?:on |in )?(?:my|his|her|their|our|\w+s) (?:\w+ )?${EYES}\b`)) routes.add("eyes");
  if (matches(left, String.raw`\b(?:burn(?:ed|t|s|ing)?|scald\w*) (?:on |in )?(?:my|his|her|their|our|the \w+s) (?:\w+ )?(?:${SKIN}|cuts?)\b`, String.raw`\b(?:im|i am|hes|shes|he is|she is|got|was|were|is|are|been) (?:badly |just )?(?:burned|burnt|scalded)\b(?! (?:on|out|off|down|up)\b)(?=.*\b(?:by|with|from|on|at)\b|$)`) && WHO.test(left)) routes.add("skin");

  if (
    // "Ultra San on face", and nothing else. "On hand" is also what's in stock.
    (strongChem && matches(left, String.raw`^(?:\w+ )?; (?:all )?(?:on|over|in) (?:(?:${WHOSE}|the) )?(?!hand$)${SKIN}(?: (?:help|please|what now|now))?$`)) ||
    (chem && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|to|across|under) (?:all over )?(?:${WHOSE} )?(?:\w+ )?skin\b`)) ||
    (chem && matches(left, String.raw`\b${SKIN}\b`) && (injured || (reached && matches(left, String.raw`\b(?:on|in|at|over|onto|into|down|across) (?:all over )?(?:(?:${WHOSE}|the|an?|\w+ing) )?(?:\w+ )?${SKIN}\b`)))) ||
    (strongChem && matches(left, String.raw`; (?:\w+ ){0,3}(?:on|in|over|onto|into|down|across) (?:all over )?${WHOSE} (?:\w+ )?${SKIN}\b`)) ||
    (chem && reached && matches(left, String.raw`\b(?:on|in|over|onto|into|down|through) ${WHOSE} (?:\w+ )?${WORN}\b`)) ||
    (chem && matches(left, String.raw`\b(?:splash\w*|squirt\w*|spray(?:ed|ing)|spill\w*|spilt|drip\w*|leaked|poured|dumped|threw|thrown|tossed|got|landed) ${W(4)}(?:on|at|in|over|onto|all over) (?:a |the |our |my |one of |another )?(?:\w+ )?${PERSON}\b`, String.raw`; (?:\w+ ){0,2}(?:on|all over) (?:me|myself|him|himself|her|herself)\b`)) ||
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
    (routes.size > 0 && matches(left, String.raw`\b(?:got|spilled|splashed|poured) (?:it|some|them) (?:\w+ )?(?:on|over) (?:all over )?${WHOSE} (?:\w+ )?${SKIN}\b`)) ||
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
  if (routes.has("skin") && /\b(?:splash\w*|spray\w*|squirt\w*|flew|popped|shot|blew|mist) (?:[\w;]+ ){0,5}face\b|\bface ?ful?l? of\b/.test(left)) return ["eyes", ...[...routes].filter((r) => r !== "eyes")];
  if (routes.size > 0) return [...routes];
  // "My kid got into the bleach": nobody knows how it reached them, so it's every step.
  if (chem && matches(left, String.raw`\b(?:i|ive|he|she|they|${PERSON}) (?:\w+ ){0,2}?(?:got|gets|getting|gotten|broke) into (?!(?:a |an |the |our )?(?:contract|deal|agreement|argument|business)\b)${W(4)};(?! (?:aisle|section|business|pricing|prices?|contract|deal)\b)`)) return [];
  // "He got it on his skin and it's burning": whatever it was.
  if (matches(left, String.raw`\b(?:got|spilled|splashed|dripped) (?:it|some|this|that|something) (?:\w+ )?(?:on|over|down) (?:all over )?${WHOSE} (?:\w+ )?(?:skin|${SKIN})\b.*\b(?:burn(?:s|ing|ed|t)?|sting(?:s|ing)?|itch(?:y|es|ing)|hurt(?:s|ing)?|blister\w*|red|rash|peeling|numb)\b`)) return ["skin"];
  // "She has blisters all over her hands."
  if (!SHOPPING.test(text.replace(/\bhave\b/g, " ")) && matches(left, String.raw`\b(?:has|have|got|getting) (?:\w+ ){0,2}(?:burns|blisters|welts|hives|rash(?:es)?) (?:\w+ ){0,3}(?:on|over|across|up) ${WHOSE} (?:\w+ )?(?:${SKIN}|mouth)\b`)) return ["skin"];
  // "The dog got into the roach bait."
  if (!SHOPPING.test(text) && matches(text, String.raw`\b${SMALL} (?:\w+ )?(?:got (?:into|in|hold of)|found|opened|has|had|chewed(?: on| up)?) (?:\w+ ){0,4}(?:baits?|poisons?|rodenticides?|insecticides?|pesticides?|bait stations?)\b`)) return ["swallowed"];
  if (/\blips? (?:\w+ ){0,2}blue\b|\bturn(?:ed|ing) blue\b|\bnot breathing\b|\bfoam\w* at the mouth\b|\b(?:(?:got|has|have|gave \w+) the runs|diarrhea|stomach (?:aches?|cramps?|pains?))\b|\bwont wake\b|\bseizure\b/.test(left) && !SHOPPING.test(left)) return [];
  if (matches(left, String.raw`\bpoisoned\b|\b${PERSON} (?:is |got |was )?(?:hurt|injured)\b`)) return [];
  return undefined;
}

/** Two chemicals, and words for putting them together. A list, an amount, a price, "or" and "both" are an order. */
function joined(query: string, text: string): boolean {
  const all = chemicals(text.replace(/\b(?<!hand )(?:clean|sanitizer) (?:it |them |that |this |the \w+ |(?:sinks?|floors?|tables?|counters?|dishes|cups|glasses) )?with\b/g, "using"));
  const left = packing(all.left.replace(NOT_MIXED, " "), all.kinds);
  const pair = all.two || (all.kinds.size > 0 && rx(String.raw`\b${TOGETHER_WORDS}\b ${W(4)}(?:with|and|into|in) (?!(?:hot |warm |cold |tap |the )*water\b)\w`).test(left));
  if (!pair) return false;
  // "Is there no bleach in Oasis 146" asks what's in it.
  if (/\b(?:is|are|isnt|arent) there (?:no |any |some )?(?:\w+ )?; in (?:the |your |my )?;/.test(left)) return false;
  if (matches(left, String.raw`\b${TOGETHER_WORDS}\b`, String.raw`\b${VESSEL}\b`)) return true;
  if (changesAnOrder(query)) return false;
  // What they said no to isn't being added.
  const wished = chemicals(reading(ruledOut(query).rest.replace(/[,;\n]/g, " and ")));
  if (!wished.two) return false;
  const wish = wished.left;
  const only = /\b(?:or|vs|versus|instead|than|both|either)\b/.test(wish) || /\b(?:separate|one|same|my|our|the|a|this|next) (?:\w+ )?(?:invoices?|bills?|receipts?|trucks?|vans?|pallets?|accounts?|quotes?|carts?|lists?|orders?|deliver(?:y|ies))\b/.test(left) || /\b(?:strips?|papers?|kits?|labels?|signs?)\b/.test(left) || (/\b(?:replac\w*|prefer\w*|swap\w*|switch\w*|sub|substitut\w*|upgrad\w*|trad(?:e|ing)|rather)\b/.test(left) && !/\b(?:half|part|some) (?:of )?/.test(left));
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

const EMERGENCY = /\bemergency (?:phone |medical |contact )?(?:numbers?|line|phone|contacts?|call|help|info\w*|room|services?)\b|\bpoison (?:help|control|cent(?:er|re)|hotline)\b|\b(?:call|dial) 911\b|\b(?:need|call|get) an? (?:ambulance|doctor)\b|^(?:911|nine one one)$|\bmedical emergency\b/;

interface Answer {
  danger?: Danger;
  /** It could be about an accident, and it isn't clear. */
  maybe?: boolean;
}
/** The last few answers, since one search asks more than once. */
const ANSWERED = new Map<string, Answer>();
function answer(query: string): Answer {
  let found = ANSWERED.get(query);
  if (!found) {
    if (ANSWERED.size > 200) ANSWERED.clear();
    ANSWERED.set(query, (found = read(query)));
  }
  return found;
}
/** What comes before any product, or instead of one. */
export const danger = (query: string) => answer(query).danger;
/** It could be about an accident: the first aid is open above whatever the search finds. */
/** Written in letters nothing here can read. */
const UNREADABLE = /(?!\p{Script=Latin})\p{L}/u;
export const couldBe = (query: string) => !!answer(query).maybe || UNREADABLE.test(query);

/**
 * A sentence about somebody, or about what happened, with nothing in it being asked for. When the search has
 * nothing to show for one of these either, nobody can say what it is, so the first aid opens for it.
 */
const HAPPENING = /\b(?:i|ive|we|me|us|was|were|got|went|gave|took|\w{3,}ed|after|when|ako|siya|sya|niya|nya|ko|namin|yung|se|le|mi)\b/;
export const couldBeAnything = (query: string) => {
  // "Burned-on carbon on the flat top" is kitchen soil, whatever finds it.
  const text = withoutStain(readingOf(query)).replace(RAN_OUT, "need ").replace(/\bburn(?:ed|t) on\b(?! (?:my|his|her|their|our|me|him|us|them)\b)/g, "");
  return text.split(" ").length > 3 && HAPPENING.test(text) && !BUYING.test(text) && !orderMistake(text);
};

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

/* ---------- Keeping it from happening ---------- */

const NOT_TO = String.raw`(?:dont|doesnt|do not|does not|wont|will not|cant|cannot|never|isnt|arent)`;
/** "So my staff don't get bleach on their hands", "to keep it off", "to protect", "before anyone gets hurt", to the end of that thought. */
const PREVENTING = any(
  String.raw`\bso (?:that )?(?:(?:nobody|no one|nothing|none)\b|(?:\w+ ){0,4}?${NOT_TO}\b)`,
  String.raw`\b(?:(?:to|that|which|will|can|helps?|for) )*keep(?:s|ing)? (?:[\w]+ ){1,6}?(?:off|out|away|from|safe|dry)\b`,
  String.raw`\b(?:(?:to|that|which|will|can|helps?|for) )*protect(?:s|ing|ion|ive)?\b`,
  String.raw`\b(?:(?:to|that|which|will|can|helps?|for) )*(?:avoid|prevent)(?:s|ing)?\b`,
  String.raw`\b(?:to|that|which|will|can|helps?|for) stop(?:s|ping)? (?:\w+ ){1,4}?(?:getting|from|touching|splashing|dripping|spraying)\b`,
  String.raw`\bbefore (?:anyone|anybody|someone|somebody|one of (?:my|our|the) \w+|(?:my|our|the) \w+) (?:gets?|is|burns?|spills?|swallows?|drinks?|slips?)\b`,
  String.raw`\bwithout (?:getting|burning|hurting|irritating|touching|splashing)\b`,
);
/** Something in it has happened, or is happening. Words like "scented" and "needed" only describe an order. */
const ALREADY = any(
  String.raw`\b(?!(?:need|feed|speed|weed|seed|bleed|exceed|indeed)\b|(?:clos|seal|cover|insulat|automat|need|want|assort|mix|scent|unscent|colou?r|siz|fit|line|coat|pad|recommend|requir|interest|dilut|concentrat|approv|rat|pack|suppos|reus|treat|list|includ|deliver|bleach)\w*ed\b)\w{2,}ed\b`,
  String.raw`\b(?:got|gotten|went|was|were|had|has|came|fell|ran|shot|flew|blew|threw|hit|cut|broke|burnt|stung|drank|drunk|ate|took|swelled|spilt|spilling|burning|stinging|itching|bleeding|coughing|choking|vomiting|throwing|crying|screaming|hurts|burns(?= (?:on|my|his|her|their|now|bad|and|so)\b)|stings|itches|dizzy|sick|unconscious|swollen|numb|blind)\b`,
  String.raw`\b(?:now|help|emergency|911|urgent|hurry|already|again|still|yesterday|accident|happened|cant (?:see|breath\w*|stop|feel)|hard to breath\w*|what (?:do|should) (?:i|we) do|first aid|poison)\b`,
  String.raw`\b(?:the|his|her|my|their|this|that|a) (?:burns?|rash|blisters?|swelling|cut|wound|pain|reaction)\b(?! (?:proof|resistant|gloves?))`,
  String.raw`\b(?:is|are|im|hes|shes) (?:\w+ )?(?:red|hurt|sick|peeling|raw|cry\w*|poisoned)\b`,
);
/** What was typed, without what's only being prevented: "gloves so my staff don't get bleach on their hands" asks for gloves. When anything in it may have happened, or two things may be mixed, it's read as it stands. */
function readingOf(query: string): string {
  // "So nobody swallows it" isn't "swallowed", whatever the spelling would make of it.
  const text = reading(inEnglish(query.replace(/\b(swallow|splash|breathe|burn|choke|cough|inhale|faint|collapse|vomit|poison|itch|blister|sting|drink)(?:e?s)\b/gi, "$1")));
  const found = PREVENTING.exec(text);
  if (!found || ALREADY.test(text)) return reading(inEnglish(query));
  const clause = /^.*?(?=\s(?:and|also|plus|then) (?:also |i |we )?(?:need|want|send|order|get|\d)|$)/.exec(text.slice(found.index))![0];
  if (chemicals(clause.replace(/\bchemicals\b/g, "chemical")).two || rx(String.raw`\b${TOGETHER_WORDS}\b`).test(clause)) return reading(inEnglish(query));
  return `${text.slice(0, found.index)} ${text.slice(found.index + clause.length)}`.replace(/\s+/g, " ").trim();
}
/** What's left to look for once that's out of it: "looking for gloves". Undefined when there was nothing of the kind. */
export function withoutPreventing(query: string): string | undefined {
  const text = readingOf(query);
  // "Degreaser, avoid Orange Force" is a no, and nobody is being kept safe from it.
  if (!rx(String.raw`\b(?:${SKIN}|${EYES}|${WORN}|${PERSON}|mouth|breath\w*|swallow\w*|splash\w*|spill\w*|fumes?|clothes|kids?|nobody|anyone)\b`).test(reading(query))) return undefined;
  return PREVENTING.test(query.toLowerCase().replace(/['’]/g, "")) && text !== reading(inEnglish(query)) ? text : undefined;
}

/* ---------- Behind what they wear, and taken for something to drink ---------- */

const GOT_IN = String.raw`(?:splash\w*|splatter\w*|squirt\w*|spray(?:ed|ing|s)?|shot|shoots?|shooting|got|gets|getting|ran|runs?|running|drip\w*|leak\w*|went|flew|spill\w*|spilt|seep\w*|soak\w*|pour\w*|trickl\w*|roll(?:ed|ing)|slid|popped|came|blew|jumped|bounced|landed|fell|flowed|poured|kicked)`;
const EYEWEAR = String.raw`(?:(?:safety |protective |my |reading |sun )*(?:goggles?|glasses|eye ?glasses|sunglasses|spectacles|eyewear|contacts|contact lens(?:es)?)|face ?shields?|visors?)`;
const BEHIND = String.raw`(?:(?:up|down|all|right|straight|back|a bit|some|just|over|out) )*(?:in|into|inside|under|underneath|beneath|behind|through|past|around|between|down|up)`;
const AT_ALL = String.raw`(?:(?:${WHOSE}|the|a|an|one of|one|\w+s) )*(?:\w+ )?`;
/** "Bleach is burning them." */
const BURNING_THEM = rx(String.raw`; (?:is |keeps |started |was )*(?:burning|stinging) (?:them|me|us|him|her|${WHOSE} (?:\w+ )?${SKIN})\b`);
/** "Bleach shot up under my safety glasses": where it went. */
function behind(text: string): Route[] {
  const { kinds, left } = chemicals(text);
  if (kinds.size === 0 && !/\b(?:it|something|some|stuff|liquid|water|solution|mist)\b/.test(left)) return [];
  const went = (what: string) => matches(left, String.raw`\b${GOT_IN} (?:[\w;]+ ){0,4}?${BEHIND} ${AT_ALL}${what}\b`, String.raw`; (?:\w+ ){0,2}${BEHIND} ${AT_ALL}${what}\b`);
  if (went(EYEWEAR)) return ["eyes"];
  if (kinds.size > 0 && matches(left, String.raw`\b(?:gloves?|boots?|shoes?|sleeves?) (?:is |are |was |were |got |all )*(?:filled|full|soaked)(?: up)? (?:with|of|in) (?:\w+ )?;`)) return ["skin"];
  if (BURNING_THEM.test(left)) return ["skin"];
  return kinds.size > 0 && went(String.raw`(?:gloves?|sleeves?|shirts?|boots?|shoes?|socks?|pants|apron|collar|waistband|mask|hat|hair ?net|watch|ring|bandage|bandaid|cuffs?|uniform|jacket|bra)`) && !SHOPPING.test(left) ? ["skin"] : [];
}
const A_DRINK = String.raw`(?:(?:drinking |bottled |ice |cold )?water|juice|soda|tea|iced tea|coffee|milk|lemonade|gatorade|sprite|coke|beer|wine|vodka|kool ?aid|punch|(?:his|her|my|their|a|the) (?:drink|water|soda|juice|cup|bottle)|something to drink|a drink)`;
const DRINKING = String.raw`(?:drank|drunk|drinks?|drinking|sips?|sipped|sipping|swigs?|swigged|gulps?|gulped|swallow\w*|chug\w*|tast(?:e|ed|ing)|guzzl\w*|downed|mouthfuls?|slurp\w*)`;
/** "She mistook sanitizer for water and took a drink". */
function tookForADrink(text: string): boolean {
  // "Drinking water" is what it was taken for, not what anybody did.
  const did = rx(String.raw`\b${DRINKING}\b`).test(text.replace(/\b(?:drinking (?=water)|(?:mistook|confused|thought)[\w ]*? (?:for|with|was) (?:(?:his|her|my|their|a|the) )?drink\b)/g, " "));
  if (!did) return false;
  const taken = matches(text, String.raw`\b(?:mistook|mistaken|mistaking|confus(?:ed|ing)|mixed up|took)\b (?:\w+ ){1,6}?(?:for|with|as) (?:some |a |her |his |my )?${A_DRINK}\b`, String.raw`\b(?:thought|thinking|thinks|assumed|assuming|figured|believed|looked like|looks like|like it was|as if it was) (?:\w+ ){0,5}?${A_DRINK}\b`);
  return taken || (chemicals(text).kinds.size > 0 && matches(text, String.raw`\b(?:instead of|rather than|not) (?:the |some |her |his |my |their )?${A_DRINK}\b`) && !BUYING.test(text));
}
/** "We ran out of bleach": what they need. Running out of the room, or of breath, isn't. */
const RAN_OUT = /\b(?:(?:i|we|they|kitchen|restaurant|bar|hotel|shop|store|guys?|staff) )?(?:(?:just|have|has|had|almost|nearly|are|is|were|was|am|already|completely|all|about|to|so|really|pretty) )*(?:(?:ran|run|runs|running|getting|got) )?(?:out|low|short) (?:of|on) (?!(?:(?:the|our|that|my|a|his|her) )*(?:\w+ )?(?:kitchen|buildings?|rooms?|restrooms?|bathrooms?|pit|stores?|restaurant|hotel|doors?|back|house|there|here|air|breath|oxygen|it|fumes?|smoke|eyes?|mouth|nose|skin)\b)/g;

/** Words for a body, or for being ill, in the name of a thing: "drinking cups sanitizer", "the drinks machine", "red eye flight crew". */
const THINGS: [RegExp, string][] = [
  [/\bdrinking (?=(?:cups|glasses|straws?|fountains?|jars?|tumblers?)\b(?! (?:of|full|with|from)\b))/g, ""],
  [/(?<!\b(?:he|she|i|they|who|kid|child|son|daughter|baby|toddler|dog|cat) )\bdrinks (?=(?:machines?|dispensers?|coolers?|stations?|trays?|carts?|menus?)\b(?! (?:water|fluid|liquid)\b))/g, "beverage "],
  [/\bred eyes?(?= (?:flights?|crews?|coffee|shift|gravy)\b)/g, "late"],
  [/\bchok(?:e|es|ing|ed) (?:me|us|him|her|them) (?:out )?(?:on|with|over|about) (?:(?:the|our|my|this|his|her|a) )?(?:budget\w*|costs?|prices?|pricing|bills?|deadlines?|money|numbers|spending|paperwork)\b/g, ""],
];
/** Then those words may mean just what they say. */
const NO_THING = /\b(?:help|now|accident\w*|mistake\w*|sick|vomit\w*|threw up|throwing up|911|emergency|just|dizzy|breath\w*|cough\w*|poison\w*)\b/;
const BEEN_SICK = /\b(?:(?:has |have |had |just )?(?:threw|thrown) up|vomited|puked|barfed|got sick|vomit|puke|barf)\b/;
/** What gets cleaned after it. */
const TO_CLEAN = /\b(?:clean\w*|carpets?|rugs?|rooms?|floors?|disinfect\w*|sanitizer|mop\w*|lobby|hallway|couch|sofa|chairs?|booths?|tables?|upholstery|tiles?|mattress\w*|bus|van|patio)\b/;
/** Anything about what they took, how they are or how it began, and it's no longer only a floor to clean. */
const STILL_ILL = rx(String.raw`\b(?:drank|drink|drinks|drinking|drunk|swallow\w*|ate|eat|eating|eaten|lick\w*|sipp?\w*|chew\w*|tast\w*|bit|mouth|got into|after|since|from|because|while|when|by|fumes?|gas|smell\w*|breath\w*|chok\w*|cough\w*|dizzy|faint\w*|passed|unconscious|collaps\w*|blood|bleeding|burn\w*|rash\w*|poison\w*|help|911|emergency|now|still|keeps?|again|bottle|jug|open|opened|under|found|playing|accident\w*|hospital|ambulance|doctor|hes|shes|is|are|and he|and she|chemicals?|something|stuff|do i do|do we do|should i|should we|${EYES.slice(3, -1)}|skin|face|hands?)\b`);
/** "Kid threw up in the dining room, need disinfectant" asks for something to clean with, and that's all it says. */
const cleaningUp = (text: string) =>
  BEEN_SICK.test(text) && TO_CLEAN.test(text) && !STILL_ILL.test(text) && /\b(?:need|needs|want|looking for|what|which|send|order|have|got any|recommend\w*|price|sell|for)\b/.test(text) && !chemicals(text).two;
function asThings(text: string): string {
  const things = NO_THING.test(text) ? text : THINGS.reduce((t, [thing, to]) => t.replace(thing, to), text);
  return (cleaningUp(things) ? things.replace(BEEN_SICK, "had a mess").replace(rx(String.raw`^(?:(?:a|the|my|our|one of our) )?(?:\w+ )?${PERSON} had a mess(?: (?:in|on|all over|over|at))?`), "a mess on") : things).replace(/\s+/g, " ").trim();
}

/** Not breathing, whatever did it. */
const NO_BREATH = rx(String.raw`(?:^|\b(?:i|im|he|hes|she|shes|they|theyre|who|and|${PERSON}) (?:\w+ ){0,2}?)(?:not|isnt|arent|wasnt|aint|stopped|quit|barely|hardly|no longer|cant|cannot) (?:\w+ )?breath(?:e|ing)\b`);
/** "Splashed me in the face", with nothing said about what it was. */
const HIT_THEM = rx(String.raw`\b(?:splash\w*|splatter\w*|squirt\w*|spray(?:ed|s|ing)?|spat|spit|got|hit|shot|burn(?:ed|t)|dripp?ed|poured|spill(?:ed|s)?|spilt|flew) (?:at |on |onto )?(?:me|him|her|us|them|(?:my |our |the |a )?${PERSON}) (?:(?:right|straight|all|directly|bad|badly) )*(?:in|on|across|over|into) (?:(?:${WHOSE}|the|both|one) )?(?:\w+ )?(${EYES}|mouth|face|${SKIN})\b`);
const ASKED_FOR = /^(?:hand|hands|head|body|back|foot|feet) (?:soaps?|sanitizer|towels?|wash\w*|dish\w*|wipes?)\b/;
/** "My eye has bleach", "hurts my eye". */
const ON_THEM = rx(String.raw`\b(?:my|his|her|their|our) (?:\w+ )?(${EYES}|mouth|face|${SKIN}) has (?:(?:some|the|got|a) )*;|(?:^|; )(?:it |really |still )*(?:hurts?|hurting|burns|burning|stings|stinging) (?:my|his|her|their) (?:\w+ )?(${EYES}|mouth|face|${SKIN})(?: |$)`);
function hitThem(text: string): Route[] {
  const on = ON_THEM.exec(chemicals(text).left);
  if (on) return whereIt(on[1] ?? on[2]!);
  const found = HIT_THEM.exec(text);
  if (!found || SHOPPING.test(text.replace(/\b(?:have|get)\b/g, " ")) || ASKED_FOR.test(text.slice(found.index + found[0].length - found[1]!.length))) return [];
  return whereIt(found[1]!);
}
function whereIt(at: string): Route[] {
  return at === "mouth" ? ["swallowed"] : at === "face" ? ["eyes", "skin"] : rx(String.raw`^${EYES}$`).test(at) ? ["eyes"] : ["skin"];
}
/** What nobody here sells and nobody should put with bleach. Only the two of them, with no amount or price, is no order. */
const NEVER_WITH = /\b(?:ammonia|windex|vinegar|acids?|muriatic|peroxide|drano|lye|drain (?:opener|cleaner)|rubbing alcohol)\b/;
const BESIDE = /^(?:(?:the|some|using|use) )?; (?:(?:and|with|plus|n) )?(?:(?:the|some) )?;$/;

function read(query: string): Answer {
  const said = asThings(readingOf(query));
  const reported = !NOT_YET.test(said) || BY_SOMEBODY.test(said) || BURNING_THEM.test(chemicals(said).left);
  const unseen = [...new Set<Route>([...behind(said), ...hitThem(said), ...(tookForADrink(said) ? (["swallowed"] as const) : [])])];
  if (unseen.length > 0) {
    if (!reported) return { maybe: true };
    const all = chemicals(said);
    return { danger: { need: "hurt", routes: [...new Set<Route>([...unseen, ...(hurt(all.left, all.left, all.kinds) ?? [])])] } };
  }
  // Every step, and 911 first: nobody knows how it reached them.
  if (NO_BREATH.test(said)) return !reported ? { maybe: true } : { danger: { need: "hurt", routes: hurt(said, chemicals(said).left, chemicals(said).kinds) ?? [] } };
  const took = ATE.exec(said.replace(/\b(?:rats?|mice|mouse|ants?|roach\w*|cockroach\w*|bugs?|flies|termites?)\b(?= (?:\w+ ){0,2}(?:ate|eat|eats|eating|got))/g, "it"))?.[0];
  if (took && (!PUT.test(took) || /\b(?:in|into) (?:her|his|their|my) mouth\b/.test(query))) {
    if (NOT_YET.test(took) || (NOT_YET.test(said) && !BY_SOMEBODY.test(took))) return { maybe: true };
    // "Swallowed bleach and got it in his eyes" is both.
    const all = chemicals(said);
    return { danger: { need: "hurt", routes: [...new Set<Route>(["swallowed", ...(hurt(all.left, all.left, all.kinds) ?? [])])] } };
  }
  const wrongOrder = orderMistake(said);
  const text = fedUp(onOrder(FINE.reduce((t, [fine, to]) => t.replace(fine, to), withoutStain(said)))).replace(/\s+/g, " ").trim();
  const { kinds, two, left } = chemicals(besidesTheSmell(query, text));
  const plural = /\b(?:cleaners|chemicals|sanitizers|products|soaps|detergents|them|stuff|bottles|jugs)\b/.test(plain(query));

  // "Chemical burn on hand", "chemical burn on skin from Solid Power": a burn on somebody, whatever else is named.
  if (/\b(?:chemical|chem|acid|caustic) burn(?:s|ed|t|ing)?\b/.test(text)) {
    const on = text.replace(/\bhand (?:soaps?|sanitizer|towels?|dish\w*)\b|\bhead (?:chef|cook)\b/g, " ");
    const eyes = rx(String.raw`\b(?:${EYES}|faces?)\b`).test(on);
    if (eyes || rx(String.raw`\b${SKIN}\b`).test(on)) return { danger: { need: "hurt", routes: eyes ? (/\beyes?\b/.test(on) ? ["eyes"] : ["eyes", "skin"]) : ["skin"] } };
  }

  // Already together: "mixed the bleach and acid", "poured bleach on delimer".
  const already =
    (two || plural || (kinds.size > 0 && /\bwith (?!(?:hot |warm |cold |tap |the )*water\b)/.test(left))) &&
    rx(String.raw`\b${MIXED}\b`).test(packing(left.replace(NOT_MIXED, " "), kinds)) &&
    !rx(String.raw`${MAYBE} (?:\w+ |; ){0,3}${MIXED}\b(?! by accident)`).test(left.replace(/\bif (?:i|we|you|someone|staff)\b/g, " "));
  const poured = two && matches(left, String.raw`\b(?:i|we|he|she|they|guy|someone|somebody|staff|${PERSON}) (?:\w+ ){0,2}(?:poured|dumped) ${W(3)}; .*;`, String.raw`\b(?:poured|added|dumped|spilled|splashed) ${W(4)}; ${W(4)}(?:in|into|on|onto|to|over|with|and|together) ${W(4)};?`, String.raw`\b(?:poured|pouring|dumped) (?:them|it|both) together\b`) && !/\b(?:order|invoice|cart|list)\b/.test(left);
  const put = two && !rx(String.raw`${MAYBE} (?:\w+ ){0,2}put\b`).test(left) && matches(left, String.raw`\b(?:someone|somebody|he|she|they|guy|staff|cook|i|we) (?:\w+ )?put ${W(2)}; ${W(2)}(?:in|into|on|with) ${W(2)};`);
  const slipped = BY_MISTAKE.test(left) && (two || rx(String.raw`\b${TOGETHER_WORDS}\b`).test(left.replace(NOT_MIXED, " ")));
  const gas: Route[] = already || poured || put || slipped ? ["breathed"] : [];

  const ill = illFromCleaning(text);
  const routes = hurt(text, left, kinds) ?? (ill.length > 0 ? ill : undefined);
  if (gas.length > 0 ? two || slipped || WHO.test(left) : routes && (plainly(left) || (ill.length > 0 && !NOT_YET.test(left) && !SHOPPING.test(left.replace(/\b(?:have|get|got)\b/g, " "))))) return { danger: { need: "hurt", routes: [...new Set([...(routes ?? []), ...gas])] } };
  const maybe = /^; on hand$/.test(left) || !!routes || gas.length > 0 || sounds(packing(text, kinds)) || (!wrongOrder && telling(text, left.replace(RAN_OUT, "need "))) || (kinds.size > 0 && !SHOPPING.test(text) && !COUNTED.test(text) && rx(SMALL_ONE).test(left));

  // "The last case leaked in the box, can you send another."
  const again = /\b(?:another|replacements?|replaced?|refund|credit|new one|exchange)\b/.test(left) && !/\b(?:floor|ground|everywhere|all over|help|how|clean\w*|what|now|under|puddle|carpet|truck|car)\b/.test(left);
  const spilt = again ? "" : left.replace(NOT_A_SPILL, " ");
  if (kinds.size > 0 && ((SPILLED.test(spilt) && !(PLUMBED.test(text) && !/\bspill/.test(spilt))) || /^; on (?:the |our |my )?(?:floor|ground|tile|carpet)s?$/.test(spilt))) return { danger: { need: "spill", routes: [] }, maybe };
  const pair = chemicals(reading(query.replace(/[+&]/g, " and ")));
  if (pair.kinds.has("chlorine") && pair.two && NEVER_WITH.test(text) && BESIDE.test(pair.left)) return { danger: { need: "mix", routes: [] }, maybe: true };
  if (joined(query, text)) {
    // "Went down the drain together", "what's that gas": it has happened, so somebody may be breathing it.
    const happened = !/\b(?:if|can|could|should|does|do|will|would|is it|ok|okay)\b/.test(left) && /\b(?:went (?:in|into|down)|got (?:in|into)|topped (?:off|up)|(?:that|the|this|some) gas|gas smell|(?:making|now) (?:\w+ )?(?:fumes?|gas|smoke)|stinks?|reeks?)\b/.test(left);
    return happened ? { danger: { need: "hurt", routes: ["breathed"] } } : { danger: { need: "mix", routes: [] }, maybe: true };
  }
  if ((EMERGENCY.test(text) && !/\b(?:repair\w*|fix\w*|broken|leak\w*|tech\w*|plumb\w*)\b/.test(text)) || /^(?:an? |its an? |its |this is an? )?emergency(?: please| help)*$/.test(text)) return { danger: { need: "emergency", routes: [] }, maybe };
  // "Emergency! Out of Ultra San" is an order. "Emergency, degreaser" could be anything.
  return { maybe: maybe || (/\bemergency\b/.test(text) && kinds.size > 0 && !SHOPPING.test(text) && !COUNTED.test(text) && !/\b(?:out|low|ran|asap|today|tonight|tomorrow)\b/.test(text)) };
}
