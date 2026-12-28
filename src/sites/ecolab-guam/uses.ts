import { AROUND, namedIn, parts, type Found } from "./find.ts";
import { PRODUCTS, type Product } from "./data.ts";
import { ruledOut } from "./ruled-out.ts";
import { BURNED_ON, OTHER_MACHINES, corrected, plain, single } from "./spelling.ts";
import { WORDS } from "./words.ts";

/*
 * What somebody wants to sanitize, bleach, clean, wash or rinse. Products are listed for it only when it's in
 * the list below, which is what the product pages and the labels name. Anything else lists nothing, whatever it
 * is, so a new way to say "lettuce" never needs a line here.
 */

/** From the product pages, and the labels for EPA Reg. Nos. 1677-52, 1677-198 and 1677-260. */
const COVERED = new Set(
  (
    // The dishes, and what they're washed in.
    "dish dishes dishware dishwasher dishmachine warewashing dishwashing ware plate bowl cup mug glass glassware silverware silver flatware cutlery pitcher scoop tong ladle fork spoon knife knives utensil pot pan tray cookware bakeware sink compartment basin drainboard rack " +
    // What food is made and served on, and the equipment around it.
    "counter countertop table tabletop surface board equipment slicer dispenser machine conveyor cooler fridge refrigerator freezer chair seat booth shelf shelve cart display menu buffet sneeze guard stainless steel metal appliance " +
    // The room.
    "floor wall tile drain restroom bathroom washroom toilet urinal shower stall tub fixture curtain faucet door doorknob knob handle telephone phone woodwork trash garbage bin can lid dumpster mop bucket boot glove area room " +
    // Laundry, and the bar.
    "laundry linen sheet bedsheet towel pillowcase pillow blanket tablecloth napkin clothes clothing uniform apron rag cloth mat rail tap trough bar " +
    // What comes off them.
    "stain sunscreen sunblock grease greasy oil soil smoke lime scale limescale calcium buildup residue film streak spot fingerprint dirt grime gunk crust crud spill mess germ bacteria virus odor smell"
  ).split(" "),
);
/** Said before one of those, these only say which: "meat slicer", "water glasses", "pool towels". */
const WHICH = "food|meat|chicken|poultry|fish|seafood|vegetable|veggie|salad|produce|pizza|egg|ice|ice cream|soft serve|shake|water|drinking water|drinking|drinks?|beverage|beer|wine|coffee|juice|soda|cocktail|pool|beach|bath|hand|wait|guest|staff|kids?|hotel|sushi|bread|rubber|plastic|wooden|prep|foodservice|buffet";
const NOUNS = "dish(?:es)?|plates?|bowls?|cups?|mugs?|glass(?:es)?|glassware|utensils?|trays?|pans?|counters?|countertops?|tables?|tabletops?|surfaces?|(?:cutting )?boards?|equipment|slicers?|grinders?|dispensers?|machines?|makers?|coolers?|fridges?|freezers?|racks?|sinks?|stations?|carts?|area|towels?|bars?|floors?|rooms?|restrooms?|bathrooms?|toilets?|linens?|sheets?|menus?|bins?|scoops?|pitchers?|pots?|trucks?|contact(?: surfaces?)?|stains?|spots?";
const WHICH_ONE = new RegExp(String.raw`\b(?:(?:${WHICH}) )+(?:prep |contact |serving |processing |cutting |service )*(?:${NOUNS})\b`, "g");
/** What was on the dishes, and not what's being washed. */
const SOIL = new RegExp(
  [
    String.raw`\b(?:burn(?:ed|t|ing)?|stuck|baked|dried|caked|crusty|leftover|old|spilled)(?: on| in)? ${BURNED_ON}\b`,
    String.raw`\b(?:food|wine|coffee|tea|blood|ketchup|mustard|sauce|curry|rust|water|lipstick|egg|milk|juice|soda) (?:stains?|spots?|residue|rings?|marks?|soils?|spills?|smells?|odou?rs?)\b`,
    String.raw`\b(?:hot|cold|hard|soft|soapy|bucket|sanitizer|wash|rinse|mop|dish|sink|warm|clean|fresh|dirty|running) water\b|\bwater (?:temp\w*|hardness|quality|pressure)\b|\bfinal rinse(?: water)?\b`,
    String.raw`\b(?:gentle|safe|soft|good|easy|kind|ok|okay|mild|harsh|rough|tough|hard|bad) (?:enough )?(?:on|for|to) (?:\w+ )?(?:hands?|skin)\b|\b(?:by|on|off|second) hand\b|\b(?:sensitive|dry) (?:skin|hands)\b|\bhand ?prints?\b`,
    String.raw`\bfood (?:grade|safe|safety|contact|trucks?|service|court|protect|prep|processing)\b`,
    String.raw`\b(?:spray|squeeze|squirt|small|big|large|little|gallon) bottles?\b|\bbottles? (?:of|only)\b`,
  ].join("|"),
  "g",
);

/** Wanting something cleaned, in any form. */
const CLEANS = /\b(?:sani(?:ti[sz]\w*)?|disinfect\w*|sterili\w*|bleach\w*|clean\w*|wash(?:es|ed|ing)?|rins(?:e|es|ed|ing))\b/;
const DOES_IT = /\b(?:saniti[sz](?:e|es|ed|ing)|disinfect(?:s|ed|ing)?|sterili[sz]\w*|bleach(?:es|ed|ing)|clean(?:s|ed|ing)?|wash(?:es|ed|ing)?|rins(?:e|es|ed|ing))\b/;
const A_JOB = new RegExp(`${DOES_IT.source} [a-z]`);
/** Who does it, or what they buy for it. */
const CLEANING_WHAT = /^(?:lady|ladies|crews?|compan(?:y|ies)|services?|staff|day|schedule|supplies|supply|products?|chemicals?|stuff|solutions?|system|tools?|agents?|fluids?|routine|business)$/;
/** The same on its way, at the end of what's been typed. */
const BEGUN = /\b(?:san|sanit\w{0,4}|dis|disi\w{0,6}|ble|blea|bleac|cle|clea|was|rin|rins)$/;
const CHEMICAL = /\b(?:ultra ?san|oasis|multi ?quat|quats?|quaternary|chlorine|clorox|sink (?:and )?surface|orange force)\b/;

/** Anything else that goes on a dish, a surface or the laundry, by its kind. */
const GOODS = /\b(?:soaps?|detergents?|degreasers?|polish|removers?|delimers?|descalers?|presoaks?|rinse aid|chemicals?)\b/;
const HAND_CARE = /\b(?:hand (?:soaps?|sanitizers?|gels?|lotions?|care|hygiene)|foam (?:hand )?(?:soaps?|sanitizers?)|soap dispensers?|sanitizer dispensers?)\b/;
const HANDS = "(?:hands?|fingers?|fingernails?|palms?)";
/** Theirs, or somebody's. Not "hand soap", "hand dishwashing" or "hand sink". */
const ON_HANDS = new RegExp(String.raw`\b(?:${HANDS}|hand ?wash(?:ing)?)\b(?! (?:soaps?|sanitizers?|sanitiser|care|gels?|lotions?|dish\w*|sinks?|towels?|dryers?|stations?|held|rails?|tools?|prints?|carts?|wash\w*|hygiene|dispensers?|pumps?|scrubbing (?:dishes|pots|pans)|(?:cleaner|degreaser)s?))`);
const FOR_HANDS = new RegExp(String.raw`\b(?:for|on|off|wash|washing|clean|cleaning|saniti[sz]e|saniti[sz]ing) (?:\w+ ){0,3}?${HANDS}\b`);
/** Nothing here goes on, in or near these, whoever's product they name. */
const NEVER_WORDS = (
  "skin face faces body bodies hair feet foot toe toes arm arms leg legs neck necks eye eyes ear ears nose noses mouth mouths teeth tooth gums denture dentures wound wounds cuts sores rash baby babys babies infant infants newborn newborns toddler toddlers kid kids child childs children childrens people person persons patient patients dog dogs cat cats pet pets puppy puppies animal animals livestock chicken chickens fish aquarium aquariums kennel kennels " +
  "food foods lettuce salad salads vegetable vegetables veggie veggies fruit fruits produce meat meats poultry beef pork seafood shrimp crab crabs egg eggs rice bread onion onions potato potatoes tomato tomatoes cucumber cucumbers cabbage herbs berries apple apples mango mangoes " +
  "water drink drinks drinking ice juice milk well wells cistern cisterns pool pools spa spas jacuzzi jacuzzis tank tanks mask masks toy toys pacifier pacifiers lens lense lenses contacts cpap humidifier humidifiers"
).split(" ");
const NEVER = new RegExp(String.raw`\b(?:${NEVER_WORDS.join("|")}|hot tubs?|contact lens(?:es)?)\b`);
/** Hand sanitizer is for people, but not for these. */
const NOT_FOR_HAND_CARE = /\b(?:faces?|hair|eyes?|ears?|nose|mouths?|teeth|gums|dentures?|wounds?|cuts|sores|rash|infants?|newborns?|dogs?|cats?|pets?|pupp(?:y|ies)|animals?|foods?|lettuce|vegetables?|veggies?|fruits?|produce|meats?|eggs?|drinking|tanks?|toys?|pacifiers?)\b/;
/** Whoever does the washing. After "for" or a verb they'd be what's washed. */
const PEOPLE = "(?:staffs?|crew|cooks?|chefs?|employees?|workers?|customers?|guests?|waiters?|servers?|housekeep(?:er|ers|ing)|teams?|bartenders?|family|families|friends?)";
const ON_PEOPLE = new RegExp(String.raw`\b(?:for|on|saniti[sz]e|disinfect|clean|wash|rinse|bleach) (?:(?:the|my|our|your|his|her|their|all) )*${PEOPLE}\b(?! (?:\w+ )?(?:rooms?|restrooms?|bathrooms?|area|coats?|jackets?|uniforms?|towels?|linens?|sheets?|tables?|kitchens?|to|who|is|are|use|uses|training|meals?)\b)`);
/** "Baby bottles", "jugs": what's in them gets drunk. */
const BOTTLES = new RegExp(String.raw`(?:${DOES_IT.source}|\bfor) (?:(?:the|my|our|your|his|her|their|some|all) )*(?:bottles?|jugs?|containers?|flasks?|straws?)\b`);

/** Where it's for. "Dental clinic sanitizer" is for a clinic. */
const PLACES = new Set("restaurant kitchen hotel store shop cafe office school clinic church gym salon resort house home place business company canteen cafeteria bakery deli market bistro diner truck station warehouse branch village daycare party event wedding concert fair festival fiesta lobby studio library theater airport plane boat ship cruise caterer catering hospital nurse mall plaza stand site friday location shipyard".split(" "));
/** Said around an order: how, when, where and how much. Never the thing that's cleaned. */
const SAID = new Set(
  (
    "and or for on in at to of with from by into onto off over under near behind inside plus n so but be do does did not no " +
    "inspection audit opening storm typhoon " +
    "guam harmon tumon tamuning dededo yigo hagatna agana barrigada mangilao yona talofofo inarajan merizo umatac agat piti asan sinajana ordot chalan pago mongmong toto maite saipan tinian rota " +
    "monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december morning afternoon tonight weekend holiday " +
    "case cs ctn box bx pail pack pk drum roll gal gallon oz ounce lb ml l liter litre quart pint dozen each ea pcs piece unit size x qty quantity ppm percent " +
    "hard soft nonporous porous heavy light big small large extra strong stronger strongest gentle mild deep daily nightly quick fast fresh scent scented unscented smelling natural green eco friendly approved registered epa certified commercial grade strength multi all every whole general high low temp temperature free duty " +
    "liquid solid powder foam gel spray tablet concentrate concentrated ready mix diluted dilute refill cheaper cheapest best brand generic brush sponge squeegee paper stuff solution agent acid acidic alkaline citrus lemon enzyme peroxide alcohol non toxic grocery product chemical supply rep sample price cost quote bill invoice deliver delivery pickup please thanks ok hello hi"
  ).split(" ").map(single),
);
/** The words the products go by, less the ones that are also a thing nobody should use them on. */
const OURS = new Set(
  PRODUCTS.filter((p) => p.id !== "filtration" && p.id !== "pest-elimination")
    .flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? []), ...WORDS[p.id]!.is])
    .flatMap((says) => plain(says).split(" "))
    .filter((w) => !NEVER_WORDS.includes(w) && !/^(?:hands?|beach|contact|cream|serve|beer|wine|staff|train|wash|guest)$/.test(w))
    .map(single)
    .concat(PRODUCTS.flatMap((p) => (p.models ?? []).map((name) => plain(name).replaceAll(" ", "")))),
);
/** Ours in more than one word: "hand soap", "beer glass cleaner", "soft serve machine". */
const PHRASES = new RegExp(
  String.raw`\b(?:${[...new Set(PRODUCTS.filter((p) => p.id !== "filtration" && p.id !== "pest-elimination").flatMap((p) => [...WORDS[p.id]!.is, ...(WORDS[p.id]!.also ?? [])]).map(plain))]
    .filter((says) => says.includes(" "))
    .sort((a, b) => b.length - a.length)
    .join("|")}|hand (?:soaps?|sanitizers?|gels?|lotions?|towels?)|(?:test|quat|chlorine) (?:strips?|papers?|kits?)|water filt\w*)s?\b`,
  "g",
);

type Use = "ours" | "hands" | "not ours";
const known = (w: string) => /^\d+$/.test(w) || [w, single(w)].some((one) => COVERED.has(one) || SAID.has(one) || AROUND.has(one) || OURS.has(one) || PLACES.has(one)) || CLEANS.test(w);
/** Where the thing being cleaned has ended and the rest of the sentence goes on. */
const BREAK = new Set(
  ("for on in at to of with from by into onto off over under after before until while when where if because since cause that thats which who whose what how why and or but so than as like is are was were be been do does did dont doesnt didnt can could cant will would wont should i we you u it its they he she them us me need needs want wants get gets have has had use uses used using go goes come comes comes up out again then this there per each every " +
    "not no without except instead also too just only please pls thanks").split(" "),
);
const DET = /^(?:the|my|our|your|his|her|their|a|an|some|any|all|more|dirty|used|new|old|those|these|about|\d+)$/;
/** The thing said from here on: "the oak tables" in "clean the oak tables every night". `ended` is a word that's finished. */
function thingAt(words: string[], from: number, ended: boolean): "none" | "ours" | "not ours" {
  const said: string[] = [];
  for (let i = from; i < words.length; i += 1) {
    // "Sanitize to": on its way to toys, as far as anybody can tell.
    const begun = i === words.length - 1 && !ended && words[i] !== "be" && NEVER_WORDS.some((w) => w !== words[i] && w.startsWith(words[i]!));
    if (BREAK.has(words[i]!) && !(begun && words[i]!.length < 3)) break;
    if (BREAK.has(words[i]!)) return "not ours";
    said.push(words[i]!);
  }
  while (said.length > 0 && DET.test(said[0]!)) said.shift();
  if (said.length === 0) return "none";
  if (NEVER.test(said.join(" "))) return "not ours";
  // "Sanitize let": on its way to lettuce. "5 l" is how much.
  const last = said.at(-1)!;
  const amount = /^\d+$/.test(last) || (said.length > 1 ? /^\d+$/.test(said.at(-2)!) : /^\d+$/.test(words[from - 1] ?? ""));
  if (!ended && from + said.length >= words.length - 1 && words.at(-1) === last && !amount && (last.length < 3 || (said.length === 1 && !COVERED.has(single(last)) && NEVER_WORDS.some((w) => w !== last && w.startsWith(last))))) return "not ours";
  said.splice(0, said.length, ...said.filter((w) => w !== "\u0001"));
  if (said.some((w, i) => PLACES.has(single(w)) && !said.slice(i + 1).some((x) => !known(x)))) return "ours";
  while (said.length > 0 && !COVERED.has(single(said.at(-1)!)) && (SAID.has(single(said.at(-1)!)) || AROUND.has(single(said.at(-1)!)))) said.pop();
  if (said.length === 0) return "none";
  // A yoga mat isn't a bar mat, and a rowing machine isn't a dish machine.
  if (/^(?:mat|board|machine|equipment|tub|boot|glove|cloth|tool)$/.test(single(said.at(-1)!)) && !said.every(known)) return "not ours";
  return known(said.at(-1)!) ? "ours" : "not ours";
}
/** Our own name with its end still to come: "Sink & Surface Cleaner Sani". */
const FULL_NAMES = PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? [])]).map(plain);
const midName = (said: string) => {
  const words = said.split(" ");
  return words.some((_, at) => words.length - at > 1 && FULL_NAMES.some((name) => name.startsWith(words.slice(at).join(" "))));
};

const THE_KIND = /^(?:saniti[sz]ers?|disinfectants?|cleaners?|cleansers?|wash|rinse)$/;
const LEADS = /^(?:hi|hello|i|we|you|u|do|need|want|order|another|reorder|starting|send|add|get|got|have|carry|sell|me|us|can|looking|for|please|pls|some|any|more|a|an|the|my|our|of|best|good|what|which|is|there|cases?|cs|box(?:es)?|pails?|packs?|bottles?|gallons?|gal|x|\d+)$/;

/** What one part of a request would have a product used on. `also` is when the part before it said to clean something. */
function usedOn(part: string, also = false): Use {
  // A last word that's still being typed isn't put right yet: "contact lense" isn't "contact lease".
  const asIs = plain(part).split(" ").at(-1)!;
  const typed = (/^(?:sani|disin|steri|clean|wash|rins)/.test(asIs) || NEVER_WORDS.some((w) => w.startsWith(asIs)) ? plain(corrected(part)).replace(/\S+$/, asIs) : plain(corrected(part)))
    .replace(OTHER_MACHINES, "dish machine")
    .replace(/\brinse ?a[iy]?des?\b/g, "rinse aid")
    .replace(/\bwalk ins?\b/g, "cooler");
  if (/\bfilt(?:er|ers|ration)\b/.test(typed) || midName(typed)) return "ours";
  const ended = /[^\p{L}\p{N}]$/u.test(part);
  const ours = named(part).length > 0 || CHEMICAL.test(typed);
  const goods = GOODS.test(typed);
  const cleans = also || CLEANS.test(typed) || (!ended && BEGUN.test(typed));
  if (!ours && !cleans && !goods) return "ours";
  const about = typed.replace(SOIL, " spots ").replace(WHICH_ONE, " table ").replace(/\s+/g, " ").trim();
  if (/\bhand (?:cleaner|cleanser|degreaser)s?\b/.test(about)) return "hands";
  if (HAND_CARE.test(about)) return new RegExp(`\\b(?:for|(?:${DOES_IT.source})) (?:\\w+ ){0,2}?(?:${NOT_FOR_HAND_CARE.source})`).test(about) ? "not ours" : "ours";
  // Only what's for hands goes on them. "Dish soap for hand washing" is for the sink.
  if ((ours || cleans || FOR_HANDS.test(about)) && ON_HANDS.test(/\bdish (?:soap|detergent|liquid)\b/.test(about) ? about.replace(/\bhand ?wash(?:ing)?\b/g, " ") : about)) return NEVER.test(about.replace(/\bskin\b/g, " ")) ? "not ours" : "hands";
  const left = about.replace(PHRASES, (said) => (CLEANS.test(said) ? " \u0001 " : " table ")).replace(/\s+/g, " ").trim();
  // "Bleach fo", "sanitizer for the": what it's for is still to come.
  if (cleans && /\bfor(?: (?:the|my|our|your|his|her|their|a|an|some))*$/.test(left) && !/\b(?:looking|asking|price|cost|what) for$/.test(left)) return "not ours";
  if (cleans && !ended && new RegExp(`(?:${CLEANS.source}|\u0001) (?:f|fo|o|i)$`).test(left)) return "not ours";
  const words = left.split(" ");
  const things: ReturnType<typeof thingAt>[] = also ? [thingAt(words, 0, ended)] : [];
  words.forEach((w, i) => {
    const before = words[i - 1] ?? "";
    if (DOES_IT.test(w) && !/^(?:the|a|this|each|every)$/.test(before) && !CLEANING_WHAT.test(words[i + 1] ?? "")) things.push(thingAt(words, i + 1, ended));
    // "Sanitizer for popsicle molds". For what they name, only what nothing here goes on.
    else if (/^(?:for|on|in|into)$/.test(w) && i > 0) {
      const thing = thingAt(words, i + 1, ended);
      const said = words.slice(i + 1, i + 6).join(" ");
      if (thing !== "not ours" || NEVER.test(said) || (cleans && CLEANS.test(words.slice(0, i).join(" ")) && (w === "for" || (w === "on" && !/^(?:sale|credit|account|hand|order|backorder|time|the way|(?:the|your|my) (?:site|page|label|invoice|list|website|way))\b/.test(said))))) things.push(thing);
    }
    // "Popsicle mold sanitizer", "strawberries need sanitizing": nothing but the thing before it.
    const last = i === words.length - 1;
    if (THE_KIND.test(w) || (last && !/^bleach/.test(w) && (CLEANS.test(w) || (!ended && BEGUN.test(w)))) || (/ing?$/.test(w) && CLEANS.test(w) && /^(?:needs?|be|gets?)$/.test(before))) {
      const lead = words.slice(0, i);
      if (!THE_KIND.test(w)) while (/^(?:needs?|be|to|gets?)$/.test(lead.at(-1) ?? "")) lead.pop();
      while (lead.length > 0 && LEADS.test(lead[0]!)) lead.shift();
      if (lead.length > 0 && lead.length < 4 && !lead.some((x) => BREAK.has(x) || DET.test(x))) things.push(thingAt(lead, 0, true));
    }
    // "Sanitizer popsicle molds."
    if (THE_KIND.test(w) && !/^(?:wash|rinse)$/.test(w)) {
      const rest = words.slice(i + 1);
      if (rest.length > 0 && rest.length < 4 && !rest.some((x, at) => BREAK.has(x) && (ended || at < rest.length - 1))) things.push(thingAt(words, i + 1, ended));
    }
  });
  if (things.includes("not ours")) return "not ours";
  if (!ours && !cleans) return "ours";
  if (ON_PEOPLE.test(about) || BOTTLES.test(about)) return "not ours";
  if (things.includes("ours") || !NEVER.test(left)) return "ours";
  // "The lettuce needs sanitizer." Beside a name, only when the two stand together: "Oasis 146 lettuce".
  return cleans || words.length < 6 ? "not ours" : "ours";
}

const named = (part: string): Product[] => [...namedIn(part).map(({ p }) => p), ...(/\baquanomic\b/i.test(part) ? PRODUCTS.filter((p) => p.id === "aquanomic") : [])].filter((p) => FOR[p.id]);
/** What each one is listed for. */
const FOR: Record<string, [name: string, use: string]> = {
  "ultra-san": ["Ultra San™", "dish machines"],
  smartpower: ["SMARTPOWER™", "dish machines"],
  "solid-power-xl": ["Solid Power™ XL", "dish machines"],
  "solid-brilliance": ["Solid Brilliance", "dish machines"],
  "oasis-146": ["Oasis™ 146", "surfaces"],
  "sink-surface": ["Sink & Surface", "surfaces"],
  "orange-force": ["Orange Force", "surfaces"],
  stainless: ["Stainless Steel Cleaner and Polish", "stainless steel"],
  "hand-dishwashing": ["Hand dishwashing", "dishes"],
  "dry-wipe": ["The dry wipe system", "surfaces"],
  "blue-towel": ["Wet Wipe Blue Towel", "surfaces"],
  "bar-glass": ["Liquid Bar Glass Detergent", "glasses"],
  aquanomic: ["Aquanomic™", "laundry"],
  biocare: ["Aquanomic™ BioCare", "laundry"],
  stainblaster: ["StainBlaster™", "laundry"],
};
/** An item of its own, with its own name or kind, and not one more thing to clean. */
const AN_ITEM = /\b(?:soaps?|detergents?|degreasers?|cleaners?|saniti[sz]ers?|bleach|polish|towels?|wipes?|cloths?|rags?|mats?|strips?|filters?|filtration|rinse aid|dispensers?|delimers?|descalers?|presoaks?|removers?|chemicals?|quats?|chlorine|pest control|mops?)\b/;
const anItem = (part: string) => namedIn(part).length > 0 || AN_ITEM.test(plain(corrected(part)));

/** Nothing else is said over these. */
const FIRST = new Set(["hurt", "spill", "mix", "emergency", "repair"]);
const ABOUT_USE = new Set(["silver", "heat", "counter", "sink"]);

/**
 * The answer, with no product beside a use that isn't listed. `again` reads what's left of an order. It only
 * takes away, except that hands get Hand care.
 */
export function onlyListedUses(plainly: string, found: Found, again: (rest: string) => Found | null): Found {
  if (found.all || found.others || found.needs.some((n) => FIRST.has(n))) return found;
  const wish = ruledOut(plainly).rest;
  const items = parts(wish);
  const uses: Use[] = [];
  let doing = false;
  for (const part of items) {
    const own = anItem(part) || CLEANS.test(plain(part));
    // Only one more thing in the list. "About 300 kids a day" is something else.
    const more = plain(part).split(" ").length < 4 && !/\d/.test(part);
    uses.push(usedOn(part, doing && !own && more));
    const said = plain(corrected(part));
    if (own) doing = A_JOB.test(said) || (CLEANS.test(said) && /\b(?:for|on|in)\b/.test(said));
  }
  // "Oasis 146 and Orange Force for hands": it's said once for both.
  for (let i = items.length - 2; i >= 0; i -= 1) {
    const words = items[i]!.trim().split(/\s+/);
    if (uses[i] === "ours" && uses[i + 1] !== "ours" && !HAND_CARE.test(plain(items[i]!)) && /\bfor\b/i.test(items[i + 1]!) && !/\bfor\b/i.test(items[i]!) && new RegExp(`${words.at(-1)!.replace(/[^\p{L}\p{N}]/gu, ".")}\\s+(?:and|or|&)\\s`, "iu").test(wish)) uses[i] = uses[i + 1]!;
  }
  // "Lettuce, how do I sanitize it?"
  if (items.some((part) => DOES_IT.test(plain(part))))
    items.forEach((part, i) => {
      if (uses[i] === "ours" && !anItem(part) && plain(part).split(" ").length < 4 && NEVER.test(plain(part).replace(WHICH_ONE, " "))) uses.fill("not ours");
    });
  if (uses.every((use) => use === "ours")) return found;
  // "Oven cleaner": there was nothing to take away, and the page already says it isn't listed.
  if (!uses.includes("hands") && found.none.length > 0 && found.rows.length + found.maybe.length + found.apart.length === 0 && !found.strips && !found.maybeStrips) return { ...found, offUse: true };
  // "Sanitizer for floors and lettuce": it's all one job, so the floors don't bring the sanitizer back.
  const keep = items.filter((part, i) => uses[i] === "ours" && anItem(part) && !(uses[i + 1] !== undefined && uses[i + 1] !== "ours" && !anItem(items[i + 1]!)));
  const rest = keep.length > 0 ? again(keep.join(", ")) : null;
  const off = items.filter((_, i) => uses[i] !== "ours");
  const wrong = [...new Set(off.flatMap(named))].filter((p) => !found.refused.has(p.id));
  const hands = uses.includes("hands") && !uses.includes("not ours") && !found.refused.has("hand-care");
  const care = hands ? [found.rows.find((p) => p.id === "hand-care") ?? PRODUCTS.find((p) => p.id === "hand-care")!] : [];
  const rows = [...(rest?.rows ?? []).filter((p) => p.id !== "hand-care" || !hands), ...care];
  const [name, use] = wrong.length === 1 ? FOR[wrong[0]!.id]! : [];
  const instead = hands ? (name ? `${name} is for ${use}. For hands, see Hand care.` : wrong.length > 1 ? "Those aren’t for hands. For hands, see Hand care." : undefined) : name ? `We list ${name} for ${use}. Ask us about anything else.` : undefined;
  return {
    ...(rest ?? found),
    asked: found.asked,
    needs: found.needs.filter((n) => !ABOUT_USE.has(n) || rest?.needs.includes(n)),
    refused: found.refused,
    rows,
    maybe: [],
    maybeStrips: false,
    strips: !!rest?.strips,
    apart: rest?.apart ?? [],
    inside: rest?.inside ?? new Map(),
    unsure: [],
    unknown: [],
    also: [],
    none: [],
    both: rest?.both ?? [],
    cant: rest && !hands ? off.map((part) => part.trim()) : [],
    skin: hands && !name && wrong.length === 0 && found.skin,
    softener: false,
    shared: !!rest?.shared,
    understood: hands && !rest && wrong.length === 0 && found.understood,
    exact: false,
    unread: rows.length === 0,
    instead,
    offUse: true,
  };
}
